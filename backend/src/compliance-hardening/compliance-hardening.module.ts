import { Module } from '@nestjs/common';
import { AuditGovernanceModule } from '../audit-governance/audit-governance.module';
import { ComplianceHardeningController } from './compliance-hardening.controller';
import { ComplianceHardeningService } from './compliance-hardening.service';

@Module({
  imports: [AuditGovernanceModule],
  controllers: [ComplianceHardeningController],
  providers: [ComplianceHardeningService],
})
export class ComplianceHardeningModule {}
