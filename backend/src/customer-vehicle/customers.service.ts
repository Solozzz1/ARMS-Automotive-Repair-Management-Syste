import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Like, Repository } from 'typeorm';
import { AuditGovernanceService } from '../audit-governance/audit-governance.service';
import {
  canReassignMasterBranch,
  customerHasTouchpointAtBranch,
  homeBranchId,
  isOrgWideReader,
  resolveQueryBranchId,
} from '../auth-access/branch-scope.policy';
import { AuthContext } from '../auth-access/auth-types';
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

  async assertCustomerExists(customerId: number): Promise<CustomerEntity> {
    const c = await this.customerRepository.findOne({
      where: { id: customerId },
    });
    if (!c) {
      throw new NotFoundException(`Customer ${customerId} not found`);
    }
    return c;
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
