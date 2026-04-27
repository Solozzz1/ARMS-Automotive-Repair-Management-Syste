import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { BranchEntity } from '../customer-vehicle/entities/branch.entity';
import { parseBooleanFlag } from '../logging/logging.config';
import {
  assertStaffUserCreateHomeBranch,
  assertStaffUserPatchBranchAllowed,
  assertStaffUserRowVisibleOrNotFound,
  resolveStaffUserListBranchFilter,
} from './branch-scope.policy';
import { ArmsJwtAccessClaims, AuthContext, isArmsRole } from './auth-types';
import { CreateArmsUserDto } from './dto/create-arms-user.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateArmsUserDto } from './dto/update-arms-user.dto';
import { ArmsUserEntity } from './entities/arms-user.entity';
import { jwtExpiryToSeconds } from './jwt-expiry';
import { assertPrivilegedMfaIfEnforced } from './mfa-policy';

@Injectable()
export class AuthAccessService {
  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    @InjectRepository(ArmsUserEntity)
    private readonly armsUsers: Repository<ArmsUserEntity>,
    @InjectRepository(BranchEntity)
    private readonly branches: Repository<BranchEntity>,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.armsUsers.findOne({
      where: { loginId: dto.loginId },
    });
    if (!user?.active) {
      throw new UnauthorizedException('Invalid credentials.');
    }
    const match = await bcrypt.compare(dto.password, user.passwordHash);
    if (!match) {
      throw new UnauthorizedException('Invalid credentials.');
    }
    if (!isArmsRole(user.role)) {
      throw new UnauthorizedException('Invalid account configuration.');
    }

