import type { User, Transaction, Bet } from "@workspace/db";
import { isAdminPhone } from "./auth";

export function serializeUser(user: User) {
  return {
    id: user.id,
    phone: user.phone,
    balance: Number(user.balance),
    isAdmin: isAdminPhone(user.phone),
    createdAt: user.createdAt.toISOString(),
  };
}

export function serializeTransaction(tx: Transaction) {
  return {
    id: tx.id,
    type: tx.type,
    amount: Number(tx.amount),
    method: tx.method,
    status: tx.status,
    balanceAfter: Number(tx.balanceAfter),
    reference: tx.reference,
    createdAt: tx.createdAt.toISOString(),
  };
}

export function serializeBet(bet: Bet) {
  return {
    id: bet.id,
    amount: Number(bet.amount),
    multiplier: bet.multiplier == null ? null : Number(bet.multiplier),
    payout: bet.payout == null ? null : Number(bet.payout),
    status: bet.status,
    createdAt: bet.createdAt.toISOString(),
    settledAt: bet.settledAt ? bet.settledAt.toISOString() : null,
  };
}
