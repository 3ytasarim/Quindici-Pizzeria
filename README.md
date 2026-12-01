# Quindici Trattoria Pizzeria

Website, admin panel and API for Quindici Trattoria Pizzeria (Ludwigsburg).

## Stack

- pnpm workspaces, Node.js, TypeScript
- `artifacts/quindici` — website + admin panel (React, Vite, Tailwind, wouter)
- `artifacts/api-server` — API (Express 5, PostgreSQL via Drizzle ORM, e-mail via Resend)
- `artifacts/quindici-mobile` — Expo app (menu, reservation, contact)
- `lib/db` (Drizzle schema), `lib/api-spec` (OpenAPI), `lib/api-zod`, `lib/api-client-react` (generated)

All data and uploads (menu, events, PDFs, images) live in PostgreSQL — there is no external object storage.

## Setup

```bash
pnpm install
cp .env.example .env        # fill in DATABASE_URL, SESSION_SECRET, ADMIN_*, RESEND_API_KEY, …
pnpm --filter @workspace/db run push   # create / update the database schema
```

## Run & build

| Task | Command |
| --- | --- |
| API (build + start) | `PORT=8080 pnpm --filter @workspace/api-server run dev` |
| Website (dev) | `PORT=5173 BASE_PATH=/ pnpm --filter @workspace/quindici run dev` |
| Website (build) | `PORT=5173 BASE_PATH=/ pnpm --filter @workspace/quindici run build` |
| Typecheck everything | `pnpm run typecheck` |
| API tests | `pnpm --filter @workspace/api-server run test` |
| Regenerate API hooks / Zod schemas | `pnpm --filter @workspace/api-spec run codegen` |

The website calls the API under `/api/…` on the same origin, so in every environment `/api` must be
routed to the API server (reverse proxy). The Vite dev server has no proxy configured.

## Admin panel

`/admin` — sign in with `ADMIN_USERNAME` / `ADMIN_PASSWORD`. After 5 failed attempts an IP is locked
for 15 minutes (kept in memory — restarting the API clears it).

Managed there: Mittagstisch PDF, Sonderaktion PDF (+ button label), reservations, Speisekarte,
Lieblingsgerichte, Feiern & Events (order + active/inactive), contact data, Instagram feed, SEO.
