import { randomUUID } from 'crypto';
import type { Request, Response } from 'express';

export const REQUEST_ID_HEADER = 'x-request-id';

export function attachRequestId(req: Request, res: Response): string {
  const already = res.getHeader(REQUEST_ID_HEADER);
  if (typeof already === 'string' && already.trim()) {
    return already.trim();
  }
  if (Array.isArray(already) && already[0] && String(already[0]).trim()) {
    return String(already[0]).trim();
  }

  const incoming = req.get(REQUEST_ID_HEADER)?.trim();
  const requestId = incoming && incoming.length > 0 ? incoming : randomUUID();
  res.setHeader(REQUEST_ID_HEADER, requestId);
  return requestId;
}

export function getRequestId(req: Request, res: Response): string {
  const fromRes = res.getHeader(REQUEST_ID_HEADER);
  if (typeof fromRes === 'string' && fromRes.trim()) return fromRes.trim();
  if (Array.isArray(fromRes) && fromRes[0] && String(fromRes[0]).trim()) {
    return String(fromRes[0]).trim();
  }
  return req.get(REQUEST_ID_HEADER)?.trim() ?? 'n/a';
}