    const payload: ArmsJwtAccessClaims = {
      sub: user.loginId,
      role: user.role,
      bid: String(user.branchId),
    };
    const access_token = await this.jwtService.signAsync(payload);
    return {
      access_token,
      token_type: 'Bearer',
      expires_in: this.jwtExpiresSeconds(),
      user: {
        userId: user.loginId,
        role: user.role,
        branchId: String(user.branchId),
      },
    };
  }

  async resolveRequestContext(
    headers: Record<string, string | string[] | undefined>,
  ): Promise<AuthContext> {
    const authz = this.readHeader(headers, 'authorization');
    if (authz.toLowerCase().startsWith('bearer ')) {
      const token = authz.slice(7).trim();
      if (!token) {
        throw new UnauthorizedException('Invalid bearer token.');
      }
      try {
        const payload =
          await this.jwtService.verifyAsync<ArmsJwtAccessClaims>(token);
        if (
          !payload.sub ||
          !payload.role ||
          payload.bid == null ||
          String(payload.bid).trim() === ''
        ) {
          throw new UnauthorizedException('Invalid token payload.');
        }
        if (!isArmsRole(payload.role)) {
          throw new UnauthorizedException('Invalid token role.');
        }
        const role = payload.role;
        assertPrivilegedMfaIfEnforced(this.configService, headers, role);
        return {
          userId: payload.sub,
          role,
          branchId: String(payload.bid),
        };
      } catch (err) {
        if (err instanceof UnauthorizedException) throw err;
        throw new UnauthorizedException('Invalid or expired token.');
      }
    }

    const apiKey = this.readHeader(headers, 'x-arms-api-key');
    const expectedApiKey = this.configService.get<string>('ARMS_API_KEY', '');
    if (!expectedApiKey || apiKey !== expectedApiKey) {
      throw new UnauthorizedException('Invalid or missing ARMS API key.');
    }

    const allowHeaderAuth = parseBooleanFlag(
      this.configService.get<string>('ARMS_ALLOW_HEADER_AUTH'),
      false,
    );
    if (!allowHeaderAuth) {
      throw new UnauthorizedException(
        'Header impersonation auth is disabled. Use Authorization: Bearer with a login token.',
      );
    }

    const userId = this.readHeader(headers, 'x-arms-user-id');
    const roleRaw = this.readHeader(headers, 'x-arms-role');
    const branchId = this.readHeader(headers, 'x-arms-branch-id');

    if (!userId || !roleRaw || !branchId) {
      throw new UnauthorizedException(
        'Missing required auth headers: x-arms-user-id, x-arms-role, x-arms-branch-id (or use Authorization: Bearer with a login token).',
      );
    }

    if (!isArmsRole(roleRaw)) {
      throw new UnauthorizedException('Invalid x-arms-role value.');
    }
    const role = roleRaw;

    assertPrivilegedMfaIfEnforced(this.configService, headers, role);

    return { userId, role, branchId };
  }

  private jwtExpiresSeconds(): number {
    return jwtExpiryToSeconds(
      this.configService.get<string>('ARMS_JWT_EXPIRES_IN', '8h'),
    );
  }

  private readHeader(
    headers: Record<string, string | string[] | undefined>,
    key: string,
  ): string {
    const value = headers[key];
    if (Array.isArray(value)) {
      return value[0] ?? '';
    }
    return value ?? '';
  }

  async listArmsUsers(auth: AuthContext, branchIdFilter?: number) {
    const branch = resolveStaffUserListBranchFilter(auth, branchIdFilter);
    const where = branch != null ? { branchId: branch } : undefined;
    const rows = await this.armsUsers.find({
      where,
      order: { id: 'ASC' },
    });
    return rows.map((u) => this.toPublicArmsUser(u));
  }

  async getArmsUser(auth: AuthContext, id: number) {
    const u = await this.armsUsers.findOne({ where: { id } });
    if (!u) {
      throw new NotFoundException('User not found.');
    }
    assertStaffUserRowVisibleOrNotFound(auth, u.branchId);
    return this.toPublicArmsUser(u);
  }

  async createArmsUser(auth: AuthContext, dto: CreateArmsUserDto) {
    await this.assertBranchExists(dto.branchId);
    assertStaffUserCreateHomeBranch(auth, dto.branchId);
    const existing = await this.armsUsers.findOne({
      where: { loginId: dto.loginId },
    });
    if (existing) {
      throw new ConflictException('loginId is already in use.');
    }
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const saved = await this.armsUsers.save(
      this.armsUsers.create({
        loginId: dto.loginId,
        passwordHash,
        role: dto.role,
        branchId: dto.branchId,
        active: dto.active ?? true,
      }),
    );
    return this.toPublicArmsUser(saved);
  }

  async updateArmsUser(auth: AuthContext, id: number, dto: UpdateArmsUserDto) {
    const hasChange =
      dto.password != null ||
      dto.role != null ||
      dto.branchId != null ||
      dto.active != null;
    if (!hasChange) {
      throw new BadRequestException('No fields to update.');
    }
    const u = await this.armsUsers.findOne({ where: { id } });
    if (!u) {
      throw new NotFoundException('User not found.');
    }
    assertStaffUserRowVisibleOrNotFound(auth, u.branchId);
    assertStaffUserPatchBranchAllowed(auth, dto.branchId, u.branchId);
    if (dto.branchId != null) {
      await this.assertBranchExists(dto.branchId);
    }
    if (dto.password != null) {
      u.passwordHash = await bcrypt.hash(dto.password, 10);
    }
    if (dto.role != null) {
      u.role = dto.role;
    }
    if (dto.branchId != null) {
      u.branchId = dto.branchId;
    }
    if (dto.active != null) {
      u.active = dto.active;
    }
    const saved = await this.armsUsers.save(u);
    return this.toPublicArmsUser(saved);
  }

  private toPublicArmsUser(u: ArmsUserEntity) {
    return {
      id: u.id,
      loginId: u.loginId,
      role: u.role,
      branchId: u.branchId,
      active: u.active,
      createdAt: u.createdAt,
    };
  }

  private async assertBranchExists(branchId: number): Promise<void> {
    const exists = await this.branches.exist({ where: { id: branchId } });
    if (!exists) {
      throw new BadRequestException('Unknown branchId.');
    }
  }
}
