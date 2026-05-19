import { SetMetadata } from '@nestjs/common';
import { ROLE_POLICIES_KEY } from './auth.constants';
import { ArmsRole } from './auth-types';

export const Roles = (...roles: ArmsRole[]) =>
  SetMetadata(ROLE_POLICIES_KEY, roles);
