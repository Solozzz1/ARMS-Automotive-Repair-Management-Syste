# ADR 0001: Technology stack (Node, React, SQLite)

## Status

Accepted (amended from PostgreSQL baseline)

## Context

ARMS must integrate workshop operations, inventory, billing, and reporting across CROCO Motors branches. The thesis planning phase (Chapter 2) originally targeted PostgreSQL; the implementation was switched to **SQLite** for a simpler local and single-file deployment model while keeping relational schema and migrations.

## Decision

- **Backend:** Node.js with **NestJS** (modular HTTP API, dependency injection, testability).
- **Frontend:** **React** SPA (role-based UX, responsive web for the initial release).
- **Database:** **SQLite** as the system of record via TypeORM and **`sql.js`** (no native Node addon; avoids ABI mismatches across Node versions), with migration-managed schema evolution. Connection settings use **`SQLITE_PATH`** from the environment (see `.env.example`).

## Consequences

- Positive: No separate database server for development; easy backup (copy the `.sqlite` file); still relational and migration-driven.
- Negative: SQLite has different concurrency and operational characteristics than a dedicated server (PostgreSQL). If multi-writer production scale is required later, plan a driver/schema review and migration strategy.
