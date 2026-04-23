import { UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  assertPrivilegedMfaIfEnforced,
  getMfaMode,
  isMfaVerifiedHeader,
  parseMfaPrivilegedRoles,
} from './mfa-policy';

function makeConfig(partial: Record<string, string>): ConfigService {
  return {
    get: (key: string, defaultValue?: string) =>
      partial[key] ?? defaultValue ?? '',
  } as ConfigService;
}

describe('mfa-policy', () => {
  it('parseMfaPrivilegedRoles falls back when env empty', () => {
    const roles = parseMfaPrivilegedRoles(makeConfig({}));
    expect(roles).toContain('executive');
    expect(roles).toContain('admin');
  });

  it('parseMfaPrivilegedRoles parses comma list', () => {
    const roles = parseMfaPrivilegedRoles(
      makeConfig({ MFA_PRIVILEGED_ROLES: 'technician, executive' }),
    );
    expect(roles).toEqual(['technician', 'executive']);
  });

  it('getMfaMode normalizes', () => {
    expect(getMfaMode(makeConfig({ ARMS_MFA_MODE: 'ENFORCE' }))).toBe(
      'enforce',
    );
  });

  it('isMfaVerifiedHeader accepts true, 1, yes', () => {
    expect(isMfaVerifiedHeader({ 'x-arms-mfa-verified': 'true' })).toBe(true);
    expect(isMfaVerifiedHeader({ 'x-arms-mfa-verified': '1' })).toBe(true);
    expect(isMfaVerifiedHeader({ 'x-arms-mfa-verified': 'YES' })).toBe(true);
    expect(isMfaVerifiedHeader({ 'x-arms-mfa-verified': 'no' })).toBe(false);
  });

  it('assertPrivilegedMfaIfEnforced skips when policy_only', () => {
    expect(() =>
      assertPrivilegedMfaIfEnforced(
        makeConfig({ ARMS_MFA_MODE: 'policy_only' }),
        {},
        'executive',
      ),
    ).not.toThrow();
  });

  it('assertPrivilegedMfaIfEnforced skips non-privileged role', () => {
    expect(() =>
      assertPrivilegedMfaIfEnforced(
        makeConfig({ ARMS_MFA_MODE: 'enforce' }),
        {},
        'technician',
      ),
    ).not.toThrow();
  });

  it('assertPrivilegedMfaIfEnforced throws when enforce and missing header', () => {
    expect(() =>
      assertPrivilegedMfaIfEnforced(
        makeConfig({ ARMS_MFA_MODE: 'enforce' }),
        {},
        'executive',
      ),
    ).toThrow(UnauthorizedException);
  });

  it('assertPrivilegedMfaIfEnforced passes with verified header', () => {
    expect(() =>
      assertPrivilegedMfaIfEnforced(
        makeConfig({ ARMS_MFA_MODE: 'enforce' }),
        { 'x-arms-mfa-verified': 'true' },
        'executive',
      ),
    ).not.toThrow();
  });
});
