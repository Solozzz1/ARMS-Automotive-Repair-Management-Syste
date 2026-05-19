import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from './auth.constants';
import { AuthAccessService } from './auth-access.service';
import { RequestWithAuth } from './request-with-auth';

@Injectable()
export class AuthAccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly authAccessService: AuthAccessService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithAuth>();
    request.authContext = await this.authAccessService.resolveRequestContext(
      request.headers,
    );
    return true;
  }
}
