import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, usersTable, transactionsTable } from "@workspace/db";
import {
  InitiateDepositBody,
  InitiateWithdrawBody,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/auth";
import { serializeTransaction } from "../lib/serializers";
import {
  generateCheckoutRef,
  scheduleDepositCompletion,
  scheduleWithdrawCompletion,
} from "../lib/payments";

const router: IRouter = Router();

router.get("/wallet/balance", requireAuth, async (req, res): Promise<void> => {
  const userId = req.session.userId!;
  const [user] = await db
    .select({ balance: usersTable.balance })
    .from(usersTable)
    .where(eq(usersTable.id, userId));
  if (!user) {
    res.status(401).json({ error: "Session invalid" });
    return;
  }
  res.json({ balance: Number(user.balance) });
});

router.post(
  "/wallet/deposit/initiate",
  requireAuth,
  async (req, res): Promise<void> => {
    const parsed = InitiateDepositBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const userId = req.session.userId!;
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId));
    if (!user) {
      res.status(401).json({ error: "Session invalid" });
      return;
    }

    const reference = generateCheckoutRef("DEP");
    const [transaction] = await db
      .insert(transactionsTable)
      .values({
        userId,
        type: "deposit",
        amount: parsed.data.amount.toFixed(2),
        method: parsed.data.method,
        status: "pending",
        balanceAfter: Number(user.balance).toFixed(2),
        reference,
      })
      .returning();

    if (!transaction) {
      res.status(500).json({ error: "Failed to create deposit" });
      return;
    }
    scheduleDepositCompletion(transaction);
    req.log.info(
      { userId, amount: parsed.data.amount, reference },
      "Deposit initiated",
    );
    res.json(serializeTransaction(transaction));
  },
);

router.post(
  "/wallet/withdraw/initiate",
  requireAuth,
  async (req, res): Promise<void> => {
    const parsed = InitiateWithdrawBody.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.message });
      return;
    }
    const userId = req.session.userId!;

    const result = await db.transaction(async (tx) => {
      const [user] = await tx
        .select()
        .from(usersTable)
        .where(eq(usersTable.id, userId));
      if (!user) return { error: "session" } as const;

      const balance = Number(user.balance);
      if (balance < parsed.data.amount) {
        return { error: "insufficient" } as const;
      }
      const newBalance = (balance - parsed.data.amount).toFixed(2);
      await tx
        .update(usersTable)
        .set({ balance: newBalance })
        .where(eq(usersTable.id, userId));

      const reference = generateCheckoutRef("WD");
      const [transaction] = await tx
        .insert(transactionsTable)
        .values({
          userId,
          type: "withdraw",
          amount: parsed.data.amount.toFixed(2),
          method: parsed.data.method,
          status: "pending",
          balanceAfter: newBalance,
          reference,
        })
        .returning();
      return { transaction: transaction ?? null } as const;
    });

    if ("error" in result) {
      if (result.error === "session") {
        res.status(401).json({ error: "Session invalid" });
      } else {
        res.status(400).json({ error: "Insufficient balance" });
      }
      return;
    }
    if (!result.transaction) {
      res.status(500).json({ error: "Withdrawal failed" });
      return;
    }
    scheduleWithdrawCompletion(result.transaction);
    req.log.info(
      {
        userId,
        amount: parsed.data.amount,
        reference: result.transaction.reference,
      },
      "Withdraw initiated",
    );
    res.json(serializeTransaction(result.transaction));
  },
);

router.get(
  "/wallet/transactions",
  requireAuth,
  async (req, res): Promise<void> => {
    const userId = req.session.userId!;
    const txs = await db
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.userId, userId))
      .orderBy(desc(transactionsTable.createdAt))
      .limit(50);
    res.json(txs.map(serializeTransaction));
  },
);

router.get(
  "/wallet/transactions/:id",
  requireAuth,
  async (req, res): Promise<void> => {
    const id = Number(req.params["id"]);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }
    const userId = req.session.userId!;
    const [tx] = await db
      .select()
      .from(transactionsTable)
      .where(
        and(
          eq(transactionsTable.id, id),
          eq(transactionsTable.userId, userId),
        ),
      );
    if (!tx) {
      res.status(404).json({ error: "Transaction not found" });
      return;
    }
    res.json(serializeTransaction(tx));
  },
);

export default router;
