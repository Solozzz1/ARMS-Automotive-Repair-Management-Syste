# ARMS (Automotive Repair Management System)

Monorepo for CROCO Motors: **NestJS** API, **React** SPA, **SQLite** database (via TypeORM + `sql.js`). Configuration is environment-driven.

## Prerequisites

- Node.js 22+ (matches CI)
- npm 10+ (ships with Node 22)

## First-time setup (development)

From the **repository root**:

```bash
npm install
npm run ci:all
npm run bootstrap
```

`bootstrap` will:

- Create `backend/.env`, `frontend/.env`, and root `.env` **only if they are missing** (from each `*.env.example`).
- Run `npm run migration:run` (repo root or `backend/`) so SQLite schema exists.

Then edit `backend/.env` if needed: align `ARMS_API_KEY` with `frontend/.env` → `VITE_ARMS_API_KEY` when using legacy header mode; set `ARMS_SEED_DEV_PASSWORD` / `ARMS_SEED_DEV_LOGIN_ID` for the optional dev user seed.

**Platform super admin (creates all other staff roles):** in `backend/.env` set `ARMS_SUPER_ADMIN_PASSWORD` (min 8 chars), optionally `ARMS_SUPER_ADMIN_LOGIN_ID` (default `super-admin`). From repo root or `backend/`:

```bash
npm run ensure-super-admin
```

This upserts a `system_supervisor` user (org-wide staff admin). To reset password and re-assert role:

```bash
cd backend
npm run ensure-super-admin -- --force
```

Then sign in at the SPA and use the **Staff** tab (staff directory) to add users for each role.

**Branch admin (`admin` role):** set `ARMS_BRANCH_ADMIN_PASSWORD` in `backend/.env`, then `npm run ensure-branch-admin` (or `cd backend && npm run ensure-branch-admin -- --force` to reset).

| Login id (default) | Role | Purpose |
|--------------------|------|---------|
| `super-admin` (`ARMS_SUPER_ADMIN_LOGIN_ID`) | `system_supervisor` | Org-wide staff administration |
| `branch-admin` (`ARMS_BRANCH_ADMIN_LOGIN_ID`) | `admin` | Branch-scoped administrator |

When `ARMS_SUPER_ADMIN_PASSWORD` / `ARMS_BRANCH_ADMIN_PASSWORD` are set (min 8 characters), `npm run bootstrap` runs the ensure scripts automatically (`--force`). Use the same `backend/.env` for the API and ensure scripts; prefer `SQLITE_PATH` in `backend/.env` only so the API and CLI share one database file.

**Verify auth (automated):** `npm run verify-auth` runs E2E tests for JWT login patterns matching super-admin and branch-admin accounts.

**Verify billing and analytics (automated):** `npm run verify-billing` runs E2E tests for invoices, PDF/HTML documents, warranty claims, repair-to-payment flow, and analytics CSV exports.

**After new migrations:** run `npm run migration:run` from the **repo root** (or `cd backend && npm run migration:run`) after pulling new migrations. You can also re-run `npm run bootstrap` on a machine that already has `.env` — the script will skip copying and still apply migrations.

## Run locally

**Single command (API + Vite, recommended)** — from repo root:

```bash
npm run dev
```

This runs **Nest on port 3000** with **`PORT_AUTO_INCREMENT` disabled for this command** and **Vite with `VITE_DEV_PROXY_TARGET=http://127.0.0.1:3000`**, so the SPA proxy always matches the API. Vite listens on **5173** (or the next free port).

**Or two terminals** (you must keep `PORT` and the proxy target aligned yourself):

- API: `cd backend && npm run start:dev`
- API (watch mode if your machine supports it): `cd backend && npm run dev:watch`
- SPA: `cd frontend && npm run dev`

When you use **`cd frontend && npm run dev` alone**, the backend must already be listening on the URL Vite resolves: `VITE_DEV_PROXY_TARGET` in `frontend/.env` if set, otherwise `PORT` from `backend/.env` (see `frontend/vite.config.ts`), otherwise **`http://127.0.0.1:3000`**.

