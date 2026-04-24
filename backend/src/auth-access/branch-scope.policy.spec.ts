import { ForbiddenException } from '@nestjs/common';
import type { AuthContext } from './auth-types';
import {
  assertBranchAllowed,
  assertTransferBranchesInvolved,
  canReassignMasterBranch,
  customerHasTouchpointAtBranch,
  homeBranchId,
  isOrgWideReader,
  resolveQueryBranchId,
} from './branch-scope.policy';

function ctx(role: AuthContext['role'], branchId: string): AuthContext {
  return { userId: 'u1', role, branchId };
}

describe('branch-scope.policy', () => {
  describe('isOrgWideReader', () => {
    it('master: executive, admin, system_supervisor only', () => {
      expect(isOrgWideReader('executive', 'master')).toBe(true);
      expect(isOrgWideReader('admin', 'master')).toBe(true);
      expect(isOrgWideReader('system_supervisor', 'master')).toBe(true);
      expect(isOrgWideReader('finance', 'master')).toBe(false);
      expect(isOrgWideReader('service_manager', 'master')).toBe(false);
    });

    it('billing/analytics: includes finance roles', () => {
      expect(isOrgWideReader('finance', 'billing')).toBe(true);
      expect(isOrgWideReader('finance_approver', 'analytics')).toBe(true);
      expect(isOrgWideReader('service_manager', 'analytics')).toBe(false);
    });
  });

  describe('homeBranchId', () => {
    it('parses valid branch', () => {
      expect(homeBranchId(ctx('technician', '3'))).toBe(3);
    });

    it('rejects invalid', () => {
      expect(() => homeBranchId(ctx('technician', '0'))).toThrow(
        ForbiddenException,
      );
      expect(() => homeBranchId(ctx('technician', 'x'))).toThrow(
        ForbiddenException,
      );
    });
  });

  describe('assertBranchAllowed', () => {
    it('allows home branch for branch user', () => {
      expect(() =>
        assertBranchAllowed(ctx('technician', '2'), 2, 'master'),
      ).not.toThrow();
    });

    it('forbids other branch for branch user', () => {
      expect(() =>
        assertBranchAllowed(ctx('technician', '2'), 9, 'master'),
      ).toThrow(ForbiddenException);
    });

    it('allows any branch for org-wide master', () => {
      expect(() =>
        assertBranchAllowed(ctx('admin', '1'), 99, 'master'),
      ).not.toThrow();
    });

    it('finance may access other branch for billing purpose', () => {
      expect(() =>
        assertBranchAllowed(ctx('finance', '1'), 5, 'billing'),
      ).not.toThrow();
    });

    it('finance may not access other branch for master purpose', () => {
      expect(() =>
        assertBranchAllowed(ctx('finance', '1'), 5, 'master'),
      ).toThrow(ForbiddenException);
    });
  });

  describe('resolveQueryBranchId', () => {
    it('branch user: returns home when requested undefined', () => {
      expect(
        resolveQueryBranchId(ctx('parts_team', '4'), undefined, 'master'),
      ).toBe(4);
    });

    it('branch user: rejects foreign branch', () => {
      expect(() =>
        resolveQueryBranchId(ctx('parts_team', '4'), 1, 'master'),
      ).toThrow(ForbiddenException);
    });

    it('org-wide: passes through requested', () => {
      expect(
        resolveQueryBranchId(ctx('executive', '1'), 7, 'master'),
      ).toBe(7);
      expect(
        resolveQueryBranchId(ctx('executive', '1'), undefined, 'master'),
      ).toBeUndefined();
    });
  });

  describe('assertTransferBranchesInvolved', () => {
    it('allows when home is source', () => {
      expect(() =>
        assertTransferBranchesInvolved(ctx('parts_team', '2'), 2, 3),
      ).not.toThrow();
    });

    it('allows when home is destination', () => {
      expect(() =>
        assertTransferBranchesInvolved(ctx('parts_team', '2'), 3, 2),
      ).not.toThrow();
    });

    it('forbids when home not involved', () => {
      expect(() =>
        assertTransferBranchesInvolved(ctx('parts_team', '2'), 3, 4),
      ).toThrow(ForbiddenException);
    });

    it('admin may transfer between any', () => {
      expect(() =>
        assertTransferBranchesInvolved(ctx('admin', '1'), 3, 4),
      ).not.toThrow();
    });
  });

  describe('customerHasTouchpointAtBranch', () => {
    it('true when customer at branch', () => {
      expect(
        customerHasTouchpointAtBranch(2, [], [], 2),
      ).toBe(true);
    });

    it('true when vehicle at branch', () => {
      expect(
        customerHasTouchpointAtBranch(1, [2, 3], [], 2),
      ).toBe(true);
    });

    it('true when job at branch', () => {
      expect(
        customerHasTouchpointAtBranch(1, [], [2], 2),
      ).toBe(true);
    });

    it('false otherwise', () => {
      expect(
        customerHasTouchpointAtBranch(1, [3], [4], 2),
      ).toBe(false);
    });
  });

  describe('canReassignMasterBranch', () => {
    it('only org-wide master roles', () => {
      expect(canReassignMasterBranch('admin')).toBe(true);
      expect(canReassignMasterBranch('service_manager')).toBe(false);
    });
  });
});
