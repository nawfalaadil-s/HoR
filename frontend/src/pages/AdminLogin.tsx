/**
 * Admin Login Page
 * @route /admin/login
 * Handles authentication for privileged administrator accounts.
 */

import { useState, useEffect, useCallback, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/services/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { useReduceMotion } from "framer-motion";
import { Shield, Lock, Eye, EyeOff, ArrowRight, Sparkles, Globe, Star, Zap, Mail } from "lucide-react";

const TEST_ADMIN_EMAIL = (import.meta.env.VITE_TEST_ADMIN_EMAIL as string | undefined) || "";
const TEST_ADMIN_PASSWORD = (import.meta.env.VITE_TEST_ADMIN_PASSWORD as string | undefined) || "";
const SHOW_TEST_ADMIN_LOGIN =
  import.meta.env.VITE_ENABLE_TEST_LOGIN === "true" && !!TEST_ADMIN_EMAIL && !!TEST_ADMIN_PASSWORD;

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
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [mfaStep, setMfaStep] = useState<"none" | "verify" | "enroll">("none");
  const [mfaFactorId, setMfaFactorId] = useState<string | null>(null);
  const [mfaQrCode, setMfaQrCode] = useState<string | null>(null);
  const [mfaSecret, setMfaSecret] = useState<string | null>(null);
  const [mfaCode, setMfaCode] = useState("");

  useEffect(() => {
    let active = true;
    const checkAdminSession = async () => {
      if (authLoading || !user || (!profile?.is_admin && !profile?.is_moderator)) return;
      if ((profile?.is_admin || profile?.is_moderator) && typeof supabase.auth.mfa?.getAuthenticatorAssuranceLevel === "function") {
        const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (!active) return;
        if (aalData?.currentLevel !== "aal2") {
          const { data: factors } = await supabase.auth.mfa.listFactors();
          const verifiedTotp = factors?.totp?.find((f) => f.status === "verified");
          if (verifiedTotp) {
            setMfaFactorId(verifiedTotp.id);
            setMfaStep("verify");
          } else if (!mfaFactorId) {
            const unverifiedTotp = factors?.totp?.find((f) => f.status === "unverified");
            if (unverifiedTotp) {
              await supabase.auth.mfa.unenroll({ factorId: unverifiedTotp.id }).catch(() => {});
            }
            const { data: enrolled } = await supabase.auth.mfa.enroll({
              factorType: "totp",
              friendlyName: "House of Ravana Admin",
            });
            if (active && enrolled) {
              setMfaFactorId(enrolled.id);
              setMfaQrCode(enrolled.totp.qr_code);
              setMfaSecret(enrolled.totp.secret);
              setMfaStep("enroll");
            }
          }
          return;
        }
      }
      if (active) navigate("/admin", { replace: true });
    };
    checkAdminSession();
    return () => { active = false; };
  }, [user, profile?.is_admin, profile?.is_moderator, authLoading, navigate, mfaFactorId]);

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
        .rpc("get_my_profile")
        .maybeSingle();

      if (profileError) throw new Error(profileError.message);
      const typedAdmin = adminProfile as { is_admin?: boolean; is_moderator?: boolean } | null;
      if (!typedAdmin?.is_admin && !typedAdmin?.is_moderator) {
        await supabase.auth.signOut();
        throw new Error("This account does not have administrator or moderator privileges.");
      }

      if ((typedAdmin.is_admin || typedAdmin.is_moderator) && typeof supabase.auth.mfa?.listFactors === "function") {
        const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
        if (aalData?.currentLevel !== "aal2") {
          const { data: factorsData, error: factorsErr } = await supabase.auth.mfa.listFactors();
          if (factorsErr) throw new Error(factorsErr.message);
          const verifiedTotp = factorsData?.totp?.find((f) => f.status === "verified");
          if (verifiedTotp) {
            setMfaFactorId(verifiedTotp.id);
            setMfaStep("verify");
            return;
          }
          const { data: enrolled, error: enrollErr } = await supabase.auth.mfa.enroll({
            factorType: "totp",
            friendlyName: "House of Ravana Admin",
          });
          if (enrollErr) throw new Error(enrollErr.message);
          setMfaFactorId(enrolled.id);
          setMfaQrCode(enrolled.totp.qr_code);
          setMfaSecret(enrolled.totp.secret);
          setMfaStep("enroll");
          return;
        }
      }

      navigate("/admin", { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }, [email, password, navigate]);

  const handleMfaVerify = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    if (!mfaFactorId || !mfaCode.trim()) return;
    setBusy(true);
    setError("");
    try {
      const { error: verifyErr } = await supabase.auth.mfa.challengeAndVerify({
        factorId: mfaFactorId,
        code: mfaCode.trim(),
      });
      if (verifyErr) throw new Error(verifyErr.message);
      navigate("/admin", { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Invalid authenticator code");
    } finally {
      setBusy(false);
    }
  }, [mfaFactorId, mfaCode, navigate]);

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

      {/* Header */}
      <header className="relative z-10 h-16 w-full border-b border-border">
        <div className="mx-auto flex h-full w-full max-w-[1200px] items-center justify-between gap-4 px-6">
          <div className="flex items-center gap-3">
            <div className="relative">
              {/* Animated logo ring */}
              <div className="absolute inset-0 rounded-full border border-border " />
              <div className="absolute -inset-1 rounded-full border border-cosmic-terracotta/20 " />
              <div className="relative h-10 w-10 rounded-full bg-cosmic-terracotta/30  flex items-center justify-center">
                <Sparkles size={20} className="text-cosmic-gold" />
              </div>
            </div>
            <div>
              <span className="block max-w-[180px] truncate font-orbitron font-bold text-sm text-cosmic-text sm:max-w-none sm:text-xl">
                HOUSE OF RAVANA
              </span>
              <p className="hidden text-[11px] text-muted-foreground font-sans tabular-nums  items-center gap-2 sm:flex">
                <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
                EDITORIAL PORTAL
                <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
              </p>
            </div>
          </div>
          <button 
            onClick={() => navigate("/")}
            className="group relative hidden h-11 items-center rounded-lg border border-border bg-card px-6 text-sm font-medium text-cosmic-text transition-colors durationClass sm:flex"
          >
            <span className="relative z-10 flex items-center gap-2">
              ← RETURN TO HOUSE OF RAVANA
            </span>
            <div className="absolute inset-0 bg-cosmic-terracotta/20 opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="relative z-10 w-full max-w-[1200px] mx-auto px-6 py-6 lg:py-12 flex-1">
        <div className="grid grid-cols-1 items-stretch gap-6 min-[900px]:grid-cols-12">
          
          {/* LEFT COLUMN - Glass Card */}
          <aside className="order-2 min-[900px]:order-1 min-[900px]:col-span-3">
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
                      <h3 className="font-orbitron text-lg font-semibold text-cosmic-text transition-colors group-hover:text-cosmic-gold">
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
          <main className="order-1 min-[900px]:order-2 min-[900px]:col-span-6">
            <div className="cosmic-card relative overflow-hidden p-6">
              {/* Glass reflection effect */}
              <div className="absolute -top-40 -right-40 w-80 h-80 bg-cosmic-gold/5 rounded-full " />
              <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-cosmic-terracotta/5 rounded-full " />
              
              <div className="relative z-10">
                <div className="mb-4 flex flex-col items-center text-center">
                  <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-morphism border border-border mb-4">
                    <span className="w-2 h-2 rounded-full bg-cosmic-gold " />
 <span className="text-xs font-sans tabular-nums text-cosmic-text/70 ">Editor Access</span>
                    <Star size={10} className="text-cosmic-gold" />
                  </div>
                  <div className="relative mx-auto mb-4 h-20 w-20">
                    <div className="absolute inset-0 rounded-full bg-cosmic-terracotta/20 " />
                    <div className="absolute inset-0 rounded-full border border-border " />
                    <div className="relative flex h-20 w-20 items-center justify-center rounded-full glass-morphism">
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

                <form onSubmit={handle} className="space-y-4">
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
                        className="w-full pl-12 pr-4 rounded-lg glass-input auth-control"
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
                        className="w-full pl-12 pr-12 rounded-lg glass-input auth-control"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground transition-colors durationClass hover:text-cosmic-gold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                      >
                        {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                      </button>
                    </div>
                    <div className="flex justify-end mt-2">
                      <button
                        type="button"
                        onClick={() => navigate("/forgot-password")}
                        className="inline-flex min-h-11 items-center text-[11px] font-sans tabular-nums text-muted-foreground transition-colors durationClass hover:text-cosmic-gold"
                      >
                        Forgot Password?
                      </button>
                    </div>
                  </div>

                  {/* Two-Factor Authentication (TOTP MFA) */}
                  <div className="group border border-border rounded-xl p-4 bg-card">
                    <div className="flex items-center justify-between mb-2">
                      <label className="font-sans tabular-nums text-[11px] text-cosmic-gold">
                        Two-Factor Authentication (TOTP)
                      </label>
                      <span className="text-[11px] font-sans tabular-nums text-cosmic-gold bg-card px-2 py-1 rounded border border-border">
                        {mfaStep === "none" ? "Required for Admins" : mfaStep === "enroll" ? "Scan QR" : "Code Required"}
                      </span>
                    </div>
                    {mfaStep === "none" ? (
                      <p className="text-[11px] text-muted-foreground italic">
                        Administrator accounts verify via authenticator app TOTP after password sign-in.
                      </p>
                    ) : (
                      <div className="space-y-3 mt-2">
                        {mfaStep === "enroll" && mfaQrCode && (
                          <div className="flex flex-col items-center gap-2 p-3 rounded-lg bg-white/95 text-black">
                            <img src={mfaQrCode} alt="Scan this QR code in your authenticator app" className="w-36 h-36" />
                            {mfaSecret && (
                              <code className="text-[11px] break-all select-all">{mfaSecret}</code>
                            )}
                          </div>
                        )}
                        <input
                          id="admin-totp"
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]{6}"
                          maxLength={6}
                          placeholder="Enter 6-digit authenticator code"
                          value={mfaCode}
                          onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))}
                          className="w-full px-3 rounded-lg glass-input auth-control"
                        />
                        <button
                          type="button"
                          disabled={busy || mfaCode.length !== 6}
                          onClick={handleMfaVerify}
                          className="h-11 w-full rounded-lg bg-cosmic-gold text-cosmic-space text-xs font-semibold transition-colors disabled:opacity-50"
                        >
                          Verify Authenticator Code
                        </button>
                      </div>
                    )}
                  </div>

                  <button 
                    type="submit" 
                    disabled={busy}
                    className="group relative h-11 w-full overflow-hidden rounded-lg bg-cosmic-terracotta text-sm font-semibold text-cosmic-space transition-colors durationClass disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <div className="absolute inset-0  translate-x-[-100%] group-hover:translate-x-[100%] transition-transform durationClass" />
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

                  {SHOW_TEST_ADMIN_LOGIN && (
                    <button
                      type="button"
                      onClick={() => {
                        setEmail(TEST_ADMIN_EMAIL);
                        setPassword(TEST_ADMIN_PASSWORD);
                      }}
                      className="flex h-10 w-full items-center justify-center rounded-lg border border-dashed border-cosmic-gold/40 bg-cosmic-gold/5 px-3 text-xs font-medium text-cosmic-gold transition-colors hover:bg-cosmic-gold/10"
                    >
                      Fill Testing Admin Credentials
                    </button>
                  )}
                </form>

                <div className="mt-6 text-center">
                  <button 
                    onClick={() => navigate("/")}
 className="inline-flex min-h-11 items-center text-muted-foreground hover:text-cosmic-gold text-xs font-sans tabular-nums transition-colors durationClass"
                  >
                    ← Return to HOUSE OF RAVANA
                  </button>
                </div>
              </div>
            </div>
          </main>

          {/* RIGHT COLUMN - Glass Newsroom Card */}
          <aside className="order-3 min-[900px]:order-3 min-[900px]:col-span-3">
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
                <div className="mt-4 p-6 cosmic-card text-center relative overflow-hidden">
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

      {/* Footer */}
      <footer className="relative z-10 w-full border-t border-border py-4 safe-area-pb">
        <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6">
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
