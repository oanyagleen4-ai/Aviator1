import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface RegisterModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSwitchToLogin: () => void;
}

export function RegisterModal({ open, onOpenChange, onSwitchToLogin }: RegisterModalProps) {
  const [showPassword, setShowPassword] = useState(false);
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onOpenChange(false);
    toast({
      title: "Registration Successful!",
      description: "Welcome to BETFITY. You can now start playing.",
      variant: "default",
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] bg-card border-card-border text-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center">Join BETFITY</DialogTitle>
          <DialogDescription className="text-center text-muted-foreground">
            Create an account to start playing Aviator.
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
                className="bg-background border-input focus-visible:ring-primary pr-10"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reg-confirm">Confirm Password</Label>
            <Input 
              id="reg-confirm" 
              type={showPassword ? "text" : "password"} 
              required 
              className="bg-background border-input focus-visible:ring-primary"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="promo">Promo Code (Optional)</Label>
            <Input 
              id="promo" 
              type="text" 
              placeholder="e.g. WELCOME2026" 
              className="bg-background border-input focus-visible:ring-primary"
            />
          </div>

          <div className="flex items-start space-x-2 pt-2">
            <Checkbox id="terms" required className="border-muted-foreground data-[state=checked]:bg-primary data-[state=checked]:border-primary" />
            <div className="grid gap-1.5 leading-none">
              <label
                htmlFor="terms"
                className="text-sm font-medium leading-none text-muted-foreground peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                I am 18+ and agree to the <a href="#" className="text-primary hover:underline">Terms & Conditions</a>
              </label>
            </div>
          </div>

          <Button type="submit" className="w-full bg-primary hover:bg-primary/90 text-white font-bold h-12 mt-4 text-lg">
            Register
          </Button>
        </form>
        <div className="text-center mt-4">
          <button onClick={onSwitchToLogin} className="text-sm text-muted-foreground hover:text-primary transition-colors">
            Already have an account? <span className="font-semibold text-white">Login</span>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
