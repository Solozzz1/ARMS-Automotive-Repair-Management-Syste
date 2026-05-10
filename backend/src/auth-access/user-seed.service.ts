import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { isArmsRole } from './auth-types';
import { ArmsUserEntity } from './entities/arms-user.entity';

function envFlag(config: ConfigService, key: string): boolean {
  const v = config.get<string>(key);
  if (v === undefined || v === '') return false;
  return ['1', 'true', 'yes'].includes(v.trim().toLowerCase());
}

@Injectable()
export class UserSeedService implements OnModuleInit {
  private readonly logger = new Logger(UserSeedService.name);

  constructor(
    @InjectRepository(ArmsUserEntity)
    private readonly users: Repository<ArmsUserEntity>,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit(): Promise<void> {
    if (!envFlag(this.config, 'ARMS_SEED_DEV_USER')) return;

    const loginId = this.config.get<string>('ARMS_SEED_DEV_LOGIN_ID')?.trim();
    const password = this.config.get<string>('ARMS_SEED_DEV_PASSWORD') ?? '';
    const roleRaw = this.config
      .get<string>('ARMS_SEED_DEV_ROLE', 'service_manager')
      ?.trim();
    const branchRaw = this.config
      .get<string>('ARMS_SEED_DEV_BRANCH_ID', '1')
      ?.trim();

    if (!loginId || !password) {
      this.logger.warn(
        'ARMS_SEED_DEV_USER is set but login id or password is missing; skipping seed.',
      );
      return;
    }
    if (!isArmsRole(roleRaw)) {
      this.logger.warn(
        `ARMS_SEED_DEV_ROLE "${roleRaw}" is not a valid ARMS role; skipping seed.`,
      );
      return;
    }
    const branchId = parseInt(branchRaw ?? '1', 10);
    if (!Number.isFinite(branchId) || branchId < 1) {
      this.logger.warn(
        'ARMS_SEED_DEV_BRANCH_ID must be a positive integer; skipping seed.',
      );
      return;
    }

    const existing = await this.users.findOne({ where: { loginId } });
    if (existing) return;

    const recoveryRaw = this.config
      .get<string>('ARMS_SEED_DEV_PASSWORD_RESET_EMAIL')
      ?.trim();
    const passwordResetEmail =
      recoveryRaw && recoveryRaw.includes('@') ? recoveryRaw : null;

    const passwordHash = await bcrypt.hash(password, 10);
    await this.users.save(
      this.users.create({
        loginId,
        passwordHash,
        role: roleRaw,
        branchId,
        active: true,
        passwordResetEmail,
      }),
    );
    this.logger.log(
      `Seeded ARMS user "${loginId}" (role=${roleRaw}, branchId=${branchId}).`,
    );
  }
}
