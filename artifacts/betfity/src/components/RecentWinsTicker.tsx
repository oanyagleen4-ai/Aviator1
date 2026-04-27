import {
  useListRecentWins,
  getListRecentWinsQueryKey,
} from "@workspace/api-client-react";
import { Trophy } from "lucide-react";

export function RecentWinsTicker() {
  const { data } = useListRecentWins({
    query: {
      queryKey: getListRecentWinsQueryKey(),
      refetchInterval: 5000,
      refetchOnWindowFocus: false,
    },
  });

  if (!data || data.length === 0) {
    return (
      <div className="w-full bg-secondary border-b border-card-border py-2 px-4">
        <div className="container mx-auto flex items-center gap-2 text-xs text-muted-foreground">
          <Trophy className="h-3.5 w-3.5 text-primary" />
          Recent winners will appear here. Be the first to fly today!
        </div>
      </div>
    );
  }

  const items = [...data, ...data];

  return (
    <div className="w-full bg-secondary border-b border-card-border overflow-hidden">
      <div className="container mx-auto flex items-center gap-3 px-3 py-2">
        <div className="flex items-center gap-1 text-xs font-bold text-primary uppercase tracking-wide whitespace-nowrap shrink-0">
          <Trophy className="h-3.5 w-3.5" /> Live Winners
        </div>
        <div className="flex-1 overflow-hidden relative">
          <div
            className="flex gap-6 whitespace-nowrap animate-[ticker_45s_linear_infinite]"
            style={{ width: "max-content" }}
          >
            {items.map((w, i) => (
              <div
                key={`${w.id}-${i}`}
                className="flex items-center gap-2 text-xs"
              >
                <span className="text-muted-foreground">{w.phoneMasked}</span>
                <span className="text-white">won</span>
                <span className="text-primary font-bold">
                  KES {w.payout.toFixed(2)}
                </span>
                <span className="text-muted-foreground">
                  @ {w.multiplier.toFixed(2)}x
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <style>{`
        @keyframes ticker {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
}
