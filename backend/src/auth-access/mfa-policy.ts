import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ArmsRole } from './auth-types';

const KNOWN_ARMS_ROLES: readonly ArmsRole[] = [
  'service_advisor',
  'service_manager',
  'technician',
  'parts_team',
  'finance',
  'executive',
  'admin',
  'finance_approver',
  'system_supervisor',
];

function readHeader(
  headers: Record<string, string | string[] | undefined>,
  key: string,
): string {
  const value = headers[key];
  if (Array.isArray(value)) {
    return value[0] ?? '';
  }
  return value ?? '';
}

export function parseMfaPrivilegedRoles(
  config: ConfigService,
  key = 'MFA_PRIVILEGED_ROLES',
  fallback: ArmsRole[] = [
    'executive',
    'admin',
    'finance_approver',
    'system_supervisor',
  ],
): ArmsRole[] {
  const raw = config.get<string>(key);
  if (!raw?.trim()) return [...fallback];
  const allowed = new Set<string>(KNOWN_ARMS_ROLES);
  const parsed: ArmsRole[] = [];
  for (const part of raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)) {
    if (allowed.has(part)) parsed.push(part as ArmsRole);
  }
  return parsed.length > 0 ? parsed : [...fallback];
}

export function getMfaMode(config: ConfigService): string {
  return config.get<string>('ARMS_MFA_MODE', 'policy_only').trim().toLowerCase();
}

export function isMfaVerifiedHeader(
  headers: Record<string, string | string[] | undefined>,
): boolean {
  const v = readHeader(headers, 'x-arms-mfa-verified').toLowerCase();
  return v === 'true' || v === '1' || v === 'yes';
}

/**
 * When ARMS_MFA_MODE=enforce, privileged roles must send x-arms-mfa-verified=true|1|yes.
 * Aligns with Development Guide §9 (MFA for privileged roles) at the API boundary.
 */
export function assertPrivilegedMfaIfEnforced(
  config: ConfigService,
  headers: Record<string, string | string[] | undefined>,
  role: ArmsRole,
): void {
  const mode = getMfaMode(config);
  if (mode !== 'enforce') return;

  const privileged = new Set(parseMfaPrivilegedRoles(config));
  if (!privileged.has(role)) return;

  if (!isMfaVerifiedHeader(headers)) {
    throw new UnauthorizedException(
      'MFA assertion required for this role: set header x-arms-mfa-verified to true when ARMS_MFA_MODE=enforce.',
    );
  }
}
