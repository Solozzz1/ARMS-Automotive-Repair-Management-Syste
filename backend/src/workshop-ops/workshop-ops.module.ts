import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JobCardEntity } from '../job-cards/entities/job-card.entity';
import { WorkshopOpsController } from './workshop-ops.controller';
import { WorkshopOpsService } from './workshop-ops.service';

@Module({
  imports: [TypeOrmModule.forFeature([JobCardEntity])],
  controllers: [WorkshopOpsController],
  providers: [WorkshopOpsService],
})
export class WorkshopOpsModule {}

