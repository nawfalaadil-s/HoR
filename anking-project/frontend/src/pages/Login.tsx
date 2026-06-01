import { useState, useEffect, useCallback, type FormEvent } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Eye, EyeOff, Sparkles, Mail, Lock, User, ArrowRight, Shield, Globe, Zap, Star, MessageCircle, Users } from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";

type Mode = "login" | "signup" | "forgot";

const today = new Date().toLocaleDateString("en-IN", {
  weekday: "long", year: "numeric", month: "long", day: "numeric",
});

const BENEFITS = [
  { icon: Shield, head: "Zero Advertisements", body: "The HOUSE OF RAVANA carries no commercial interests. Your reading is your own." },
  { icon: Globe, head: "Multilingual Editions", body: "Published daily in English and Hindi. Your language, your choice." },
  { icon: MessageCircle, head: "Cassie, Your Correspondent", body: "An AI companion available at all hours for your enquiries." },
  { icon: Lock, head: "Complete Privacy", body: "No data sold. No tracking. Your correspondence is sealed." },
] as const;

const INFO_ITEMS = [
  { tag: "Privacy", head: "Your data remains sovereign under HOUSE OF RAVANA charter." },
  { tag: "Community", head: "Thousands of correspondents have joined since launch." },
  { tag: "Technology", head: "HOUSE OF RAVANA runs on encrypted, open infrastructure." },
  { tag: "India", head: "Published natively in Hindi and English for all readers." },
] as const;

const FOOT_LINKS = [
  { label: "About", href: "/about" },
  { label: "Terms", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Help", href: "/help" },
] as const;

const USERNAME_RE = /^[a-zA-Z0-9_]{3,30}$/;

const getAuthErrorMessage = (error: { message?: string; code?: string; status?: number }) => {
  const message = error.message || "";
  const code = error.code || "";
  const lowerMessage = message.toLowerCase();

  if (message.includes("Invalid login credentials") || code === "invalid_credentials") {
    return "Invalid email address or password. Create an account first, or reset your password.";
  }

  if (lowerMessage.includes("email not confirmed")) {
    return "Email not confirmed. Open the confirmation email from Supabase, then sign in again.";
  }

  if (lowerMessage.includes("rate limit")) {
    return "Too many attempts. Wait a minute, then try again.";
  }

  if (lowerMessage.includes("signup") && lowerMessage.includes("disabled")) {
    return "Signup is disabled in Supabase Auth settings.";
  }

  return message || `Authentication failed${error.status ? ` (${error.status})` : ""}.`;
};

// Tab Component
function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`
        px-5 py-2.5 font-mono text-[10px] tracking-wider uppercase transition-all duration-300
        ${active 
          ? 'bg-gradient-to-r from-cosmic-terracotta/30 to-cosmic-gold/30 text-cosmic-gold border-b-2 border-cosmic-gold' 
          : 'text-cosmic-text/40 hover:text-cosmic-text/70 border-b-2 border-transparent'
        }
      `}
    >
      {children}
    </button>
  );
}

// Benefit Card Component
function BenefitCard({ icon: Icon, head, body }: { icon: any; head: string; body: string }) {
  const [isHovered, setIsHovered] = useState(false);
  
  return (
    <div 
      className="mb-5 transition-all duration-300"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-center gap-2 mb-2">
        <Icon size={14} className={`transition-all duration-300 ${isHovered ? 'text-cosmic-gold scale-110' : 'text-cosmic-text/40'}`} />
        <p className="font-orbitron text-xs font-semibold text-cosmic-text">{head}</p>
      </div>
      <p className="text-cosmic-text/50 text-xs italic leading-relaxed pl-6">{body}</p>
      <div className={`h-px bg-gradient-to-r from-cosmic-gold/20 to-transparent mt-3 transition-all duration-500 ${isHovered ? 'w-full' : 'w-1/2'}`} />
    </div>
  );
}

