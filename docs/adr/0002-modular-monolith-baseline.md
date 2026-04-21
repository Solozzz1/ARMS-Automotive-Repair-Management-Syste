# ADR 0002: Modular monolith baseline

## Status

Accepted

## Context

Early sprints must deliver value quickly while keeping governance, security, and traceability manageable. A distributed microservice architecture would increase operational load before domain boundaries are fully validated in production.

## Decision

Implement ARMS as a **modular monolith**:

- One NestJS application with **domain modules** (auth, customer-vehicle, job cards, inventory, billing, analytics, audit) as described in `ARMS_Development_Guide.md`.
- Clear module boundaries and **API versioning** readiness for future extraction or integrations.
- **SQLite** (single file per environment) remains the logical database in the initial phase; schema organized by domain tables and migrations.

## Consequences

- Positive: Simpler deployment and local development; easier cross-module transactions and consistency.
- Negative: Scale-out story may later require selective extraction; teams must enforce module boundaries through code review and lint/architecture rules.
