# ARMS Development Guide

## 1) Executive Implementation Summary

This guide translates Chapters 1, 2, and 3 into a practical delivery blueprint for building the Automotive Repair Management System (ARMS) for CROCO Motors using:
- Backend: Node.js API (NestJS preferred)
- Frontend: React
- Database: SQLite (only)

The guide is designed for systematic, incremental agile delivery over 26 weeks with strict governance, quality gates, risk controls, and measurable business outcomes.

## 2) Scope Baseline and Assumptions

### 2.1 In Scope (from Chapter 1 objectives and Chapter 3 requirements)
- Customer and vehicle registration with cross-branch service history access.
- Digital job card lifecycle: create, assign, update, close.
- Workshop dashboard: status tracking, bay utilization, technician allocation.
- Parts inventory visibility, low stock alerts, inter-branch transfer workflow.
- Invoicing and standardized warranty documentation.
- KPI dashboards and reports for cycle time, parts usage, and service performance.
- Role-based access control, authentication, and audit trails.

### 2.2 Out of Scope (initial release)
- Native mobile app (web responsive only in this phase).
- Third-party ERP replacement.
- AI/ML fault prediction (deferred to a later optimization phase).

### 2.3 Non-Negotiable Constraints
- SQLite is the only database.
- All environment/system configuration is managed via `.env`.
- Single integrated ARMS platform for all branches and franchises.

## 3) Requirements Traceability Matrix

| Chapter 1 Objective | Chapter 3 Requirement Mapping | ARMS Module | Primary Sprint Window | Acceptance Signal |
|---|---|---|---|---|
| Register/update/retrieve customer + vehicle with cross-branch history | FR1 + data-quality controls | Customer & Vehicle Master Data | Sprints 2-4 | Cross-branch record retrieval in <3 seconds for normal load |
| Digital job card + live dashboard for assignment/status/bays | FR2 + FR3 + visibility gaps in process analysis | Job Lifecycle + Workshop Dashboard | Sprints 4-7 | End-to-end status trace with timestamps and role attribution |
| Inventory monitoring + low-stock + stock transfers | FR4 + bottleneck findings on parts coordination | Inventory & Parts Fulfillment | Sprints 6-9 | Real-time stock view, branch transfer request/approval workflow functional |
| Automated invoice + standardized warranty docs | FR5 + FR6 + warranty documentation weaknesses | Billing & Warranty | Sprints 8-11 | Invoice generated from closed job card; warranty pack generated with audit fields |
| KPI dashboard for cycle time, bay use, parts usage | FR7 + NFR performance/reporting | Analytics & Reporting | Sprints 10-12 | Management dashboard with agreed KPI tiles and exportable summary |
| AuthN/AuthZ + audit logs | FR8 + security NFR | Security Foundation | Sprints 1-3 and hardening in 12-13 | RBAC enforcement + privileged actions audited |

## 4) Target Architecture (Node + React + SQLite)

## 4.1 Logical Architecture
- **Client layer:** React SPA for service advisors, service managers, technicians, parts team, finance, and executives.
- **API layer:** Node.js (NestJS) modular REST API with domain modules and shared auth/audit middleware.
- **Data layer:** SQLite as the system of record; migration-managed schema evolution.
- **Integration boundary:** API-ready endpoints for future integrations (fleet systems, manufacturer portals).
- **Ops layer:** CI/CD pipeline, centralized logs, monitoring, backups, and incident alerting.

## 4.2 Suggested Module Boundaries
- `auth-access`: login, role policy, session/token handling, MFA for privileged users.
- `customer-vehicle`: customer profile, vehicle profile, branch-agnostic service linkage.
- `job-cards`: intake, assignment, status transitions, technician notes, QC checkpoints.
- `workshop-ops`: bay utilization, active queue, SLA aging, workload balancing views.
- `inventory-parts`: stock by branch, reservations, requisitions, transfer approvals, reorder triggers.
- `billing-warranty`: invoice generation, labor/parts rollup, warranty evidence packaging.
- `analytics-reporting`: KPI computations, snapshots, branch comparative reports.
- `audit-governance`: immutable audit event capture and retrieval.

## 4.3 Data Architecture Principles
- Use strict primary and foreign keys for customer, vehicle, branch, job card, parts, invoice, and warranty entities.
- Enforce branch-aware unique constraints where needed (for example local stock records).
- Maintain event timestamps for every major status transition.
- Use migration scripts for all schema changes; no manual production schema edits.

