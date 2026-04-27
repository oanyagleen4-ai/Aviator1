import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Plane, TrendingUp, Loader2, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import {
  usePlaceBet,
  useCashout,
  useLoseBet,
  useListBets,
  getListBetsQueryKey,
} from "@workspace/api-client-react";

type Phase = "waiting" | "flying" | "crashed";

const ROUND_GAP_MS = 5000;
const TICK_MS = 50;
const GROWTH_PER_SEC = 0.55;

function generateCrashPoint(): number {
  const r = Math.random();
  if (r < 0.04) return 1;
  const x = Math.max(0.0001, Math.random());
  const cap = 0.99 / x;
  return Math.min(50, Math.max(1.01, Number((1 + cap * 0.05).toFixed(2))));
}

interface ActiveBet {
  id: number;
  amount: number;
}

export function AviatorGame() {
  const { user, refresh } = useAuth();
  const { toast } = useToast();
  const placeBetMutation = usePlaceBet();
  const cashoutMutation = useCashout();
  const loseBetMutation = useLoseBet();
  const betsQuery = useListBets({
    query: { queryKey: getListBetsQueryKey(), enabled: !!user },
  });

  const [phase, setPhase] = useState<Phase>("waiting");
  const [multiplier, setMultiplier] = useState(1);
  const [crashAt, setCrashAt] = useState(2);
  const [countdown, setCountdown] = useState(5);
  const [history, setHistory] = useState<number[]>([
    1.45, 2.31, 1.04, 5.67, 1.92, 3.21, 1.18, 8.43, 1.56,
  ]);

  const [betAmount, setBetAmount] = useState("50");
  const [activeBet, setActiveBet] = useState<ActiveBet | null>(null);
  const [autoBetQueued, setAutoBetQueued] = useState(false);

  const startedAtRef = useRef<number | null>(null);
  const phaseRef = useRef<Phase>("waiting");
  phaseRef.current = phase;

  useEffect(() => {
    let stopped = false;

    const startWaiting = () => {
      if (stopped) return;
      setPhase("waiting");
      setMultiplier(1);
      setCountdown(Math.ceil(ROUND_GAP_MS / 1000));

      const next = generateCrashPoint();
      setCrashAt(next);

      const startTs = Date.now();
      const tick = () => {
        if (stopped) return;
        const elapsed = Date.now() - startTs;
        const remaining = Math.max(0, Math.ceil((ROUND_GAP_MS - elapsed) / 1000));
        setCountdown(remaining);
        if (elapsed >= ROUND_GAP_MS) {
          startFlying();
        } else {
          setTimeout(tick, 200);
        }
      };
      setTimeout(tick, 200);
    };

    const startFlying = () => {
      if (stopped) return;
      setPhase("flying");
      startedAtRef.current = Date.now();

      const tick = () => {
        if (stopped) return;
        if (phaseRef.current !== "flying") return;
        const elapsed = (Date.now() - (startedAtRef.current ?? Date.now())) / 1000;
        const m = Math.pow(Math.E, elapsed * GROWTH_PER_SEC);
        const rounded = Math.floor(m * 100) / 100;
        if (rounded >= crashAt) {
          setMultiplier(crashAt);
          setPhase("crashed");
          setHistory((h) => [crashAt, ...h].slice(0, 12));
          setActiveBet((bet) => {
            if (bet) {
              void loseBetMutation
                .mutateAsync({ data: { betId: bet.id } })
                .then(() => refresh())
                .catch(() => {});
            }
            return bet;
          });
          setTimeout(() => {
            setActiveBet(null);
            startWaiting();
          }, 2500);
        } else {
          setMultiplier(rounded);
          setTimeout(tick, TICK_MS);
        }
      };
      tick();
    };

    startWaiting();
    return () => {
      stopped = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crashAt]);

  useEffect(() => {
    if (phase === "waiting" && autoBetQueued && user && !activeBet) {
      void handlePlaceBet();
      setAutoBetQueued(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, autoBetQueued, user]);

  const handlePlaceBet = async () => {
    if (!user) return;
    const amount = Number(betAmount);
    if (!Number.isFinite(amount) || amount < 10) {
      toast({
        title: "Invalid bet",
        description: "Minimum bet is KES 10.",
        variant: "destructive",
      });
      return;
    }
    if (amount > user.balance) {
      toast({
        title: "Insufficient balance",
        description: "Top up your wallet to continue playing.",
        variant: "destructive",
      });
      return;
    }
    if (phase !== "waiting") {
      setAutoBetQueued(true);
      toast({
        title: "Bet queued",
        description: "Your bet will be placed in the next round.",
      });
      return;
    }
    try {
      const bet = await placeBetMutation.mutateAsync({ data: { amount } });
      setActiveBet({ id: bet.id, amount });
      await refresh();
    } catch (err) {
      const e = err as { data?: { error?: string } };
      toast({
        title: "Could not place bet",
        description: e.data?.error ?? "Try again.",
        variant: "destructive",
      });
    }
  };

  const handleCashout = async () => {
    if (!activeBet || phase !== "flying") return;
    const m = multiplier;
    try {
      await cashoutMutation.mutateAsync({
        data: { betId: activeBet.id, multiplier: m },
      });
      const winnings = activeBet.amount * m;
      setActiveBet(null);
      await refresh();
      toast({
        title: `Cashed out at ${m.toFixed(2)}x`,
        description: `You won KES ${winnings.toFixed(2)}!`,
      });
    } catch (err) {
      const e = err as { data?: { error?: string } };
      toast({
        title: "Cashout failed",
        description: e.data?.error ?? "Try again.",
        variant: "destructive",
      });
    }
  };

  const planeProgress = Math.min(1, Math.log(Math.max(1, multiplier)) / Math.log(15));
  const planeX = `${10 + planeProgress * 70}%`;
  const planeY = `${85 - planeProgress * 65}%`;

  return (
    <section className="w-full bg-background py-6 px-3 sm:px-6">
      <div className="container mx-auto max-w-6xl">
        <div className="grid lg:grid-cols-[1fr_320px] gap-4">
          <div className="rounded-lg border border-card-border bg-card overflow-hidden">
            <div className="flex items-center gap-2 px-3 py-2 border-b border-card-border bg-secondary overflow-x-auto">
              <span className="text-xs text-muted-foreground uppercase tracking-wide whitespace-nowrap">
                Last rounds
              </span>
              {history.map((h, i) => (
                <span
                  key={i}
                  className={`text-xs font-bold px-2 py-1 rounded ${
                    h >= 2
                      ? "bg-primary/20 text-primary"
                      : "bg-destructive/20 text-destructive"
                  }`}
                >
                  {h.toFixed(2)}x
                </span>
              ))}
            </div>

            <div
              className="relative w-full bg-gradient-to-b from-[#0a0e1a] to-[#101620] overflow-hidden"
              style={{ height: "min(60vh, 480px)" }}
            >
              <div
                className="absolute inset-0 opacity-40"
                style={{
                  backgroundImage:
                    "linear-gradient(rgba(76,175,80,.07) 1px, transparent 1px), linear-gradient(90deg, rgba(76,175,80,.07) 1px, transparent 1px)",
                  backgroundSize: "40px 40px",
                }}
              />

              {phase === "waiting" && (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <p className="text-muted-foreground text-sm uppercase tracking-widest">
                    Next round in
                  </p>
                  <p className="text-7xl font-bold text-primary mt-2 tabular-nums">
                    {countdown}
                  </p>
                  <p className="text-muted-foreground text-xs mt-3">
                    Place your bet now
                  </p>
                </div>
              )}

              {(phase === "flying" || phase === "crashed") && (
                <>
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="text-center">
                      <p
                        className={`text-7xl sm:text-8xl font-black tabular-nums tracking-tight ${
                          phase === "crashed" ? "text-destructive" : "text-white"
                        }`}
                        style={{
                          textShadow:
                            phase === "crashed"
                              ? "0 0 30px rgba(255,107,53,0.5)"
                              : "0 0 40px rgba(76,175,80,0.4)",
                        }}
                      >
                        {multiplier.toFixed(2)}x
                      </p>
                      {phase === "crashed" && (
                        <p className="text-destructive text-xl font-bold mt-2 uppercase tracking-widest">
                          Flew Away!
                        </p>
                      )}
                    </div>
                  </div>

                  <motion.div
                    className="absolute"
                    animate={{ left: planeX, top: planeY }}
                    transition={{ duration: 0.25, ease: "linear" }}
                    style={{ transform: "translate(-50%, -50%)" }}
                  >
                    <Plane
                      className={`h-14 w-14 ${
                        phase === "crashed" ? "text-destructive" : "text-primary"
                      } drop-shadow-[0_0_12px_rgba(76,175,80,0.6)]`}
                      style={{ transform: "rotate(-30deg)" }}
                    />
                  </motion.div>
                </>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-card-border bg-card p-4 flex flex-col gap-3">
            {!user ? (
              <div className="flex flex-col items-center text-center gap-3 py-8">
                <Lock className="h-10 w-10 text-muted-foreground" />
                <h3 className="font-bold text-white text-lg">Login to play</h3>
                <p className="text-sm text-muted-foreground">
                  Register or log in to place real bets and cash out at high
                  multipliers.
                </p>
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <label className="text-xs uppercase tracking-wide text-muted-foreground">
                    Bet amount (KES)
                  </label>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        setBetAmount((a) =>
                          String(Math.max(10, Number(a) - 10)),
                        )
                      }
                      className="bg-secondary border-card-border h-11 w-11"
                    >
                      −
                    </Button>
                    <Input
                      type="number"
                      min={10}
                      value={betAmount}
                      onChange={(e) => setBetAmount(e.target.value)}
                      className="bg-background border-input text-center text-lg font-bold h-11"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        setBetAmount((a) => String(Number(a) + 10))
                      }
                      className="bg-secondary border-card-border h-11 w-11"
                    >
                      +
                    </Button>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[10, 50, 100, 500].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setBetAmount(String(q))}
                        className="text-xs py-1 bg-secondary border border-card-border rounded hover:border-primary text-white"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>

                {activeBet && phase === "flying" ? (
                  <Button
                    onClick={handleCashout}
                    disabled={cashoutMutation.isPending}
                    className="w-full h-14 text-lg font-bold bg-destructive hover:bg-destructive/90 text-white"
                  >
                    {cashoutMutation.isPending ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <>
                        <TrendingUp className="h-5 w-5 mr-2" />
                        Cash Out · KES{" "}
                        {(activeBet.amount * multiplier).toFixed(2)}
                      </>
                    )}
                  </Button>
                ) : (
                  <Button
                    onClick={handlePlaceBet}
                    disabled={
                      placeBetMutation.isPending ||
                      (activeBet !== null && phase !== "crashed") ||
                      autoBetQueued
                    }
                    className="w-full h-14 text-lg font-bold bg-primary hover:bg-primary/90 text-white"
                  >
                    {placeBetMutation.isPending ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : autoBetQueued ? (
                      "Bet queued for next round"
                    ) : activeBet ? (
                      "Bet active"
                    ) : phase === "waiting" ? (
                      `Bet KES ${Number(betAmount || 0).toFixed(2)}`
                    ) : (
                      "Bet next round"
                    )}
                  </Button>
                )}

                <div className="border-t border-card-border pt-3">
                  <p className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
                    My recent bets
                  </p>
                  {!betsQuery.data || betsQuery.data.length === 0 ? (
                    <p className="text-xs text-muted-foreground py-3 text-center">
                      No bets yet.
                    </p>
                  ) : (
                    <div className="space-y-1 max-h-[140px] overflow-y-auto">
                      {betsQuery.data.slice(0, 8).map((b) => (
                        <div
                          key={b.id}
                          className="flex items-center justify-between text-xs py-1.5 px-2 bg-secondary rounded"
                        >
                          <span className="text-muted-foreground">
                            KES {Number(b.amount).toFixed(0)}
                          </span>
                          <span
                            className={
                              b.status === "won"
                                ? "text-primary font-bold"
                                : b.status === "lost"
                                  ? "text-destructive"
                                  : "text-muted-foreground"
                            }
                          >
                            {b.status === "won"
                              ? `+${Number(b.payout ?? 0).toFixed(0)} @ ${Number(b.multiplier ?? 0).toFixed(2)}x`
                              : b.status === "lost"
                                ? "Lost"
                                : "Active"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
