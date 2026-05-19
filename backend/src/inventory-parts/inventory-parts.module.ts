import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditGovernanceModule } from '../audit-governance/audit-governance.module';
import { CustomerVehicleModule } from '../customer-vehicle/customer-vehicle.module';
import { BranchPartStockEntity } from './entities/branch-part-stock.entity';
import { PartEntity } from './entities/part.entity';
import { PartTransferRequestEntity } from './entities/part-transfer-request.entity';
import { MailService } from '../auth-access/mail.service';
import { InventoryPartsController } from './inventory-parts.controller';
import { InventoryPartsService } from './inventory-parts.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      PartEntity,
      BranchPartStockEntity,
      PartTransferRequestEntity,
    ]),
    CustomerVehicleModule,
    AuditGovernanceModule,
  ],
  controllers: [InventoryPartsController],
  providers: [InventoryPartsService, MailService],
  exports: [InventoryPartsService],
})
export class InventoryPartsModule {}
