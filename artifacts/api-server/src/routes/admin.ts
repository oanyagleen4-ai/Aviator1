import { Router, type IRouter } from "express";
import { and, desc, eq, sql } from "drizzle-orm";
import { db, usersTable, transactionsTable, betsTable } from "@workspace/db";
import { requireAdmin } from "../lib/auth";

const router: IRouter = Router();

router.get("/admin/overview", requireAdmin, async (_req, res) => {
  const [{ totalUsers }] = await db
    .select({ totalUsers: sql<number>`count(*)::int` })
    .from(usersTable);

  const depositAgg = await db
    .select({
      count: sql<number>`count(*)::int`,
      sum: sql<string>`coalesce(sum(amount), 0)::text`,
    })
    .from(transactionsTable)
    .where(
      and(
        eq(transactionsTable.type, "deposit"),
        eq(transactionsTable.status, "completed"),
      ),
    );

  const withdrawAgg = await db
    .select({
      count: sql<number>`count(*)::int`,
      sum: sql<string>`coalesce(sum(amount), 0)::text`,
    })
    .from(transactionsTable)
    .where(
      and(
        eq(transactionsTable.type, "withdraw"),
        eq(transactionsTable.status, "completed"),
      ),
    );

  const [{ pendingWithdrawals }] = await db
    .select({ pendingWithdrawals: sql<number>`count(*)::int` })
    .from(transactionsTable)
    .where(
      and(
        eq(transactionsTable.type, "withdraw"),
        eq(transactionsTable.status, "pending"),
      ),
    );

  const betAgg = await db
    .select({
      count: sql<number>`count(*)::int`,
      wagered: sql<string>`coalesce(sum(amount), 0)::text`,
      paidOut: sql<string>`coalesce(sum(payout) filter (where status = 'won'), 0)::text`,
    })
    .from(betsTable);

  const wagered = Number(betAgg[0]?.wagered ?? "0");
  const paidOut = Number(betAgg[0]?.paidOut ?? "0");

  res.json({
    totalUsers,
    totalDepositsCount: depositAgg[0]?.count ?? 0,
    totalDepositsAmount: Number(depositAgg[0]?.sum ?? "0"),
    totalWithdrawalsCount: withdrawAgg[0]?.count ?? 0,
    totalWithdrawalsAmount: Number(withdrawAgg[0]?.sum ?? "0"),
    pendingWithdrawals,
    totalBets: betAgg[0]?.count ?? 0,
    totalWagered: wagered,
    totalPaidOut: paidOut,
    houseEdge: wagered - paidOut,
  });
});

router.get("/admin/users", requireAdmin, async (_req, res) => {
  const rows = await db
    .select({
      id: usersTable.id,
      phone: usersTable.phone,
      balance: usersTable.balance,
      createdAt: usersTable.createdAt,
      totalDeposited: sql<string>`coalesce((
        select sum(amount) from transactions
        where user_id = ${usersTable.id}
          and type = 'deposit'
          and status = 'completed'
      ), 0)::text`,
      totalWithdrawn: sql<string>`coalesce((
        select sum(amount) from transactions
        where user_id = ${usersTable.id}
          and type = 'withdraw'
          and status = 'completed'
      ), 0)::text`,
      betsPlaced: sql<number>`(
        select count(*)::int from bets where user_id = ${usersTable.id}
      )`,
    })
    .from(usersTable)
    .orderBy(desc(usersTable.createdAt))
    .limit(200);

  res.json(
    rows.map((r) => ({
      id: r.id,
      phone: r.phone,
      balance: Number(r.balance),
      createdAt: r.createdAt.toISOString(),
      totalDeposited: Number(r.totalDeposited),
      totalWithdrawn: Number(r.totalWithdrawn),
      betsPlaced: r.betsPlaced,
    })),
  );
});

router.get("/admin/transactions", requireAdmin, async (req, res) => {
  const status = req.query["status"] as string | undefined;
  const type = req.query["type"] as string | undefined;
  const conditions = [] as ReturnType<typeof eq>[];
  if (status) conditions.push(eq(transactionsTable.status, status));
  if (type) conditions.push(eq(transactionsTable.type, type));

  const rows = await db
    .select({
      id: transactionsTable.id,
      userId: transactionsTable.userId,
      userPhone: usersTable.phone,
      type: transactionsTable.type,
      amount: transactionsTable.amount,
      method: transactionsTable.method,
      status: transactionsTable.status,
      balanceAfter: transactionsTable.balanceAfter,
      reference: transactionsTable.reference,
      createdAt: transactionsTable.createdAt,
    })
    .from(transactionsTable)
    .innerJoin(usersTable, eq(transactionsTable.userId, usersTable.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(transactionsTable.createdAt))
    .limit(200);

  res.json(
    rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      userPhone: r.userPhone,
      type: r.type,
      amount: Number(r.amount),
      method: r.method,
      status: r.status,
      balanceAfter: Number(r.balanceAfter),
      reference: r.reference,
      createdAt: r.createdAt.toISOString(),
    })),
  );
});

