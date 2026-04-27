# BETFITY Aviator

## Overview

A Kenyan-style crash-game platform (clone of betfity.co.ke). Real session-based auth, PostgreSQL-backed wallet, server-authoritative Aviator game with bet/cashout/lose endpoints, and an M-Pesa-style STK-push deposit flow that today simulates the bank-side delay so the only remaining production work is wiring the Daraja API.

Dark theme: `#201f1f` / `#1a1d29`, green CTAs `#4CAF50`.

## Stack

- **Monorepo**: pnpm workspaces, TypeScript 5.9, Node 24
- **Frontend** (`artifacts/betfity`): React 18, Vite, Tailwind, shadcn/ui, Framer Motion, wouter, TanStack Query
- **Backend** (`artifacts/api-server`): Express 5, express-session + connect-pg-simple, bcryptjs, Drizzle ORM, Pino
- **Codegen**: Orval reads `lib/api-spec/openapi.yaml` and produces `@workspace/api-zod` (Zod schemas) and `@workspace/api-client-react` (React Query hooks)
- **Database**: PostgreSQL via `@workspace/db` (Drizzle)
- **Deploy target**: Render (Blueprint `render.yaml` provisions Postgres + web service)

## Key flows

- **Auth**: phone (`+254[17]\d{8}`) + password, bcrypt-hashed, HttpOnly session cookie. New users start at KES 100.
- **Wallet**: deposit/withdraw create a `pending` transaction with a `DEP-…`/`WD-…` reference. `artifacts/api-server/src/lib/payments.ts` simulates the M-Pesa delay (deposit 6s, withdraw 8s) when `isLiveMpesaConfigured()` is false. Frontend polls `GET /api/wallet/transactions/:id` every 1.5s and shows STK-push-style pending UI.
- **Game**: `/api/game/bet` debits, `/api/game/cashout` credits `amount × multiplier`, `/api/game/lose` marks the active bet lost on crash. All movements recorded as transactions.
- **Live UI**: `/api/game/recent-wins` (masked phones), `/api/game/stats` (active/total players + biggest win today).
- **Admin panel**: `/admin` route in the frontend, `/api/admin/*` on the server. Gated by `ADMIN_PHONE` env var (matched against the logged-in user's normalised phone). Shows overview KPIs, users, transactions (with approve/reject for pending withdrawals — reject refunds the user), and bets.

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks/Zod from OpenAPI
- `pnpm --filter @workspace/db run push` — apply DB schema changes
- `pnpm --filter @workspace/api-server run dev` — run API server (port from `PORT`)
- `pnpm --filter @workspace/betfity run dev` — run frontend (Vite)

## Deployment

`render.yaml` is a Render Blueprint that creates a managed Postgres and a Node web service. Build runs codegen, `db push`, api-server bundle, and frontend build. `scripts/render-start.mjs` boots a single Express process that mounts the api bundle (with `EMBEDDED=1` so it doesn't `listen` itself) and serves the SPA from `artifacts/betfity/dist` with a wildcard fallback. Health check: `/api/healthz`.

To go live with M-Pesa: set `MPESA_*` env vars and replace the body of the deposit/withdraw initiate handlers in `artifacts/api-server/src/routes/wallet.ts` with Daraja STKPush calls; add a callback route that updates the transaction by `reference` (CheckoutRequestID).

## File map

- `artifacts/betfity/src/App.tsx` — page composition
- `artifacts/betfity/src/context/AuthContext.tsx` — auth/session
- `artifacts/betfity/src/components/AviatorGame.tsx` — game loop + bet/cashout
- `artifacts/betfity/src/components/WalletDialog.tsx` — STK-push polling UI
- `artifacts/api-server/src/routes/{auth,wallet,game}.ts` — API
- `artifacts/api-server/src/lib/payments.ts` — STK-push simulator (swap point)
- `artifacts/api-server/src/index.ts` — entry; auto-starts unless `EMBEDDED=1`
- `lib/api-spec/openapi.yaml` — single source of truth for the API
- `lib/db/src/schema/` — Drizzle tables (users, transactions, bets, sessions)
- `render.yaml`, `scripts/render-start.mjs` — Render deploy
