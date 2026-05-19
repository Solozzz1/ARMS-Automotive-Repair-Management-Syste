import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditGovernanceModule } from '../audit-governance/audit-governance.module';
import { BranchesController } from './branches.controller';
import { BranchesService } from './branches.service';
import { CustomersController } from './customers.controller';
import { CustomersService } from './customers.service';
import { BranchEntity } from './entities/branch.entity';
import { CustomerEntity } from './entities/customer.entity';
import { VehicleEntity } from './entities/vehicle.entity';
import { VehiclesController } from './vehicles.controller';
import { VehiclesService } from './vehicles.service';
import { JobCardEntity } from '../job-cards/entities/job-card.entity';
import { InvoiceEntity } from '../billing-warranty/entities/invoice.entity';
import { WarrantyPackageEntity } from '../billing-warranty/entities/warranty-package.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      BranchEntity,
      CustomerEntity,
      VehicleEntity,
      JobCardEntity,
      InvoiceEntity,
      WarrantyPackageEntity,
    ]),
    AuditGovernanceModule,
  ],
  controllers: [BranchesController, CustomersController, VehiclesController],
  providers: [BranchesService, CustomersService, VehiclesService],
  exports: [BranchesService, CustomersService, VehiclesService],
})
export class CustomerVehicleModule {}
