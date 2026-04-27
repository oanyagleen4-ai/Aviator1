import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useLogin } from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";

interface LoginModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSwitchToRegister: () => void;
}

export function LoginModal({
  open,
  onOpenChange,
  onSwitchToRegister,
}: LoginModalProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const { toast } = useToast();
  const { refresh } = useAuth();
  const loginMutation = useLogin();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await loginMutation.mutateAsync({ data: { phone, password } });
      await refresh();
      onOpenChange(false);
      setPhone("");
      setPassword("");
      toast({
        title: "Welcome back!",
        description: "You're logged in. Place your bet and fly high.",
      });
    } catch (err) {
      const e = err as { data?: { error?: string } };
      toast({
        title: "Login failed",
        description: e.data?.error ?? "Invalid phone or password.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] bg-card border-card-border text-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center">
            Login to BETFITY
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground">
            Enter your details to access your account.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="login-phone">Phone Number</Label>
            <div className="flex">
              <div className="flex items-center justify-center px-3 border border-r-0 border-input bg-secondary rounded-l-md text-muted-foreground text-sm">
                +254
              </div>
              <Input
                id="login-phone"
                type="tel"
                placeholder="700 000 000"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="rounded-l-none bg-background border-input focus-visible:ring-primary"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">Password</Label>
              <a href="#" className="text-xs text-primary hover:underline">
                Forgot password?
              </a>
            </div>
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="bg-background border-input focus-visible:ring-primary pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={loginMutation.isPending}
            className="w-full bg-primary hover:bg-primary/90 text-white font-bold h-12 mt-6 text-lg"
          >
            {loginMutation.isPending ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              "Login"
            )}
          </Button>
        </form>
        <div className="text-center mt-4">
          <button
            onClick={onSwitchToRegister}
            className="text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            Don't have an account?{" "}
            <span className="font-semibold text-white">Register</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
