# ARMS Sprint Backlog (26 Weeks / 13 Sprints)

## 1) Backlog Use Notes

- Cadence: 2-week sprints.
- Team assumption: 7-8 core members.
- Story points (SP): Fibonacci scale (1, 2, 3, 5, 8, 13).
- Priority: P1 (critical), P2 (high), P3 (normal).
- Every story must satisfy project DoR/DoD from `ARMS_Development_Guide.md`.

## 2) Epics

- EPIC-01: Platform Foundation and Governance
- EPIC-02: Identity, Access, and Audit
- EPIC-03: Customer and Vehicle Master Data
- EPIC-04: Job Card Lifecycle and Workshop Operations
- EPIC-05: Inventory, Parts Request, and Transfers
- EPIC-06: Billing and Warranty
- EPIC-07: Analytics and Management Reporting
- EPIC-08: Quality, Security Hardening, and Release Readiness
- EPIC-09: Deployment, Rollout, and Hypercare

## 3) Sprint-by-Sprint Product Backlog

## Sprint 1 (Weeks 1-2): Foundation and Delivery Controls

### EPIC-01 Platform Foundation and Governance
- **ARMS-001 (P1, 5 SP)**: Initialize mono-repo/project structure for backend and frontend.
  - Acceptance criteria:
    - Backend and frontend folders created with baseline build scripts.
    - Local run scripts documented.
- **ARMS-002 (P1, 5 SP)**: Configure CI pipeline for build, lint, and test execution.
  - Acceptance criteria:
    - CI runs on pull request and main branch.
    - Build and lint checks are mandatory.
- **ARMS-003 (P1, 3 SP)**: Define coding standards and PR review checklist.
  - Acceptance criteria:
    - Checklist includes tests, security impact, and audit/log impact.
- **ARMS-004 (P2, 3 SP)**: Create architecture decision log template and first ADRs.
  - Acceptance criteria:
    - ADR exists for stack choice (Node + React + PostgreSQL).
    - ADR exists for modular monolith baseline.
- **ARMS-005 (P1, 5 SP)**: Set up PostgreSQL dev/test instances with migration tooling.
  - Acceptance criteria:
    - Migration command can create baseline schema in test DB.
    - `.env` variables documented and consumed.

## Sprint 2 (Weeks 3-4): Authentication and Branch Context

### EPIC-02 Identity, Access, and Audit
- **ARMS-006 (P1, 8 SP)**: Implement login and token/session flow.
  - Acceptance criteria:
    - Valid users can authenticate.
    - Invalid credentials return controlled error response.
- **ARMS-007 (P1, 5 SP)**: Implement RBAC middleware and role matrix.
  - Acceptance criteria:
    - Endpoints enforce role access.
    - Unauthorized requests are denied and logged.
- **ARMS-008 (P1, 5 SP)**: Model branch entity and branch-scoped context.
  - Acceptance criteria:
    - Users can be associated with one or more branches.
    - Branch ID available in request context for scoped operations.
- **ARMS-009 (P2, 3 SP)**: Add audit event framework (who/what/when).
  - Acceptance criteria:
    - Sensitive actions insert audit records.
    - Audit records are queryable by date and user.

## Sprint 3 (Weeks 5-6): Customer and Vehicle Core

### EPIC-03 Customer and Vehicle Master Data
- **ARMS-010 (P1, 8 SP)**: Build customer CRUD with validations.
  - Acceptance criteria:
    - Required fields validated.
    - Duplicate detection rule defined for customer identity.
- **ARMS-011 (P1, 8 SP)**: Build vehicle CRUD linked to customer.
  - Acceptance criteria:
    - Vehicle cannot exist without customer link.
    - Registration number uniqueness rule enforced.
- **ARMS-012 (P1, 5 SP)**: Add customer/vehicle search and retrieval endpoints.
  - Acceptance criteria:
    - Search by registration, customer name, phone.
    - Response time target under normal load is near NFR target.
- **ARMS-013 (P2, 3 SP)**: Add cross-branch service history query baseline.
  - Acceptance criteria:
    - Service history endpoint returns branch-tagged entries.

## Sprint 4 (Weeks 7-8): Job Card Lifecycle I

### EPIC-04 Job Card Lifecycle and Workshop Operations
- **ARMS-014 (P1, 8 SP)**: Create digital job card creation workflow.
  - Acceptance criteria:
    - Advisor can create job card at intake.
    - Complaint details and initial diagnostic notes captured.
