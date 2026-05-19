import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'node:crypto';
import { IsNull, Repository } from 'typeorm';
import { BranchEntity } from '../customer-vehicle/entities/branch.entity';
import { parseBooleanFlag } from '../logging/logging.config';
import {
  assertBranchAdminMayPatchElevatedStaffRow,
  assertStaffUserCreateHomeBranch,
  assertStaffUserPatchBranchAllowed,
  assertStaffUserRoleAssignmentAllowed,
  assertStaffUserRoleChangeAllowed,
  assertStaffUserRowVisibleOrNotFound,
  isElevatedStaffRole,
  resolveStaffUserListBranchFilter,
} from './branch-scope.policy';
import { ArmsJwtAccessClaims, AuthContext, isArmsRole } from './auth-types';
import { CreateArmsUserDto } from './dto/create-arms-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { LoginDto } from './dto/login.dto';
import { UpdateArmsUserDto } from './dto/update-arms-user.dto';
import { ArmsPasswordResetTokenEntity } from './entities/arms-password-reset-token.entity';
import { ArmsUserEntity } from './entities/arms-user.entity';
import { jwtExpiryToSeconds } from './jwt-expiry';
import { MailService } from './mail.service';
import { assertPrivilegedMfaIfEnforced } from './mfa-policy';

