# ARMS frontend (React + Vite)

SPA for the Automotive Repair Management System. See the **[repository root README](../README.md)** for full setup, env files, and how the dev proxy works.

Quick start (from this directory):

```bash
npm ci
cp .env.example .env   # optional: tune keys / legacy mode
npm run dev
```

With the default dev setup, API calls go to `/api/...` on the Vite dev server, which proxies to the Nest backend (`VITE_DEV_PROXY_TARGET`, default `http://localhost:3000`).

If login shows `Failed to fetch`, the SPA cannot reach the API origin. Check backend startup logs for the active port and align either:
- `VITE_API_BASE_URL=http://localhost:<active-port>`; or
- `VITE_DEV_PROXY_TARGET=http://localhost:<active-port>` while keeping `VITE_API_BASE_URL` unset.
