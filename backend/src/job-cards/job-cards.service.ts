import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditGovernanceService } from '../audit-governance/audit-governance.service';
import {
  assertJobCardBranchAllowed,
  homeBranchId,
  isOrgWideReader,
  resolveQueryBranchId,
} from '../auth-access/branch-scope.policy';
import { AuthContext } from '../auth-access/auth-types';
import { BranchesService } from '../customer-vehicle/branches.service';
import { CustomersService } from '../customer-vehicle/customers.service';
import { VehiclesService } from '../customer-vehicle/vehicles.service';
import { InventoryPartsService } from '../inventory-parts/inventory-parts.service';
import { AddJobCardNoteDto } from './dto/add-job-card-note.dto';
import { AssignJobCardDto } from './dto/assign-job-card.dto';
import { CreateJobCardDto } from './dto/create-job-card.dto';
import { CreateJobPartIssueDto } from './dto/create-job-part-issue.dto';
import { TransitionJobCardDto } from './dto/transition-job-card.dto';
import { JobCardEntity } from './entities/job-card.entity';
import { JobPartIssueEntity } from './entities/job-part-issue.entity';
import { JobCardStatusEventEntity } from './entities/job-card-status-event.entity';
import { JobCardStatus } from './job-card.types';

const ALLOWED_TRANSITIONS: Record<JobCardStatus, JobCardStatus[]> = {
  open: ['assigned', 'cancelled'],
  assigned: ['in_progress', 'on_hold', 'cancelled'],
  in_progress: ['on_hold', 'qc_pending', 'cancelled'],
  on_hold: ['assigned', 'in_progress', 'cancelled'],
  qc_pending: ['completed', 'in_progress'],
  completed: [],
  cancelled: [],
};

@Injectable()
export class JobCardsService {
  constructor(
    @InjectRepository(JobCardEntity)
    private readonly jobCardRepository: Repository<JobCardEntity>,
    @InjectRepository(JobCardStatusEventEntity)
    private readonly statusEventRepository: Repository<JobCardStatusEventEntity>,
    @InjectRepository(JobPartIssueEntity)
    private readonly jobPartIssueRepository: Repository<JobPartIssueEntity>,
    private readonly customersService: CustomersService,
    private readonly vehiclesService: VehiclesService,
    private readonly branchesService: BranchesService,
    private readonly inventoryPartsService: InventoryPartsService,
    private readonly auditGovernanceService: AuditGovernanceService,
  ) {}

  async create(
    dto: CreateJobCardDto,
    auth: AuthContext,
  ): Promise<JobCardEntity> {
    const customer = await this.customersService.assertCustomerExists(
      dto.customerId,
    );
    const vehicle = await this.vehiclesService.findOne(dto.vehicleId, auth);
    const branchId = isOrgWideReader(auth.role, 'master')
      ? dto.branchId
      : homeBranchId(auth);
    await this.branchesService.ensureBranchExists(branchId);
    if (vehicle.customerId !== dto.customerId) {
      throw new BadRequestException(
        'Vehicle does not belong to the selected customer.',
      );
    }
    if (customer.branchId !== branchId || vehicle.branchId !== branchId) {
      throw new BadRequestException(
        'Customer and vehicle must match the selected branch.',
      );
    }

    let jobCard = this.jobCardRepository.create({
      cardNumber: null,
      customerId: dto.customerId,
      vehicleId: dto.vehicleId,
      branchId,
      status: 'open',
      priority: dto.priority ?? 'normal',
      complaint: dto.complaint.trim(),
      technicianId: null,
      bayNumber: null,
      notes: null,
      createdBy: auth.userId,
      assignedBy: null,
      closedBy: null,
      assignedAt: null,
      startedAt: null,
      completedAt: null,
    });
    jobCard = await this.jobCardRepository.save(jobCard);
    jobCard.cardNumber = `ARMS-JC-${String(jobCard.id).padStart(6, '0')}`;
    await this.jobCardRepository.save(jobCard);

    await this.statusEventRepository.save(
      this.statusEventRepository.create({
        jobCardId: jobCard.id,
        fromStatus: 'open',
        toStatus: 'open',
        actorId: auth.userId,
        actorRole: auth.role,
        comment: 'Job card created',
      }),
    );

    await this.auditGovernanceService.recordEvent({
      eventType: 'job_card_created',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `job-cards/${jobCard.id}`,
      details: JSON.stringify({
        cardNumber: jobCard.cardNumber,
        branchId: jobCard.branchId,
      }),
    });

    return this.findOne(jobCard.id, auth);
  }

