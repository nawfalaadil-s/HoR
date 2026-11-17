import { useState, useEffect, useCallback, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Shield, Lock, Eye, EyeOff, ArrowRight, Sparkles, Globe, Star, Zap, Mail } from "lucide-react";

const today = new Date().toLocaleDateString("en-IN", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
});

const getAuthErrorMessage = (error: { message?: string; code?: string; status?: number }) => {
  const message = error.message || "";
  const code = error.code || "";
  const lowerMessage = message.toLowerCase();

  if (message.includes("Invalid login credentials") || code === "invalid_credentials") {
    return "Invalid email address or password. Confirm this user exists in Supabase Auth.";
  }

  if (lowerMessage.includes("email not confirmed")) {
    return "Email not confirmed. Confirm the admin email in Supabase Auth first.";
  }

  if (lowerMessage.includes("rate limit")) {
    return "Too many attempts. Wait a minute, then try again.";
  }

  return message || `Authentication failed${error.status ? ` (${error.status})` : ""}.`;
};

export default function AdminLogin() {
  const { user, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (!authLoading && user && profile?.is_admin) {
      navigate("/admin", { replace: true });
    }
  }, [user, profile?.is_admin, authLoading, navigate]);

  const handle = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    const emailValue = email.trim().toLowerCase();
    setBusy(true);
    setError("");
    try {
      if (!emailValue) throw new Error("Enter the admin email address.");
      if (!password) throw new Error("Enter the admin password.");
      if (password.length < 8) throw new Error("Password must be at least 8 characters long.");

      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailValue,
        password: password,
      });
      if (error) throw new Error(getAuthErrorMessage(error));

      const userId = data.user?.id;
      if (!userId) throw new Error("Supabase did not return a signed-in user.");

      const { data: adminProfile, error: profileError } = await supabase
        .from("profiles")
        .select("is_admin")
        .eq("user_id", userId)
        .maybeSingle();

      if (profileError) throw new Error(profileError.message);
      if (!adminProfile?.is_admin) {
        await supabase.auth.signOut();
        throw new Error("This account is not an admin. Ask an existing admin to enable is_admin for this user.");
      }

      navigate("/admin", { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }, [email, password, navigate]);

  if (authLoading) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="relative">
          {/* Glass spinner */}
          <div className="w-16 h-16 rounded-full cosmic-card flex items-center justify-center">
            <div className="w-10 h-10 border-2 border-border border-t-transparent rounded-full animate-spin" />
          </div>
          <div className="absolute inset-0 w-16 h-16 rounded-full border border-border " />
          <p className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-muted-foreground text-xs font-sans tabular-nums whitespace-nowrap">
            Loading cosmic portal...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen cosmic-bg overflow-hidden flex flex-col">
      {/* Enhanced stars background */}
      <div className="stars-container">
        {[...Array(30)].map((_, i) => (
          <div key={i} className="star" style={{
            animationDelay: `${Math.random() * 5}s`,
            width: `${Math.random() * 3 + 1}px`,
            height: `${Math.random() * 3 + 1}px`,
          }} />
        ))}
      </div>

      {/* Floating glass orbs */}
      <div className="fixed inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-cosmic-terracotta/5 rounded-full  " />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-cosmic-gold/5 rounded-full  " style={{ animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-0 w-64 h-64 bg-cosmic-terracotta/3 rounded-full  " style={{ animationDelay: '4s' }} />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-cosmic-gold/3 rounded-full  " style={{ animationDelay: '3s' }} />
      </div>

      {/* Glass Header */}
      <header className="relative z-10 cosmic-card mx-3 sm:mx-4 lg:mx-6 mt-3 sm:mt-4 px-4 sm:px-6 py-2 sm:py-3 ">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3">
            <div className="relative">
              {/* Animated logo ring */}
              <div className="absolute inset-0 rounded-full border border-border " />
              <div className="absolute -inset-1 rounded-full border border-cosmic-terracotta/20 " />
              <div className="relative w-12 h-12 rounded-full bg-cosmic-terracotta/30  flex items-center justify-center">
                <Sparkles size={20} className="text-cosmic-gold" />
              </div>
            </div>
            <div>
 <span className="font-orbitron font-bold text-xl text-cosmic-text ">
                █HOUSE OF RAVANA
              </span>
              <p className="text-[11px] text-muted-foreground font-sans tabular-nums  flex items-center gap-2">
                <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
                EDITORIAL PORTAL
                <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
              </p>
            </div>
          </div>
          <button 
            onClick={() => navigate("/")}
            className="group relative px-6 py-2 rounded-full glass-morphism border border-border text-cosmic-text text-sm font-medium   transition-all duration-300 overflow-hidden"
          >
            <span className="relative z-10 flex items-center gap-2">
              ← RETURN TO HOUSE OF RAVANA
            </span>
            <div className="absolute inset-0 bg-cosmic-terracotta/20 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        </div>
      </header>

      {/* Main Content - Glass Three Column Layout */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-12 lg:px-16 py-4 sm:py-6 lg:py-10 flex-1">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* LEFT COLUMN - Glass Card */}
          <aside className="md:col-span-3">
            <div className="cosmic-card p-6 h-full ">
              <div className="border-b border-border pb-3 mb-4">
 <span className="font-orbitron text-xs text-cosmic-gold flex items-center gap-2">
                  <Shield size={14} /> Admin Benefits
                </span>
              </div>
              <div className="space-y-6">
                {[
                  { title: "Content Moderation", desc: "Manage posts, users, and reports with full editorial control.", icon: Shield },
                  { title: "Analytics & Insights", desc: "Access platform metrics, engagement data, and growth reports.", icon: Zap },
                  { title: "System Health", desc: "Monitor performance, review logs, and maintain platform integrity.", icon: Globe },
                ].map((item, i) => (
                  <div key={i} className="group">
                    <div className="flex items-center gap-2 mb-2">
                      <item.icon size={14} className="text-cosmic-gold/70 group-hover:text-cosmic-gold transition-colors" />
                      <h3 className="font-orbitron text-sm font-semibold text-cosmic-text group-hover:text-cosmic-gold transition-colors">
                        {item.title}
                      </h3>
                    </div>
                    <p className="text-muted-foreground text-sm italic leading-relaxed pl-6">
                      {item.desc}
                    </p>
                    <div className="h-px bg-cosmic-gold/20 mt-3" />
                  </div>
                ))}
              </div>
              
              {/* Glass decorative element */}
              <div className="mt-6 pt-4 border-t border-border text-center">
                <div className="inline-flex items-center gap-1 text-muted-foreground text-xs font-sans tabular-nums">
                  <span className=""></span> EDITORIAL ACCESS <span className=""></span>
                </div>
              </div>
            </div>
          </aside>

          {/* CENTER COLUMN - Main Glass Form Card */}
          <main className="md:col-span-6">
            <div className="cosmic-card p-8  relative overflow-hidden">
              {/* Glass reflection effect */}
              <div className="absolute -top-40 -right-40 w-80 h-80 bg-cosmic-gold/5 rounded-full " />
              <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cosmic-terracotta/5 rounded-full " />
              
              <div className="relative z-10">
                <div className="text-center mb-6">
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-morphism border border-border mb-4">
                    <span className="w-2 h-2 rounded-full bg-cosmic-gold " />
 <span className="text-xs font-sans tabular-nums text-cosmic-text/70 ">Editor Access</span>
                    <Star size={10} className="text-cosmic-gold" />
                  </div>
                </div>

                <div className="text-center mb-8">
                  <div className="relative w-20 h-20 mx-auto mb-4">
                    <div className="absolute inset-0 rounded-full bg-cosmic-terracotta/20 " />
                    <div className="absolute inset-0 rounded-full border border-border " />
                    <div className="relative w-20 h-20 rounded-full glass-morphism flex items-center justify-center">
                      <Lock size={28} className="text-cosmic-gold" />
                    </div>
                  </div>
                  <h2 className="font-orbitron text-2xl md:text-3xl font-bold     text-cosmic-text ">
                    Editor Sign In
                  </h2>
                  <p className="text-muted-foreground text-sm italic mt-2">
                    Enter your credentials to access the editorial dashboard
                  </p>
                </div>

                {error && (
                  <div className="mb-6 p-3 rounded-xl glass-morphism border border-cosmic-terracotta/50 text-cosmic-terracotta text-sm flex items-start gap-2 ">
                    <span className="text-lg"></span>
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handle} className="space-y-5">
                  <div className="group">
                    <label htmlFor="admin-email" className="block font-sans tabular-nums text-sm font-medium text-cosmic-gold mb-2">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                      <input
                        id="admin-email"
                        type="email"
                        autoComplete="email"
                        placeholder="editor@houseofravana.app"
                        value={email}
                        onChange={e => setEmail(e.target.value.trim())}
                        required
                        className="w-full pl-10 pr-4 py-3 rounded-xl glass-input"
                      />
                    </div>
                  </div>
                  
                  <div className="group">
                    <label htmlFor="admin-password" className="block font-sans tabular-nums text-sm font-medium text-cosmic-gold mb-2">
                      Password
                    </label>
                    <div className="relative">
                      <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                      <input 
                        id="admin-password"
                        type={showPassword ? "text" : "password"} 
                        autoComplete="current-password"
                        placeholder="••••••••" 
                        value={password}
                        onChange={e => setPassword(e.target.value)} 
                        required 
                        minLength={8}
                        className="w-full pl-10 pr-12 py-3 rounded-xl glass-input"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-muted-foreground hover:text-cosmic-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 rounded-md transition-colors"
                      >
                        {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                      </button>
                    </div>
                    <div className="flex justify-end mt-2">
                      <button
                        type="button"
                        onClick={() => navigate("/forgot-password")}
                        className="text-[11px] font-sans tabular-nums text-muted-foreground hover:text-cosmic-gold transition-colors  "
                      >
                        Forgot Password?
                      </button>
                    </div>
                  </div>

                  {/* 2FA Placeholder Architecture Hook */}
                  <div className="group border border-border rounded-xl p-4 bg-card">
                    <div className="flex items-center justify-between mb-2">
                      <label className="font-sans tabular-nums text-[11px]  text-cosmic-gold ">
                        Two-Factor Authentication
                      </label>
                      <span className="text-[11px] font-sans tabular-nums text-muted-foreground bg-card px-2 py-0.5 rounded border border-border">Pending Setup</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground italic mb-3">
                      Secure your account with an authenticator app.
                    </p>
                    <button
                      type="button"
                      disabled
                      className="w-full py-2 rounded-lg border border-border text-muted-foreground text-xs cursor-not-allowed"
                    >
                      Enable 2FA (Coming Soon)
                    </button>
                  </div>

                  <button 
                    type="submit" 
                    disabled={busy}
                    className="group w-full py-3 rounded-xl bg-cosmic-terracotta text-cosmic-space font-semibold   transition-all duration-300  disabled:opacity-50 disabled:cursor-not-allowed disabled: relative overflow-hidden"
                  >
                    <div className="absolute inset-0  translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
                    {busy ? (
                      <span className="flex items-center justify-center gap-2 relative z-10">
                        <div className="w-4 h-4 border-2 border-cosmic-space border-t-transparent rounded-full animate-spin" />
                        Authenticating...
                      </span>
                    ) : (
                      <span className="flex items-center justify-center gap-2 relative z-10">
                        Sign In as Editor
                        <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                      </span>
                    )}
                  </button>
                </form>

                <div className="mt-6 text-center">
                  <button 
                    onClick={() => navigate("/")}
 className="text-muted-foreground hover:text-cosmic-gold text-xs font-sans tabular-nums transition-all duration-300 "
                  >
                    ← Return to HOUSE OF RAVANA
                  </button>
                </div>
              </div>
            </div>
          </main>

          {/* RIGHT COLUMN - Glass Newsroom Card */}
          <aside className="md:col-span-3">
            <div className="cosmic-card p-6 h-full ">
              <div className="border-b border-border pb-3 mb-4">
 <span className="font-orbitron text-xs text-cosmic-gold flex items-center gap-2">
                  <Globe size={14} /> From The Newsroom
                </span>
              </div>
              
              <div className="space-y-4">
                <div className="pb-4 border-b border-border group">
                  <span className="font-sans tabular-nums text-[11px]  text-cosmic-terracotta  block mb-2">
                    Security Protocol
                  </span>
                  <p className="font-orbitron text-sm font-bold text-cosmic-text group-hover:text-cosmic-gold transition-colors">
                    All access is logged and monitored
                  </p>
                  <p className="text-muted-foreground text-xs mt-2 italic">
                    Every action leaves a trace in the moderation ledger
                  </p>
                </div>
                
                <div className="pb-4 border-b border-border group">
                  <span className="font-sans tabular-nums text-[11px]  text-cosmic-terracotta  block mb-2">
                    Editorial Policy
                  </span>
                  <p className="font-orbitron text-sm font-bold text-cosmic-text group-hover:text-cosmic-gold transition-colors">
                    Truth & Transparency First
                  </p>
                  <p className="text-muted-foreground text-xs mt-2 italic">
                    Maintaining the highest standards of journalistic integrity
                  </p>
                </div>
                
                {/* Glass quote card */}
                <div className="mt-4 p-4 cosmic-card text-center relative overflow-hidden">
                  <div className="absolute -top-10 -right-10 w-20 h-20 bg-cosmic-gold/5 rounded-full " />
                  <div className="relative z-10">
                    <Sparkles size={16} className="text-cosmic-gold mx-auto mb-2 opacity-60" />
                    <p className="font-orbitron text-xs italic text-cosmic-text/70 leading-relaxed">
                      "The truth is the first draft of history."
                    </p>
                    <p className="font-sans tabular-nums text-[11px]  text-cosmic-gold/50 mt-3">
                      — The HOUSE OF RAVANA Credo
                    </p>
                    <div className="mt-3 pt-2 border-t border-border">
                      <p className="text-muted-foreground text-[11px] font-sans tabular-nums flex items-center justify-center gap-1">
                        <span></span> Established MMXXIV <span></span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Glass Footer */}
      <footer className="relative z-10 border-t border-border py-3 sm:py-4 mt-4 sm:mt-6 ">
        <div className="w-full max-w-7xl mx-auto px-6 md:px-12 lg:px-16 flex flex-wrap justify-between items-center gap-4">
          <span className="font-sans tabular-nums text-[11px]  text-muted-foreground  flex items-center gap-2">
            <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
            The House of Ravana · Vol. I · Privacy-First · Made in India
            <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
          </span>
          <span className="font-sans tabular-nums text-xs text-muted-foreground glass-morphism px-3 py-1 rounded-full">
            {today}
          </span>
        </div>
      </footer>

      {/* Add glass morphism utility class to your CSS if not already present */}
      <style>{`
        .glass-morphism {
          background: rgba(255, 255, 255, 0.03);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
        }
      `}</style>
    </div>
  );
}
