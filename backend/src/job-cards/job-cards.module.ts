import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditGovernanceModule } from '../audit-governance/audit-governance.module';
import { CustomerVehicleModule } from '../customer-vehicle/customer-vehicle.module';
import { JobCardEntity } from './entities/job-card.entity';
import { JobCardStatusEventEntity } from './entities/job-card-status-event.entity';
import { JobCardsController } from './job-cards.controller';
import { JobCardsService } from './job-cards.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([JobCardEntity, JobCardStatusEventEntity]),
    CustomerVehicleModule,
    AuditGovernanceModule,
  ],
  controllers: [JobCardsController],
  providers: [JobCardsService],
  exports: [JobCardsService, TypeOrmModule],
})
export class JobCardsModule {}

