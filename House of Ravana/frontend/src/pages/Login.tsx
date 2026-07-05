import { useState, useEffect, useCallback, type FormEvent } from "react";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Eye, EyeOff, Lock, Sparkles, Mail, User, ArrowRight, Shield, Globe, Star, MessageCircle, type LucideIcon } from "lucide-react";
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
function BenefitCard({ icon: Icon, head, body }: { icon: LucideIcon; head: string; body: string }) {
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

  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<Mode>(searchParams.get("mode") === "signup" ? "signup" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoaded, setIsLoaded] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [linkExpired, setLinkExpired] = useState(false);
  const [usernameError, setUsernameError] = useState("");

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

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const params = new URLSearchParams(hash.substring(1));
    const error = params.get('error') || params.get('error_description');
    const errorCode = params.get('error_code');
    if (error || errorCode === 'otp_expired') {
      setLinkExpired(true);
      setError("This verification link has expired or is invalid. Request a new one to continue.");
    }
  }, []);

  const switchMode = useCallback((m: Mode) => {
    setMode(m); setError(""); setSuccess(""); setConfirmationEmail(""); setLinkExpired(false); setUsernameError("");
  }, []);

  const doResend = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resend({ type: "signup", email });
    return error;
  }, []);

  const handleResend = useCallback(async () => {
    if (resendCooldown > 0 || !confirmationEmail) return;
    setError(""); setBusy(true);
    const error = await doResend(confirmationEmail);
    if (error) {
      const msg = error.message || "";
      if (msg.toLowerCase().includes("expired") || msg.toLowerCase().includes("invalid") || error.status === 404) {
        setLinkExpired(true);
        setError("This verification link has expired or is invalid. Request a new one to continue.");
      } else {
        setError(getAuthErrorMessage(error));
      }
    } else {
      setSuccess("Verification email resent. Please check your inbox.");
    }
    setBusy(false);
    setResendCooldown(60);
  }, [confirmationEmail, resendCooldown, doResend]);

  const handleRequestNewLink = useCallback(async () => {
    if (!confirmationEmail) return;
    setError(""); setBusy(true);
    const error = await doResend(confirmationEmail);
    if (error) {
      setError(getAuthErrorMessage(error));
    } else {
      setSuccess("New verification link sent. Please check your inbox.");
      setLinkExpired(false);
    }
    setBusy(false);
    setResendCooldown(60);
  }, [confirmationEmail, doResend]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => setResendCooldown(c => c - 1), 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleGoogle = useCallback(async () => {
    setError(""); setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setError(getAuthErrorMessage(error));
      setBusy(false);
    }
  }, []);

  const handleGithub = useCallback(async () => {
    setError(""); setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setError(getAuthErrorMessage(error));
      setBusy(false);
    }
  }, []);

  const handleApple = useCallback(async () => {
    setError(""); setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "apple",
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setError(getAuthErrorMessage(error));
      setBusy(false);
    }
  }, []);

  const validateUsername = useCallback((value: string): string => {
    if (!value) return "";
    if (value.length < 3) return "Username must be at least 3 characters.";
    if (value.length > 30) return "Username must be 30 characters or fewer.";
    if (!/^[a-zA-Z0-9_]+$/.test(value)) return "Only letters, numbers, and underscores allowed.";
    return "";
  }, []);

  const handleUsernameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setUsername(value);
    setUsernameError(validateUsername(value));
  }, [validateUsername]);

  const handle = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    const emailValue = email.trim().toLowerCase();
    const usernameValue = username.trim();
    setBusy(true); setError(""); setSuccess("");

    // Inline username validation on submit
    if (mode === "signup") {
      const err = validateUsername(usernameValue);
      if (err) {
        setUsernameError(err);
        setBusy(false);
        return;
      }
    }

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
        setUsernameError("");
        const { error } = await supabase.auth.signUp({
          email: emailValue, 
          password, 
          options: { data: { username: usernameValue } },
        });
        if (error) throw new Error(getAuthErrorMessage(error));
        setConfirmationEmail(emailValue);
        setSuccess("Confirmation dispatched — check your post.");
      }
      
      else {
        const { error } = await supabase.auth.resetPasswordForEmail(emailValue, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw new Error(getAuthErrorMessage(error));
        setSuccess("Reset instructions sent to your address.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred.");
    } finally {
      setBusy(false);
    }
  }, [mode, email, password, username, navigate, from, validateUsername]);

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

                {linkExpired && (
                  <div className="mb-6 p-5 rounded-xl bg-cosmic-terracotta/10 border border-cosmic-terracotta/20 text-center">
                    <div className="w-12 h-12 rounded-full bg-cosmic-terracotta/20 flex items-center justify-center mx-auto mb-3">
                      <Shield size={20} className="text-cosmic-terracotta" />
                    </div>
                    <h3 className="font-orbitron text-lg font-bold text-cosmic-text mb-1">Link expired</h3>
                    <p className="text-sm text-cosmic-text/60 mb-4">
                      Your verification link has expired or already been used. Request a new one to continue.
                    </p>
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={handleRequestNewLink}
                        disabled={busy || resendCooldown > 0}
                        className="w-full px-4 py-2.5 rounded-xl border border-cosmic-gold/20 bg-white/[0.03] hover:bg-white/[0.06] hover:border-cosmic-gold/40 transition-all duration-300 disabled:opacity-50 text-sm font-medium text-cosmic-text/80"
                      >
                        {resendCooldown > 0
                          ? `Resend in ${resendCooldown}s`
                          : busy
                            ? "Sending..."
                            : "Request new verification link"}
                      </button>
                      <button
                        type="button"
                        onClick={() => switchMode("login")}
                        className="w-full px-4 py-2.5 rounded-xl text-sm font-mono text-cosmic-text/40 hover:text-cosmic-gold transition-colors"
                      >
                        ← Back to Login
                      </button>
                    </div>
                  </div>
                )}

                {confirmationEmail && !error && !linkExpired && (
                  <div className="mb-6 p-5 rounded-xl bg-cosmic-gold/10 border border-cosmic-gold/20 text-center">
                    <div className="w-12 h-12 rounded-full bg-cosmic-gold/20 flex items-center justify-center mx-auto mb-3">
                      <Mail size={20} className="text-cosmic-gold" />
                    </div>
                    <h3 className="font-orbitron text-lg font-bold text-cosmic-text mb-1">Check your email</h3>
                    <p className="text-sm text-cosmic-text/60 mb-1">
                      We sent a verification link to <span className="font-mono text-cosmic-gold">{confirmationEmail}</span>
                    </p>
                    <p className="text-xs text-cosmic-text/40 mb-4">
                      Open the email and click the link to verify your account. If you don't see it, check your spam folder.
                    </p>
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={handleResend}
                        disabled={busy || resendCooldown > 0}
                        className="w-full px-4 py-2.5 rounded-xl border border-cosmic-gold/20 bg-white/[0.03] hover:bg-white/[0.06] hover:border-cosmic-gold/40 transition-all duration-300 disabled:opacity-50 text-sm font-medium text-cosmic-text/80"
                      >
                        {resendCooldown > 0
                          ? `Resend in ${resendCooldown}s`
                          : busy
                            ? "Sending..."
                            : "Resend verification email"}
                      </button>
                      <button
                        type="button"
                        onClick={() => switchMode("login")}
                        className="w-full px-4 py-2.5 rounded-xl text-sm font-mono text-cosmic-text/40 hover:text-cosmic-gold transition-colors"
                      >
                        ← Back to Login
                      </button>
                    </div>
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
                          onChange={handleUsernameChange}
                          className={`w-full pl-10 pr-4 py-3 rounded-xl glass-input ${usernameError ? 'border-cosmic-terracotta/50' : ''}`}
                          placeholder="your_pen_name"
                          required
                          minLength={3}
                          maxLength={30}
                        />
                      </div>
                      <div className="h-5 mt-1">
                        {usernameError && (
                          <p className="text-cosmic-terracotta text-[9px]">{usernameError}</p>
                        )}
                        {!usernameError && username && (
                          <p className="text-green-400/70 text-[9px]">Username available</p>
                        )}
                      </div>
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

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={handleGoogle}
                      disabled={busy}
                      className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-cosmic-gold/20 bg-white/[0.03] hover:bg-white/[0.06] hover:border-cosmic-gold/40 transition-all duration-300 disabled:opacity-50"
                    >
                      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                      </svg>
                      <span className="text-xs font-medium text-cosmic-text/70 hidden sm:inline">Google</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleGithub}
                      disabled={busy}
                      className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-cosmic-gold/20 bg-white/[0.03] hover:bg-white/[0.06] hover:border-cosmic-gold/40 transition-all duration-300 disabled:opacity-50"
                    >
                      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="currentColor" aria-hidden="true">
                        <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z" />
                      </svg>
                      <span className="text-xs font-medium text-cosmic-text/70 hidden sm:inline">GitHub</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleApple}
                      disabled={busy}
                      className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-cosmic-gold/20 bg-white/[0.03] hover:bg-white/[0.06] hover:border-cosmic-gold/40 transition-all duration-300 disabled:opacity-50"
                    >
                      <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="currentColor" aria-hidden="true">
                        <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z"/>
                      </svg>
                      <span className="text-xs font-medium text-cosmic-text/70 hidden sm:inline">Apple</span>
                    </button>
                  </div>

                  <div className="relative my-5">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-cosmic-gold/10" />
                    </div>
                    <div className="relative flex justify-center text-xs">
                      <span className="px-3 bg-[#0B0C10] text-cosmic-text/30 font-mono uppercase tracking-wider">or</span>
                    </div>
                  </div>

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
