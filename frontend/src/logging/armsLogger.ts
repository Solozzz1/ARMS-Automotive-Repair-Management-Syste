export type ArmsLogLevel = 'silent' | 'error' | 'warn' | 'info' | 'debug';

const LEVEL_ORDER: Record<ArmsLogLevel, number> = {
  silent: 0,
  error: 1,
  warn: 2,
  info: 3,
  debug: 4,
};

function parseLogLevel(raw: string | undefined): ArmsLogLevel {
  const v = raw?.trim().toLowerCase();
  if (
    v === 'silent' ||
    v === 'error' ||
    v === 'warn' ||
    v === 'info' ||
    v === 'debug'
  ) {
    return v;
  }
  return 'warn';
}

const activeLevel = parseLogLevel(import.meta.env.VITE_LOG_LEVEL as string | undefined);

function enabled(level: ArmsLogLevel): boolean {
  if (activeLevel === 'silent') return false;
  return LEVEL_ORDER[level] <= LEVEL_ORDER[activeLevel];
}

export const armsLogger = {
  error: (...args: unknown[]) => {
    if (enabled('error')) console.error('[ARMS]', ...args);
  },
  warn: (...args: unknown[]) => {
    if (enabled('warn')) console.warn('[ARMS]', ...args);
  },
  info: (...args: unknown[]) => {
    if (enabled('info')) console.info('[ARMS]', ...args);
  },
  debug: (...args: unknown[]) => {
    if (enabled('debug')) console.debug('[ARMS]', ...args);
  },
};

export function isHttpLogEnabled(): boolean {
  const v = import.meta.env.VITE_HTTP_LOG;
  if (v === undefined || String(v).trim() === '') {
    return false;
  }
  return ['1', 'true', 'yes', 'on'].includes(String(v).trim().toLowerCase());
}
