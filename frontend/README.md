# ARMS frontend (React + Vite)

SPA for the Automotive Repair Management System. See the **[repository root README](../README.md)** for full setup, env files, and how the dev proxy works.

Quick start (from this directory):

```bash
npm ci
cp .env.example .env   # optional: tune keys / legacy mode
npm run dev
```

With the default dev setup, API calls go to `/api/...` on the Vite dev server, which proxies to the Nest backend (`VITE_DEV_PROXY_TARGET`, default `http://localhost:3000`).
