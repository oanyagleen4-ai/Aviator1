/**
 * Safaricom Daraja API client (OAuth + Lipa Na M-Pesa Online STK Push).
 * Implements: https://developer.safaricom.co.ke/APIs
 */
import { logger } from "./logger";
import { MPESA_CONFIG } from "../config/mpesa";

const SANDBOX_BASE = "https://sandbox.safaricom.co.ke";
const PRODUCTION_BASE = "https://api.safaricom.co.ke";

function baseUrl(): string {
  const env = process.env["MPESA_ENV"] ?? "sandbox";
  return env === "production" ? PRODUCTION_BASE : SANDBOX_BASE;
}

function headOfficeShortcode(): string {
  // For BuyGoods (Till), Safaricom requires the Head Office number that
  // owns the till. For Paybill, the Paybill number is itself the shortcode.
  const ho = process.env["MPESA_HEAD_OFFICE"];
  if (ho && ho.trim()) return ho.trim();
  return MPESA_CONFIG.tillNumber;
}

function transactionType(): "CustomerBuyGoodsOnline" | "CustomerPayBillOnline" {
  return MPESA_CONFIG.type === "paybill"
    ? "CustomerPayBillOnline"
    : "CustomerBuyGoodsOnline";
}

let cachedToken: { token: string; expiresAt: number } | null = null;

export async function getAccessToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now() + 5000) {
    return cachedToken.token;
  }
  const key = process.env["MPESA_CONSUMER_KEY"];
  const secret = process.env["MPESA_CONSUMER_SECRET"];
  if (!key || !secret) {
    throw new Error("MPESA_CONSUMER_KEY / MPESA_CONSUMER_SECRET not set");
  }
  const auth = Buffer.from(`${key}:${secret}`).toString("base64");
  const resp = await fetch(
    `${baseUrl()}/oauth/v1/generate?grant_type=client_credentials`,
    { headers: { Authorization: `Basic ${auth}` } },
  );
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Daraja OAuth failed: ${resp.status} ${text}`);
  }
  const data = (await resp.json()) as {
    access_token: string;
    expires_in: string | number;
  };
  cachedToken = {
    token: data.access_token,
    expiresAt: Date.now() + Number(data.expires_in) * 1000,
  };
  return data.access_token;
}

function buildTimestamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    d.getFullYear().toString() +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    pad(d.getHours()) +
    pad(d.getMinutes()) +
    pad(d.getSeconds())
  );
}

export function normalizeForDaraja(phone: string): string {
  // Daraja wants 2547XXXXXXXX (no +, no leading 0).
  let p = phone.replace(/\s+/g, "").replace(/^\+/, "");
  if (p.startsWith("0")) p = "254" + p.slice(1);
  if (p.startsWith("7") || p.startsWith("1")) p = "254" + p;
  return p;
}

export interface StkPushArgs {
  amount: number;
  phone: string; // any Kenyan format; we normalize
  callbackUrl: string;
  accountReference?: string;
  transactionDesc?: string;
}

export interface StkPushResponse {
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResponseCode: string;
  ResponseDescription: string;
  CustomerMessage: string;
}

export async function stkPush(args: StkPushArgs): Promise<StkPushResponse> {
  const passkey = process.env["MPESA_PASSKEY"];
  if (!passkey) throw new Error("MPESA_PASSKEY not set");
  if (!MPESA_CONFIG.tillNumber) {
    throw new Error("Till number not configured in config/mpesa.ts");
  }

  const ho = headOfficeShortcode();
  const ts = buildTimestamp();
  const password = Buffer.from(`${ho}${passkey}${ts}`).toString("base64");
  const phone = normalizeForDaraja(args.phone);

  const body = {
    BusinessShortCode: ho,
    Password: password,
    Timestamp: ts,
    TransactionType: transactionType(),
    Amount: Math.max(1, Math.round(args.amount)),
    PartyA: phone,
    PartyB:
      MPESA_CONFIG.type === "paybill" ? ho : MPESA_CONFIG.tillNumber,
    PhoneNumber: phone,
    CallBackURL: args.callbackUrl,
    AccountReference: (
      args.accountReference ?? MPESA_CONFIG.accountReference
    ).slice(0, 12),
    TransactionDesc: (
      args.transactionDesc ?? MPESA_CONFIG.transactionDesc
    ).slice(0, 13),
  };

  const token = await getAccessToken();
  const resp = await fetch(`${baseUrl()}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const data = (await resp.json()) as StkPushResponse & {
    errorCode?: string;
    errorMessage?: string;
  };
  if (!resp.ok || data.ResponseCode !== "0") {
    logger.error({ data, body: { ...body, Password: "***" } }, "STK push failed");
    throw new Error(
      data.errorMessage || data.ResponseDescription || "STK push failed",
    );
  }
  return data;
}

/**
 * Shape of the body Safaricom POSTs to our CallBackURL after the customer
 * accepts/declines the STK prompt.
 */
export interface StkCallbackBody {
  Body: {
    stkCallback: {
      MerchantRequestID: string;
      CheckoutRequestID: string;
      ResultCode: number;
      ResultDesc: string;
      CallbackMetadata?: {
        Item: Array<{ Name: string; Value?: string | number }>;
      };
    };
  };
}
