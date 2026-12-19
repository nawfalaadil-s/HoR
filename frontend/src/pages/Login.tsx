/**
 * Login & Signup Page
 * @route /login
 * Handles email/password, magic link/OTP, and Google OAuth authentication.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect, useCallback, useRef, type FormEvent } from "react";
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { supabase } from "@/services/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { Eye, EyeOff, Lock, Sparkles, Mail, User, ArrowRight, Shield, Globe, MessageCircle, AlertTriangle, CheckCircle2, RefreshCw, type LucideIcon } from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";
import { checkUsernameAvailability, generateAnonymousUsernames } from "@/services/identityApi";
import { encodeAvatarUrl, randomAvatarSetup, AVATAR_STYLES } from "@/utils/avatarGenerator";
import { generateUsername, validateUsername as validateHandle } from "@/utils/username";

type Mode = "login" | "signup" | "magic" | "forgot";

const today = new Date().toLocaleDateString("en-IN", {
  weekday: "long", year: "numeric", month: "long", day: "numeric",
});

const BENEFITS = [
  { icon: Shield, head: "Zero Advertisements", body: "The HOUSE OF RAVANA carries no commercial interests. Your reading is your own." },
  { icon: Globe, head: "Multilingual Editions", body: "Published daily in English and Hindi. Your language, your choice." },
  { icon: MessageCircle, head: "Cassie, Your Correspondent", body: "An AI companion available at all hours for your enquiries." },
  { icon: Lock, head: "Complete Privacy", body: "No data sold. No tracking. Your correspondence is sealed." },
  { icon: Globe, head: "Supabase Authentication", body: "Some accounts are bridged from Supabase Auth. These users must sign in via Supabase (Google, email, or magic link). Local password login is not supported for Supabase-bridged accounts." },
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

const TEST_USER_EMAIL = (import.meta.env.VITE_TEST_USER_EMAIL as string | undefined) || "";
const TEST_USER_PASSWORD = (import.meta.env.VITE_TEST_USER_PASSWORD as string | undefined) || "";
const SHOW_TEST_LOGIN =
  import.meta.env.VITE_ENABLE_TEST_LOGIN === "true" && !!TEST_USER_EMAIL && !!TEST_USER_PASSWORD;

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

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`
        flex h-10 items-center px-3.5 sm:px-4 rounded-xl text-xs sm:text-sm font-medium transition-all duration-150 shrink-0
        ${active
          ? 'bg-primary text-primary-foreground shadow-sm'
          : 'text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--surface-2))]'
        }
      `}
    >
      {children}
    </button>
  );
}

function BenefitCard({ icon: Icon, head, body }: { icon: LucideIcon; head: string; body: string }) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-2">
        <Icon size={16} className="text-muted-foreground" aria-hidden="true" />
        <p className="font-orbitron text-sm font-semibold text-cosmic-text">{head}</p>
      </div>
      <p className="text-muted-foreground text-sm leading-relaxed pl-6">{body}</p>
      <div className="h-px bg-border mt-3" aria-hidden="true" />
    </div>
  );
}

export default function Login() {
  const { user, loading, profile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || "/home";

  const [searchParams] = useSearchParams();
  const initialParamMode = searchParams.get("mode");
  const invitedBy = (searchParams.get("ref") || "").replace(/[^a-zA-Z0-9_]/g, "").slice(0, 30);
  const [mode, setMode] = useState<Mode>(
    initialParamMode === "signup" ? "signup" : initialParamMode === "magic" ? "magic" : "login"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState(() => generateUsername());
  const [avatarSetup, setAvatarSetup] = useState(() => randomAvatarSetup());
  const [usernameChecking, setUsernameChecking] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpSentEmail, setOtpSentEmail] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [confirmationEmail, setConfirmationEmail] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [linkExpired, setLinkExpired] = useState(false);
  const [usernameError, setUsernameError] = useState("");
  const justLoggedIn = useRef(false);

  useEffect(() => {
    if (!loading && user && !justLoggedIn.current) {
      if (profile?.is_admin && from === "/home") {
        navigate('/admin', { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    }
  }, [user, loading, profile, navigate, from]);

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
    setMode(m);
    setError("");
    setSuccess("");
    setConfirmationEmail("");
    setOtpSentEmail("");
    setOtpCode("");
    setLinkExpired(false);
    setUsernameError("");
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
    const targetEmail = (confirmationEmail || email).trim().toLowerCase();
    if (!targetEmail || !targetEmail.includes("@")) {
      setError("Enter your email address below first, then request a new verification link.");
      return;
    }
    setError(""); setBusy(true);
    const error = await doResend(targetEmail);
    if (error) {
      setError(getAuthErrorMessage(error));
    } else {
      setConfirmationEmail(targetEmail);
      setSuccess("New verification link sent. Please check your inbox.");
      setLinkExpired(false);
    }
    setBusy(false);
    setResendCooldown(60);
  }, [confirmationEmail, email, doResend]);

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

  const validateUsername = useCallback((value: string): string => {
    if (!value) return "Choose or generate an anonymous username.";
    const check = validateHandle(value);
    return check.valid ? "" : (check.reason || "Invalid username.");
  }, []);

  const checkAvailability = useCallback(async (candidate: string) => {
    const err = validateUsername(candidate);
    if (err) {
      setUsernameAvailable(null);
      return;
    }
    setUsernameChecking(true);
    try {
      const res = await checkUsernameAvailability(candidate);
      setUsernameAvailable(res.available);
      if (!res.available) {
        setUsernameError(res.reason || "That anonymous handle is already claimed.");
      }
    } catch {
      // Fallback to Supabase RPC check if FastAPI unreachable
      try {
        if (typeof supabase.rpc === "function") {
          const { data, error: rpcErr } = await supabase.rpc("check_username_available", { p_username: candidate });
          if (!rpcErr && typeof data === "boolean") {
            setUsernameAvailable(data);
            if (!data) setUsernameError("That anonymous handle is already claimed.");
            return;
          }
        }
        setUsernameAvailable(null);
      } catch {
        setUsernameAvailable(null);
      }
    } finally {
      setUsernameChecking(false);
    }
  }, [validateUsername]);

  useEffect(() => {
    if (mode !== "signup" || !username.trim()) return;
    const handleTimer = setTimeout(() => {
      void checkAvailability(username.trim());
    }, 350);
    return () => clearTimeout(handleTimer);
  }, [mode, username, checkAvailability]);

  const handleRegenerateUsername = useCallback(async () => {
    setUsernameError("");
    setUsernameAvailable(null);
    try {
      const suggestions = await generateAnonymousUsernames(1);
      if (suggestions[0]) {
        setUsername(suggestions[0]);
        setUsernameAvailable(true);
        return;
      }
    } catch {
      // Fallback to local combinatorial generator
    }
    setUsername(generateUsername());
  }, []);

  const handleUsernameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setUsername(value);
    setUsernameAvailable(null);
    setUsernameError(validateUsername(value));
  }, [validateUsername]);

  const handle = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    const emailValue = email.trim().toLowerCase();
    const usernameValue = username.trim();
    setBusy(true); setError(""); setSuccess("");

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

      if (mode !== "forgot" && mode !== "magic" && !password) {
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
        justLoggedIn.current = true;
        navigate(from, { replace: true });
        setBusy(false);
        return;
      } 
      
      else if (mode === "signup") {
        const validation = validateHandle(usernameValue);
        if (!validation.valid) {
          throw new Error(validation.reason || "Invalid anonymous username.");
        }
        if (usernameAvailable === false) {
          throw new Error("That anonymous handle is already taken. Generate another one.");
        }
        setUsernameError("");
        const avatarUrl = encodeAvatarUrl(avatarSetup.style, avatarSetup.seed, avatarSetup.config);
        const { data, error } = await supabase.auth.signUp({
          email: emailValue, 
          password, 
          options: {
            data: {
              username: usernameValue,
              avatar_url: avatarUrl,
              avatar_style: avatarSetup.style,
              avatar_seed: avatarSetup.seed,
              avatar_config: avatarSetup.config,
              ...(invitedBy ? { referred_by: invitedBy } : {}),
            },
          },
        });
        if (error) throw new Error(getAuthErrorMessage(error));
        const needsEmailConfirmation = !data?.session;
        setConfirmationEmail(needsEmailConfirmation ? emailValue : "");
        setSuccess(
          needsEmailConfirmation
            ? "Confirmation dispatched — check your post."
            : "Account created — signing you in."
        );
      }

      else if (mode === "magic") {
        if (!emailValue.includes("@")) {
          throw new Error("Enter a valid email address.");
        }
        const { error } = await supabase.auth.signInWithOtp({
          email: emailValue,
          options: {
            emailRedirectTo: window.location.origin,
            shouldCreateUser: true,
          },
        });
        if (error) throw new Error(getAuthErrorMessage(error));
        setOtpSentEmail(emailValue);
        setOtpCode("");
        setResendCooldown(60);
        setSuccess("Magic link & sign-in code sent. Check your inbox.");
      }

      else {
        const { error } = await supabase.auth.resetPasswordForEmail(emailValue, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw new Error(getAuthErrorMessage(error));
        setSuccess("Reset instructions sent to your address.");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "An error occurred.";
      setError(
        /failed to fetch|networkerror|load failed/i.test(message)
          ? "Unable to reach the authentication service. Check your connection and try again."
          : message
      );
    } finally {
      setBusy(false);
    }
  }, [mode, email, password, username, usernameAvailable, avatarSetup, invitedBy, navigate, from, validateUsername]);

  const handleVerifyOtp = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    const token = otpCode.trim();
    if (!otpSentEmail || !token) {
      setError("Enter the verification code from your email.");
      return;
    }
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: otpSentEmail,
        token,
        type: "email",
      });
      if (error) {
        setError(getAuthErrorMessage(error));
        return;
      }
      justLoggedIn.current = true;
      navigate(from, { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to verify OTP code.");
    } finally {
      setBusy(false);
    }
  }, [otpCode, otpSentEmail, navigate, from]);

  if (loading) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl glass-morphism flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin" />
          </div>
          <p className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-muted-foreground text-xs font-sans tabular-nums whitespace-nowrap">
            Loading the HOUSE OF RAVANA...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen cosmic-bg overflow-x-hidden flex flex-col">
      <BackgroundStars />
      <FloatingOrbs />

      {/* Header */}
      <header className="relative z-20 h-16 w-full border-b border-border">
        <div className="mx-auto flex h-full w-full max-w-[1200px] items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-cosmic-terracotta flex items-center justify-center shrink-0">
              <Sparkles size={18} className="text-cosmic-space" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <span className="font-orbitron font-bold text-sm sm:text-xl gradient-text truncate block">
                HOUSE OF RAVANA
              </span>
              <p className="text-xs text-muted-foreground font-sans tabular-nums truncate">Social · Community · Privacy · Est. 2024</p>
            </div>
          </div>
          <span className="hidden sm:inline font-sans tabular-nums text-xs text-muted-foreground shrink-0">{today}</span>
        </div>
      </header>

      {/* Main Content */}
      <div className="relative z-10 w-full max-w-[1200px] mx-auto px-6 py-6 lg:py-12 flex-1">
        <div className="grid grid-cols-1 items-stretch gap-6 min-[900px]:grid-cols-12">

          {/* LEFT COLUMN - Benefits (desktop only) */}
          <aside className="order-2 min-[900px]:order-1 min-[900px]:col-span-5">
            <GlassCard className="flex h-full flex-col p-6">
              <h2 className="font-orbitron text-lg font-bold text-cosmic-text mb-4">
                Subscriber benefits
              </h2>

              {BENEFITS.map((benefit) => (
                <BenefitCard key={benefit.head} {...benefit} />
              ))}

              {/* Cassie Widget */}
              <div className="mt-auto p-6 rounded-lg glass-morphism border border-border">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-full bg-cosmic-terracotta/30 flex items-center justify-center">
                    <Sparkles size={14} className="text-cosmic-gold" aria-hidden="true" />
                  </div>
                  <p className="font-orbitron text-sm font-semibold text-cosmic-text">Cassie</p>
                  <span className="ml-auto w-2 h-2 rounded-full bg-cosmic-gold" aria-hidden="true" />
                </div>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  "Your AI companion is on duty — available from your dashboard at all times."
                </p>
              </div>
            </GlassCard>
          </aside>

          {/* RIGHT COLUMN - Auth Form */}
          <main className="order-1 min-w-0 min-[900px]:order-2 min-[900px]:col-span-7">
            <GlassCard className="relative flex h-full flex-col overflow-hidden p-6" glow>
              <div className="relative z-10 flex flex-1 flex-col">
                {/* Tab Navigation */}
                <div className="flex justify-start sm:justify-center mb-6 overflow-x-auto no-scrollbar">
                  <div className="inline-flex items-center gap-1 rounded-2xl border border-border bg-[hsl(var(--surface-2))] p-1 shrink-0">
                    <TabButton active={mode === "login"} onClick={() => switchMode("login")}>Sign In</TabButton>
                    <TabButton active={mode === "magic"} onClick={() => switchMode("magic")}>Magic Link</TabButton>
                    <TabButton active={mode === "signup"} onClick={() => switchMode("signup")}>New Subscriber</TabButton>
                    <TabButton active={mode === "forgot"} onClick={() => switchMode("forgot")}>Recover Access</TabButton>
                  </div>
                </div>

                <div className="text-center mb-4">
                  <h1 className="font-orbitron text-xl sm:text-2xl md:text-3xl font-bold gradient-text px-2">
                    {mode === "login" && "Welcome Back, Reader"}
                    {mode === "magic" && "Passwordless Sign In"}
                    {mode === "signup" && "Begin Your Subscription"}
                    {mode === "forgot" && "Recover Your Credentials"}
                  </h1>
                  <p className="text-muted-foreground text-sm italic mt-2 px-2">
                    {mode === "login" && "Enter your credentials to access the full edition."}
                    {mode === "magic" && "Receive a one-click sign-in link or OTP code in your inbox."}
                    {mode === "signup" && "Register to receive your personal edition of The HOUSE OF RAVANA."}
                    {mode === "forgot" && "Provide your address and we shall dispatch a recovery notice."}
                  </p>
                  {mode === "signup" && invitedBy && (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-cosmic-gold/30 bg-cosmic-gold/10 px-3 py-1 text-xs text-cosmic-gold">
                      Invited by @{invitedBy}
                    </p>
                  )}
                </div>

                {error && (
                  <div className="mb-4 p-3 rounded-lg bg-cosmic-terracotta/20 border border-cosmic-terracotta/40 text-cosmic-terracotta text-sm flex items-start gap-2">
                    <AlertTriangle size={16} className="shrink-0 mt-1" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                {success && (
                  <div className="mb-4 p-3 rounded-lg bg-cosmic-gold/20 border border-border text-cosmic-gold text-sm flex items-start gap-2">
                    <CheckCircle2 size={16} className="shrink-0 mt-1" aria-hidden="true" />
                    <span>{success}</span>
                  </div>
                )}

                {linkExpired && (
                  <div className="mb-4 p-6 rounded-lg bg-cosmic-terracotta/10 border border-cosmic-terracotta/20 text-center">
                    <div className="w-10 sm:w-12 h-10 sm:h-12 rounded-full bg-cosmic-terracotta/20 flex items-center justify-center mx-auto mb-3">
                      <Shield size={18} className="text-cosmic-terracotta" aria-hidden="true" />
                    </div>
                    <h3 className="font-orbitron text-base sm:text-lg font-bold text-cosmic-text mb-1">Link expired</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Your verification link has expired or already been used. Request a new one to continue.
                    </p>
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={handleRequestNewLink}
                        disabled={busy || resendCooldown > 0}
                        className="flex h-11 w-full items-center justify-center rounded-lg border border-border bg-card hover:bg-card hover:border-border transition-colors duration-150 disabled:opacity-50 text-sm font-medium text-cosmic-text/80"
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
                        className="flex h-11 w-full items-center justify-center rounded-lg text-sm font-sans tabular-nums text-muted-foreground hover:text-cosmic-gold transition-colors"
                      >
                        ← Back to Login
                      </button>
                    </div>
                  </div>
                )}

                {confirmationEmail && !error && !linkExpired && (
                  <div className="mb-4 p-6 rounded-lg bg-cosmic-gold/10 border border-border text-center">
                    <div className="w-10 sm:w-12 h-10 sm:h-12 rounded-full bg-cosmic-gold/20 flex items-center justify-center mx-auto mb-3">
                      <Mail size={18} className="text-cosmic-gold" />
                    </div>
                    <h3 className="font-orbitron text-base sm:text-lg font-bold text-cosmic-text mb-1">Check your email</h3>
                    <p className="text-sm text-muted-foreground mb-1">
                      We sent a verification link to <span className="font-sans tabular-nums text-cosmic-gold">{confirmationEmail}</span>
                    </p>
                    <p className="text-sm text-muted-foreground mb-4">
                      Open the email and click the link to verify your account.
                    </p>
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={handleResend}
                        disabled={busy || resendCooldown > 0}
                        className="flex h-11 w-full items-center justify-center rounded-lg border border-border bg-card hover:bg-card hover:border-border transition-colors duration-150 disabled:opacity-50 text-sm font-medium text-cosmic-text/80"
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
                        className="flex h-11 w-full items-center justify-center rounded-lg text-sm font-sans tabular-nums text-muted-foreground hover:text-cosmic-gold transition-colors"
                      >
                        ← Back to Login
                      </button>
                    </div>
                  </div>
                )}

                <form onSubmit={handle} className="space-y-4">
                  {mode === "signup" && (
                    <div className="space-y-4">
                      {/* Anonymous Avatar Studio */}
                      <div className="flex flex-col sm:flex-row items-center gap-4 rounded-xl border border-border bg-background/40 p-3.5">
                        <AnonymousAvatar
                          username={username}
                          style={avatarSetup.style}
                          seed={avatarSetup.seed}
                          config={avatarSetup.config}
                          size={60}
                        />
                        <div className="flex-1 text-center sm:text-left">
                          <p className="text-xs font-medium text-cosmic-gold">Anonymous Avatar (No personal photo required)</p>
                          <div className="mt-2 flex flex-wrap justify-center sm:justify-start gap-1.5">
                            {AVATAR_STYLES.map((s) => (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => setAvatarSetup((prev) => ({ ...prev, style: s.id }))}
                                className={`rounded-md px-2 py-1 text-[11px] border transition-colors ${
                                  avatarSetup.style === s.id
                                    ? "border-cosmic-gold bg-cosmic-gold/15 text-cosmic-gold"
                                    : "border-border text-muted-foreground hover:text-cosmic-text"
                                }`}
                              >
                                {s.label}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() => setAvatarSetup(randomAvatarSetup())}
                              className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] text-cosmic-terracotta hover:bg-cosmic-terracotta/10"
                            >
                              <RefreshCw size={11} /> Regenerate Avatar
                            </button>
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <label htmlFor="signup-username" className="block font-sans tabular-nums text-sm font-medium text-cosmic-gold">
                            Anonymous Username
                          </label>
                          <button
                            type="button"
                            onClick={handleRegenerateUsername}
                            className="inline-flex items-center gap-1 text-xs text-cosmic-terracotta hover:underline"
                          >
                            <RefreshCw size={12} /> Generate New Handle
                          </button>
                        </div>
                        <div className="relative">
                          <User size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                          <input
                            id="signup-username"
                            type="text"
                            value={username}
                            onChange={handleUsernameChange}
                            className={`w-full pl-12 pr-4 rounded-lg glass-input auth-control ${usernameError ? 'border-cosmic-terracotta/50' : ''}`}
                            placeholder="SilentPhoenix"
                            required
                            minLength={3}
                            maxLength={30}
                          />
                        </div>
                        <div className="h-5 mt-1">
                          {usernameError && (
                            <p className="text-cosmic-terracotta text-xs">{usernameError}</p>
                          )}
                          {!usernameError && usernameChecking && (
                            <p className="text-muted-foreground text-xs">Checking availability...</p>
                          )}
                          {!usernameError && !usernameChecking && username && usernameAvailable === true && (
                            <p className="text-cosmic-gold text-xs">Anonymous handle is available</p>
                          )}
                        </div>
                      </div>

                      <p className="text-[11px] leading-relaxed text-muted-foreground">
                        No real-world display name is required. While House of Ravana isolates your public handle from your credentials, operational security logs and legal obligations mean no service can promise absolute anonymity.
                      </p>
                    </div>
                  )}

                  <div>
                    <label htmlFor="login-email" className="block font-sans tabular-nums text-sm font-medium text-cosmic-gold mb-2">
                      Email address
                    </label>
                    <div className="relative">
                      <Mail size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                      <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full pl-12 pr-4 rounded-lg glass-input auth-control"
                        placeholder="reader@example.com"
                        required
                      />
                    </div>
                  </div>

                  {mode !== "forgot" && mode !== "magic" && (
                    <div>
                      <label htmlFor="login-password" className="block font-sans tabular-nums text-sm font-medium text-cosmic-gold mb-2">
                        Password
                      </label>
                      <div className="relative">
                        <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                        <input
                          id="login-password"
                          type={showPw ? "text" : "password"}
                          autoComplete={mode === "signup" ? "new-password" : "current-password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="w-full pl-12 pr-12 rounded-lg glass-input auth-control"
                          placeholder="••••••••"
                          required
                          minLength={8}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPw(!showPw)}
                          aria-label={showPw ? "Hide password" : "Show password"}
                          className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors duration-150 hover:text-cosmic-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                        >
                          {showPw ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1">
                    <button
                      type="button"
                      onClick={handleGoogle}
                      disabled={busy}
                      className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 hover:bg-card hover:border-border transition-colors duration-150 disabled:opacity-50"
                    >
                      <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true">
                        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                      </svg>
                      <span className="text-sm font-medium text-cosmic-text/70">Google</span>
                    </button>
                  </div>

                  {SHOW_TEST_LOGIN && mode === "login" && (
                    <button
                      type="button"
                      onClick={() => {
                        setEmail(TEST_USER_EMAIL);
                        setPassword(TEST_USER_PASSWORD);
                      }}
                      className="flex h-10 w-full items-center justify-center rounded-lg border border-dashed border-cosmic-gold/40 bg-cosmic-gold/5 px-3 text-xs font-medium text-cosmic-gold transition-colors hover:bg-cosmic-gold/10"
                    >
                      Fill Testing User Credentials
                    </button>
                  )}

                  <div className="relative my-4">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-border" />
                    </div>
                    <div className="relative flex justify-center text-xs">
 <span className="px-3 bg-card text-muted-foreground font-sans tabular-nums ">or</span>
                    </div>
                  </div>

                  <GlassButton 
                    type="submit" 
                    variant="gradient" 
                    disabled={busy || (mode === "magic" && !!otpSentEmail && resendCooldown > 0)}
                    className="h-11 w-full"
                  >
                    {busy ? (
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-4 h-4 border-2 border-cosmic-space border-t-transparent rounded-full animate-spin" />
                        <span>Dispatching...</span>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center gap-2">
                        <span className="text-sm whitespace-normal text-center leading-tight">
                          {mode === "login"
                            ? "Access The HOUSE OF RAVANA"
                            : mode === "magic"
                              ? (otpSentEmail && resendCooldown > 0 ? `Resend Magic Link (${resendCooldown}s)` : "Send Magic Link & Code")
                              : mode === "signup"
                                ? "Register as Subscriber"
                                : "Send Recovery Notice"}
                        </span>
                        <ArrowRight size={16} className="shrink-0 group-hover:translate-x-1 transition-transform" />
                      </div>
                    )}
                  </GlassButton>
                </form>

                {mode === "magic" && otpSentEmail && (
                  <form onSubmit={handleVerifyOtp} className="mt-4 p-4 rounded-lg bg-cosmic-gold/10 border border-border space-y-3">
                    <p className="text-xs text-muted-foreground">
                      Click the magic link sent to <span className="text-cosmic-gold font-medium">{otpSentEmail}</span>, or enter the 6-digit code below:
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        id="magic-otp-code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        className="flex-1 px-4 rounded-lg glass-input auth-control"
                        placeholder="Enter email OTP code"
                        aria-label="Email OTP verification code"
                      />
                      <button
                        type="submit"
                        disabled={busy || !otpCode.trim()}
                        className="flex h-11 items-center justify-center rounded-lg border border-border bg-cosmic-terracotta/30 px-4 text-sm font-medium text-cosmic-gold hover:bg-cosmic-terracotta/40 transition-colors disabled:opacity-50"
                      >
                        Verify Code
                      </button>
                    </div>
                  </form>
                )}

                <div className="mt-6 text-center">
                  {mode !== "forgot" && (
                    <button 
                      onClick={() => switchMode("forgot")}
 className="inline-flex min-h-11 items-center text-muted-foreground hover:text-cosmic-gold text-sm font-sans tabular-nums transition-colors duration-150"
                    >
                      Lost your credentials?
                    </button>
                  )}
                  {mode === "forgot" && (
                    <button 
                      onClick={() => switchMode("login")}
 className="inline-flex min-h-11 items-center gap-1 mx-auto text-muted-foreground hover:text-cosmic-gold text-sm font-sans tabular-nums transition-colors duration-150"
                    >
                      ← Return to sign in
                    </button>
                  )}
                </div>
              </div>
            </GlassCard>
          </main>
        </div>
      </div>

      {/* Footer */}
      <footer className="relative z-10 w-full border-t border-border py-4 safe-area-pb">
        <div className="mx-auto flex w-full max-w-[1200px] flex-col px-6 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="flex flex-wrap justify-center gap-2 sm:gap-4">
            {FOOT_LINKS.map(({ label, href }) => (
              <Link
                key={href}
                to={href}
                className="font-sans tabular-nums text-sm text-muted-foreground hover:text-cosmic-gold transition-colors whitespace-nowrap"
              >
                {label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-2 sm:gap-2">
            <span className="text-xs text-muted-foreground" aria-hidden="true">·</span>
            <span className="text-xs text-muted-foreground whitespace-nowrap">
              Made in India
            </span>
            <span className="text-xs text-muted-foreground" aria-hidden="true">·</span>
          </div>
        </div>
      </footer>
    </div>
  );
}