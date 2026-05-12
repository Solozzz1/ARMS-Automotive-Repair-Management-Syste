import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Like, Repository } from 'typeorm';
import { AuditGovernanceService } from '../audit-governance/audit-governance.service';
import { MailService } from '../auth-access/mail.service';
import {
  assertTransferBranchesInvolved,
  homeBranchId,
  isOrgWideReader,
  resolveQueryBranchId,
} from '../auth-access/branch-scope.policy';
import { AuthContext } from '../auth-access/auth-types';
import { BranchesService } from '../customer-vehicle/branches.service';
import { CreatePartDto } from './dto/create-part.dto';
import { CreateTransferRequestDto } from './dto/create-transfer-request.dto';
import { TransitionTransferDto } from './dto/transition-transfer.dto';
import { UpsertStockDto } from './dto/upsert-stock.dto';
import { BranchPartStockEntity } from './entities/branch-part-stock.entity';
import { PartEntity } from './entities/part.entity';
import { PartTransferRequestEntity } from './entities/part-transfer-request.entity';
import { PartTransferStatus } from './inventory-parts.types';

const ALLOWED_TRANSFER_TRANSITIONS: Record<
  PartTransferStatus,
  PartTransferStatus[]
> = {
  requested: ['approved', 'rejected'],
  approved: ['completed'],
  rejected: [],
  completed: [],
};

@Injectable()
export class InventoryPartsService {
  constructor(
    @InjectRepository(PartEntity)
    private readonly partRepository: Repository<PartEntity>,
    @InjectRepository(BranchPartStockEntity)
    private readonly stockRepository: Repository<BranchPartStockEntity>,
    @InjectRepository(PartTransferRequestEntity)
    private readonly transferRepository: Repository<PartTransferRequestEntity>,
    private readonly branchesService: BranchesService,
    private readonly auditGovernanceService: AuditGovernanceService,
    private readonly mailService: MailService,
    private readonly configService: ConfigService,
  ) {}

  async createPart(dto: CreatePartDto, auth: AuthContext): Promise<PartEntity> {
    const partNumber = dto.partNumber.trim().toUpperCase();
    const existing = await this.partRepository.findOne({
      where: { partNumber },
    });
    if (existing) {
      throw new ConflictException(`Part number ${partNumber} already exists.`);
    }
    const part = await this.partRepository.save(
      this.partRepository.create({
        partNumber,
        name: dto.name.trim(),
        description: dto.description?.trim() ?? null,
        unitCost: String(dto.unitCost ?? 0),
      }),
    );
    await this.auditGovernanceService.recordEvent({
      eventType: 'part_created',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `inventory-parts/parts/${part.id}`,
      details: JSON.stringify({ partNumber: part.partNumber }),
    });
    return part;
  }

  async listParts(search?: string): Promise<PartEntity[]> {
    const q = search?.trim() ?? '';
    if (!q) {
      return this.partRepository.find({ order: { name: 'ASC' }, take: 200 });
    }
    const like = `%${q.replace(/%/g, '')}%`;
    return this.partRepository.find({
      where: [{ name: Like(like) }, { partNumber: Like(like) }],
      order: { name: 'ASC' },
      take: 200,
    });
  }

  async upsertStock(
    dto: UpsertStockDto,
    auth: AuthContext,
  ): Promise<BranchPartStockEntity> {
    const branchId = isOrgWideReader(auth.role, 'master')
      ? dto.branchId
      : homeBranchId(auth);
    await this.branchesService.ensureBranchExists(branchId);
    await this.assertPartExists(dto.partId);
    let stock = await this.stockRepository.findOne({
      where: { branchId, partId: dto.partId },
    });
    if (!stock) {
      stock = this.stockRepository.create({
        branchId,
        partId: dto.partId,
        quantityOnHand: dto.quantityOnHand,
        reorderLevel: dto.reorderLevel,
      });
    } else {
      stock.quantityOnHand = dto.quantityOnHand;
      stock.reorderLevel = dto.reorderLevel;
    }
    const saved = await this.stockRepository.save(stock);
    await this.auditGovernanceService.recordEvent({
      eventType: 'stock_upserted',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `inventory-parts/stock/${saved.id}`,
      details: JSON.stringify({
        branchId: saved.branchId,
        partId: saved.partId,
        quantityOnHand: saved.quantityOnHand,
        reorderLevel: saved.reorderLevel,
      }),
    });
    return this.findStockRow(saved.id);
  }

  async getStock(auth: AuthContext, branchId?: number) {
    const effectiveBranch = resolveQueryBranchId(auth, branchId, 'master');
    const where = effectiveBranch != null ? { branchId: effectiveBranch } : {};
    return this.stockRepository.find({
      where,
      relations: ['branch', 'part'],
      order: { quantityOnHand: 'ASC', id: 'ASC' },
      take: 500,
    });
  }

