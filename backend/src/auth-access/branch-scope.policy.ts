import { ForbiddenException, NotFoundException } from '@nestjs/common';
import type { ArmsRole, AuthContext } from './auth-types';

/** Org-wide visibility for master (customer/vehicle/job/inventory) vs finance dashboards. */
export type OrgWidePurpose = 'master' | 'billing' | 'analytics';

const ORG_WIDE_MASTER_ROLES: readonly ArmsRole[] = [
  'executive',
  'admin',
  'system_supervisor',
];

const ORG_WIDE_BILLING_ANALYTICS_ROLES: readonly ArmsRole[] = [
  ...ORG_WIDE_MASTER_ROLES,
  'finance',
  'finance_approver',
];

export function isOrgWideReader(
  role: ArmsRole,
  purpose: OrgWidePurpose,
): boolean {
  if (purpose === 'master') {
    return (ORG_WIDE_MASTER_ROLES as readonly string[]).includes(role);
  }
  return (ORG_WIDE_BILLING_ANALYTICS_ROLES as readonly string[]).includes(role);
}

/** Roles that may reassign customer/vehicle branch (master org scope). */
export function canReassignMasterBranch(role: ArmsRole): boolean {
  return (ORG_WIDE_MASTER_ROLES as readonly string[]).includes(role);
}

export function homeBranchId(auth: AuthContext): number {
  const n = parseInt(String(auth.branchId).trim(), 10);
  if (!Number.isFinite(n) || n < 1) {
    throw new ForbiddenException('Invalid branch context on account.');
  }
  return n;
}

export function assertBranchAllowed(
  auth: AuthContext,
  branchId: number,
  purpose: OrgWidePurpose = 'master',
): void {
  if (isOrgWideReader(auth.role, purpose)) {
    return;
  }
  if (branchId !== homeBranchId(auth)) {
    throw new ForbiddenException(
      'You do not have access to data for this branch.',
    );
  }
}

/**
 * Resolves which branch to filter queries by.
 * - Org-wide: optional `requested`; undefined means no branch filter (caller aggregates or lists all).
 * - Branch-scoped: always home branch; rejects a different `requested`.
 */
export function resolveQueryBranchId(
  auth: AuthContext,
  requested: number | undefined,
  purpose: OrgWidePurpose,
): number | undefined {
  const home = homeBranchId(auth);
  if (isOrgWideReader(auth.role, purpose)) {
    return requested;
  }
  if (requested != null && requested !== home) {
    throw new ForbiddenException(
      'You do not have access to data for this branch.',
    );
  }
  return home;
}

/**
 * For transfers: caller must be org-wide or involved in source or destination branch.
 */
export function assertTransferBranchesInvolved(
  auth: AuthContext,
  sourceBranchId: number,
  destinationBranchId: number,
): void {
  if (isOrgWideReader(auth.role, 'master')) {
    return;
  }
  const home = homeBranchId(auth);
  if (sourceBranchId !== home && destinationBranchId !== home) {
    throw new ForbiddenException(
      'Transfer must involve your home branch as source or destination.',
    );
  }
}

export function assertJobCardBranchAllowed(
  auth: AuthContext,
  jobCardBranchId: number,
): void {
  assertBranchAllowed(auth, jobCardBranchId, 'master');
}

export function customerHasTouchpointAtBranch(
  customerBranchId: number,
  vehicleBranchIds: number[],
  jobBranchIds: number[],
  homeBranchId: number,
): boolean {
  if (customerBranchId === homeBranchId) {
    return true;
  }
  if (vehicleBranchIds.some((b) => b === homeBranchId)) {
    return true;
  }
  if (jobBranchIds.some((b) => b === homeBranchId)) {
    return true;
  }
  return false;
}

/**
 * Staff directory: `system_supervisor` may list all branches; branch `admin` is limited to home.
 */
export function resolveStaffUserListBranchFilter(
  auth: AuthContext,
  requestedBranchId: number | undefined,
): number | undefined {
  if (auth.role === 'system_supervisor') {
    return requestedBranchId;
  }
  if (auth.role === 'admin') {
    const home = homeBranchId(auth);
    if (requestedBranchId != null && requestedBranchId !== home) {
      throw new ForbiddenException(
        'You may only list staff accounts for your home branch.',
      );
    }
    return home;
  }
  throw new ForbiddenException();
}

/**
 * Hides cross-branch rows from branch admins (404 instead of 403 to avoid id enumeration).
 */
export function assertStaffUserRowVisibleOrNotFound(
  auth: AuthContext,
  recordBranchId: number,
): void {
  if (auth.role === 'system_supervisor') {
    return;
  }
  if (auth.role === 'admin') {
    if (recordBranchId !== homeBranchId(auth)) {
      throw new NotFoundException('User not found.');
    }
    return;
  }
  throw new ForbiddenException();
}

export function assertStaffUserCreateHomeBranch(
  auth: AuthContext,
  branchId: number,
): void {
  if (auth.role === 'system_supervisor') {
    return;
  }
  if (auth.role === 'admin') {
    if (branchId !== homeBranchId(auth)) {
      throw new ForbiddenException(
        'Admins may only create staff accounts in their home branch.',
      );
    }
    return;
  }
  throw new ForbiddenException();
}

export function assertStaffUserPatchBranchAllowed(
  auth: AuthContext,
  dtoBranchId: number | undefined,
  currentBranchId: number,
): void {
  if (auth.role === 'system_supervisor') {
    return;
  }
  if (auth.role === 'admin') {
    const home = homeBranchId(auth);
    if (currentBranchId !== home) {
      throw new NotFoundException('User not found.');
    }
    if (dtoBranchId != null && dtoBranchId !== home) {
      throw new ForbiddenException(
        'Admins may not assign staff accounts outside their home branch.',
      );
    }
    return;
  }
  throw new ForbiddenException();
}
