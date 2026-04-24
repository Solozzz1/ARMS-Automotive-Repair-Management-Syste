import { armsLogger, isHttpLogEnabled } from './armsLogger';

const REDACT = new Set([
  'authorization',
  'cookie',
  'set-cookie',
  'x-arms-api-key',
  'x-api-key',
]);

function newRequestId(): string {
  return crypto.randomUUID();
}

function headersToRecord(h: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  h.forEach((value, key) => {
    out[key] = REDACT.has(key.toLowerCase()) ? '[REDACTED]' : value;
  });
  return out;
}

function mergeHeaders(init?: RequestInit): Headers {
  const next = new Headers(init?.headers);
  if (!next.has('x-request-id')) {
    next.set('x-request-id', newRequestId());
  }
  return next;
}

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

export async function armsFetch(
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  const headers = mergeHeaders(init);
  const nextInit: RequestInit = { ...init, headers };
  const url = requestUrl(input);
  const method = (init?.method ?? 'GET').toUpperCase();
  const httpLog = isHttpLogEnabled();
  const started = performance.now();

  if (httpLog) {
    armsLogger.debug('[HTTP] →', method, url, { headers: headersToRecord(headers) });
  }

  let res: Response;
  try {
    res = await fetch(input, nextInit);
  } catch (err) {
    armsLogger.error('[HTTP] network error', method, url, err);
    throw err;
  }

  const ms = Math.round(performance.now() - started);
  const rid = res.headers.get('x-request-id') ?? headers.get('x-request-id');

  if (httpLog) {
    armsLogger.debug('[HTTP] ←', method, url, res.status, `${ms}ms`, rid ? `reqId=${rid}` : '');
  } else if (!res.ok) {
    const suffix = rid ? ` (reqId=${rid})` : '';
    if (res.status >= 500) {
      armsLogger.error('[HTTP]', method, url, '→', res.status, suffix);
    } else {
      armsLogger.warn('[HTTP]', method, url, '→', res.status, suffix);
    }
  }

  return res;
}
