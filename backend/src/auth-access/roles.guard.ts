import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLE_POLICIES_KEY } from './auth.constants';
import { ArmsRole } from './auth-types';
import { RequestWithAuth } from './request-with-auth';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<ArmsRole[]>(
      ROLE_POLICIES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithAuth>();
    const role = request.authContext?.role;
    if (!role || !requiredRoles.includes(role)) {
      throw new ForbiddenException(
        `Role access denied. Required: ${requiredRoles.join(', ')}`,
      );
    }

    return true;
  }
}
