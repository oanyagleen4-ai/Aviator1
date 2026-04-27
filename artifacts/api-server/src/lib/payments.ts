/**
 * Payment provider.
 *
 * - When real M-Pesa credentials are configured (see config/mpesa.ts),
 *   `requestStkPush` actually calls the Daraja API and the transaction
 *   is finalised when Safaricom POSTs to /api/wallet/mpesa/callback.
 *
 * - Otherwise we run a demo flow that simulates the STK push delay so
 *   the UI behaviour is identical and the rest of the app keeps working.
 *
 * Withdrawals still use the demo flow — going live with M-Pesa B2C
 * requires Safaricom's separate "Bulk Disbursement" approval and an
 * encrypted security credential which is out of scope here.
 */
import { eq } from "drizzle-orm";
import {
  db,
  usersTable,
  transactionsTable,
  type Transaction,
} from "@workspace/db";
import { logger } from "./logger";
import { MPESA_CONFIG } from "../config/mpesa";
import { stkPush } from "./mpesa-client";

const DEMO_DEPOSIT_DELAY_MS = 6000;
const DEMO_WITHDRAW_DELAY_MS = 8000;

export function generateCheckoutRef(prefix: string): string {
  const r = Math.random().toString(36).slice(2, 8).toUpperCase();
  const t = Date.now().toString(36).toUpperCase();
  return `${prefix}-${t}-${r}`;
}

export function isLiveMpesaConfigured(): boolean {
  return Boolean(
    MPESA_CONFIG.tillNumber &&
      process.env["MPESA_CONSUMER_KEY"] &&
      process.env["MPESA_CONSUMER_SECRET"] &&
      process.env["MPESA_PASSKEY"],
  );
}

function buildCallbackUrl(reqOrigin?: string): string {
  const base =
    process.env["PUBLIC_BASE_URL"]?.replace(/\/$/, "") ??
    reqOrigin?.replace(/\/$/, "");
  if (!base) {
    throw new Error(
      "PUBLIC_BASE_URL not set and request origin unavailable; " +
        "Safaricom callback URL cannot be built.",
    );
  }
  return `${base}/api/wallet/mpesa/callback`;
}

/** Fire the real STK push. Returns the Daraja CheckoutRequestID. */
export async function requestStkPush(
  amount: number,
  phone: string,
  origin: string,
): Promise<string> {
  const callbackUrl = buildCallbackUrl(origin);
  const result = await stkPush({ amount, phone, callbackUrl });
  return result.CheckoutRequestID;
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
  logger.info({ transactionId }, "Deposit completed");
}

async function failDeposit(transactionId: number): Promise<void> {
  await db
    .update(transactionsTable)
    .set({ status: "failed" })
    .where(eq(transactionsTable.id, transactionId));
  logger.info({ transactionId }, "Deposit failed");
}

async function completeWithdraw(transactionId: number): Promise<void> {
  await db
    .update(transactionsTable)
    .set({ status: "completed" })
    .where(eq(transactionsTable.id, transactionId));
  logger.info({ transactionId }, "Withdraw completed");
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
  logger.info({ transactionId }, "Withdraw failed and refunded");
}

/**
 * Called by the Daraja callback handler when Safaricom confirms the
 * customer accepted (ResultCode 0) or declined the STK prompt.
 */
export async function settleDepositByReference(
  checkoutRequestId: string,
  succeeded: boolean,
): Promise<void> {
  const [tx] = await db
    .select()
    .from(transactionsTable)
    .where(eq(transactionsTable.reference, checkoutRequestId));
  if (!tx) {
    logger.warn({ checkoutRequestId }, "M-Pesa callback for unknown tx");
    return;
  }
  if (tx.status !== "pending") return;
  if (succeeded) {
    await completeDeposit(tx.id);
  } else {
    await failDeposit(tx.id);
  }
}

export function scheduleDepositCompletion(transaction: Transaction): void {
  if (isLiveMpesaConfigured()) return; // real callback will arrive
  setTimeout(() => {
    void completeDeposit(transaction.id);
  }, DEMO_DEPOSIT_DELAY_MS);
}

export function scheduleWithdrawCompletion(transaction: Transaction): void {
  // Withdrawals use the demo loader regardless of M-Pesa setup —
  // see file header for why.
  setTimeout(() => {
    void completeWithdraw(transaction.id);
  }, DEMO_WITHDRAW_DELAY_MS);
}

// Re-exported so an admin tool can manually mark a stuck withdrawal failed.
export { refundWithdraw };