## 4.4 Environment Strategy
- `dev`, `test`, `staging`, `prod` with separate SQLite database files per environment.
- `.env` controls secrets and per-environment configuration.
- Mandatory backup and restore drills before go-live.

## 5) Delivery Model: 26-Week Agile Execution

Cadence:
- 13 sprints, 2 weeks each.
- Weekly squad stand-up + fortnightly steering review.
- Phase gates aligned to M1-M5 from Chapter 2.

### Sprint Roadmap

| Sprint | Theme | Primary Deliverables | Exit Criteria |
|---|---|---|---|
| S1 (W1-2) | Initiation + foundation | Repo setup, coding standards, CI baseline, architecture decision records | CI green; scope baseline signed |
| S2 (W3-4) | Auth and branch context | Authentication, roles, branch model, audit event skeleton | RBAC basic policy tests pass |
| S3 (W5-6) | Customer/vehicle core | CRUD + validation + search + cross-branch lookup | UAT demo for front-desk intake |
| S4 (W7-8) | Job card lifecycle I | Job create/assign/status states + state machine rules | End-to-end create->assign->start flow validated |
| S5 (W9-10) | Job card lifecycle II | Technician notes, exceptions, status history timeline | Signed design/data model milestone (M2) |
| S6 (W11-12) | Inventory visibility | Stock model, branch stock views, low-stock alerts | Stock visibility accuracy confirmed against sample data |
| S7 (W13-14) | Parts workflow | Parts request/approval/reservation and issue flow | Parts request latency KPI available |
| S8 (W15-16) | Inter-branch fulfillment | Transfer workflows, transfer states, audit trail | Transfer traceability and reconciliation pass |
| S9 (W17-18) | Billing core | Invoice computation and close-out controls | Billing calculation test set passes |
| S10 (W19-20) | Warranty automation | Warranty support document generation and evidence pack | Warranty pack completeness checklist pass |
| S11 (W21-22) | KPI analytics | Dashboard metrics and branch-level reporting | M3 quality evidence complete |
| S12 (W23-24) | Hardening and UAT | Security tests, performance tuning, UAT fixes | UAT sign-off and deployment readiness |
| S13 (W25-26) | Go-live + stabilization | Production rollout, hypercare, closure report | M4/M5 criteria satisfied |

## 6) Agile Backlog Governance

## 6.1 Definition of Ready (DoR)
A user story can enter a sprint only if:
- Business value is stated and mapped to objective/requirement.
- Acceptance criteria are testable.
- Data impact is identified (tables/fields/validation).
- Security impact is identified (role access and audit requirements).
- Dependencies and external assumptions are known.

## 6.2 Definition of Done (DoD)
A story is done only if:
- Code reviewed and merged via pull request.
- Unit tests and integration tests pass in CI.
- API contract and UI behavior validated against acceptance criteria.
- Audit logging implemented for sensitive actions.
- Documentation updated (API, schema, operational note).

## 7) Engineering Standards

- Trunk-based or short-lived feature branches with mandatory PR review.
- Conventional commit style for readable release notes.
- Database changes through migration files only.
- API versioning policy from first externalized endpoint.
- Static analysis and lint checks mandatory in CI.
- No direct edits in production data without approved incident/change process.

## 8) Quality Strategy and Release Gates

## 8.1 Test Pyramid
- **Unit tests:** services, validators, business rules.
- **Integration tests:** API + SQLite + auth.
- **System/E2E tests:** key workflows across modules.
- **Security tests:** access control, input validation, audit integrity.
- **UAT:** role-based business scenario walkthroughs with stakeholder representatives.

## 8.2 Core Regression Suite (must always pass)
- Customer check-in and vehicle linkage.
- Job card creation to closure lifecycle.
- Parts request to issue/transfer lifecycle.
- Invoice generation from completed jobs.
- Warranty package generation with required evidence.
- Executive dashboard KPI refresh.

## 8.3 Release Gates
- **Gate A (Design Complete / M2):** Architecture + schema + threat model signed off.
- **Gate B (Quality Complete / M3):** Unit + integration + system + security evidence complete.
- **Gate C (Go-Live / M4):** Migration rehearsed, rollback tested, support roster active.
- **Gate D (Stabilization / M5):** Incident trend below threshold, KPI baselines measured.

