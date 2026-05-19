import { Logger, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { RoadmapModule } from './roadmap/roadmap.module';
import { AuditGovernanceModule } from './audit-governance/audit-governance.module';
import { AuthAccessModule } from './auth-access/auth-access.module';
import { CustomerVehicleModule } from './customer-vehicle/customer-vehicle.module';
import { JobCardsModule } from './job-cards/job-cards.module';
import { WorkshopOpsModule } from './workshop-ops/workshop-ops.module';
import { InventoryPartsModule } from './inventory-parts/inventory-parts.module';
import { BillingWarrantyModule } from './billing-warranty/billing-warranty.module';
import { AnalyticsReportingModule } from './analytics-reporting/analytics-reporting.module';
import { ComplianceHardeningModule } from './compliance-hardening/compliance-hardening.module';
import {
  resolveBackendPackageRoot,
  resolveSqlitePathForBackend,
} from './database/resolve-sqlite-path';
import { parseBooleanFlag } from './logging/logging.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        join(__dirname, '..', '.env'),
        join(__dirname, '..', '..', '.env'),
      ],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const env = config.get<string>('NODE_ENV', 'development').toLowerCase();
        const backendRoot = resolveBackendPackageRoot(__dirname);
        const location = resolveSqlitePathForBackend(
          config.get<string>('SQLITE_PATH'),
          env,
          backendRoot,
        );
        new Logger('TypeOrmConfig').log(`SQLite database file: ${location}`);
        const enableQueryLogging = parseBooleanFlag(
          config.get<string>('DB_LOGGING_ENABLED'),
          false,
        );
        return {
          type: 'sqljs' as const,
          location,
          autoSave: true,
          autoLoadEntities: true,
          synchronize: false,
          logging: enableQueryLogging,
        };
      },
    }),
    RoadmapModule,
    AuditGovernanceModule,
    AuthAccessModule,
    CustomerVehicleModule,
    JobCardsModule,
    WorkshopOpsModule,
    InventoryPartsModule,
    BillingWarrantyModule,
    AnalyticsReportingModule,
    ComplianceHardeningModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
