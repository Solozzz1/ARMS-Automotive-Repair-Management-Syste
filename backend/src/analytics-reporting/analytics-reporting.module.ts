import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditEventEntity } from '../audit-governance/audit-event.entity';
import { InvoiceEntity } from '../billing-warranty/entities/invoice.entity';
import { WarrantyClaimEntity } from '../billing-warranty/entities/warranty-claim.entity';
import { WarrantyPackageEntity } from '../billing-warranty/entities/warranty-package.entity';
import { BranchEntity } from '../customer-vehicle/entities/branch.entity';
import { BranchPartStockEntity } from '../inventory-parts/entities/branch-part-stock.entity';
import { JobCardEntity } from '../job-cards/entities/job-card.entity';
import { JobPartIssueEntity } from '../job-cards/entities/job-part-issue.entity';
import { AnalyticsReportingController } from './analytics-reporting.controller';
import { AnalyticsReportingService } from './analytics-reporting.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      JobCardEntity,
      JobPartIssueEntity,
      InvoiceEntity,
      BranchPartStockEntity,
      WarrantyPackageEntity,
      WarrantyClaimEntity,
      AuditEventEntity,
      BranchEntity,
    ]),
  ],
  controllers: [AnalyticsReportingController],
  providers: [AnalyticsReportingService],
})
export class AnalyticsReportingModule {}
