/**
 * ════════════════════════════════════════════════════════════════════════
 *  BETFITY  ·  M-PESA CONFIGURATION
 * ════════════════════════════════════════════════════════════════════════
 *
 *  THIS IS THE ONLY FILE YOU EDIT ON GITHUB to receive payments.
 *  Set `tillNumber` below to your M-Pesa Till (BuyGoods) number.
 *
 *  The API credentials are SECRETS and live in environment variables on
 *  Render (Settings → Environment), NOT in this file:
 *
 *    MPESA_CONSUMER_KEY      ← from https://developer.safaricom.co.ke
 *    MPESA_CONSUMER_SECRET   ← from https://developer.safaricom.co.ke
 *    MPESA_PASSKEY           ← Safaricom emails this when your Till/Paybill
 *                              is approved for "Lipa Na M-Pesa Online"
 *    MPESA_HEAD_OFFICE       ← (BuyGoods only) the Head Office number that
 *                              owns the Till. Leave unset for Paybills.
 *    MPESA_ENV               ← "sandbox" (default) or "production"
 *    PUBLIC_BASE_URL         ← e.g. https://betfity.onrender.com — used to
 *                              build the callback URL Safaricom posts to
 *
 *  When ANY of those env vars OR the till number below are missing, the
 *  app automatically falls back to the built-in demo flow so testing
 *  still works.
 *
 *  ─── HOW TO GO LIVE ────────────────────────────────────────────────────
 *   1. Edit `tillNumber` below, commit, push.
 *   2. On Render → Environment, add the env vars above.
 *   3. Redeploy. Done — real STK push prompts will pop on customer phones.
 *
 * ════════════════════════════════════════════════════════════════════════
 */

export const MPESA_CONFIG = {
  // ─── EDIT THIS LINE ────────────────────────────────────────────────────
  // Your M-Pesa Till (BuyGoods) number. Example: "5076432".
  // Leave as "" to keep the demo flow until you have a real till.
  tillNumber: "",
  // ───────────────────────────────────────────────────────────────────────

  // What customers see on their phone when the STK prompt appears.
  accountReference: "BETFITY",
  transactionDesc: "Deposit to BETFITY",

  // "till" (BuyGoods) or "paybill" — pick whichever Safaricom gave you.
  // For Paybill, also set MPESA_HEAD_OFFICE to your Paybill number.
  type: "till" as "till" | "paybill",
};
