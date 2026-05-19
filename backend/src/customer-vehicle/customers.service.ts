import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Like, Repository } from 'typeorm';
import { AuditGovernanceService } from '../audit-governance/audit-governance.service';
import {
  assertBranchAllowed,
  canReassignMasterBranch,
  customerHasTouchpointAtBranch,
  homeBranchId,
  isOrgWideReader,
  resolveQueryBranchId,
} from '../auth-access/branch-scope.policy';
import { AuthContext } from '../auth-access/auth-types';
import { InvoiceEntity } from '../billing-warranty/entities/invoice.entity';
import { WarrantyPackageEntity } from '../billing-warranty/entities/warranty-package.entity';
import { JobCardEntity } from '../job-cards/entities/job-card.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { BranchesService } from './branches.service';
import { CustomerEntity } from './entities/customer.entity';
import { VehicleEntity } from './entities/vehicle.entity';

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(CustomerEntity)
    private readonly customerRepository: Repository<CustomerEntity>,
    @InjectRepository(VehicleEntity)
    private readonly vehicleRepository: Repository<VehicleEntity>,
    @InjectRepository(JobCardEntity)
    private readonly jobCardRepository: Repository<JobCardEntity>,
    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepository: Repository<InvoiceEntity>,
    @InjectRepository(WarrantyPackageEntity)
    private readonly warrantyRepository: Repository<WarrantyPackageEntity>,
    private readonly branchesService: BranchesService,
    private readonly auditGovernanceService: AuditGovernanceService,
  ) {}

  async create(
    dto: CreateCustomerDto,
    auth: AuthContext,
  ): Promise<CustomerEntity> {
    const branchId = isOrgWideReader(auth.role, 'master')
      ? dto.branchId
      : homeBranchId(auth);
    await this.branchesService.ensureBranchExists(branchId);
    const row = this.customerRepository.create({
      branchId,
      fullName: dto.fullName.trim(),
      phone: dto.phone.trim(),
      email: dto.email?.trim() ?? null,
    });
    const saved = await this.customerRepository.save(row);
    await this.auditGovernanceService.recordEvent({
      eventType: 'customer_created',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `customers/${saved.id}`,
      details: JSON.stringify({ branchId: saved.branchId }),
    });
    return this.findOne(saved.id, auth);
  }

  async update(
    id: number,
    dto: UpdateCustomerDto,
    auth: AuthContext,
  ): Promise<CustomerEntity> {
    const existing = await this.customerRepository.findOne({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Customer ${id} not found`);
    }
    await this.assertCustomerMasterDataVisibleForEntity(existing, auth);

    if (dto.branchId != null && dto.branchId !== existing.branchId) {
      if (!canReassignMasterBranch(auth.role)) {
        throw new ForbiddenException(
          'Changing a customer branch requires an administrator.',
        );
      }
      await this.branchesService.ensureBranchExists(dto.branchId);
    }

    if (dto.fullName != null) existing.fullName = dto.fullName.trim();
    if (dto.phone != null) existing.phone = dto.phone.trim();
    if (dto.email !== undefined) existing.email = dto.email?.trim() ?? null;
    if (dto.branchId != null) existing.branchId = dto.branchId;
    const saved = await this.customerRepository.save(existing);
    await this.auditGovernanceService.recordEvent({
      eventType: 'customer_updated',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `customers/${id}`,
      details: JSON.stringify({ fields: Object.keys(dto) }),
    });
    return this.findOne(saved.id, auth);
  }

  async findOne(id: number, auth: AuthContext): Promise<CustomerEntity> {
    const customer = await this.customerRepository.findOne({
      where: { id },
      relations: ['branch'],
    });
    if (!customer) {
      throw new NotFoundException(`Customer ${id} not found`);
    }
    await this.assertCustomerMasterDataVisibleForEntity(customer, auth);
    return customer;
  }

  async findOneWithVehicles(
    id: number,
    auth: AuthContext,
  ): Promise<CustomerEntity> {
    const customer = await this.customerRepository.findOne({
      where: { id },
      relations: ['branch', 'vehicles', 'vehicles.branch'],
    });
    if (!customer) {
      throw new NotFoundException(`Customer ${id} not found`);
    }
    await this.assertCustomerMasterDataVisibleForEntity(customer, auth);
    return customer;
  }

  async search(term: string, auth: AuthContext): Promise<CustomerEntity[]> {
    const q = term.trim();
    if (q.length === 0) {
      return [];
    }
    const like = `%${q.replace(/%/g, '')}%`;
    const branchFilter = resolveQueryBranchId(auth, undefined, 'master');
    const baseWhere = [{ fullName: Like(like) }, { phone: Like(like) }];
    if (branchFilter != null) {
      return this.customerRepository.find({
        where: baseWhere.map((w) => ({ ...w, branchId: branchFilter })),
        relations: ['branch'],
        order: { fullName: 'ASC' },
        take: 50,
      });
    }
    return this.customerRepository.find({
      where: baseWhere,
      relations: ['branch'],
      order: { fullName: 'ASC' },
      take: 50,
    });
  }

  async getCrossBranchProfile(
    customerId: number,
    auth: AuthContext,
  ): Promise<{
    customer: CustomerEntity;
    vehicles: VehicleEntity[];
    registeredBranches: { id: number; code: string; name: string }[];
  }> {
    const customer = await this.customerRepository.findOne({
      where: { id: customerId },
      relations: ['branch'],
    });
    if (!customer) {
      throw new NotFoundException(`Customer ${customerId} not found`);
    }
    const vehicles = await this.vehicleRepository.find({
      where: { customerId },
      relations: ['branch'],
      order: { id: 'ASC' },
    });
    const jobBranchIds = await this.loadJobBranchIdsForCustomer(customerId);

    if (!isOrgWideReader(auth.role, 'master')) {
      const vehicleBranchIds = vehicles.map((v) => v.branchId);
      const home = homeBranchId(auth);
      if (
        !customerHasTouchpointAtBranch(
          customer.branchId,
          vehicleBranchIds,
          jobBranchIds,
          home,
        )
      ) {
        throw new ForbiddenException(
          'No service history for this customer at your branch.',
        );
      }
    }

    const branchMap = new Map<
      number,
      { id: number; code: string; name: string }
    >();
    branchMap.set(customer.branch.id, {
      id: customer.branch.id,
      code: customer.branch.code,
      name: customer.branch.name,
    });
    for (const v of vehicles) {
      branchMap.set(v.branch.id, {
        id: v.branch.id,
        code: v.branch.code,
        name: v.branch.name,
      });
    }
    return {
      customer,
      vehicles,
      registeredBranches: [...branchMap.values()].sort((a, b) =>
        a.code.localeCompare(b.code),
      ),
    };
  }

  async assertCustomerReadableWithTouchpoint(
    customerId: number,
    auth: AuthContext,
  ): Promise<CustomerEntity> {
    const customer = await this.customerRepository.findOne({
      where: { id: customerId },
      relations: ['branch'],
    });
    if (!customer) {
      throw new NotFoundException(`Customer ${customerId} not found`);
    }
    await this.assertCustomerMasterDataVisibleForEntity(customer, auth);
    return customer;
  }

  async getServiceHistoryForCustomer(customerId: number, auth: AuthContext) {
    await this.assertCustomerReadableWithTouchpoint(customerId, auth);
    return this.buildServiceHistory({
      customerId,
      vehicleId: undefined,
      auth,
    });
  }

  async getServiceHistoryForVehicle(vehicleId: number, auth: AuthContext) {
    const vehicle = await this.vehicleRepository.findOne({
      where: { id: vehicleId },
      relations: ['branch', 'customer', 'customer.branch'],
    });
    if (!vehicle) {
      throw new NotFoundException(`Vehicle ${vehicleId} not found`);
    }
    await this.assertCustomerReadableWithTouchpoint(vehicle.customerId, auth);
    return this.buildServiceHistory({
      customerId: vehicle.customerId,
      vehicleId,
      auth,
    });
  }

  async assertCustomerExists(customerId: number): Promise<CustomerEntity> {
    const c = await this.customerRepository.findOne({
      where: { id: customerId },
    });
    if (!c) {
      throw new NotFoundException(`Customer ${customerId} not found`);
    }
    return c;
  }

  private canViewBillingDetails(auth: AuthContext, branchId: number): boolean {
    try {
      assertBranchAllowed(auth, branchId, 'billing');
      return true;
    } catch {
      return false;
    }
  }

  private async buildServiceHistory(opts: {
    customerId: number;
    vehicleId?: number;
    auth: AuthContext;
  }) {
    const { customerId, vehicleId, auth } = opts;
    // Option A (Chapter 1): callers must pass assertCustomerReadableWithTouchpoint first.
    // Branch-scoped staff then see job cards from all branches for that customer; invoice
    // rows remain gated by billing branch policy (canViewBillingDetails).
    const qb = this.jobCardRepository
      .createQueryBuilder('jc')
      .leftJoinAndSelect('jc.branch', 'branch')
      .leftJoinAndSelect('jc.vehicle', 'vehicle')
      .leftJoinAndSelect('jc.statusEvents', 'ev')
      .where('jc.customerId = :cid', { cid: customerId })
      .orderBy('jc.id', 'DESC')
      .take(200);
    if (vehicleId != null) {
      qb.andWhere('jc.vehicleId = :vid', { vid: vehicleId });
    }
    const jobs = await qb.getMany();

    for (const j of jobs) {
      j.statusEvents = [...(j.statusEvents ?? [])].sort(
        (a, b) => +new Date(a.createdAt) - +new Date(b.createdAt),
      );
    }

    const jobIds = jobs.map((j) => j.id);
    const invoices =
      jobIds.length === 0
        ? []
        : await this.invoiceRepository.find({
            where: { jobCardId: In(jobIds) },
          });
    const invByJob = new Map(invoices.map((i) => [i.jobCardId, i]));

    const invoiceIds = invoices.map((i) => i.id);
    const warranties =
      invoiceIds.length === 0
        ? []
        : await this.warrantyRepository.find({
            where: { invoiceId: In(invoiceIds) },
          });
    const warByInvoice = new Map(warranties.map((w) => [w.invoiceId, w]));

    type InvoiceSummary =
      | { id: number; invoiceNumber: string; total: string }
      | { restricted: true };
    type WarrantySummary =
      | { id: number; packageReference: string }
      | { restricted: true };

    const timeline = jobs.map((job) => {
      const occurredAt = (job.completedAt ?? job.createdAt).toISOString();
      const inv = invByJob.get(job.id);
      let invoice: InvoiceSummary | null = null;
      let warranty: WarrantySummary | null = null;
      if (inv) {
        if (this.canViewBillingDetails(auth, inv.branchId)) {
          invoice = {
            id: inv.id,
            invoiceNumber: inv.invoiceNumber,
            total: inv.total,
          };
          const w = warByInvoice.get(inv.id);
          if (w) {
            warranty = { id: w.id, packageReference: w.packageReference };
          }
        } else {
          invoice = { restricted: true };
          if (warByInvoice.has(inv.id)) {
            warranty = { restricted: true };
          }
        }
      }

      return {
        kind: 'job_card' as const,
        occurredAt,
        jobCard: {
          id: job.id,
          cardNumber: job.cardNumber,
          status: job.status,
          branchCode: job.branch.code,
          vehiclePlate: job.vehicle.registrationPlate,
          complaint: job.complaint.slice(0, 500),
        },
        statusEvents: (job.statusEvents ?? []).map((ev) => ({
          at: ev.createdAt.toISOString(),
          fromStatus: ev.fromStatus,
          toStatus: ev.toStatus,
          comment: ev.comment,
        })),
        invoice,
        warranty,
      };
    });

    timeline.sort((a, b) => +new Date(b.occurredAt) - +new Date(a.occurredAt));

    return {
      scope: vehicleId != null ? ('vehicle' as const) : ('customer' as const),
      customerId,
      vehicleId: vehicleId ?? null,
      /** Always null: timeline includes all branches for this customer (touchpoint RBAC). */
      jobBranchFilterApplied: null,
      timeline,
    };
  }

  private async loadJobBranchIdsForCustomer(
    customerId: number,
  ): Promise<number[]> {
    const rows = await this.jobCardRepository.find({
      where: { customerId },
      select: ['branchId'],
    });
    return [...new Set(rows.map((r) => r.branchId))];
  }

  private async assertCustomerMasterDataVisibleForEntity(
    customer: CustomerEntity,
    auth: AuthContext,
  ): Promise<void> {
    if (isOrgWideReader(auth.role, 'master')) {
      return;
    }
    const vehicles = await this.vehicleRepository.find({
      where: { customerId: customer.id },
      select: ['branchId'],
    });
    const vehicleBranchIds = vehicles.map((v) => v.branchId);
    const jobBranchIds = await this.loadJobBranchIdsForCustomer(customer.id);
    const home = homeBranchId(auth);
    if (
      !customerHasTouchpointAtBranch(
        customer.branchId,
        vehicleBranchIds,
        jobBranchIds,
        home,
      )
    ) {
      throw new ForbiddenException(
        'You do not have access to this customer record.',
      );
    }
  }
}
