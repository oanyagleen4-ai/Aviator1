import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import logo from "@/assets/logo.png";
import { LoginModal } from "./LoginModal";
import { RegisterModal } from "./RegisterModal";
import { WalletDialog } from "./WalletDialog";
import { ChangePasswordDialog } from "./ChangePasswordDialog";
import { useAuth } from "@/context/AuthContext";
import {
  Wallet,
  LogOut,
  User as UserIcon,
  History,
  KeyRound,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export function Header() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isChangePwOpen, setIsChangePwOpen] = useState(false);
  const [walletTab, setWalletTab] = useState<
    "deposit" | "withdraw" | "transactions" | null
  >(null);
  const { user, logout } = useAuth();
  const { toast } = useToast();

  const handleLogout = async () => {
    await logout();
    toast({ title: "Logged out", description: "See you next time!" });
  };

  return (
    <header className="sticky top-0 z-50 w-full bg-card border-b border-card-border">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img
            src={logo}
            alt="BETFITY Logo"
            className="h-8 w-auto object-contain"
          />
          <span className="text-xl font-bold text-white tracking-wider">
            BETFITY
          </span>
        </div>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <button
                onClick={() => setWalletTab("deposit")}
                className="hidden sm:flex items-center gap-2 bg-secondary border border-card-border px-3 py-2 rounded-md hover:border-primary transition-colors"
                data-testid="balance-pill"
              >
                <Wallet className="h-4 w-4 text-primary" />
                <span className="text-sm text-muted-foreground">Balance</span>
                <span className="font-bold text-white">
                  KES{" "}
                  {user.balance.toLocaleString("en-KE", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </span>
              </button>
              <Button
                onClick={() => setWalletTab("deposit")}
                className="bg-primary hover:bg-primary/90 text-white font-semibold"
              >
                Deposit
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    className="bg-secondary border-card-border"
                  >
                    <UserIcon className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="bg-card border-card-border text-white"
                >
                  <DropdownMenuLabel className="text-xs text-muted-foreground">
                    {user.phone}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setWalletTab("deposit")}
                    className="cursor-pointer"
                  >
                    <Wallet className="h-4 w-4 mr-2" /> Deposit
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setWalletTab("withdraw")}
                    className="cursor-pointer"
                  >
                    <Wallet className="h-4 w-4 mr-2" /> Withdraw
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setWalletTab("transactions")}
                    className="cursor-pointer"
                  >
                    <History className="h-4 w-4 mr-2" /> Transactions
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setIsChangePwOpen(true)}
                    className="cursor-pointer"
                  >
                    <KeyRound className="h-4 w-4 mr-2" /> Change password
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="cursor-pointer text-destructive focus:text-destructive"
                  >
                    <LogOut className="h-4 w-4 mr-2" /> Logout
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <>
              <Button
                variant="outline"
                className="bg-secondary border-primary text-white hover:bg-secondary/80 hidden sm:inline-flex"
                onClick={() => setIsLoginOpen(true)}
              >
                Login
              </Button>
              <Button
                className="bg-primary hover:bg-primary/90 text-white font-semibold"
                onClick={() => setIsRegisterOpen(true)}
              >
                Register
              </Button>
            </>
          )}
        </div>
      </div>

      <LoginModal
        open={isLoginOpen}
        onOpenChange={setIsLoginOpen}
        onSwitchToRegister={() => {
          setIsLoginOpen(false);
          setIsRegisterOpen(true);
        }}
      />
      <RegisterModal
        open={isRegisterOpen}
        onOpenChange={setIsRegisterOpen}
        onSwitchToLogin={() => {
          setIsRegisterOpen(false);
          setIsLoginOpen(true);
        }}
      />
      <WalletDialog
        open={walletTab !== null}
        initialTab={walletTab ?? "deposit"}
        onOpenChange={(o) => setWalletTab(o ? walletTab : null)}
      />
      <ChangePasswordDialog
        open={isChangePwOpen}
        onOpenChange={setIsChangePwOpen}
      />
    </header>
  );
}
