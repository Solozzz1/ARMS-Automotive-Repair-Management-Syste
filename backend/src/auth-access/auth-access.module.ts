import { Module } from '@nestjs/common';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { AuditGovernanceModule } from '../audit-governance/audit-governance.module';
import { AuthAccessController } from './auth-access.controller';
import { AuthAccessGuard } from './auth-access.guard';
import { AuthAccessService } from './auth-access.service';
import { RolesGuard } from './roles.guard';

@Module({
  imports: [AuditGovernanceModule],
  controllers: [AuthAccessController],
  providers: [
    AuthAccessService,
    Reflector,
    {
      provide: APP_GUARD,
      useClass: AuthAccessGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
  ],
})
export class AuthAccessModule {}
