import { Request } from 'express';
import { AuthContext } from './auth-types';

export type RequestWithAuth = Request & {
  authContext?: AuthContext;
};
