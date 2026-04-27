import {
  useGetStats,
  getGetStatsQueryKey,
} from "@workspace/api-client-react";
import { Users, TrendingUp, Trophy, Activity } from "lucide-react";

export function StatsBar() {
  const { data } = useGetStats({
    query: {
      queryKey: getGetStatsQueryKey(),
      refetchInterval: 10000,
      refetchOnWindowFocus: false,
    },
  });

  const cells = [
    {
      icon: Activity,
      label: "Active now",
      value: data ? data.activePlayers.toLocaleString() : "—",
    },
    {
      icon: Users,
      label: "Players",
      value: data ? data.totalPlayers.toLocaleString() : "—",
    },
    {
      icon: Trophy,
      label: "Biggest win today",
      value: data ? `KES ${data.biggestWinToday.toFixed(2)}` : "—",
    },
    {
      icon: TrendingUp,
      label: "Wins today",
      value: data ? data.totalWinsToday.toLocaleString() : "—",
    },
  ];

  return (
    <div className="w-full bg-card border-b border-card-border">
      <div className="container mx-auto px-4 py-3 grid grid-cols-2 md:grid-cols-4 gap-3">
        {cells.map((c) => (
          <div
            key={c.label}
            className="flex items-center gap-3 bg-secondary border border-card-border rounded-md px-3 py-2"
          >
            <c.icon className="h-5 w-5 text-primary shrink-0" />
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wide text-muted-foreground truncate">
                {c.label}
              </p>
              <p className="text-sm font-bold text-white truncate">{c.value}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
