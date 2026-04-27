import { useState } from "react";
import { Button } from "@/components/ui/button";
import logo from "@/assets/logo.png";
import { LoginModal } from "./LoginModal";
import { RegisterModal } from "./RegisterModal";

export function Header() {
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full bg-card border-b border-card-border">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <img src={logo} alt="BETFITY Logo" className="h-8 w-auto object-contain" />
          <span className="text-xl font-bold text-white tracking-wider">BETFITY</span>
        </div>
        <div className="flex items-center gap-3">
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
    </header>
  );
}