  async getLowStockAlerts(auth: AuthContext, branchId?: number) {
    const fallbackThreshold = parseInt(
      this.configService.get<string>('LOW_STOCK_DEFAULT_THRESHOLD') ?? '5',
      10,
    );
    const rows = await this.getStock(auth, branchId);
    return rows
      .filter(
        (row) =>
          row.quantityOnHand <= Math.max(row.reorderLevel, fallbackThreshold),
      )
      .map((row) => ({
        stockId: row.id,
        branchId: row.branchId,
        branchCode: row.branch.code,
        partId: row.partId,
        partNumber: row.part.partNumber,
        partName: row.part.name,
        quantityOnHand: row.quantityOnHand,
        reorderLevel: row.reorderLevel,
      }));
  }

  async sendLowStockDigestEmail(
    auth: AuthContext,
    branchId?: number,
  ): Promise<{ sent: boolean }> {
    const to = this.configService
      .get<string>('ARMS_LOW_STOCK_NOTIFY_EMAIL')
      ?.trim();
    if (!to) {
      throw new BadRequestException(
        'Set ARMS_LOW_STOCK_NOTIFY_EMAIL in .env to receive the digest.',
      );
    }
    const alerts = await this.getLowStockAlerts(auth, branchId);
    const lines =
      alerts.length > 0
        ? alerts.map(
            (a) =>
              `${a.partNumber} (${a.partName}) @ ${a.branchCode}: on hand ${a.quantityOnHand}, reorder ${a.reorderLevel}`,
          )
        : ['(no SKUs currently match the low-stock criteria)'];
    const label =
      branchId != null
        ? `branch ${branchId}`
        : isOrgWideReader(auth.role, 'master')
          ? 'all accessible branches'
          : `branch ${homeBranchId(auth)}`;
    await this.mailService.sendLowStockDigest(to, lines, label);
    return { sent: true };
  }

  async createTransferRequest(
    dto: CreateTransferRequestDto,
    auth: AuthContext,
  ): Promise<PartTransferRequestEntity> {
    if (dto.sourceBranchId === dto.destinationBranchId) {
      throw new BadRequestException(
        'Source and destination branch cannot be the same.',
      );
    }
    assertTransferBranchesInvolved(
      auth,
      dto.sourceBranchId,
      dto.destinationBranchId,
    );
    await this.assertPartExists(dto.partId);
    await this.branchesService.ensureBranchExists(dto.sourceBranchId);
    await this.branchesService.ensureBranchExists(dto.destinationBranchId);
    const sourceStock = await this.getOrCreateStock(
      dto.sourceBranchId,
      dto.partId,
    );
    if (sourceStock.quantityOnHand < dto.quantity) {
      throw new BadRequestException(
        'Source branch does not have enough stock for transfer.',
      );
    }

    const created = await this.transferRepository.save(
      this.transferRepository.create({
        partId: dto.partId,
        sourceBranchId: dto.sourceBranchId,
        destinationBranchId: dto.destinationBranchId,
        quantity: dto.quantity,
        status: 'requested',
        requestedBy: auth.userId,
        approvedBy: null,
        receivedBy: null,
        notes: dto.notes?.trim() ?? null,
      }),
    );
    await this.auditGovernanceService.recordEvent({
      eventType: 'part_transfer_requested',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `inventory-parts/transfers/${created.id}`,
      details: JSON.stringify({
        partId: dto.partId,
        sourceBranchId: dto.sourceBranchId,
        destinationBranchId: dto.destinationBranchId,
        quantity: dto.quantity,
      }),
    });
    return this.findTransferById(created.id);
  }

