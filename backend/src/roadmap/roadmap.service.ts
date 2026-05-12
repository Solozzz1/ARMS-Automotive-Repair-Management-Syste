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
        status: 'baseline_ready',
        notes:
          'Branches, customers, vehicles CRUD, search, cross-branch profile, and service history (all branches when touchpoint RBAC passes) with job timeline and billing-gated invoice rows.',
      },
      {
        module: 'job-cards',
        sprintWindow: 'S4-S7',
        status: 'baseline_ready',
        notes:
          'Job card create/assign/transition endpoints, state machine, status history, audit events, and parts issue to job with branch stock consumption.',
      },
      {
        module: 'workshop-ops',
        sprintWindow: 'S4-S7',
        status: 'baseline_ready',
        notes:
          'Workshop dashboard (queue, bays, technician workload), NDJSON stream, and directory endpoint for technician/bay pick-list hints.',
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
        status: 'baseline_ready',
        notes:
          'Invoice generation from completed job cards, HTML/PDF documents, warranty evidence packs, warranty claim workflow (submit, review, approve/reject with audit), and claim fields on warranty documents.',
      },
      {
        module: 'analytics-reporting',
        sprintWindow: 'S10-S12',
        status: 'baseline_ready',
        notes:
          'KPI endpoint with documented metricDefinitions, CSV export, NDJSON stream, warranty claim rejection rate from resolved claims, job part issue quantity in sample, branch summaries, and role adoption proxy from audit.',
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