@Injectable()
export class AuthAccessService {
  private readonly log = new Logger(AuthAccessService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    private readonly mailService: MailService,
    @InjectRepository(ArmsUserEntity)
    private readonly armsUsers: Repository<ArmsUserEntity>,
    @InjectRepository(ArmsPasswordResetTokenEntity)
    private readonly resetTokens: Repository<ArmsPasswordResetTokenEntity>,
    @InjectRepository(BranchEntity)
    private readonly branches: Repository<BranchEntity>,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.armsUsers.findOne({
      where: { loginId: dto.loginId },
    });
    if (!user?.active) {
      throw new UnauthorizedException(
        'Invalid login id or password. If you forgot your password, use Forgot password or contact an administrator.',
      );
    }
    const match = await bcrypt.compare(dto.password, user.passwordHash);
    if (!match) {
      throw new UnauthorizedException(
        'Invalid login id or password. If you forgot your password, use Forgot password or contact an administrator.',
      );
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

  async changeOwnPassword(auth: AuthContext, dto: ChangePasswordDto) {
    if (dto.newPassword === dto.currentPassword) {
      throw new BadRequestException(
        'New password must differ from the current password.',
      );
    }
    const user = await this.armsUsers.findOne({
      where: { loginId: auth.userId },
    });
    if (!user?.active) {
      throw new UnauthorizedException('Invalid credentials.');
    }
    const match = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!match) {
      throw new UnauthorizedException('Current password is incorrect.');
    }
    user.passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.armsUsers.save(user);
    return { ok: true as const };
  }

  async requestPasswordResetByLoginId(loginId: string): Promise<{
    message: string;
  }> {
    const message =
      'If this login has a recovery email on file, a reset link was sent.';
    const user = await this.armsUsers.findOne({
      where: { loginId: loginId.trim() },
    });
    if (!user?.active || !user.passwordResetEmail?.trim()) {
      return { message };
    }
    if (!this.mailService.isConfigured()) {
      this.log.warn(
        'Password reset requested but ARMS_SMTP_HOST is not set; email not sent.',
      );
      return { message };
    }
    try {
      await this.issuePasswordResetTokenAndSend(user);
    } catch (err) {
      this.log.error('Password reset email failed', err);
    }
    return { message };
  }

  async completePasswordResetWithToken(
    rawToken: string,
    newPassword: string,
  ): Promise<{ ok: true }> {
    const tokenHash = this.sha256Hex(rawToken.trim());
    const row = await this.resetTokens.findOne({
      where: { tokenHash, usedAt: IsNull() },
    });
    if (!row) {
      throw new BadRequestException('Invalid or expired reset link.');
    }
    if (new Date(row.expiresAt).getTime() < Date.now()) {
      throw new BadRequestException('Invalid or expired reset link.');
    }
    const user = await this.armsUsers.findOne({ where: { id: row.userId } });
    if (!user?.active) {
      throw new BadRequestException('Invalid or expired reset link.');
    }
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await this.armsUsers.save(user);
    await this.resetTokens.delete({ userId: user.id });
    return { ok: true };
  }

  async adminSendPasswordResetEmail(auth: AuthContext, id: number) {
    const u = await this.armsUsers.findOne({ where: { id } });
    if (!u) {
      throw new NotFoundException('User not found.');
    }
    assertStaffUserRowVisibleOrNotFound(auth, u.branchId);
    if (!u.passwordResetEmail?.trim()) {
      throw new BadRequestException(
        'User has no recovery email. Set one on the account or use set-temp-password.',
      );
    }
    if (!this.mailService.isConfigured()) {
      throw new BadRequestException(
        'Outbound email is not configured. Set ARMS_SMTP_HOST and related variables in .env.',
      );
    }
    await this.issuePasswordResetTokenAndSend(u);
    return { ok: true as const };
  }

  async adminSetTempPassword(
    auth: AuthContext,
    id: number,
    plainPassword?: string,
  ) {
    const u = await this.armsUsers.findOne({ where: { id } });
    if (!u) {
      throw new NotFoundException('User not found.');
    }
    assertStaffUserRowVisibleOrNotFound(auth, u.branchId);
    const pw = (plainPassword?.trim() || this.defaultTempPassword()).trim();
    if (pw.length < 8) {
      throw new BadRequestException(
        'Temporary password must be at least 8 characters.',
      );
    }
    u.passwordHash = await bcrypt.hash(pw, 10);
    await this.armsUsers.save(u);
    await this.resetTokens.delete({ userId: u.id });
    return { ok: true as const };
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
    assertStaffUserRoleAssignmentAllowed(auth, dto.role);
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
        passwordResetEmail: dto.passwordResetEmail?.trim() || null,
      }),
    );
    return this.toPublicArmsUser(saved);
  }

  async updateArmsUser(auth: AuthContext, id: number, dto: UpdateArmsUserDto) {
    const hasChange =
      dto.password != null ||
      dto.role != null ||
      dto.branchId != null ||
      dto.active != null ||
      dto.passwordResetEmail !== undefined;
    if (!hasChange) {
      throw new BadRequestException('No fields to update.');
    }
    const u = await this.armsUsers.findOne({ where: { id } });
    if (!u) {
      throw new NotFoundException('User not found.');
    }
    assertStaffUserRowVisibleOrNotFound(auth, u.branchId);
    assertStaffUserPatchBranchAllowed(auth, dto.branchId, u.branchId);
    assertBranchAdminMayPatchElevatedStaffRow(auth, u.role, dto);
    if (dto.role != null) {
      assertStaffUserRoleChangeAllowed(auth, u.role, dto.role);
    }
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
    if (dto.passwordResetEmail !== undefined) {
      u.passwordResetEmail = dto.passwordResetEmail;
    }
    const saved = await this.armsUsers.save(u);
    return this.toPublicArmsUser(saved);
  }

  async deleteArmsUser(auth: AuthContext, id: number) {
    const u = await this.armsUsers.findOne({ where: { id } });
    if (!u) {
      throw new NotFoundException('User not found.');
    }
    assertStaffUserRowVisibleOrNotFound(auth, u.branchId);
    if (u.loginId === auth.userId) {
      throw new BadRequestException('You cannot delete your own account.');
    }
    if (auth.role === 'admin' && isElevatedStaffRole(u.role)) {
      throw new ForbiddenException(
        'Branch admins may not delete elevated staff accounts.',
      );
    }
    if (u.role === 'system_supervisor') {
      const supCount = await this.armsUsers.count({
        where: { role: 'system_supervisor' },
      });
      if (supCount <= 1) {
        throw new BadRequestException(
          'Cannot delete the only system supervisor account.',
        );
      }
    }
    await this.armsUsers.remove(u);
    return { id: u.id, loginId: u.loginId, deleted: true as const };
  }

  private toPublicArmsUser(u: ArmsUserEntity) {
    return {
      id: u.id,
      loginId: u.loginId,
      role: u.role,
      branchId: u.branchId,
      active: u.active,
      passwordResetEmail: u.passwordResetEmail,
      createdAt: u.createdAt,
    };
  }

  private defaultTempPassword(): string {
    const p = this.configService
      .get<string>('ARMS_DEFAULT_TEMP_PASSWORD')
      ?.trim();
    if (p && p.length >= 8) {
      return p;
    }
    return 'Drsolozzz@2026';
  }

  private sha256Hex(value: string): string {
    return createHash('sha256').update(value, 'utf8').digest('hex');
  }

  private resetTokenTtlMs(): number {
    const mins = parseInt(
      this.configService.get<string>('ARMS_PASSWORD_RESET_TOKEN_TTL_MINUTES') ??
        '60',
      10,
    );
    const m = Number.isFinite(mins) ? mins : 60;
    return Math.max(5, Math.min(24 * 60, m)) * 60_000;
  }

  private publicAppBaseUrl(): string {
    const raw =
      this.configService.get<string>('ARMS_PUBLIC_APP_URL')?.trim() ||
      'http://localhost:5173';
    return raw.replace(/\/$/, '');
  }

  private async issuePasswordResetTokenAndSend(user: ArmsUserEntity) {
    const email = user.passwordResetEmail?.trim();
    if (!email) {
      throw new BadRequestException('User has no recovery email.');
    }
    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = this.sha256Hex(rawToken);
    const expiresAt = new Date(Date.now() + this.resetTokenTtlMs());
    await this.resetTokens
      .createQueryBuilder()
      .delete()
      .where('user_id = :uid AND used_at IS NULL', { uid: user.id })
      .execute();
    await this.resetTokens.save(
      this.resetTokens.create({
        userId: user.id,
        tokenHash,
        expiresAt,
        usedAt: null,
      }),
    );
    const resetUrl = `${this.publicAppBaseUrl()}/#/reset-password?token=${encodeURIComponent(rawToken)}`;
    await this.mailService.sendPasswordResetEmail(email, resetUrl);
  }

  private async assertBranchExists(branchId: number): Promise<void> {
    const exists = await this.branches.exist({ where: { id: branchId } });
    if (!exists) {
      throw new BadRequestException('Unknown branchId.');
    }
  }
}
