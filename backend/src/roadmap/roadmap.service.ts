import { Injectable } from '@nestjs/common';

export type ArmsModuleStatus = {
  module: string;
  sprintWindow: string;
  status: 'planned' | 'in_progress' | 'baseline_ready';
  notes: string;
};

@Injectable()
export class RoadmapService {
  getImplementationStatus(): ArmsModuleStatus[] {
    return [
      {
        module: 'auth-access',
        sprintWindow: 'S2-S3',
        status: 'baseline_ready',
        notes:
          'JWT login (POST /api/v1/auth/login) plus legacy API key + RBAC headers, global guards, role policies, privileged audit checks, optional API MFA gate (ARMS_MFA_MODE=enforce), and dev user seed via env are in place; external IdP federation is future hardening.',
      },
      {
        module: 'customer-vehicle',
        sprintWindow: 'S3-S4',
        status: 'in_progress',
        notes:
          'Branches, customers, and vehicles CRUD with validation, search, and cross-branch profile API are implemented; full service history ties to job-cards next.',
      },
      {
        module: 'job-cards',
        sprintWindow: 'S4-S7',
        status: 'in_progress',
        notes:
          'Job card create/assign/transition endpoints and state machine rules are implemented with status history and audit events.',
      },
      {
        module: 'workshop-ops',
        sprintWindow: 'S4-S7',
        status: 'in_progress',
        notes:
          'Workshop dashboard endpoint provides active queue, status counts, bay utilization, and technician workload.',
      },
      {
        module: 'inventory-parts',
        sprintWindow: 'S6-S9',
        status: 'in_progress',
        notes:
          'Parts catalog, branch stock visibility, low-stock alerts, and transfer request workflow are implemented with status transitions and audit logging.',
      },
      {
        module: 'billing-warranty',
        sprintWindow: 'S8-S11',
        status: 'in_progress',
        notes:
          'Invoice generation from completed job cards, line-item rollup, and warranty evidence packages with audit metadata are implemented; deeper automation can extend pricing rules.',
      },
      {
        module: 'analytics-reporting',
        sprintWindow: 'S10-S12',
        status: 'in_progress',
        notes:
          'KPI endpoint and branch summary reporting are implemented for cycle time, utilization, stock incidence, billing turnaround, and role adoption baselines.',
      },
      {
        module: 'audit-governance',
        sprintWindow: 'S1-S3',
        status: 'baseline_ready',
        notes:
          'Audit event entity, write path, and privileged list query (via compliance module) support governance and release evidence.',
      },
      {
        module: 'compliance-hardening',
        sprintWindow: 'S12+',
        status: 'baseline_ready',
        notes:
          'Security posture snapshot, §8.3 release-gate evidence pack, and paginated audit query endpoints for executive / approver / admin roles.',
      },
    ];
  }
}
