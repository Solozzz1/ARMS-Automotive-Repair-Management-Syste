import { LogLevel } from '@nestjs/common';

const VALID_LOG_LEVELS: LogLevel[] = [
  'log',
  'error',
  'warn',
  'debug',
  'verbose',
  'fatal',
];

export function parseBooleanFlag(
  value: string | undefined,
  defaultValue: boolean,
): boolean {
  if (value === undefined) return defaultValue;
  const normalized = value.trim().toLowerCase();
  if (normalized === '') return defaultValue;
  return ['1', 'true', 'yes', 'on'].includes(normalized);
}

export function parseLogLevels(raw: string | undefined): LogLevel[] {
  if (!raw || raw.trim() === '') {
    // Default: framework lifecycle (log) + problem-focused (warn/error). Add debug in .env for full HTTP traces.
    return ['log', 'warn', 'error'];
  }

  const levels = raw
    .split(',')
    .map((v) => v.trim().toLowerCase())
    .filter((v): v is LogLevel => VALID_LOG_LEVELS.includes(v as LogLevel));

  return levels.length > 0 ? levels : ['log', 'warn', 'error'];
}

export function sanitizeHeaders(
  headers: Record<string, string | string[] | undefined>,
): Record<string, string | string[]> {
  const redacted = new Set([
    'authorization',
    'cookie',
    'set-cookie',
    'x-arms-api-key',
    'x-api-key',
  ]);

  return Object.entries(headers).reduce<Record<string, string | string[]>>(
    (acc, [key, value]) => {
      if (value === undefined) return acc;
      if (redacted.has(key.toLowerCase())) {
        acc[key] = '[REDACTED]';
        return acc;
      }
      acc[key] = value;
      return acc;
    },
    {},
  );
}