  async assign(
    id: number,
    dto: AssignJobCardDto,
    auth: AuthContext,
  ): Promise<JobCardEntity> {
    const jobCard = await this.findByIdOrFailForWrite(id, auth);
    if (jobCard.status !== 'open' && jobCard.status !== 'on_hold') {
      throw new BadRequestException(
        `Job card can only be assigned from open/on_hold. Current: ${jobCard.status}`,
      );
    }
    const fromStatus = jobCard.status;
    jobCard.status = 'assigned';
    jobCard.technicianId = dto.technicianId.trim();
    jobCard.bayNumber = dto.bayNumber.trim().toUpperCase();
    jobCard.assignedBy = auth.userId;
    jobCard.assignedAt = new Date();
    await this.jobCardRepository.save(jobCard);
    await this.recordStatusEvent(
      jobCard.id,
      fromStatus,
      'assigned',
      auth,
      'Assigned technician and bay',
    );
    await this.auditGovernanceService.recordEvent({
      eventType: 'job_card_assigned',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `job-cards/${jobCard.id}`,
      details: JSON.stringify({
        technicianId: jobCard.technicianId,
        bayNumber: jobCard.bayNumber,
      }),
    });
    return this.findOne(jobCard.id, auth);
  }

  async transition(
    id: number,
    dto: TransitionJobCardDto,
    auth: AuthContext,
  ): Promise<JobCardEntity> {
    const jobCard = await this.findByIdOrFailForWrite(id, auth);
    const fromStatus = jobCard.status;
    const toStatus = dto.toStatus;
    const allowed = ALLOWED_TRANSITIONS[fromStatus];
    if (!allowed.includes(toStatus)) {
      throw new BadRequestException(
        `Invalid status transition from ${fromStatus} to ${toStatus}.`,
      );
    }

    if (toStatus === 'in_progress' && !jobCard.technicianId) {
      throw new BadRequestException('Cannot start work before assignment.');
    }

    jobCard.status = toStatus;
    if (toStatus === 'in_progress' && !jobCard.startedAt) {
      jobCard.startedAt = new Date();
    }
    if (toStatus === 'completed') {
      jobCard.completedAt = new Date();
      jobCard.closedBy = auth.userId;
      if (dto.billedLaborHours != null) {
        jobCard.billedLaborHours = String(dto.billedLaborHours);
      }
    }
    await this.jobCardRepository.save(jobCard);
    await this.recordStatusEvent(
      jobCard.id,
      fromStatus,
      toStatus,
      auth,
      dto.comment,
    );
    await this.auditGovernanceService.recordEvent({
      eventType: 'job_card_status_changed',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `job-cards/${jobCard.id}`,
      details: JSON.stringify({
        fromStatus,
        toStatus,
        comment: dto.comment ?? null,
      }),
    });
    return this.findOne(jobCard.id, auth);
  }

  async addNote(
    id: number,
    dto: AddJobCardNoteDto,
    auth: AuthContext,
  ): Promise<JobCardEntity> {
    const jobCard = await this.findByIdOrFailForWrite(id, auth);
    const next = dto.note.trim();
    jobCard.notes = jobCard.notes ? `${jobCard.notes}\n${next}` : next;
    await this.jobCardRepository.save(jobCard);
    await this.auditGovernanceService.recordEvent({
      eventType: 'job_card_note_added',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `job-cards/${jobCard.id}`,
      details: JSON.stringify({ noteLength: next.length }),
    });
    return this.findOne(jobCard.id, auth);
  }

  async findOne(id: number, auth: AuthContext): Promise<JobCardEntity> {
    const row = await this.jobCardRepository.findOne({
      where: { id },
      relations: ['customer', 'vehicle', 'branch', 'statusEvents'],
    });
    if (!row) {
      throw new NotFoundException(`Job card ${id} not found`);
    }
    assertJobCardBranchAllowed(auth, row.branchId);
    row.statusEvents = [...(row.statusEvents ?? [])].sort(
      (a, b) => +new Date(a.createdAt) - +new Date(b.createdAt),
    );
    return row;
  }

