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

## Receiving real M-Pesa payments (STK push)

The Safaricom Daraja STK push integration is **already wired in**. To start receiving live deposits you edit ONE file on GitHub and add a few secrets on Render.

### 1. Edit one file on GitHub

Open **[`artifacts/api-server/src/config/mpesa.ts`](./artifacts/api-server/src/config/mpesa.ts)** and set your Till number:

```ts
export const MPESA_CONFIG = {
  tillNumber: "5076432",   // ← put YOUR Till (BuyGoods) number here
  accountReference: "BETFITY",
  transactionDesc: "Deposit to BETFITY",
  type: "till",            // or "paybill" if you have a Paybill instead
};
```

Commit, push — that's the only code change required.

### 2. Add the secrets on Render

In **Render → your service → Environment**, add:

| Variable | Where to get it |
| --- | --- |
| `MPESA_CONSUMER_KEY` | https://developer.safaricom.co.ke → My Apps |
| `MPESA_CONSUMER_SECRET` | same place |
| `MPESA_PASSKEY` | emailed by Safaricom when your Till is approved for "Lipa Na M-Pesa Online" |
| `MPESA_HEAD_OFFICE` | (Till only) the Head Office number that owns the Till. Skip for Paybill. |
| `MPESA_ENV` | `sandbox` while testing, then `production` when you go live |
| `PUBLIC_BASE_URL` | e.g. `https://betfity.onrender.com` (used to build the callback URL Safaricom posts to) |

Redeploy. From now on, when a logged-in user picks **M-Pesa** in the deposit dialog, Daraja sends a real STK prompt to their phone; once they enter their PIN, Safaricom posts back to `/api/wallet/mpesa/callback`, the transaction flips to `completed`, and the user's wallet is credited.

If any of those env vars (or the Till number) are missing, the app automatically falls back to the built-in 6-second demo loader so you can keep developing without breaking the UI.

## Admin panel

A full operator dashboard lives at **`/admin`** on the same domain (e.g. `https://betfity.onrender.com/admin`). It shows:

- Live KPIs: total users, total deposits / withdrawals, pending withdrawals, total wagered vs paid out, house P&L.
- Users table with each customer's lifetime deposits, withdrawals and bet count.
- Transactions table with one-click **Approve** / **Reject** buttons for pending withdrawals (Reject auto-refunds the user's wallet).
- Bets table with stake, multiplier, payout and outcome.

Access is gated by a single env var. Set `ADMIN_PHONE` on Render to your own phone number — any of `0712345678`, `+254712345678` or `254712345678` work, the server normalises them. Then register/log in with that phone and visit `/admin`. Anyone else who tries the URL gets an "Access denied" screen and the API returns `403`.

## Note on withdrawals

Outgoing M-Pesa payouts use the **B2C API**, which requires a separate "Bulk Disbursement" approval from Safaricom plus an encrypted security credential. The withdraw flow is intentionally left on the demo loader. Once you have B2C access, replace `scheduleWithdrawCompletion` in `artifacts/api-server/src/lib/payments.ts` with a Daraja `b2c/v1/paymentrequest` call — the rest of the app stays the same.

## Tech

- React 18, Vite, TypeScript, Tailwind CSS, shadcn/ui, Framer Motion, wouter
- Express 5, express-session, connect-pg-simple, bcryptjs
- Drizzle ORM, PostgreSQL
- Orval (codegen), Zod (runtime validation), TanStack Query
- pnpm workspaces

## License

MIT.
