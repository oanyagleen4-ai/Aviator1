import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import AdminPage from "@/pages/admin";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { AviatorGame } from "@/components/AviatorGame";
import { RecentWinsTicker } from "@/components/RecentWinsTicker";
import { StatsBar } from "@/components/StatsBar";
import { PromoBanner } from "@/components/PromoBanner";
import { AuthProvider } from "@/context/AuthContext";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false },
  },
});

function Home() {
  return (
    <div className="min-h-screen w-full flex flex-col bg-background font-sans dark">
      <Header />
      <RecentWinsTicker />
      <PromoBanner />
      <StatsBar />
      <AviatorGame />
      <Footer />
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/admin" component={AdminPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
