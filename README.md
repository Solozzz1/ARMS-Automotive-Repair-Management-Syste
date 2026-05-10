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
- Run `npm run migration:run` in `backend/` so SQLite schema exists.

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

Then sign in at the SPA and use **Staff accounts** to add users for each role.

**After new migrations:** run `cd backend && npm run migration:run` again (or re-run `npm run bootstrap` on a machine that already has `.env` — the script will skip copying and still apply migrations).

## Run locally

**Single command (API + Vite, recommended)** — from repo root:

```bash
npm run dev
```

This runs Nest on `PORT` (default **3000**) and Vite on **5173**, with the SPA proxying `/api` to the backend.

**Or two terminals**

- API: `cd backend && npm run start:dev`
- API (watch mode if your machine supports it): `cd backend && npm run dev:watch`
- SPA: `cd frontend && npm run dev`

URLs: API `http://localhost:3000` (`GET /api/v1/health`, readiness `GET /api/v1/health/ready`). App `http://localhost:5173`.

**Local dev API URL:** you can leave `VITE_API_BASE_URL` unset in `frontend/.env` so the browser calls same-origin `/api` (Vite proxy). If `PORT_AUTO_INCREMENT` moves the API off 3000, set `VITE_DEV_PROXY_TARGET` in `frontend/.env` to match (e.g. `http://localhost:3001`).

## Monorepo scripts (repo root)

| Script | What it runs |
|--------|----------------|
| `npm install` | Installs root dev tooling (e.g. `concurrently` for `npm run dev`) |
| `npm run ci:all` | `npm ci` in `backend/` and `frontend/` |
| `npm run bootstrap` | Copy missing `.env` files from examples; run backend migrations |
| `npm run ensure-super-admin` | Create/update `system_supervisor` login (see `backend/.env` passwords) |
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
- **API not reachable from the browser:** confirm `npm run dev` shows Nest listening; if the API is not on port 3000, set `VITE_DEV_PROXY_TARGET` in `frontend/.env` to the logged URL.
- **Login page shows `Failed to fetch`:** this is a network/connectivity error (not invalid password). Ensure backend is running and `VITE_API_BASE_URL` or Vite proxy target points to the active backend port.
- **Database errors on startup:** from `backend/`, run `npm run migration:run` after pulling new migrations.

## Authentication UX notes

- Staff sign in is via `POST /api/v1/auth/login` from the SPA login page.
- There is currently **no public self-signup page** in the SPA; staff accounts are provisioned by admin roles through `POST /api/v1/auth-access/admin/users`.

## Documentation

- Delivery baseline: `ARMS_Development_Guide.md`
- Product backlog: `Sprint_Backlog_ARMS.md`
- Architecture decisions: `docs/adr/`
