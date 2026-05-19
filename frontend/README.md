# ARMS frontend (React + Vite)

SPA for the Automotive Repair Management System. See the **[repository root README](../README.md)** for full setup, env files, and how the dev proxy works.

Quick start (from this directory):

```bash
npm ci
cp .env.example .env   # optional: tune keys / legacy mode
npm run dev
```

With the default dev setup, API calls go to `/api/...` on the Vite dev server, which proxies to the Nest backend. The proxy target is **`VITE_DEV_PROXY_TARGET`** if set, else **`PORT`** read from **`../backend/.env`**, else **`http://127.0.0.1:3000`** (see `vite.config.ts`). From the **repo root**, `npm run dev` forces API and proxy to port **3000**.

To release ports **3000** / **3001** (or others) from this folder: `npm run free-ports` or `node ./scripts/free-dev-ports.js 3000 3001 3002` — the script forwards to `backend/scripts/free-dev-ports.js`.

If login shows `Failed to fetch`, the SPA cannot reach the API origin. Check backend startup logs for the active port and align either:
- `VITE_API_BASE_URL=http://localhost:<active-port>`; or
- `VITE_DEV_PROXY_TARGET=http://localhost:<active-port>` while keeping `VITE_API_BASE_URL` unset.