## 9) Security, Compliance, and Data Governance

- Role-based access with least privilege.
- MFA for privileged roles (admins, finance approvers, system supervisors).
- Immutable audit logs for critical events (status changes, approvals, billing edits, warranty submissions).
- Encryption in transit and secure secret handling from `.env`/secret manager patterns.
- Daily database backups with periodic restore validation.
- Data retention and PII masking in non-production environments.

## 10) Risk Control Playbook (Chapter 2 Risk IDs)

| Risk ID | Risk | Control Strategy | Trigger Threshold | Response Owner |
|---|---|---|---|---|
| R1 | Data migration quality | Staged migration, reconciliation scripts, sign-off per batch | >2% reconciliation mismatch | Data lead + QA |
| R2 | Change resistance | Super-user champions, role training, floor support | Training completion <90% | Change lead |
| R3 | Connectivity outages | Retry queue, offline-safe transaction patterns, dual links for priority branches | Repeated sync backlog > agreed SLA | Infra lead |
| R4 | Security/privacy breach | RBAC, MFA, log monitoring, incident runbook | Failed login spikes / suspicious audit events | Security owner |
| R5 | Scope creep | Change control board and baseline scope lock | Unplanned sprint load >15% | PM + Product owner |
| R6 | Vendor/supply delays | Early procurement and alternate supplier list | Hardware lead time risk flagged | Operations manager |

Risk review cadence:
- Weekly project-level review.
- Fortnightly steering committee escalation.

## 11) Deployment, Migration, and Rollout Strategy

## 11.1 Deployment Flow
- Pre-prod dry run -> pilot branch rollout -> controlled multi-branch rollout.
- Blue/green or rolling approach depending on hosting constraints.
- Zero-downtime preference for API upgrades when feasible.

## 11.2 Data Migration
- Extract legacy records from branch sources (paper-to-digital where needed).
- Normalize and validate IDs, mandatory fields, and referential integrity.
- Run rehearsal migrations before production cutover.
- Capture signed migration reconciliation reports.

## 11.3 Rollout Sequence
1. Pilot at one branch with mixed workload.
2. Measure incident rate, turnaround impact, and data quality.
3. Roll out to remaining branches in waves.
4. Maintain branch hypercare for at least two full service cycles after each wave.

## 12) Stabilization and Hypercare

Hypercare window (first 4-6 weeks post go-live):
- Daily triage of production incidents.
- War-room support during peak service hours.
- Priority fixes for workflow blockers.
- Weekly KPI review against baseline.

Exit criteria for hypercare:
- Critical incidents below threshold for 2 consecutive weeks.
- Core workflows stable with no unresolved severity-1 defects.
- Users complete role confidence checks and refresher support demand drops.

## 13) KPI and Benefits Realization Model

Track the following monthly from go-live:
- Mean repair cycle time.
- Bay utilization percentage.
- Parts stock-out incidence rate.
- Warranty claim rejection rate.
- Invoice turnaround time.
- Fleet billing consolidation cycle time.
- User adoption metrics by role.

Benefits governance:
- Compare actuals vs Chapter 2 projected value assumptions.
- Recalibrate processes where benefits lag.
- Maintain auditable KPI definitions and data lineage.

## 14) RACI (Lean Governance)

| Function | Product Owner | PM | Tech Lead | QA Lead | Change Lead | Branch Manager |
|---|---|---|---|---|---|---|
| Backlog prioritization | A | C | C | C | C | C |
| Sprint execution | C | A | R | R | C | I |
| Quality gate approval | C | A | R | R | I | I |
| Training readiness | I | C | I | I | A/R | C |
| Go-live decision | C | A | R | R | C | C |

Legend: R = Responsible, A = Accountable, C = Consulted, I = Informed.

## 15) Practical Next Actions (Week 1 Start)

1. Confirm final role matrix and branch pilot site.
2. Approve architecture decision records and CI quality baseline.
3. Finalize prioritized product backlog from this guide.
4. Start Sprint 1 with foundations and risk-control instrumentation.
5. Enforce milestone sign-off discipline (M1-M5) before phase exits.

---

This document is the execution baseline for ARMS and should be version-controlled. Any scope or architecture change must pass formal change control and maintain traceability to business objectives.


 start cleaning up the large single-file frontend into smaller components without changing behavior.