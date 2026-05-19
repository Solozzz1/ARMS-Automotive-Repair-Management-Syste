import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditEventEntity } from './audit-event.entity';
import { AuditGovernanceService } from './audit-governance.service';

@Module({
  imports: [TypeOrmModule.forFeature([AuditEventEntity])],
  providers: [AuditGovernanceService],
  exports: [AuditGovernanceService],
})
export class AuditGovernanceModule {}
