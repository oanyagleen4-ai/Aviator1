import { Sparkles, Gift, ShieldCheck } from "lucide-react";

export function PromoBanner() {
  return (
    <div className="w-full bg-gradient-to-r from-primary/15 via-primary/5 to-transparent border-b border-card-border">
      <div className="container mx-auto px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs">
        <div className="flex items-center gap-2 text-white">
          <Sparkles className="h-4 w-4 text-primary" />
          <span className="font-semibold">100 KES welcome bonus</span>
          <span className="text-muted-foreground">on first registration</span>
        </div>
        <div className="flex items-center gap-2 text-white">
          <Gift className="h-4 w-4 text-primary" />
          <span className="font-semibold">Daily cashback</span>
          <span className="text-muted-foreground">10% on losses over KES 1,000</span>
        </div>
        <div className="flex items-center gap-2 text-white">
          <ShieldCheck className="h-4 w-4 text-primary" />
          <span className="font-semibold">M-Pesa &amp; Airtel Money</span>
          <span className="text-muted-foreground">instant deposits</span>
        </div>
      </div>
    </div>
  );
}
