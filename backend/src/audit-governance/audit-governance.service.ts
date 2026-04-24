import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditEventEntity } from './audit-event.entity';

type RecordAuditEventInput = {
  eventType: string;
  actorRole: string;
  actorId: string;
  resource: string;
  details: string;
};

@Injectable()
export class AuditGovernanceService {
  private readonly logger = new Logger(AuditGovernanceService.name);

  constructor(
    @InjectRepository(AuditEventEntity)
    private readonly auditEventRepository: Repository<AuditEventEntity>,
  ) {}

  async findRecent(params: {
    limit: number;
    eventType?: string;
  }): Promise<AuditEventEntity[]> {
    const { limit, eventType } = params;
    const where = eventType ? { eventType } : {};
    return this.auditEventRepository.find({
      where,
      order: { id: 'DESC' },
      take: limit,
    });
  }

  async recordEvent(event: RecordAuditEventInput): Promise<void> {
    const row = this.auditEventRepository.create(event);
    await this.auditEventRepository.save(row);
    this.logger.debug(`audit_event:${event.eventType}:${event.resource}`);
  }
}
