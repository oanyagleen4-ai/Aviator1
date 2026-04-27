# BETFITY Aviator

A real-money-ready Kenyan crash-game platform inspired by betfity.co.ke. The frontend is a dark-themed React app with a custom Aviator-style multiplier game; the backend is an Express API with PostgreSQL persistence, session-based auth, and a wallet that simulates M-Pesa STK push end-to-end so the only thing left to wire up is the Daraja API.

## Features

- **Phone + password auth** with bcrypt-hashed credentials and HttpOnly session cookies (PostgreSQL-backed `connect-pg-simple` session store).
- **Wallet** with deposits and withdrawals via M-Pesa, Airtel Money or Card. Every transaction is created as `pending`, then automatically resolved after a short delay (the "demo loader") and the frontend polls `/api/wallet/transactions/:id` for status — exactly the flow you'll need when STK push is plugged in.
- **Aviator game** with server-authoritative bet, cashout and lose endpoints. Bets debit the balance immediately, cashouts credit `amount × multiplier`, crashes mark the bet as lost. All movements are recorded in the `transactions` table.
- **Live UI**: scrolling recent-winners ticker, public live stats (active players, biggest win today), per-user transaction history, per-user bet history, change-password dialog.
- **OpenAPI-driven**: `lib/api-spec/openapi.yaml` is the single source of truth. Zod schemas for request validation and React Query hooks for the frontend are generated automatically.
- **Type-safe everywhere**: shared TypeScript across api-server, frontend, and `@workspace/db` (Drizzle).

## Repository layout

```
artifacts/
  betfity/        React + Vite frontend (the BETFITY site)
  api-server/     Express API (auth, wallet, game)
  mockup-sandbox/ Component preview sandbox (dev only)
lib/
  api-spec/       OpenAPI 3.1 spec + Orval codegen config
  api-zod/        Generated Zod schemas (do not edit by hand)
  api-client-react/ Generated React Query hooks (do not edit by hand)
  db/             Drizzle ORM schema and connection helpers
scripts/
  render-start.mjs  Production entrypoint for Render
render.yaml       Render Blueprint (web service + Postgres)
```

## Local development

Prerequisites: Node 20+, pnpm 9+, a PostgreSQL database.

```bash
# 1. Install dependencies
corepack enable
pnpm install

# 2. Set environment variables (or copy .env.example to .env)
export DATABASE_URL="postgres://..."
export SESSION_SECRET="$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")"

# 3. Generate API code from the OpenAPI spec and push the schema
pnpm --filter @workspace/api-spec run codegen
pnpm --filter @workspace/db run push

# 4. Start the API server (8080) and frontend (5173) in two terminals
PORT=8080 pnpm --filter @workspace/api-server run dev
pnpm --filter @workspace/betfity run dev
```

In the Replit workspace this is wired automatically — both workflows start with the right environment. Visit the frontend URL and use the preview pane.

## Editing the API contract

1. Edit `lib/api-spec/openapi.yaml`.
2. Run `pnpm --filter @workspace/api-spec run codegen` — this regenerates `@workspace/api-zod` and `@workspace/api-client-react`.
3. Run `pnpm run typecheck` to catch breakages, then update route handlers / UI.

## Database changes

Drizzle schemas live in `lib/db/src/schema/`. After editing them:

```bash
pnpm --filter @workspace/db run push
```

This applies changes directly (suitable for development and Render's free Postgres). For a migrations workflow, switch to `drizzle-kit generate`/`migrate`.

## Deploying to Render

The repo includes a [`render.yaml`](./render.yaml) Blueprint that provisions:

1. A managed PostgreSQL database (`betfity-db`).
2. A Node web service that builds both apps, pushes the schema, and serves them on a single port (the API at `/api`, the frontend everywhere else).

Steps:

1. Push the repo to GitHub.
2. In Render, click **New + → Blueprint**, select the repo, and confirm.
3. Render will create the database, the web service, generate `SESSION_SECRET`, and start the deploy.
4. After the first deploy succeeds, open the service URL — the BETFITY site is live.

Render free Postgres expires after 90 days; switch to a paid plan to keep data permanently.

## Going live with M-Pesa

The app uses a clean abstraction in `artifacts/api-server/src/lib/payments.ts`:

- `scheduleDepositCompletion(transaction)` and `scheduleWithdrawCompletion(transaction)` are no-ops in production-with-credentials, so the transaction stays `pending` until the real M-Pesa callback marks it `completed`.
- `isLiveMpesaConfigured()` returns `true` when `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET` and `MPESA_SHORTCODE` are all set.

To go live:

1. Set the M-Pesa env vars on Render (uncomment the block in `render.yaml`).
2. Replace the body of the deposit-initiate route in `artifacts/api-server/src/routes/wallet.ts` with a Daraja `STKPush` request, persist the `CheckoutRequestID` in `transactions.reference`, and respond with the still-`pending` transaction.
3. Add a `POST /api/wallet/mpesa/callback` route that finds the transaction by `CheckoutRequestID` and updates `status` + `balance` based on the M-Pesa result.

The frontend's polling loader, the wallet UI, the transaction history, and the bet flow do not need to change — they already model the real-world async payment lifecycle.

## Tech

- React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion, wouter
- Express 5, express-session, connect-pg-simple, bcryptjs
- Drizzle ORM, PostgreSQL
- Orval (codegen), Zod (runtime validation), TanStack Query
- pnpm workspaces

## License

MIT.
