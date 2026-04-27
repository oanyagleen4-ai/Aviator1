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
import { Checkbox } from "@/components/ui/checkbox";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useRegister } from "@workspace/api-client-react";
import { useAuth } from "@/context/AuthContext";

interface RegisterModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSwitchToLogin: () => void;
}

export function RegisterModal({
  open,
  onOpenChange,
  onSwitchToLogin,
}: RegisterModalProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [promo, setPromo] = useState("");
  const [agree, setAgree] = useState(false);
  const { toast } = useToast();
  const { refresh } = useAuth();
  const registerMutation = useRegister();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      toast({
        title: "Password too short",
        description: "Password must be at least 6 characters.",
        variant: "destructive",
      });
      return;
    }
    if (password !== confirm) {
      toast({
        title: "Passwords don't match",
        description: "Please confirm your password.",
        variant: "destructive",
      });
      return;
    }
    if (!agree) {
      toast({
        title: "Agree to continue",
        description: "You must accept the Terms & Conditions.",
        variant: "destructive",
      });
      return;
    }
    try {
      await registerMutation.mutateAsync({
        data: {
          phone,
          password,
          promoCode: promo || null,
        },
      });
      await refresh();
      onOpenChange(false);
      setPhone("");
      setPassword("");
      setConfirm("");
      setPromo("");
      setAgree(false);
      toast({
        title: "Welcome to BETFITY!",
        description: "KES 100 welcome bonus added to your wallet.",
      });
    } catch (err) {
      const e = err as { data?: { error?: string }; status?: number };
      toast({
        title: "Registration failed",
        description:
          e.data?.error ?? "Could not create account. Please try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] bg-card border-card-border text-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center">
            Join BETFITY
          </DialogTitle>
          <DialogDescription className="text-center text-muted-foreground">
            Create an account and get KES 100 welcome bonus.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label htmlFor="reg-phone">Phone Number</Label>
            <div className="flex">
              <div className="flex items-center justify-center px-3 border border-r-0 border-input bg-secondary rounded-l-md text-muted-foreground text-sm">
                +254
              </div>
              <Input
                id="reg-phone"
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
            <Label htmlFor="reg-password">Password</Label>
            <div className="relative">
              <Input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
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

          <div className="space-y-2">
            <Label htmlFor="reg-confirm">Confirm Password</Label>
            <Input
              id="reg-confirm"
              type={showPassword ? "text" : "password"}
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="bg-background border-input focus-visible:ring-primary"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="promo">Promo Code (Optional)</Label>
            <Input
              id="promo"
              type="text"
              placeholder="e.g. WELCOME2026"
              value={promo}
              onChange={(e) => setPromo(e.target.value)}
              className="bg-background border-input focus-visible:ring-primary"
            />
          </div>

          <div className="flex items-start space-x-2 pt-2">
            <Checkbox
              id="terms"
              checked={agree}
              onCheckedChange={(v) => setAgree(v === true)}
              className="border-muted-foreground data-[state=checked]:bg-primary data-[state=checked]:border-primary"
            />
            <div className="grid gap-1.5 leading-none">
              <label
                htmlFor="terms"
                className="text-sm font-medium leading-none text-muted-foreground"
              >
                I am 18+ and agree to the{" "}
                <a href="#" className="text-primary hover:underline">
                  Terms & Conditions
                </a>
              </label>
            </div>
          </div>

          <Button
            type="submit"
            disabled={registerMutation.isPending}
            className="w-full bg-primary hover:bg-primary/90 text-white font-bold h-12 mt-4 text-lg"
          >
            {registerMutation.isPending ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              "Register"
            )}
          </Button>
        </form>
        <div className="text-center mt-4">
          <button
            onClick={onSwitchToLogin}
            className="text-sm text-muted-foreground hover:text-primary transition-colors"
          >
            Already have an account?{" "}
            <span className="font-semibold text-white">Login</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
