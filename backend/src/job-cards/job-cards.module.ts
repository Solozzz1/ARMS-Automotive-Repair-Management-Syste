import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditGovernanceModule } from '../audit-governance/audit-governance.module';
import { CustomerVehicleModule } from '../customer-vehicle/customer-vehicle.module';
import { InventoryPartsModule } from '../inventory-parts/inventory-parts.module';
import { PartEntity } from '../inventory-parts/entities/part.entity';
import { JobCardEntity } from './entities/job-card.entity';
import { JobCardStatusEventEntity } from './entities/job-card-status-event.entity';
import { JobPartIssueEntity } from './entities/job-part-issue.entity';
import { JobCardsController } from './job-cards.controller';
import { JobCardsService } from './job-cards.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      JobCardEntity,
      JobCardStatusEventEntity,
      JobPartIssueEntity,
      PartEntity,
    ]),
    CustomerVehicleModule,
    InventoryPartsModule,
    AuditGovernanceModule,
  ],
  controllers: [JobCardsController],
  providers: [JobCardsService],
  exports: [JobCardsService, TypeOrmModule],
})
export class JobCardsModule {}
