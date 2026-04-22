import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { assertPrivilegedMfaIfEnforced } from './mfa-policy';
import { AuthContext, ArmsRole } from './auth-types';

@Injectable()
export class AuthAccessService {
  constructor(private readonly configService: ConfigService) {}

  resolveRequestContext(headers: Record<string, string | string[] | undefined>): AuthContext {
    const apiKey = this.readHeader(headers, 'x-arms-api-key');
    const expectedApiKey = this.configService.get<string>('ARMS_API_KEY', '');
    if (!expectedApiKey || apiKey !== expectedApiKey) {
      throw new UnauthorizedException('Invalid or missing ARMS API key.');
    }

    const userId = this.readHeader(headers, 'x-arms-user-id');
    const role = this.readHeader(headers, 'x-arms-role') as ArmsRole;
    const branchId = this.readHeader(headers, 'x-arms-branch-id');

    if (!userId || !role || !branchId) {
      throw new UnauthorizedException(
        'Missing required auth headers: x-arms-user-id, x-arms-role, x-arms-branch-id.',
      );
    }

    assertPrivilegedMfaIfEnforced(this.configService, headers, role);

    return { userId, role, branchId };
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