export default function Login() {
  const { user, loading, profile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || "/home";

  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setIsLoaded(true);
    if (!loading && user) {
      if (profile?.is_admin) {
        navigate('/admin', { replace: true });
      } else {
        navigate('/home', { replace: true });
      }
    }
  }, [user, loading, profile, navigate]);

  const switchMode = useCallback((m: Mode) => {
    setMode(m); setError(""); setSuccess("");
  }, []);

  const handle = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    const emailValue = email.trim().toLowerCase();
    const usernameValue = username.trim();
    setBusy(true); setError(""); setSuccess("");
    
    try {
      if (!emailValue) {
        throw new Error("Enter your email address.");
      }

      if (mode !== "forgot" && !password) {
        throw new Error("Enter your password.");
      }

      if (mode === "login") {
        if (!emailValue.includes("@")) {
          throw new Error("Sign in with your email address. Username login is not available for this Supabase setup.");
        }

        const { error } = await supabase.auth.signInWithPassword({ email: emailValue, password });
        if (error) {
          setError(getAuthErrorMessage(error));
          setBusy(false);
          return;
        }
        setError('');
        navigate(from, { replace: true });
        setBusy(false);
        return;
      } 
      
      else if (mode === "signup") {
        if (!USERNAME_RE.test(usernameValue)) {
          throw new Error("Username must be 3-30 characters and use only letters, numbers, or underscores.");
        }
        const { error } = await supabase.auth.signUp({
          email: emailValue, 
          password, 
          options: { data: { username: usernameValue } },
        });
        if (error) throw new Error(getAuthErrorMessage(error));
        setSuccess("Confirmation dispatched — check your post.");
      } 
      
      else {
        const { error } = await supabase.auth.resetPasswordForEmail(emailValue, {
          redirectTo: `${window.location.origin}/settings/profile`,
        });
        if (error) throw new Error(getAuthErrorMessage(error));
        setSuccess("Reset instructions sent to your address.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred.");
    } finally {
      setBusy(false);
    }
  }, [mode, email, password, username, navigate, from]);

  if (loading) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl glass-morphism flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-cosmic-gold border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-cosmic-text/40 text-xs font-mono whitespace-nowrap">
            Loading the HOUSE OF RAVANA...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen cosmic-bg overflow-hidden">
      <BackgroundStars />
      <FloatingOrbs />

      {/* Glass Header */}
      <header className={`relative z-20 mx-6 mt-6 transition-all duration-700 ${isLoaded ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'}`}>
        <GlassCard className="px-6 py-3">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 animate-ping" />
                <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                  <Sparkles size={18} className="text-cosmic-space" />
                </div>
              </div>
              <div>
                <span className="font-orbitron font-bold text-xl gradient-text">
                  HOUSE OF RAVANA
                </span>
                <p className="text-[9px] text-cosmic-text/30 font-mono tracking-wider">Social · Community · Privacy · Est. 2024</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[9px] text-cosmic-text/30 tracking-wider hidden sm:block">{today}</span>
              <span className="font-mono text-[9px] text-cosmic-text/30 tracking-wider px-2 py-1 rounded-full glass-morphism">
                Vol. I
              </span>
            </div>
          </div>
        </GlassCard>
      </header>

      {/* Main Content */}
      <div className="relative z-10 max-w-6xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* LEFT COLUMN - Benefits */}
          <aside className="lg:col-span-3">
            <GlassCard className="p-5 h-full">
              <div className="border-b border-cosmic-gold/20 pb-2 mb-4">
                <div className="inline-flex items-center gap-2 px-2 py-1 rounded-full glass-morphism">
                  <Star size={10} className="text-cosmic-gold" />
                  <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">Subscriber Benefits</span>
                </div>
              </div>
              
              {BENEFITS.map((benefit) => (
                <BenefitCard key={benefit.head} {...benefit} />
              ))}
              
              {/* Cassie Widget */}
              <div className="mt-4 p-3 rounded-xl glass-morphism border border-cosmic-gold/10">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 flex items-center justify-center">
                    <Sparkles size={14} className="text-cosmic-gold" />
                  </div>
                  <p className="font-orbitron text-xs font-semibold text-cosmic-text">Cassie</p>
                  <span className="ml-auto w-2 h-2 rounded-full bg-cosmic-gold animate-pulse" />
                </div>
                <p className="text-cosmic-text/40 text-[10px] italic leading-relaxed">
                  "Your AI companion is on duty — available from your dashboard at all times."
                </p>
              </div>
            </GlassCard>
          </aside>

          {/* CENTER COLUMN - Auth Form */}
          <main className="lg:col-span-6">
            <GlassCard className="p-6 md:p-8 relative overflow-hidden" glow>
              <div className="absolute -top-40 -right-40 w-80 h-80 bg-cosmic-gold/5 rounded-full blur-3xl" />
              <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cosmic-terracotta/5 rounded-full blur-3xl" />
              
              <div className="relative z-10">
                <div className="text-center mb-6">
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-morphism mb-4">
                    <span className="w-2 h-2 rounded-full bg-cosmic-gold animate-pulse" />
                    <span className="text-[10px] font-mono text-cosmic-text/60 tracking-wider uppercase">Subscriber Access</span>
                  </div>
                </div>

                {/* Tab Navigation */}
                <div className="flex justify-center border-b border-cosmic-gold/20 mb-6">
                  <TabButton active={mode === "login"} onClick={() => switchMode("login")}>Sign In</TabButton>
                  <TabButton active={mode === "signup"} onClick={() => switchMode("signup")}>New Subscriber</TabButton>
                  <TabButton active={mode === "forgot"} onClick={() => switchMode("forgot")}>Recover Access</TabButton>
                </div>

                <div className="text-center mb-6">
                  <h2 className="font-orbitron text-2xl md:text-3xl font-bold gradient-text">
                    {mode === "login" && "Welcome Back, Reader"}
                    {mode === "signup" && "Begin Your Subscription"}
                    {mode === "forgot" && "Recover Your Credentials"}
                  </h2>
                  <p className="text-cosmic-text/40 text-sm italic mt-2">
                    {mode === "login" && "Enter your credentials to access the full edition."}
                    {mode === "signup" && "Register to receive your personal edition of The HOUSE OF RAVANA."}
                    {mode === "forgot" && "Provide your address and we shall dispatch a recovery notice."}
                  </p>
                </div>

                {error && (
                  <div className="mb-6 p-3 rounded-xl bg-cosmic-terracotta/20 border border-cosmic-terracotta/50 text-cosmic-terracotta text-sm flex items-start gap-2">
                    <span>⚠️</span>
                    <span>{error}</span>
                  </div>
                )}

                {success && (
                  <div className="mb-6 p-3 rounded-xl bg-cosmic-gold/20 border border-cosmic-gold/30 text-cosmic-gold text-sm flex items-start gap-2">
                    <span>✓</span>
                    <span>{success}</span>
                  </div>
                )}

                <form onSubmit={handle} className="space-y-5">
                  {mode === "signup" && (
                    <div>
                      <label className="block font-mono text-[10px] tracking-wider text-cosmic-gold uppercase mb-2">
                        Correspondent Name (Username)
                      </label>
                      <div className="relative">
                        <User size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-cosmic-text/30" />
                        <input
                          type="text"
                          value={username}
                          onChange={(e) => setUsername(e.target.value)}
                          className="w-full pl-10 pr-4 py-3 rounded-xl glass-input"
                          placeholder="your_pen_name"
                          required
                          minLength={3}
                          maxLength={30}
                        />
                      </div>
                      <p className="text-cosmic-text/30 text-[9px] mt-1">3-30 characters, letters/numbers/underscores only</p>
                    </div>
                  )}

                  <div>
                    <label className="block font-mono text-[10px] tracking-wider text-cosmic-gold uppercase mb-2">
                      Postal Address (Email)
                    </label>
                    <div className="relative">
                      <Mail size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-cosmic-text/30" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value.trim())}
                        className="w-full pl-10 pr-4 py-3 rounded-xl glass-input"
                        placeholder="reader@example.com"
                        required
                      />
                    </div>
                  </div>

                  {mode !== "forgot" && (
                    <div>
                      <label className="block font-mono text-[10px] tracking-wider text-cosmic-gold uppercase mb-2">
                        Secret Code (Password)
                      </label>
                      <div className="relative">
                        <Lock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-cosmic-text/30" />
                        <input
                          type={showPw ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-10 pr-12 py-3 rounded-xl glass-input"
                          placeholder="••••••••"
                          required
                          minLength={8}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPw(!showPw)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-cosmic-text/40 hover:text-cosmic-gold transition-colors"
                        >
                          {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>
                  )}

                  <GlassButton 
                    type="submit" 
                    variant="gradient" 
                    disabled={busy}
                    className="w-full"
                  >
                    {busy ? (
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-4 h-4 border-2 border-cosmic-space border-t-transparent rounded-full animate-spin" />
                        Dispatching...
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-2">
                        {mode === "login" ? "Access The HOUSE OF RAVANA" : mode === "signup" ? "Register as Subscriber" : "Send Recovery Notice"}
                        <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                      </div>
                    )}
                  </GlassButton>
                </form>

                <div className="mt-6 text-center">
                  {mode !== "forgot" && (
                    <button 
                      onClick={() => switchMode("forgot")}
                      className="text-cosmic-text/40 hover:text-cosmic-gold text-xs font-mono tracking-wider transition-all duration-300 hover:tracking-[0.15em]"
                    >
                      Lost your credentials?
                    </button>
                  )}
                  {mode === "forgot" && (
                    <button 
                      onClick={() => switchMode("login")}
                      className="text-cosmic-text/40 hover:text-cosmic-gold text-xs font-mono tracking-wider transition-all duration-300 flex items-center gap-1 mx-auto"
                    >
                      ← Return to sign in
                    </button>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-cosmic-gold/10 text-center">
                  <div className="inline-flex items-center gap-1 text-cosmic-text/20 text-[9px] font-mono">
                    <Shield size={10} />
                    <span>PRIVACY FIRST · NO TRACKING</span>
                    <Shield size={10} />
                  </div>
                </div>
              </div>
            </GlassCard>
          </main>

          {/* RIGHT COLUMN - Newsroom */}
          <aside className="lg:col-span-3">
            <GlassCard className="p-5 h-full">
              <div className="border-b border-cosmic-gold/20 pb-2 mb-4">
                <div className="inline-flex items-center gap-2">
                  <Globe size={12} className="text-cosmic-gold" />
                  <span className="font-orbitron text-[9px] tracking-wider text-cosmic-gold uppercase">From The Newsroom</span>
                </div>
              </div>
              
              {INFO_ITEMS.map(({ tag, head }) => (
                <div key={head} className="mb-4 pb-3 border-b border-cosmic-gold/10 group">
                  <span className="font-mono text-[8px] tracking-wider text-cosmic-terracotta uppercase block mb-1">
                    {tag}
                  </span>
                  <p className="font-orbitron text-xs font-semibold text-cosmic-text group-hover:text-cosmic-gold transition-colors">
                    {head}
                  </p>
                </div>
              ))}
              
              {/* Quote Card */}
              <div className="mt-4 p-4 rounded-xl glass-morphism border border-cosmic-gold/10 text-center">
                <Sparkles size={16} className="text-cosmic-gold mx-auto mb-2 opacity-60" />
                <p className="font-orbitron text-[11px] italic text-cosmic-text/60 leading-relaxed">
                  "A free press is the guardian of a free people."
                </p>
                <p className="font-mono text-[8px] tracking-wider text-cosmic-gold/40 mt-2">
                  — The HOUSE OF RAVANA Credo
                </p>
              </div>
            </GlassCard>
          </aside>
        </div>
      </div>

      {/* Glass Footer */}
      <footer className="relative z-10 border-t border-cosmic-gold/10 py-5 px-6 mt-8">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between items-center gap-4">
          <div className="flex gap-4">
            {FOOT_LINKS.map(({ label, href }) => (
              <a
                key={href}
                href={href}
                className="font-mono text-[9px] text-cosmic-text/30 hover:text-cosmic-gold transition-colors uppercase tracking-wider"
              >
                {label}
              </a>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[8px] text-cosmic-text/20">✦</span>
            <span className="font-mono text-[8px] text-cosmic-text/20 tracking-wider">
              Made with 🚀 in India
            </span>
            <span className="font-mono text-[8px] text-cosmic-text/20">✦</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
