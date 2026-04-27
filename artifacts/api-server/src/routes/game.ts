import { Router, type IRouter } from "express";
import { and, count, desc, eq, gte, max, sql } from "drizzle-orm";
import {
  db,
  usersTable,
  betsTable,
  transactionsTable,
} from "@workspace/db";
import {
  PlaceBetBody,
  CashoutBody,
  LoseBetBody,
} from "@workspace/api-zod";
import { requireAuth, maskPhone } from "../lib/auth";
import { serializeBet } from "../lib/serializers";

const router: IRouter = Router();

router.post("/game/bet", requireAuth, async (req, res): Promise<void> => {
  const parsed = PlaceBetBody.safeParse(req.body);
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

    const [bet] = await tx
      .insert(betsTable)
      .values({
        userId,
        amount: parsed.data.amount.toFixed(2),
        status: "active",
      })
      .returning();

    await tx.insert(transactionsTable).values({
      userId,
      type: "bet",
      amount: parsed.data.amount.toFixed(2),
      status: "completed",
      balanceAfter: newBalance,
    });

    return { bet: bet ?? null } as const;
  });

  if ("error" in result) {
    if (result.error === "session") {
      res.status(401).json({ error: "Session invalid" });
    } else {
      res.status(400).json({ error: "Insufficient balance" });
    }
    return;
  }
  if (!result.bet) {
    res.status(500).json({ error: "Bet failed" });
    return;
  }
  res.json(serializeBet(result.bet));
});

router.post("/game/cashout", requireAuth, async (req, res): Promise<void> => {
  const parsed = CashoutBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const userId = req.session.userId!;

  const result = await db.transaction(async (tx) => {
    const [bet] = await tx
      .select()
      .from(betsTable)
      .where(eq(betsTable.id, parsed.data.betId));

    if (!bet) return { error: "notfound" } as const;
    if (bet.userId !== userId) return { error: "notfound" } as const;
    if (bet.status !== "active") return { error: "settled" } as const;

    const payout = (Number(bet.amount) * parsed.data.multiplier).toFixed(2);
    const [updated] = await tx
      .update(betsTable)
      .set({
        multiplier: parsed.data.multiplier.toFixed(2),
        payout,
        status: "won",
        settledAt: new Date(),
      })
      .where(eq(betsTable.id, bet.id))
      .returning();

    const [user] = await tx
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId));
    if (!user) return { error: "session" } as const;

    const newBalance = (Number(user.balance) + Number(payout)).toFixed(2);
    await tx
      .update(usersTable)
      .set({ balance: newBalance })
      .where(eq(usersTable.id, userId));

    await tx.insert(transactionsTable).values({
      userId,
      type: "win",
      amount: payout,
      status: "completed",
      balanceAfter: newBalance,
    });

    return { bet: updated ?? null } as const;
  });

  if ("error" in result) {
    if (result.error === "notfound") {
      res.status(404).json({ error: "Bet not found" });
    } else if (result.error === "settled") {
      res.status(400).json({ error: "Bet already settled" });
    } else {
      res.status(401).json({ error: "Session invalid" });
    }
    return;
  }
  if (!result.bet) {
    res.status(500).json({ error: "Cashout failed" });
    return;
  }
  res.json(serializeBet(result.bet));
});

router.post("/game/lose", requireAuth, async (req, res): Promise<void> => {
  const parsed = LoseBetBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const userId = req.session.userId!;
  const [bet] = await db
    .select()
    .from(betsTable)
    .where(eq(betsTable.id, parsed.data.betId));

  if (!bet || bet.userId !== userId) {
    res.status(404).json({ error: "Bet not found" });
    return;
  }
  if (bet.status !== "active") {
    res.status(400).json({ error: "Bet already settled" });
    return;
  }
  const [updated] = await db
    .update(betsTable)
    .set({ status: "lost", settledAt: new Date() })
    .where(eq(betsTable.id, bet.id))
    .returning();

  if (!updated) {
    res.status(500).json({ error: "Lose failed" });
    return;
  }
  res.json(serializeBet(updated));
});

router.get("/game/bets", requireAuth, async (req, res): Promise<void> => {
  const userId = req.session.userId!;
  const bets = await db
    .select()
    .from(betsTable)
    .where(eq(betsTable.userId, userId))
    .orderBy(desc(betsTable.createdAt))
    .limit(50);
  res.json(bets.map(serializeBet));
});

router.get("/game/recent-wins", async (_req, res): Promise<void> => {
  const wins = await db
    .select({
      id: betsTable.id,
      phone: usersTable.phone,
      amount: betsTable.amount,
      multiplier: betsTable.multiplier,
      payout: betsTable.payout,
      createdAt: betsTable.createdAt,
    })
    .from(betsTable)
    .innerJoin(usersTable, eq(betsTable.userId, usersTable.id))
    .where(eq(betsTable.status, "won"))
    .orderBy(desc(betsTable.createdAt))
    .limit(20);

  res.json(
    wins.map((w) => ({
      id: w.id,
      phoneMasked: maskPhone(w.phone),
      amount: Number(w.amount),
      multiplier: Number(w.multiplier ?? 0),
      payout: Number(w.payout ?? 0),
      createdAt: w.createdAt.toISOString(),
    })),
  );
});

router.get("/game/stats", async (_req, res): Promise<void> => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const fifteenMinAgo = new Date(Date.now() - 15 * 60 * 1000);

  const [[totalUsers], [activeUsers], [winsAgg]] = await Promise.all([
    db.select({ c: count() }).from(usersTable),
    db
      .select({ c: sql<number>`count(distinct ${betsTable.userId})` })
      .from(betsTable)
      .where(gte(betsTable.createdAt, fifteenMinAgo)),
    db
      .select({
        biggest: max(betsTable.payout),
        c: count(),
      })
      .from(betsTable)
      .where(
        and(
          eq(betsTable.status, "won"),
          gte(betsTable.createdAt, startOfDay),
        ),
      ),
  ]);

  res.json({
    activePlayers: Number(activeUsers?.c ?? 0),
    totalPlayers: Number(totalUsers?.c ?? 0),
    biggestWinToday: Number(winsAgg?.biggest ?? 0),
    totalWinsToday: Number(winsAgg?.c ?? 0),
  });
});

export default router;
