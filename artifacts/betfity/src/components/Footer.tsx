import { Shield, Clock, Zap, Phone, Mail, Award, PlayCircle, BookOpen, Gift, Crown, Smartphone, HelpCircle, MessageCircle, Heart, FileText, Send, Facebook, Twitter, Instagram, Youtube, Rocket } from "lucide-react";
import { FaWhatsapp, FaCcVisa, FaCcMastercard } from "react-icons/fa";
import { useToast } from "@/hooks/use-toast";
import logo from "@/assets/logo.png";

export function Footer() {
  const { toast } = useToast();

  const handleLiveChat = (e: React.MouseEvent) => {
    e.preventDefault();
    toast({
      title: "Live Chat",
      description: "Live chat coming soon!",
    });
  };

  return (
    <footer className="relative bg-card border-t-[3px] border-card-border overflow-hidden">
      {/* Decorative Blobs */}
      <div className="absolute top-0 left-0 w-64 h-64 bg-primary/10 rounded-full blur-[100px] -translate-x-1/2 -translate-y-1/2 pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-primary/10 rounded-full blur-[120px] translate-x-1/3 translate-y-1/3 pointer-events-none" />

      <div className="container mx-auto px-4 py-12 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          
          {/* Column 1: Company Info */}
          <div className="lg:col-span-4 space-y-6">
            <div className="flex items-center gap-2">
              <img src={logo} alt="BETFITY Logo" className="h-8 w-auto object-contain" />
              <span className="text-2xl font-bold text-white tracking-wider">BETFITY</span>
            </div>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Kenya's premier Aviator crash game platform. Experience the thrill of high-stakes gaming with secure, licensed, and fair gameplay.
            </p>
            <div className="bg-accent/10 border-l-4 border-accent p-3 rounded-r-md flex items-center gap-3">
              <Award className="text-accent h-6 w-6" />
              <div>
                <p className="text-white text-sm font-semibold">Licensed by BCLB</p>
                <p className="text-accent text-xs">License #G653</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Shield className="h-4 w-4 text-primary" />
                <span>SSL Secure</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4 text-primary" />
                <span>Instant Payouts</span>
              </div>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="lg:col-span-2 space-y-6">
            <h3 className="text-white font-semibold flex items-center gap-2">
              <Rocket className="h-5 w-5 text-accent" />
              Quick Links
            </h3>
            <ul className="space-y-3">
              {[
                { icon: PlayCircle, text: "How to Play" },
                { icon: BookOpen, text: "Game Rules" },
                { icon: Gift, text: "Promotions" },
                { icon: Crown, text: "VIP Program" },
                { icon: Smartphone, text: "Mobile App" },
              ].map((link, i) => (
                <li key={i}>
                  <a href="#" className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors text-sm group">
                    <link.icon className="h-4 w-4 text-accent group-hover:text-primary transition-colors" />
                    {link.text}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 3: Support Center */}
          <div className="lg:col-span-3 space-y-6">
            <h3 className="text-white font-semibold flex items-center gap-2">
              <HelpCircle className="h-5 w-5 text-primary" />
              Support Center
            </h3>
            <ul className="space-y-3">
              <li>
                <a href="#" className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors text-sm group">
                  <HelpCircle className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  FAQ
                </a>
              </li>
              <li>
                <a href="#" onClick={handleLiveChat} className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors text-sm group">
                  <MessageCircle className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  Live Chat
                </a>
              </li>
              <li>
                <a href="#" className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors text-sm group">
                  <Heart className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  Responsible Gaming
                </a>
              </li>
              <li>
                <a href="#" className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors text-sm group">
                  <FileText className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  Terms & Conditions
                </a>
              </li>
              <li>
                <a href="#" className="flex items-center gap-2 text-muted-foreground hover:text-primary transition-colors text-sm group">
                  <Shield className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  Privacy Policy
                </a>
              </li>
            </ul>
            <div className="bg-[#25D366]/10 border-l-4 border-[#25D366] p-3 rounded-r-md flex items-center gap-3">
              <Zap className="text-[#25D366] h-5 w-5" />
              <div>
                <p className="text-white text-sm font-semibold">Average response time</p>
                <p className="text-[#25D366] text-xs">2 minutes</p>
              </div>
            </div>
          </div>

          {/* Column 4: Get in Touch */}
          <div className="lg:col-span-3 space-y-6">
            <h3 className="text-white font-semibold flex items-center gap-2">
              <Phone className="h-5 w-5 text-accent" />
              Get in Touch
            </h3>
            
            <div className="bg-accent/10 border border-accent/30 p-3 rounded-md flex items-center justify-center gap-2 text-accent text-sm font-semibold">
              <Clock className="h-4 w-4" />
              24/7 Customer Support
            </div>

            <a href="https://wa.me/+254700000000" target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-3 rounded-lg bg-secondary hover:bg-secondary/80 transition-colors group">
              <div className="h-10 w-10 rounded-full bg-[#25D366] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                <FaWhatsapp className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-white text-sm font-semibold">WhatsApp Support</p>
                <p className="text-muted-foreground text-xs">Click to chat instantly</p>
              </div>
            </a>

            <a href="mailto:support@betfity.com" className="flex items-center gap-4 p-3 rounded-lg bg-secondary hover:bg-secondary/80 transition-colors group">
              <div className="h-10 w-10 rounded-full bg-[#EA4335] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                <Mail className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-white text-sm font-semibold">Email Support</p>
                <p className="text-muted-foreground text-xs">support@betfity.com</p>
              </div>
            </a>
          </div>
        </div>

        {/* Footer Bottom Row */}
        <div className="mt-12 pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            {[
              { icon: Facebook, href: "https://facebook.com/betfity" },
              { icon: Twitter, href: "https://twitter.com/betfity" },
              { icon: Instagram, href: "https://instagram.com/betfity" },
              { icon: Send, href: "https://t.me/betfity" },
              { icon: Youtube, href: "https://youtube.com/betfity" },
            ].map((social, i) => (
              <a key={i} href={social.href} target="_blank" rel="noopener noreferrer" className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center text-muted-foreground hover:bg-primary hover:text-white transition-all">
                <social.icon className="h-5 w-5" />
              </a>
            ))}
          </div>

          <div className="flex items-center gap-4 bg-secondary py-2 px-4 rounded-full">
             <span className="text-xs text-muted-foreground font-semibold uppercase tracking-wider">We Accept</span>
             <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#4CAF50]">M-PESA</span>
                <span className="text-sm font-bold text-[#ff0000]">airtel</span>
                <FaCcVisa className="h-6 w-auto text-white/80" />
                <FaCcMastercard className="h-6 w-auto text-white/80" />
             </div>
          </div>
        </div>

        <div className="mt-8 text-center space-y-2">
          <p className="text-muted-foreground text-xs">
            © 2026 BETFITY. All Rights Reserved. | Licensed and Regulated by BCLB Kenya | 18+ Play Responsibly
          </p>
          <p className="text-muted-foreground/60 text-[10px] max-w-3xl mx-auto leading-relaxed">
            Gambling can be addictive. Play responsibly. If you need help, contact a counselor or the Gambling Therapy hotline.
          </p>
        </div>
      </div>
    </footer>
  );
}