router.post(
  "/admin/transactions/:id/approve",
  requireAdmin,
  async (req, res): Promise<void> => {
    const id = Number(req.params["id"]);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }
    const [tx] = await db
      .select()
      .from(transactionsTable)
      .where(eq(transactionsTable.id, id));
    if (!tx) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    if (tx.type !== "withdraw" || tx.status !== "pending") {
      res
        .status(400)
        .json({ error: "Only pending withdrawals can be approved" });
      return;
    }
    await db
      .update(transactionsTable)
      .set({ status: "completed" })
      .where(eq(transactionsTable.id, id));
    const [updated] = await db
      .select({
        id: transactionsTable.id,
        userId: transactionsTable.userId,
        userPhone: usersTable.phone,
        type: transactionsTable.type,
        amount: transactionsTable.amount,
        method: transactionsTable.method,
        status: transactionsTable.status,
        balanceAfter: transactionsTable.balanceAfter,
        reference: transactionsTable.reference,
        createdAt: transactionsTable.createdAt,
      })
      .from(transactionsTable)
      .innerJoin(usersTable, eq(transactionsTable.userId, usersTable.id))
      .where(eq(transactionsTable.id, id));
    if (!updated) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json({
      ...updated,
      amount: Number(updated.amount),
      balanceAfter: Number(updated.balanceAfter),
      createdAt: updated.createdAt.toISOString(),
    });
  },
);

router.post(
  "/admin/transactions/:id/reject",
  requireAdmin,
  async (req, res): Promise<void> => {
    const id = Number(req.params["id"]);
    if (!Number.isFinite(id)) {
      res.status(400).json({ error: "Invalid id" });
      return;
    }

    const result = await db.transaction(async (dbtx) => {
      const [tx] = await dbtx
        .select()
        .from(transactionsTable)
        .where(eq(transactionsTable.id, id));
      if (!tx) return { error: "notfound" } as const;
      if (tx.type !== "withdraw" || tx.status !== "pending") {
        return { error: "badstate" } as const;
      }
      // Refund the user
      const [user] = await dbtx
        .select()
        .from(usersTable)
        .where(eq(usersTable.id, tx.userId));
      if (!user) return { error: "notfound" } as const;
      const newBalance = (
        Number(user.balance) + Number(tx.amount)
      ).toFixed(2);
      await dbtx
        .update(usersTable)
        .set({ balance: newBalance })
        .where(eq(usersTable.id, tx.userId));
      await dbtx
        .update(transactionsTable)
        .set({ status: "failed", balanceAfter: newBalance })
        .where(eq(transactionsTable.id, id));
      return { ok: true } as const;
    });

    if ("error" in result) {
      if (result.error === "notfound") {
        res.status(404).json({ error: "Not found" });
      } else {
        res
          .status(400)
          .json({ error: "Only pending withdrawals can be rejected" });
      }
      return;
    }

    const [updated] = await db
      .select({
        id: transactionsTable.id,
        userId: transactionsTable.userId,
        userPhone: usersTable.phone,
        type: transactionsTable.type,
        amount: transactionsTable.amount,
        method: transactionsTable.method,
        status: transactionsTable.status,
        balanceAfter: transactionsTable.balanceAfter,
        reference: transactionsTable.reference,
        createdAt: transactionsTable.createdAt,
      })
      .from(transactionsTable)
      .innerJoin(usersTable, eq(transactionsTable.userId, usersTable.id))
      .where(eq(transactionsTable.id, id));
    if (!updated) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json({
      ...updated,
      amount: Number(updated.amount),
      balanceAfter: Number(updated.balanceAfter),
      createdAt: updated.createdAt.toISOString(),
    });
  },
);

router.get("/admin/bets", requireAdmin, async (_req, res) => {
  const rows = await db
    .select({
      id: betsTable.id,
      userId: betsTable.userId,
      userPhone: usersTable.phone,
      amount: betsTable.amount,
      multiplier: betsTable.multiplier,
      payout: betsTable.payout,
      status: betsTable.status,
      createdAt: betsTable.createdAt,
    })
    .from(betsTable)
    .innerJoin(usersTable, eq(betsTable.userId, usersTable.id))
    .orderBy(desc(betsTable.createdAt))
    .limit(200);

  res.json(
    rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      userPhone: r.userPhone,
      amount: Number(r.amount),
      multiplier: r.multiplier == null ? null : Number(r.multiplier),
      payout: r.payout == null ? null : Number(r.payout),
      status: r.status,
      createdAt: r.createdAt.toISOString(),
    })),
  );
});

export default router;