  async findByCustomer(
    customerId: number,
    auth: AuthContext,
  ): Promise<JobCardEntity[]> {
    const branchFilter = resolveQueryBranchId(auth, undefined, 'master');
    const where: Record<string, unknown> = { customerId };
    if (branchFilter != null) {
      where.branchId = branchFilter;
    }
    return this.jobCardRepository.find({
      where: where as { customerId: number; branchId?: number },
      relations: ['vehicle', 'branch'],
      order: { id: 'DESC' },
      take: 100,
    });
  }

  async findByVehicle(
    vehicleId: number,
    auth: AuthContext,
  ): Promise<JobCardEntity[]> {
    const branchFilter = resolveQueryBranchId(auth, undefined, 'master');
    const where: Record<string, unknown> = { vehicleId };
    if (branchFilter != null) {
      where.branchId = branchFilter;
    }
    return this.jobCardRepository.find({
      where: where as { vehicleId: number; branchId?: number },
      relations: ['customer', 'branch'],
      order: { id: 'DESC' },
      take: 100,
    });
  }

  async search(term: string, auth: AuthContext): Promise<JobCardEntity[]> {
    const q = term.trim();
    if (!q) {
      return [];
    }
    const like = `%${q.replace(/%/g, '')}%`;
    const branchFilter = resolveQueryBranchId(auth, undefined, 'master');
    const qb = this.jobCardRepository
      .createQueryBuilder('jc')
      .leftJoinAndSelect('jc.customer', 'customer')
      .leftJoinAndSelect('jc.vehicle', 'vehicle')
      .leftJoinAndSelect('jc.branch', 'branch')
      .where('(jc.cardNumber LIKE :like OR jc.complaint LIKE :like)', {
        like,
      })
      .orderBy('jc.id', 'DESC')
      .take(100);
    if (branchFilter != null) {
      qb.andWhere('jc.branchId = :branchId', { branchId: branchFilter });
    }
    return qb.getMany();
  }

  async listJobPartIssues(
    jobCardId: number,
    auth: AuthContext,
  ): Promise<JobPartIssueEntity[]> {
    await this.findOne(jobCardId, auth);
    return this.jobPartIssueRepository.find({
      where: { jobCardId },
      relations: ['part'],
      order: { id: 'DESC' },
      take: 200,
    });
  }

  async createJobPartIssue(
    jobCardId: number,
    dto: CreateJobPartIssueDto,
    auth: AuthContext,
  ): Promise<JobPartIssueEntity> {
    const job = await this.findByIdOrFailForWrite(jobCardId, auth);
    const allowed: JobCardStatus[] = [
      'assigned',
      'in_progress',
      'qc_pending',
      'on_hold',
    ];
    if (!allowed.includes(job.status)) {
      throw new BadRequestException(
        'Parts may only be issued while the job is assigned, in progress, on hold, or awaiting QC.',
      );
    }
    await this.inventoryPartsService.consumeStockAtBranch(
      dto.partId,
      job.branchId,
      dto.quantity,
      auth,
    );
    const row = this.jobPartIssueRepository.create({
      jobCardId: job.id,
      partId: dto.partId,
      branchId: job.branchId,
      quantity: String(dto.quantity),
      issuedBy: auth.userId,
    });
    const saved = await this.jobPartIssueRepository.save(row);
    await this.auditGovernanceService.recordEvent({
      eventType: 'job_part_issue_created',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `job-cards/${job.id}/part-issues/${saved.id}`,
      details: JSON.stringify({
        partId: dto.partId,
        quantity: dto.quantity,
        branchId: job.branchId,
      }),
    });
    return saved;
  }

  private async recordStatusEvent(
    jobCardId: number,
    fromStatus: JobCardStatus,
    toStatus: JobCardStatus,
    auth: AuthContext,
    comment?: string,
  ) {
    await this.statusEventRepository.save(
      this.statusEventRepository.create({
        jobCardId,
        fromStatus,
        toStatus,
        actorId: auth.userId,
        actorRole: auth.role,
        comment: comment?.trim() || null,
      }),
    );
  }

  private async findByIdOrFail(id: number): Promise<JobCardEntity> {
    const row = await this.jobCardRepository.findOne({ where: { id } });
    if (!row) {
      throw new NotFoundException(`Job card ${id} not found`);
    }
    return row;
  }

  private async findByIdOrFailForWrite(
    id: number,
    auth: AuthContext,
  ): Promise<JobCardEntity> {
    const row = await this.findByIdOrFail(id);
    assertJobCardBranchAllowed(auth, row.branchId);
    return row;
  }
}
