import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/context/AuthContext";
import {
  useInitiateDeposit,
  useInitiateWithdraw,
  useListTransactions,
  getListTransactionsQueryKey,
  getTransaction,
} from "@workspace/api-client-react";
import {
  Loader2,
  ArrowDownToLine,
  ArrowUpFromLine,
  CheckCircle2,
  XCircle,
  Smartphone,
} from "lucide-react";

interface WalletDialogProps {
  open: boolean;
  initialTab: "deposit" | "withdraw" | "transactions";
  onOpenChange: (open: boolean) => void;
}

export function WalletDialog({
  open,
  initialTab,
  onOpenChange,
}: WalletDialogProps) {
  const [tab, setTab] = useState(initialTab);
  useEffect(() => setTab(initialTab), [initialTab, open]);

  const { user, refresh } = useAuth();
  const { toast } = useToast();

  const depositMutation = useInitiateDeposit();
  const withdrawMutation = useInitiateWithdraw();
  const txQuery = useListTransactions({
    query: {
      queryKey: getListTransactionsQueryKey(),
      enabled: open && tab === "transactions",
    },
  });

  const [pendingTx, setPendingTx] = useState<{
    id: number;
    type: "deposit" | "withdraw";
    amount: number;
    method: string;
    reference: string | null;
    status: "pending" | "completed" | "failed";
  } | null>(null);

  const [depositAmount, setDepositAmount] = useState("100");
  const [depositMethod, setDepositMethod] = useState<
    "mpesa" | "airtel" | "card"
  >("mpesa");
  const [withdrawAmount, setWithdrawAmount] = useState("100");
  const [withdrawMethod, setWithdrawMethod] = useState<"mpesa" | "airtel">(
    "mpesa",
  );

  const pollTransaction = (txId: number) => {
    let attempts = 0;
    const interval = setInterval(async () => {
      attempts += 1;
      try {
        const tx = await getTransaction(txId);
        if (tx.status !== "pending") {
          clearInterval(interval);
          setPendingTx((p) =>
            p && p.id === tx.id
              ? { ...p, status: tx.status as "completed" | "failed" }
              : p,
          );
          await refresh();
          if (tx.status === "completed") {
            toast({
              title:
                tx.type === "deposit"
                  ? "Deposit confirmed"
                  : "Withdrawal sent",
              description: `KES ${Number(tx.amount).toFixed(2)} · Ref ${tx.reference ?? ""}`,
            });
          } else {
            toast({
              title: "Transaction failed",
              description: "Please try again.",
              variant: "destructive",
            });
          }
        }
      } catch {
        /* keep polling */
      }
      if (attempts > 20) {
        clearInterval(interval);
      }
    }, 1500);
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(depositAmount);
    if (!Number.isFinite(amount) || amount < 10) {
      toast({
        title: "Invalid amount",
        description: "Minimum deposit is KES 10.",
        variant: "destructive",
      });
      return;
    }
    try {
      const tx = await depositMutation.mutateAsync({
        data: { amount, method: depositMethod },
      });
      setPendingTx({
        id: tx.id,
        type: "deposit",
        amount: Number(tx.amount),
        method: depositMethod,
        reference: tx.reference ?? null,
        status: "pending",
      });
      pollTransaction(tx.id);
    } catch (err) {
      const e = err as { data?: { error?: string } };
      toast({
        title: "Deposit failed",
        description: e.data?.error ?? "Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = Number(withdrawAmount);
    if (!Number.isFinite(amount) || amount < 50) {
      toast({
        title: "Invalid amount",
        description: "Minimum withdrawal is KES 50.",
        variant: "destructive",
      });
      return;
    }
    try {
      const tx = await withdrawMutation.mutateAsync({
        data: { amount, method: withdrawMethod },
      });
      await refresh();
      setPendingTx({
        id: tx.id,
        type: "withdraw",
        amount: Number(tx.amount),
        method: withdrawMethod,
        reference: tx.reference ?? null,
        status: "pending",
      });
      pollTransaction(tx.id);
    } catch (err) {
      const e = err as { data?: { error?: string } };
      toast({
        title: "Withdrawal failed",
        description: e.data?.error ?? "Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] bg-card border-card-border text-white max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">My Wallet</DialogTitle>
        </DialogHeader>

        <div className="rounded-lg bg-secondary border border-card-border p-4 mb-2">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">
            Available Balance
          </p>
          <p className="text-3xl font-bold text-primary mt-1">
            KES{" "}
            {(user?.balance ?? 0).toLocaleString("en-KE", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </p>
          <p className="text-xs text-muted-foreground mt-1">{user?.phone}</p>
        </div>

        {pendingTx && (
          <div
            className={`rounded-lg border p-4 mb-2 text-center ${
              pendingTx.status === "completed"
                ? "border-primary/40 bg-primary/10"
                : pendingTx.status === "failed"
                  ? "border-destructive/40 bg-destructive/10"
                  : "border-card-border bg-secondary"
            }`}
          >
            {pendingTx.status === "pending" ? (
              <>
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Smartphone className="h-5 w-5 text-primary animate-pulse" />
                  <p className="font-bold text-white">
                    {pendingTx.type === "deposit"
                      ? "STK Push sent"
                      : "Processing payout"}
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">
                  {pendingTx.type === "deposit"
                    ? `Check your ${pendingTx.method.toUpperCase()} phone (${user?.phone}) and enter your PIN to confirm KES ${pendingTx.amount.toFixed(2)}.`
                    : `Sending KES ${pendingTx.amount.toFixed(2)} to your ${pendingTx.method.toUpperCase()} number.`}
                </p>
                <div className="flex items-center justify-center gap-2 mt-3 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Waiting for confirmation… Ref {pendingTx.reference}
                </div>
              </>
            ) : pendingTx.status === "completed" ? (
              <>
                <div className="flex items-center justify-center gap-2 mb-1">
                  <CheckCircle2 className="h-6 w-6 text-primary" />
                  <p className="font-bold text-white">
                    {pendingTx.type === "deposit"
                      ? "Deposit confirmed"
                      : "Withdrawal sent"}
                  </p>
                </div>
                <p className="text-sm text-muted-foreground">
                  KES {pendingTx.amount.toFixed(2)} · Ref{" "}
                  {pendingTx.reference}
                </p>
                <button
                  onClick={() => setPendingTx(null)}
                  className="mt-3 text-xs text-primary hover:underline"
                >
                  Dismiss
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center justify-center gap-2 mb-1">
                  <XCircle className="h-6 w-6 text-destructive" />
                  <p className="font-bold text-white">Transaction failed</p>
                </div>
                <button
                  onClick={() => setPendingTx(null)}
                  className="mt-2 text-xs text-primary hover:underline"
                >
                  Try again
                </button>
              </>
            )}
          </div>
        )}

        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList className="grid grid-cols-3 bg-secondary">
            <TabsTrigger value="deposit">Deposit</TabsTrigger>
            <TabsTrigger value="withdraw">Withdraw</TabsTrigger>
            <TabsTrigger value="transactions">History</TabsTrigger>
          </TabsList>

          <TabsContent value="deposit" className="mt-4">
            <form onSubmit={handleDeposit} className="space-y-4">
              <div className="space-y-2">
                <Label>Method</Label>
                <Select
                  value={depositMethod}
                  onValueChange={(v) =>
                    setDepositMethod(v as typeof depositMethod)
                  }
                >
                  <SelectTrigger className="bg-background border-input">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-card-border text-white">
                    <SelectItem value="mpesa">M-Pesa</SelectItem>
                    <SelectItem value="airtel">Airtel Money</SelectItem>
                    <SelectItem value="card">Card</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Amount (KES)</Label>
                <Input
                  type="number"
                  min={10}
                  step={1}
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  className="bg-background border-input focus-visible:ring-primary"
                />
                <div className="flex flex-wrap gap-2 pt-1">
                  {[100, 500, 1000, 5000].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setDepositAmount(String(q))}
                      className="px-3 py-1 text-xs bg-secondary border border-card-border rounded hover:border-primary text-white"
                    >
                      KES {q.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>
              <Button
                type="submit"
                disabled={depositMutation.isPending}
                className="w-full bg-primary hover:bg-primary/90 text-white font-bold h-11"
              >
                {depositMutation.isPending ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <ArrowDownToLine className="h-4 w-4 mr-2" /> Deposit
                  </>
                )}
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                {depositMethod === "card"
                  ? "Card payments via secure gateway."
                  : "An STK push will be sent to your phone. Enter your M-Pesa PIN to confirm."}
              </p>
            </form>
          </TabsContent>

          <TabsContent value="withdraw" className="mt-4">
            <form onSubmit={handleWithdraw} className="space-y-4">
              <div className="space-y-2">
                <Label>Method</Label>
                <Select
                  value={withdrawMethod}
                  onValueChange={(v) =>
                    setWithdrawMethod(v as typeof withdrawMethod)
                  }
                >
                  <SelectTrigger className="bg-background border-input">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-card border-card-border text-white">
                    <SelectItem value="mpesa">M-Pesa</SelectItem>
                    <SelectItem value="airtel">Airtel Money</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Amount (KES)</Label>
                <Input
                  type="number"
                  min={50}
                  step={1}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  className="bg-background border-input focus-visible:ring-primary"
                />
              </div>
              <Button
                type="submit"
                disabled={withdrawMutation.isPending}
                className="w-full bg-primary hover:bg-primary/90 text-white font-bold h-11"
              >
                {withdrawMutation.isPending ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  <>
                    <ArrowUpFromLine className="h-4 w-4 mr-2" /> Withdraw
                  </>
                )}
              </Button>
            </form>
          </TabsContent>

          <TabsContent value="transactions" className="mt-4">
            {txQuery.isLoading ? (
              <div className="py-8 text-center text-muted-foreground">
                Loading…
              </div>
            ) : !txQuery.data || txQuery.data.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground">
                No transactions yet.
              </div>
            ) : (
              <div className="space-y-2 max-h-[300px] overflow-y-auto">
                {txQuery.data.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between p-3 bg-secondary border border-card-border rounded"
                  >
                    <div>
                      <div className="text-sm font-semibold capitalize text-white">
                        {tx.type}
                        {tx.method ? ` · ${tx.method}` : ""}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(tx.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`text-sm font-bold ${
                          tx.type === "deposit" || tx.type === "win"
                            ? "text-primary"
                            : "text-destructive"
                        }`}
                      >
                        {tx.type === "deposit" || tx.type === "win" ? "+" : "-"}{" "}
                        KES {Number(tx.amount).toFixed(2)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Bal: KES {Number(tx.balanceAfter).toFixed(2)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
