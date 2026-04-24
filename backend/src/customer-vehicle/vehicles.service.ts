import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Like, Repository } from 'typeorm';
import { AuditGovernanceService } from '../audit-governance/audit-governance.service';
import {
  assertBranchAllowed,
  canReassignMasterBranch,
  homeBranchId,
  isOrgWideReader,
  resolveQueryBranchId,
} from '../auth-access/branch-scope.policy';
import { AuthContext } from '../auth-access/auth-types';
import { BranchesService } from './branches.service';
import { CustomersService } from './customers.service';
import { CreateVehicleDto } from './dto/create-vehicle.dto';
import { UpdateVehicleDto } from './dto/update-vehicle.dto';
import { VehicleEntity } from './entities/vehicle.entity';

@Injectable()
export class VehiclesService {
  constructor(
    @InjectRepository(VehicleEntity)
    private readonly vehicleRepository: Repository<VehicleEntity>,
    private readonly branchesService: BranchesService,
    private readonly customersService: CustomersService,
    private readonly auditGovernanceService: AuditGovernanceService,
  ) {}

  private normalizePlate(plate: string): string {
    return plate.trim().toUpperCase();
  }

  async create(
    dto: CreateVehicleDto,
    auth: AuthContext,
  ): Promise<VehicleEntity> {
    const customer = await this.customersService.assertCustomerExists(
      dto.customerId,
    );
    const branchId = isOrgWideReader(auth.role, 'master')
      ? dto.branchId
      : homeBranchId(auth);

    if (!isOrgWideReader(auth.role, 'master')) {
      if (customer.branchId !== branchId) {
        throw new ForbiddenException(
          'Customer is not registered at your branch.',
        );
      }
    } else if (customer.branchId !== branchId) {
      throw new ForbiddenException(
        'Vehicle branch must match the customer home branch.',
      );
    }

    await this.branchesService.ensureBranchExists(branchId);
    const plate = this.normalizePlate(dto.registrationPlate);
    const duplicate = await this.vehicleRepository.findOne({
      where: { branchId, registrationPlate: plate },
    });
    if (duplicate) {
      throw new ConflictException(
        `Registration plate ${plate} is already registered at branch ${branchId}.`,
      );
    }
    const row = this.vehicleRepository.create({
      customerId: dto.customerId,
      branchId,
      registrationPlate: plate,
      vin: dto.vin?.trim().toUpperCase() ?? null,
      make: dto.make.trim(),
      model: dto.model.trim(),
      year: dto.year ?? null,
    });
    const saved = await this.vehicleRepository.save(row);
    await this.auditGovernanceService.recordEvent({
      eventType: 'vehicle_created',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `vehicles/${saved.id}`,
      details: JSON.stringify({
        customerId: saved.customerId,
        branchId: saved.branchId,
      }),
    });
    return this.findOne(saved.id, auth);
  }

  async update(
    id: number,
    dto: UpdateVehicleDto,
    auth: AuthContext,
  ): Promise<VehicleEntity> {
    const existing = await this.vehicleRepository.findOne({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Vehicle ${id} not found`);
    }
    assertBranchAllowed(auth, existing.branchId, 'master');

    if (dto.customerId != null) {
      await this.customersService.assertCustomerExists(dto.customerId);
    }
    if (dto.branchId != null) {
      if (
        dto.branchId !== existing.branchId &&
        !canReassignMasterBranch(auth.role)
      ) {
        throw new ForbiddenException(
          'Changing a vehicle branch requires an administrator.',
        );
      }
      await this.branchesService.ensureBranchExists(dto.branchId);
    }
    const nextBranchId = dto.branchId ?? existing.branchId;
    if (dto.registrationPlate != null) {
      const plate = this.normalizePlate(dto.registrationPlate);
      const duplicate = await this.vehicleRepository.findOne({
        where: { branchId: nextBranchId, registrationPlate: plate },
      });
      if (duplicate && duplicate.id !== id) {
        throw new ConflictException(
          `Registration plate ${plate} is already registered at branch ${nextBranchId}.`,
        );
      }
      existing.registrationPlate = plate;
    }
    if (dto.customerId != null) existing.customerId = dto.customerId;
    if (dto.branchId != null) existing.branchId = dto.branchId;
    if (dto.make != null) existing.make = dto.make.trim();
    if (dto.model != null) existing.model = dto.model.trim();
    if (dto.year !== undefined) existing.year = dto.year ?? null;
    if (dto.vin !== undefined)
      existing.vin = dto.vin?.trim().toUpperCase() ?? null;
    const saved = await this.vehicleRepository.save(existing);
    await this.auditGovernanceService.recordEvent({
      eventType: 'vehicle_updated',
      actorRole: auth.role,
      actorId: auth.userId,
      resource: `vehicles/${id}`,
      details: JSON.stringify({ fields: Object.keys(dto) }),
    });
    return this.findOne(saved.id, auth);
  }

  async findOne(id: number, auth: AuthContext): Promise<VehicleEntity> {
    const vehicle = await this.vehicleRepository.findOne({
      where: { id },
      relations: ['branch', 'customer', 'customer.branch'],
    });
    if (!vehicle) {
      throw new NotFoundException(`Vehicle ${id} not found`);
    }
    assertBranchAllowed(auth, vehicle.branchId, 'master');
    return vehicle;
  }

  async search(term: string, auth: AuthContext): Promise<VehicleEntity[]> {
    const q = term.trim();
    if (q.length === 0) {
      return [];
    }
    const like = `%${q.replace(/%/g, '')}%`;
    const plateExact = this.normalizePlate(q);
    const branchFilter = resolveQueryBranchId(auth, undefined, 'master');

    const mergeSearch = async (
      finder: () => Promise<VehicleEntity[]>,
    ): Promise<VehicleEntity[]> => {
      const rows = await finder();
      if (branchFilter == null) {
        return rows;
      }
      return rows.filter((v) => v.branchId === branchFilter);
    };

    const byPlateOrVin = await mergeSearch(() =>
      this.vehicleRepository.find({
        where: [{ registrationPlate: Like(like) }, { vin: Like(like) }],
        relations: ['branch', 'customer'],
        order: { registrationPlate: 'ASC' },
        take: 50,
      }),
    );
    const byExactPlate = await mergeSearch(() =>
      this.vehicleRepository.find({
        where: { registrationPlate: plateExact },
        relations: ['branch', 'customer'],
      }),
    );
    const merged = new Map<number, VehicleEntity>();
    for (const v of [...byExactPlate, ...byPlateOrVin]) {
      merged.set(v.id, v);
    }
    return [...merged.values()].sort((a, b) =>
      a.registrationPlate.localeCompare(b.registrationPlate),
    );
  }
}
