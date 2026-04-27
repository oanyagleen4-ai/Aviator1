/**
 * Payment provider stub.
 *
 * In demo mode (no STK_PUSH credentials set) this simulates an M-Pesa STK push
 * by returning a fake checkout id immediately, then resolving the transaction
 * to "completed" after a short delay so the frontend's loader behaves exactly
 * the way it will when real credentials are wired up.
 *
 * To go live, set MPESA_CONSUMER_KEY / MPESA_CONSUMER_SECRET / MPESA_SHORTCODE
 * env vars and replace `simulateStkPush` with a real Daraja API call. Nothing
 * else in the app needs to change — the polling/callback flow is the same.
 */
import { eq } from "drizzle-orm";
import {
  db,
  usersTable,
  transactionsTable,
  type Transaction,
} from "@workspace/db";
import { logger } from "./logger";

const DEMO_DEPOSIT_DELAY_MS = 6000;
const DEMO_WITHDRAW_DELAY_MS = 8000;
const DEMO_FAILURE_RATE = 0;

export function generateCheckoutRef(prefix: string): string {
  const r = Math.random().toString(36).slice(2, 8).toUpperCase();
  const t = Date.now().toString(36).toUpperCase();
  return `${prefix}-${t}-${r}`;
}

export function isLiveMpesaConfigured(): boolean {
  return Boolean(
    process.env["MPESA_CONSUMER_KEY"] &&
      process.env["MPESA_CONSUMER_SECRET"] &&
      process.env["MPESA_SHORTCODE"],
  );
}

async function completeDeposit(transactionId: number): Promise<void> {
  await db.transaction(async (tx) => {
    const [pending] = await tx
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.id, transactionId));
    if (!pending || pending.status !== "pending") return;

    const [user] = await tx
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, pending.userId));
    if (!user) return;

    const newBalance = (Number(user.balance) + Number(pending.amount)).toFixed(
      2,
    );
    await tx
      .update(usersTable)
      .set({ balance: newBalance })
      .where(eq(usersTable.id, user.id));
    await tx
      .update(transactionsTable)
      .set({ status: "completed", balanceAfter: newBalance })
      .where(eq(transactionsTable.id, transactionId));
  });
  logger.info({ transactionId }, "Demo deposit completed");
}

async function failDeposit(transactionId: number): Promise<void> {
  await db
    .update(transactionsTable)
    .set({ status: "failed" })
    .where(eq(transactionsTable.id, transactionId));
  logger.info({ transactionId }, "Demo deposit failed");
}

async function completeWithdraw(transactionId: number): Promise<void> {
  // Funds were already debited when the request was initiated.
  await db
    .update(transactionsTable)
    .set({ status: "completed" })
    .where(eq(transactionsTable.id, transactionId));
  logger.info({ transactionId }, "Demo withdraw completed");
}

async function refundWithdraw(transactionId: number): Promise<void> {
  await db.transaction(async (tx) => {
    const [pending] = await tx
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.id, transactionId));
    if (!pending || pending.status !== "pending") return;

    const [user] = await tx
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, pending.userId));
    if (!user) return;

    const newBalance = (Number(user.balance) + Number(pending.amount)).toFixed(
      2,
    );
    await tx
      .update(usersTable)
      .set({ balance: newBalance })
      .where(eq(usersTable.id, user.id));
    await tx
      .update(transactionsTable)
      .set({ status: "failed", balanceAfter: newBalance })
      .where(eq(transactionsTable.id, transactionId));
  });
  logger.info({ transactionId }, "Demo withdraw failed and refunded");
}

export function scheduleDepositCompletion(transaction: Transaction): void {
  if (isLiveMpesaConfigured()) return; // real callback will arrive
  setTimeout(() => {
    if (Math.random() < DEMO_FAILURE_RATE) {
      void failDeposit(transaction.id);
    } else {
      void completeDeposit(transaction.id);
    }
  }, DEMO_DEPOSIT_DELAY_MS);
}

export function scheduleWithdrawCompletion(transaction: Transaction): void {
  if (isLiveMpesaConfigured()) return;
  setTimeout(() => {
    if (Math.random() < DEMO_FAILURE_RATE) {
      void refundWithdraw(transaction.id);
    } else {
      void completeWithdraw(transaction.id);
    }
  }, DEMO_WITHDRAW_DELAY_MS);
}