URLs: API `http://127.0.0.1:3000` or `http://localhost:3000` when on default port (`GET /api/v1/health`, readiness `GET /api/v1/health/ready`). App `http://localhost:5173`.

**Local dev API URL:** leave `VITE_API_BASE_URL` unset so the browser uses same-origin `/api` (Vite proxy). If you change `PORT` in `backend/.env` or set `PORT_AUTO_INCREMENT=true`, set **`VITE_DEV_PROXY_TARGET`** in `frontend/.env` to the same origin (or rely on Vite reading `PORT` from `backend/.env` when `VITE_DEV_PROXY_TARGET` is unset).

**Dashboard UI toggles (optional, `frontend/.env`):** by default the signed-in dashboard hides internal implementation chrome. Set `VITE_SHOW_MODULE_ROADMAP=true` to show the **Module Delivery Tracker** (roadmap cards), or `VITE_SHOW_API_STATUS=true` to show the API health strip when the backend is healthy. See `frontend/.env.example` and `ARMS_Development_Guide.md` §16.3.1.

## Monorepo scripts (repo root)

| Script | What it runs |
|--------|----------------|
| `npm install` | Installs root dev tooling (`concurrently`, `cross-env` for `npm run dev`) |
| `npm run ci:all` | `npm ci` in `backend/` and `frontend/` |
| `npm run bootstrap` | Copy missing `.env` files from examples; run backend migrations |
| `npm run migration:run` | Apply pending SQLite migrations (from repo root or `backend/`) |
| `npm run migration:revert` | Revert last migration batch (`backend/` only) |
| `npm run ensure-super-admin` | Create/update `system_supervisor` login (see `backend/.env` passwords) |
| `npm run ensure-branch-admin` | Create/update branch `admin` login (see `backend/.env`) |
| `npm run verify-auth` | E2E: JWT login for provisioned super-admin and branch-admin patterns |
| `npm run verify-billing` | E2E: billing-warranty, repair-to-payment, analytics-reporting |
| `npm run dev` | **API + SPA** together (watch + Vite) |
| `npm run dev:backend` | `backend` watch only |
| `npm run dev:frontend` | Vite dev server only |
| `npm run build` | Backend + frontend production builds |
| `npm run lint` | ESLint in both packages |
| `npm test` | Backend Jest unit tests + frontend Vitest |

CI (`.github/workflows/ci.yml`) runs backend lint, build, migrations, unit tests, e2e, and frontend lint, **unit tests**, and build.

### Dashboard / role login (automated)

End-to-end coverage for **every ARMS role**: create users, `POST /api/v1/auth/login`, then assert JWT access to the API slices that back each dashboard tab (branches, job cards, workshop, inventory, billing, analytics, compliance, staff admin). From `backend/`:

```bash
npm run test:e2e:dashboard
```

## Troubleshooting (development)

- **Vite uses port 5174 (or another):** allow that origin in backend `CORS_ORIGIN` (comma-separated, no spaces). The templates include `http://localhost:5173,http://localhost:5174`.
- **API not reachable / Vite `ECONNREFUSED` on `/api`:** prefer **`npm run dev` from the repo root** so API and proxy are aligned. If you only run the frontend, start the API first on the resolved proxy target (see **Run locally**). If port 3000 is stuck, run `npm run free-ports` from `backend/` or `frontend/` (see `backend/README.md`).
- **Login page shows `Failed to fetch`:** network error (not invalid password). Confirm the API is running and that `VITE_DEV_PROXY_TARGET` / `backend/.env` `PORT` / root `npm run dev` match.
- **Database errors on startup:** from `backend/`, run `npm run migration:run` after pulling new migrations.

## Authentication UX notes

- Staff sign in is via `POST /api/v1/auth/login` from the SPA login page.
- There is currently **no public self-signup page** in the SPA; staff accounts are provisioned by admin roles through `POST /api/v1/auth-access/admin/users` (use the **Staff** tab in the dashboard when your role allows).

## Documentation

- Delivery baseline: `ARMS_Development_Guide.md`
- Product backlog: `Sprint_Backlog_ARMS.md`
- Architecture decisions: `docs/adr/`