- **ARMS-015 (P1, 8 SP)**: Implement assignment to bay and technician.
  - Acceptance criteria:
    - Assignment requires valid bay and technician.
    - Assignment action is auditable.
- **ARMS-016 (P1, 5 SP)**: Implement status state machine (Open->Assigned->InProgress->QC->Ready->Closed).
  - Acceptance criteria:
    - Invalid transitions blocked with explicit message.
    - State transitions timestamped.

## Sprint 5 (Weeks 9-10): Job Card Lifecycle II + Workshop Visibility

### EPIC-04 Job Card Lifecycle and Workshop Operations
- **ARMS-017 (P1, 8 SP)**: Build workshop dashboard for queue and status tracking.
  - Acceptance criteria:
    - Managers see active jobs by status and age.
    - Dashboard shows technician and bay workload.
- **ARMS-018 (P2, 5 SP)**: Add technician notes, exception codes, and rework markers.
  - Acceptance criteria:
    - Notes can be appended with author and timestamp.
    - Rework flag appears in dashboard filters.
- **ARMS-019 (P2, 3 SP)**: SLA aging indicators for delayed jobs.
  - Acceptance criteria:
    - Jobs beyond threshold are highlighted.

## Sprint 6 (Weeks 11-12): Inventory Visibility

### EPIC-05 Inventory, Parts Request, and Transfers
- **ARMS-020 (P1, 8 SP)**: Model parts, branch stock, and stock movement events.
  - Acceptance criteria:
    - Stock table supports branch-level quantities.
    - Stock movement history is retained.
- **ARMS-021 (P1, 5 SP)**: Implement stock view APIs and UI screens.
  - Acceptance criteria:
    - Parts team can view stock by branch and part.
- **ARMS-022 (P2, 5 SP)**: Implement low-stock alerts.
  - Acceptance criteria:
    - Threshold-configured alerts visible to authorized roles.

## Sprint 7 (Weeks 13-14): Parts Request and Reservation

### EPIC-05 Inventory, Parts Request, and Transfers
- **ARMS-023 (P1, 8 SP)**: Implement parts request creation from job card.
  - Acceptance criteria:
    - Request references job card and part ID.
    - Request lifecycle status tracked.
- **ARMS-024 (P1, 5 SP)**: Implement parts request approval and reservation.
  - Acceptance criteria:
    - Approved requests reserve stock.
    - Reservation prevents double-allocation.
- **ARMS-025 (P2, 5 SP)**: Implement issue-to-job flow and stock decrement.
  - Acceptance criteria:
    - Issued quantity reconciles with reserved quantity.

## Sprint 8 (Weeks 15-16): Inter-Branch Transfers

### EPIC-05 Inventory, Parts Request, and Transfers
- **ARMS-026 (P1, 8 SP)**: Build inter-branch transfer request workflow.
  - Acceptance criteria:
    - Source and destination branch required.
    - Transfer statuses tracked (Requested, Approved, InTransit, Received).
- **ARMS-027 (P1, 5 SP)**: Build transfer approval and receipt reconciliation.
  - Acceptance criteria:
    - Received quantities update destination stock.
    - Transfer completion auditable end-to-end.
- **ARMS-028 (P2, 3 SP)**: Add transfer latency KPI capture.
  - Acceptance criteria:
    - Transfer time metrics stored for reporting.

## Sprint 9 (Weeks 17-18): Billing Core

### EPIC-06 Billing and Warranty
- **ARMS-029 (P1, 8 SP)**: Implement invoice generation from closed jobs.
  - Acceptance criteria:
    - Labor + parts totals computed correctly.
    - Tax and subtotal breakdown fields included.
- **ARMS-030 (P1, 5 SP)**: Add invoice approval/edit guardrails by role.
  - Acceptance criteria:
    - Unauthorized edits denied.
    - Approved invoices lock key fields.
- **ARMS-031 (P2, 3 SP)**: Generate service summary document.
  - Acceptance criteria:
    - Summary includes performed tasks and used parts.

## Sprint 10 (Weeks 19-20): Warranty Automation

### EPIC-06 Billing and Warranty
- **ARMS-032 (P1, 8 SP)**: Build warranty claim capture model and API.
  - Acceptance criteria:
    - Claim links to job card and required evidence fields.
- **ARMS-033 (P1, 5 SP)**: Generate standardized warranty documentation pack.
  - Acceptance criteria:
    - Required fields completeness validated before generation.
