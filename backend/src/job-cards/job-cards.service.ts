import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Like, Repository } from 'typeorm';
import { AuditGovernanceService } from '../audit-governance/audit-governance.service';
import { AuthContext } from '../auth-access/auth-types';
import { BranchesService } from '../customer-vehicle/branches.service';
import { CustomersService } from '../customer-vehicle/customers.service';
import { VehiclesService } from '../customer-vehicle/vehicles.service';
import { AddJobCardNoteDto } from './dto/add-job-card-note.dto';
import { AssignJobCardDto } from './dto/assign-job-card.dto';
import { CreateJobCardDto } from './dto/create-job-card.dto';
import { TransitionJobCardDto } from './dto/transition-job-card.dto';
import { JobCardEntity } from './entities/job-card.entity';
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
    private readonly customersService: CustomersService,
    private readonly vehiclesService: VehiclesService,
    private readonly branchesService: BranchesService,
    private readonly auditGovernanceService: AuditGovernanceService,
  ) {}

  async create(
    dto: CreateJobCardDto,
    auth: AuthContext,
  ): Promise<JobCardEntity> {
    const customer = await this.customersService.assertCustomerExists(
      dto.customerId,
    );
    const vehicle = await this.vehiclesService.findOne(dto.vehicleId);
    await this.branchesService.ensureBranchExists(dto.branchId);
    if (vehicle.customerId !== dto.customerId) {
      throw new BadRequestException(
        'Vehicle does not belong to the selected customer.',
      );
    }
    if (
      customer.branchId !== dto.branchId ||
      vehicle.branchId !== dto.branchId
    ) {
      throw new BadRequestException(
        'Customer and vehicle must match the selected branch.',
      );
    }

    let jobCard = this.jobCardRepository.create({
      cardNumber: null,
      customerId: dto.customerId,
      vehicleId: dto.vehicleId,
      branchId: dto.branchId,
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

    return this.findOne(jobCard.id);
  }

  async assign(
    id: number,
    dto: AssignJobCardDto,
    auth: AuthContext,
  ): Promise<JobCardEntity> {
    const jobCard = await this.findByIdOrFail(id);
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
    return this.findOne(jobCard.id);
  }

  async transition(
    id: number,
    dto: TransitionJobCardDto,
    auth: AuthContext,
  ): Promise<JobCardEntity> {
    const jobCard = await this.findByIdOrFail(id);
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
    return this.findOne(jobCard.id);
  }

  async addNote(
    id: number,
    dto: AddJobCardNoteDto,
    auth: AuthContext,
  ): Promise<JobCardEntity> {
    const jobCard = await this.findByIdOrFail(id);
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
    return this.findOne(jobCard.id);
  }

  async findOne(id: number): Promise<JobCardEntity> {
    const row = await this.jobCardRepository.findOne({
      where: { id },
      relations: ['customer', 'vehicle', 'branch', 'statusEvents'],
    });
    if (!row) {
      throw new NotFoundException(`Job card ${id} not found`);
    }
    row.statusEvents = [...(row.statusEvents ?? [])].sort(
      (a, b) => +new Date(a.createdAt) - +new Date(b.createdAt),
    );
    return row;
  }

  async findByCustomer(customerId: number): Promise<JobCardEntity[]> {
    return this.jobCardRepository.find({
      where: { customerId },
      relations: ['vehicle', 'branch'],
      order: { id: 'DESC' },
      take: 100,
    });
  }

  async findByVehicle(vehicleId: number): Promise<JobCardEntity[]> {
    return this.jobCardRepository.find({
      where: { vehicleId },
      relations: ['customer', 'branch'],
      order: { id: 'DESC' },
      take: 100,
    });
  }

  async search(term: string): Promise<JobCardEntity[]> {
    const q = term.trim();
    if (!q) {
      return [];
    }
    const like = `%${q.replace(/%/g, '')}%`;
    return this.jobCardRepository.find({
      where: [{ cardNumber: Like(like) }, { complaint: Like(like) }],
      relations: ['customer', 'vehicle', 'branch'],
      order: { id: 'DESC' },
      take: 100,
    });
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
}
