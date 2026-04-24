import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { assertPrivilegedMfaIfEnforced } from './mfa-policy';
import {
  ArmsJwtAccessClaims,
  ArmsRole,
  AuthContext,
  isArmsRole,
} from './auth-types';
import { LoginDto } from './dto/login.dto';
import { ArmsUserEntity } from './entities/arms-user.entity';
import { jwtExpiryToSeconds } from './jwt-expiry';
import { parseBooleanFlag } from '../logging/logging.config';

@Injectable()
export class AuthAccessService {
  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    @InjectRepository(ArmsUserEntity)
    private readonly armsUsers: Repository<ArmsUserEntity>,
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

    const nodeEnv = this.configService
      .get<string>('NODE_ENV', 'development')
      .toLowerCase();
    const allowHeaderAuth = parseBooleanFlag(
      this.configService.get<string>('ARMS_ALLOW_HEADER_AUTH'),
      nodeEnv !== 'production',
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
}
