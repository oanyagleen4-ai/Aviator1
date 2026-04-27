import { useState } from "react";
import { Link } from "wouter";
import {
  useGetAdminOverview,
  useListAdminUsers,
  useListAdminTransactions,
  useListAdminBets,
  useAdminApproveTransaction,
  useAdminRejectTransaction,
  getGetAdminOverviewQueryKey,
  getListAdminUsersQueryKey,
  getListAdminTransactionsQueryKey,
  getListAdminBetsQueryKey,
} from "@workspace/api-client-react";
import { RegisterModal } from "@/components/RegisterModal";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { LoginModal } from "@/components/LoginModal";
import { Button } from "@/components/ui/button";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, RefreshCw, ShieldCheck, ShieldAlert } from "lucide-react";

const KES = (n: number) =>
  new Intl.NumberFormat("en-KE", {
    style: "currency",
    currency: "KES",
    minimumFractionDigits: 0,
  }).format(n);

const dt = (s: string) =>
  new Date(s).toLocaleString("en-KE", { hour12: false });

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      <div className="text-xs uppercase tracking-wider text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 text-2xl font-bold text-foreground">{value}</div>
      {hint && (
        <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cls =
    status === "completed"
      ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/40"
      : status === "pending"
        ? "bg-amber-500/15 text-amber-400 border-amber-500/40"
        : "bg-red-500/15 text-red-400 border-red-500/40";
  return (
    <Badge variant="outline" className={cls}>
      {status}
    </Badge>
  );
}

export default function AdminPage() {
  const { user, isLoading } = useAuth();
  const [loginOpen, setLoginOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-muted-foreground">
        Loading…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground gap-4 p-6">
        <ShieldAlert className="h-10 w-10 text-amber-400" />
        <h1 className="text-2xl font-bold">Admin sign in required</h1>
        <p className="text-muted-foreground text-sm text-center max-w-sm">
          You need to log in with the admin phone number to view this panel.
        </p>
        <Button onClick={() => setLoginOpen(true)} className="bg-primary">
          Log in
        </Button>
        <Link href="/">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back to site
          </Button>
        </Link>
        <LoginModal
          open={loginOpen}
          onOpenChange={setLoginOpen}
          onSwitchToRegister={() => {
            setLoginOpen(false);
            setRegisterOpen(true);
          }}
        />
        <RegisterModal
          open={registerOpen}
          onOpenChange={setRegisterOpen}
          onSwitchToLogin={() => {
            setRegisterOpen(false);
            setLoginOpen(true);
          }}
        />
      </div>
    );
  }

  if (!user.isAdmin) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground gap-4 p-6">
        <ShieldAlert className="h-10 w-10 text-red-500" />
        <h1 className="text-2xl font-bold">Access denied</h1>
        <p className="text-muted-foreground text-sm text-center max-w-sm">
          Your account ({user.phone}) is not the configured admin. Set the
          <code className="mx-1 px-1.5 py-0.5 bg-card rounded text-xs">
            ADMIN_PHONE
          </code>
          environment variable on Render to your phone number to gain access.
        </p>
        <Link href="/">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-1" /> Back to site
          </Button>
        </Link>
      </div>
    );
  }

  return <AdminDashboard />;
}

