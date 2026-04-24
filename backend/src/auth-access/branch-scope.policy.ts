import { ForbiddenException } from '@nestjs/common';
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
