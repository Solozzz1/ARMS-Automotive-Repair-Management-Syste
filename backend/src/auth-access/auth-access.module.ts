import { Module } from '@nestjs/common';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditGovernanceModule } from '../audit-governance/audit-governance.module';
import { BranchEntity } from '../customer-vehicle/entities/branch.entity';
import { ArmsUsersAdminController } from './arms-users-admin.controller';
import { AuthController } from './auth.controller';
import { AuthAccessController } from './auth-access.controller';
import { AuthAccessGuard } from './auth-access.guard';
import { AuthAccessService } from './auth-access.service';
import { ArmsPasswordResetTokenEntity } from './entities/arms-password-reset-token.entity';
import { ArmsUserEntity } from './entities/arms-user.entity';
import { MailService } from './mail.service';
import { RolesGuard } from './roles.guard';
import { jwtExpiryToSeconds } from './jwt-expiry';
import { UserSeedService } from './user-seed.service';

@Module({
  imports: [
    AuditGovernanceModule,
    TypeOrmModule.forFeature([
      ArmsUserEntity,
      ArmsPasswordResetTokenEntity,
      BranchEntity,
    ]),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('ARMS_JWT_SECRET', '')?.trim();
        const nodeEnv = config
          .get<string>('NODE_ENV', 'development')
          .toLowerCase();
        if (!secret && nodeEnv === 'production') {
          throw new Error(
            'ARMS_JWT_SECRET is required when NODE_ENV=production',
          );
        }
        const expiresRaw = config.get<string>('ARMS_JWT_EXPIRES_IN', '8h');
        return {
          secret: secret || 'dev-insecure-jwt-secret-do-not-use-in-production',
          signOptions: {
            expiresIn: jwtExpiryToSeconds(expiresRaw),
          },
        };
      },
    }),
  ],
  controllers: [AuthController, AuthAccessController, ArmsUsersAdminController],
  providers: [
    AuthAccessService,
    MailService,
    UserSeedService,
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