- **ARMS-034 (P2, 5 SP)**: Add warranty status workflow and rejection reason capture.
  - Acceptance criteria:
    - Status transitions auditable.
    - Rejection reason mandatory when status is rejected.

## Sprint 11 (Weeks 21-22): KPI and Executive Reporting

### EPIC-07 Analytics and Management Reporting
- **ARMS-035 (P1, 8 SP)**: Implement KPI pipeline (cycle time, bay utilization, parts usage).
  - Acceptance criteria:
    - KPI definitions documented and query-backed.
- **ARMS-036 (P1, 5 SP)**: Build management dashboard with role-based views.
  - Acceptance criteria:
    - Executives and managers can filter by branch/date range.
- **ARMS-037 (P2, 3 SP)**: Export summary reports.
  - Acceptance criteria:
    - Export works for selected KPI views.

## Sprint 12 (Weeks 23-24): Hardening, Security, and UAT

### EPIC-08 Quality, Security Hardening, and Release Readiness
- **ARMS-038 (P1, 8 SP)**: End-to-end regression suite for core flows.
  - Acceptance criteria:
    - Check-in -> repair -> parts -> billing -> warranty flow passes.
- **ARMS-039 (P1, 5 SP)**: Security hardening (RBAC gaps, validation, audit checks).
  - Acceptance criteria:
    - Security test checklist passed with no open critical issues.
- **ARMS-040 (P1, 5 SP)**: Conduct UAT with service, parts, finance, and managers.
  - Acceptance criteria:
    - UAT sign-off or documented critical fixes planned for Sprint 13.

## Sprint 13 (Weeks 25-26): Go-Live, Hypercare, and Closure

### EPIC-09 Deployment, Rollout, and Hypercare
- **ARMS-041 (P1, 8 SP)**: Execute production deployment and pilot branch cutover.
  - Acceptance criteria:
    - Rollback plan tested before cutover.
    - Pilot branch operational on ARMS.
- **ARMS-042 (P1, 5 SP)**: Monitor incidents and run hypercare support.
  - Acceptance criteria:
    - Daily incident triage in place.
    - Critical incident threshold trend reducing week-over-week.
- **ARMS-043 (P2, 3 SP)**: Produce stabilization and handover report.
  - Acceptance criteria:
    - Lessons learned, KPI baseline, and operational ownership documented.

## 4) Cross-Cutting Technical Tasks (Recurring Each Sprint)

- **ARMS-900 (P1, 3 SP/sprint)**: CI/CD maintenance and pipeline reliability checks.
- **ARMS-901 (P1, 3 SP/sprint)**: Unit/integration test coverage growth and flaky test cleanup.
- **ARMS-902 (P2, 2 SP/sprint)**: Audit log integrity checks for new sensitive actions.
- **ARMS-903 (P2, 2 SP/sprint)**: Documentation updates (API, schema, runbooks).
- **ARMS-904 (P2, 2 SP/sprint)**: Backlog grooming and acceptance criteria refinements.

## 5) Dependency Highlights

- ARMS-006/007 must complete before business modules with role enforcement.
- ARMS-010/011 should complete before ARMS-014 job card creation.
- ARMS-020 must complete before ARMS-023 parts request/reservation.
- ARMS-029 depends on ARMS-016 valid closure state and ARMS-025 issued parts.
- ARMS-033 depends on ARMS-032 warranty model and ARMS-029 billing artifacts.
- ARMS-035 dashboard KPIs depend on event/timestamp data from prior sprints.

## 6) Ready-to-Import Backlog Fields (Jira/Trello)

For each story card, use:
- Story ID
- Epic
- Sprint
- Priority
- Story points
- User story statement
- Acceptance criteria checklist
- Dependencies
- Test notes
- Assignee
- Status

## 7) Sample User Story Format

**Story ID**: ARMS-014  
**Epic**: EPIC-04 Job Card Lifecycle and Workshop Operations  
**Sprint**: Sprint 4  
**Priority**: P1  
**Story points**: 8  
**User Story**: As a service advisor, I want to create a digital job card at intake so that assignment and repair can be tracked from a single source.  
**Acceptance Criteria**:
- Customer and vehicle must be linked to the job card.
- Complaint description is mandatory.
- Created job appears immediately in manager queue.
- Creation event is audited.  
**Dependencies**: ARMS-010, ARMS-011, ARMS-007  
**Test Notes**: API integration tests + UI form validation tests.

---

This backlog is the operational execution list for the ARMS roadmap and should be maintained continuously during sprint planning and retrospectives.
