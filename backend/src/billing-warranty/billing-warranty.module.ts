import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditGovernanceModule } from '../audit-governance/audit-governance.module';
import { JobCardsModule } from '../job-cards/job-cards.module';
import { JobPartIssueEntity } from '../job-cards/entities/job-part-issue.entity';
import { BillingWarrantyController } from './billing-warranty.controller';
import { BillingWarrantyService } from './billing-warranty.service';
import { InvoiceEntity } from './entities/invoice.entity';
import { InvoiceLineItemEntity } from './entities/invoice-line-item.entity';
import { WarrantyClaimEntity } from './entities/warranty-claim.entity';
import { WarrantyPackageEntity } from './entities/warranty-package.entity';
@Module({
  imports: [
    TypeOrmModule.forFeature([
      InvoiceEntity,
      InvoiceLineItemEntity,
      WarrantyPackageEntity,
      WarrantyClaimEntity,
      JobPartIssueEntity,
    ]),
    JobCardsModule,
    AuditGovernanceModule,
  ],
  controllers: [BillingWarrantyController],
  providers: [BillingWarrantyService],
})
export class BillingWarrantyModule {}
