# ARMS (Automotive Repair Management System)

Monorepo for CROCO Motors: **NestJS** API, **React** SPA, **SQLite** database (via TypeORM + `better-sqlite3`). Configuration is environment-driven (see `.env.example`).

## Prerequisites

- Node.js 22+ (LTS recommended)

## Configuration

Copy `.env.example` to `.env` (repo root and/or `backend/` — the API loads both paths).

Set `SQLITE_PATH` to your database file (default `./arms.sqlite` under `backend/` when cwd is `backend/`). If you use a nested path (for example `./data/arms.sqlite`), create the directory first so the file can be created.

## Backend

```bash
cd backend
npm ci
npm run migration:run
npm run start:dev
```

API listens on `PORT` (default `3000`).

## Frontend

```bash
cd frontend
npm ci
npm run dev
```

## Quality gates (matches CI)

```bash
npm run lint
npm run build
npm test
```

(`npm test` at the repo root runs backend unit tests and a frontend production build smoke check.)

## Documentation

- Delivery baseline: `ARMS_Development_Guide.md`
- Product backlog: `Sprint_Backlog_ARMS.md`
- Architecture decisions: `docs/adr/`