function AdminDashboard() {
  const queryClient = useQueryClient();
  const overview = useGetAdminOverview({
    query: {
      queryKey: getGetAdminOverviewQueryKey(),
      refetchInterval: 10000,
    },
  });
  const users = useListAdminUsers();
  const transactions = useListAdminTransactions(undefined, {
    query: {
      queryKey: getListAdminTransactionsQueryKey(),
      refetchInterval: 5000,
    },
  });
  const bets = useListAdminBets({
    query: {
      queryKey: getListAdminBetsQueryKey(),
      refetchInterval: 5000,
    },
  });

  const approve = useAdminApproveTransaction({
    mutation: {
      onSuccess: () => refreshAll(),
    },
  });
  const reject = useAdminRejectTransaction({
    mutation: {
      onSuccess: () => refreshAll(),
    },
  });

  function refreshAll() {
    queryClient.invalidateQueries({ queryKey: getGetAdminOverviewQueryKey() });
    queryClient.invalidateQueries({ queryKey: getListAdminUsersQueryKey() });
    queryClient.invalidateQueries({
      queryKey: getListAdminTransactionsQueryKey(),
    });
    queryClient.invalidateQueries({ queryKey: getListAdminBetsQueryKey() });
  }

  const o = overview.data;

  return (
    <div className="min-h-screen bg-background text-foreground dark">
      <header className="border-b border-border bg-card">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-primary" />
            <div>
              <h1 className="text-lg font-bold">BETFITY · Admin</h1>
              <p className="text-xs text-muted-foreground">
                Live operational dashboard
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={refreshAll}
              data-testid="button-refresh"
            >
              <RefreshCw className="h-4 w-4 mr-1" /> Refresh
            </Button>
            <Link href="/">
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-4 w-4 mr-1" /> Back to site
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-6 space-y-6">
        {/* Overview stats */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <StatCard
            label="Users"
            value={String(o?.totalUsers ?? "—")}
            hint="registered"
          />
          <StatCard
            label="Deposits"
            value={KES(o?.totalDepositsAmount ?? 0)}
            hint={`${o?.totalDepositsCount ?? 0} transactions`}
          />
          <StatCard
            label="Withdrawals"
            value={KES(o?.totalWithdrawalsAmount ?? 0)}
            hint={`${o?.totalWithdrawalsCount ?? 0} paid · ${o?.pendingWithdrawals ?? 0} pending`}
          />
          <StatCard
            label="House P&L"
            value={KES(o?.houseEdge ?? 0)}
            hint={`Wagered ${KES(o?.totalWagered ?? 0)} · Paid ${KES(
              o?.totalPaidOut ?? 0,
            )}`}
          />
        </section>

        <Tabs defaultValue="transactions" className="w-full">
          <TabsList>
            <TabsTrigger value="transactions">
              Transactions
              {o && o.pendingWithdrawals > 0 && (
                <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500/20 text-amber-400 text-xs px-1.5">
                  {o.pendingWithdrawals}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="bets">Bets</TabsTrigger>
          </TabsList>

          <TabsContent value="transactions" className="mt-4">
            <div className="rounded-lg border border-border bg-card overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>When</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Reference</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.data?.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="text-xs whitespace-nowrap">
                        {dt(t.createdAt)}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {t.userPhone}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            t.type === "deposit"
                              ? "border-emerald-500/40 text-emerald-400"
                              : t.type === "withdraw"
                                ? "border-amber-500/40 text-amber-400"
                                : ""
                          }
                        >
                          {t.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        {t.method ?? "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {KES(t.amount)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={t.status} />
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground max-w-[200px] truncate">
                        {t.reference ?? "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        {t.type === "withdraw" && t.status === "pending" ? (
                          <div className="flex justify-end gap-1">
                            <Button
                              size="sm"
                              variant="default"
                              className="h-7 bg-emerald-600 hover:bg-emerald-700"
                              onClick={() =>
                                approve.mutate({ id: t.id })
                              }
                              disabled={approve.isPending}
                              data-testid={`button-approve-${t.id}`}
                            >
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              className="h-7"
                              onClick={() => reject.mutate({ id: t.id })}
                              disabled={reject.isPending}
                              data-testid={`button-reject-${t.id}`}
                            >
                              Reject
                            </Button>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            —
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {!transactions.data?.length && (
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className="text-center text-muted-foreground py-8"
                      >
                        No transactions yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="users" className="mt-4">
            <div className="rounded-lg border border-border bg-card overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Joined</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead className="text-right">Balance</TableHead>
                    <TableHead className="text-right">Deposited</TableHead>
                    <TableHead className="text-right">Withdrawn</TableHead>
                    <TableHead className="text-right">Bets</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.data?.map((u) => (
                    <TableRow key={u.id}>
                      <TableCell className="text-xs whitespace-nowrap">
                        {dt(u.createdAt)}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {u.phone}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {KES(u.balance)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-emerald-400">
                        {KES(u.totalDeposited)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-amber-400">
                        {KES(u.totalWithdrawn)}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {u.betsPlaced}
                      </TableCell>
                    </TableRow>
                  ))}
                  {!users.data?.length && (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="text-center text-muted-foreground py-8"
                      >
                        No users yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="bets" className="mt-4">
            <div className="rounded-lg border border-border bg-card overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>When</TableHead>
                    <TableHead>User</TableHead>
                    <TableHead className="text-right">Stake</TableHead>
                    <TableHead className="text-right">Multiplier</TableHead>
                    <TableHead className="text-right">Payout</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bets.data?.map((b) => (
                    <TableRow key={b.id}>
                      <TableCell className="text-xs whitespace-nowrap">
                        {dt(b.createdAt)}
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {b.userPhone}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {KES(b.amount)}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {b.multiplier ? `${b.multiplier.toFixed(2)}x` : "—"}
                      </TableCell>
                      <TableCell className="text-right font-mono">
                        {b.payout ? KES(b.payout) : "—"}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            b.status === "won"
                              ? "border-emerald-500/40 text-emerald-400"
                              : b.status === "lost"
                                ? "border-red-500/40 text-red-400"
                                : "border-amber-500/40 text-amber-400"
                          }
                        >
                          {b.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!bets.data?.length && (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="text-center text-muted-foreground py-8"
                      >
                        No bets yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