  async transitionTransfer(
    id: number,
    dto: TransitionTransferDto,
    auth: AuthContext,
  ): Promise<PartTransferRequestEntity> {
    const transfer = await this.findTransferById(id);
    assertTransferBranchesInvolved(
      auth,
      transfer.sourceBranchId,
      transfer.destinationBranchId,
    );
    const fromStatus = transfer.status;
    const allowed = ALLOWED_TRANSFER_TRANSITIONS[fromStatus];
    if (!allowed.includes(dto.toStatus)) {
      throw new BadRequestException(
        `Invalid transfer transition from ${fromStatus} to ${dto.toStatus}.`,
      );
    }

    transfer.notes = dto.notes?.trim() ?? transfer.notes;
    if (dto.toStatus === 'approved') {
      transfer.approvedBy = auth.userId;
    }
    if (dto.toStatus === 'completed') {
      if (transfer.approvedBy == null) {
        throw new BadRequestException(
          'Transfer must be approved before completion.',
        );
      }
      const sourceStock = await this.getOrCreateStock(
        transfer.sourceBranchId,
        transfer.partId,
      );
      if (sourceStock.quantityOnHand < transfer.quantity) {
        throw new BadRequestException(
          'Insufficient source stock to complete transfer.',
        );
      }
      const destStock = await this.getOrCreateStock(
        transfer.destinationBranchId,
        transfer.partId,
      );
      sourceStock.quantityOnHand -= transfer.quantity;
      destStock.quantityOnHand += transfer.quantity;
      await this.stockRepository.save(sourceStock);
      await this.stockRepository.save(destStock);
      transfer.receivedBy = auth.userId;
    }
    transfer.status = dto.toStatus;
    const saved = await this.transferRepository.save(transfer);
    await this.auditGovernanceService.recordEvent({
      eventType: 'part_transfer_status_changed',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `inventory-parts/transfers/${saved.id}`,
      details: JSON.stringify({ toStatus: saved.status, notes: saved.notes }),
    });
    return this.findTransferById(saved.id);
  }

  async listTransferRequests(
    auth: AuthContext,
    status?: PartTransferStatus,
  ): Promise<PartTransferRequestEntity[]> {
    const qb = this.transferRepository
      .createQueryBuilder('t')
      .leftJoinAndSelect('t.part', 'part')
      .leftJoinAndSelect('t.sourceBranch', 'sourceBranch')
      .leftJoinAndSelect('t.destinationBranch', 'destinationBranch')
      .orderBy('t.id', 'DESC')
      .take(200);
    if (status) {
      qb.andWhere('t.status = :status', { status });
    }
    if (!isOrgWideReader(auth.role, 'master')) {
      const home = homeBranchId(auth);
      qb.andWhere(
        '(t.sourceBranchId = :home OR t.destinationBranchId = :home)',
        { home },
      );
    }
    return qb.getMany();
  }

  async consumeStockAtBranch(
    partId: number,
    branchId: number,
    quantity: number,
    auth: AuthContext,
  ): Promise<BranchPartStockEntity> {
    if (!(quantity > 0)) {
      throw new BadRequestException('quantity must be positive');
    }
    await this.assertPartExists(partId);
    const effectiveBranch =
      resolveQueryBranchId(auth, branchId, 'master') ?? homeBranchId(auth);
    await this.branchesService.ensureBranchExists(effectiveBranch);
    const stock = await this.stockRepository.findOne({
      where: { partId, branchId: effectiveBranch },
    });
    if (!stock) {
      throw new BadRequestException(
        'No stock row at this branch for the part; add stock first.',
      );
    }
    const onHand = Number(stock.quantityOnHand);
    if (onHand < quantity) {
      throw new BadRequestException('Insufficient quantity on hand.');
    }
    stock.quantityOnHand = onHand - quantity;
    const saved = await this.stockRepository.save(stock);
    await this.auditGovernanceService.recordEvent({
      eventType: 'part_stock_consumed',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `inventory-parts/stock/${saved.id}`,
      details: JSON.stringify({
        partId,
        branchId: effectiveBranch,
        quantityConsumed: quantity,
      }),
    });
    return this.findStockRow(saved.id);
  }

  private async assertPartExists(partId: number): Promise<PartEntity> {
    const row = await this.partRepository.findOne({ where: { id: partId } });
    if (!row) {
      throw new NotFoundException(`Part ${partId} not found.`);
    }
    return row;
  }

  private async getOrCreateStock(
    branchId: number,
    partId: number,
  ): Promise<BranchPartStockEntity> {
    let row = await this.stockRepository.findOne({
      where: { branchId, partId },
    });
    if (!row) {
      row = await this.stockRepository.save(
        this.stockRepository.create({
          branchId,
          partId,
          quantityOnHand: 0,
          reorderLevel: 5,
        }),
      );
    }
    return row;
  }

  private async findStockRow(id: number): Promise<BranchPartStockEntity> {
    const row = await this.stockRepository.findOne({
      where: { id },
      relations: ['branch', 'part'],
    });
    if (!row) {
      throw new NotFoundException(`Stock row ${id} not found.`);
    }
    return row;
  }

  private async findTransferById(
    id: number,
  ): Promise<PartTransferRequestEntity> {
    const row = await this.transferRepository.findOne({
      where: { id },
      relations: ['part', 'sourceBranch', 'destinationBranch'],
    });
    if (!row) {
      throw new NotFoundException(`Transfer request ${id} not found.`);
    }
    return row;
  }
}
