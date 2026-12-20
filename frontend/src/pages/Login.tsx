/**
 * Login & Signup Page
 * @route /login
 * Handles email/password, magic link/OTP, and Google OAuth authentication.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect, useCallback, useRef, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { supabase } from "@/services/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  Shield,
  Sparkles,
  User,
  AlertTriangle,
} from "lucide-react";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";
import { checkUsernameAvailability, generateAnonymousUsernames } from "@/services/identityApi";
import { encodeAvatarUrl, randomAvatarSetup, AVATAR_STYLES } from "@/utils/avatarGenerator";
import { generateUsername, validateUsername as validateHandle } from "@/utils/username";
import "@/styles/user-login.css";

type Mode = "login" | "signup" | "magic" | "forgot";

const today = new Date().toLocaleDateString("en-IN", {
  weekday: "long", year: "numeric", month: "long", day: "numeric",
});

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

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`ul-tab ${active ? "is-active" : ""}`}
    >
      {children}
    </button>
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
  const [ready, setReady] = useState(false);
  const justLoggedIn = useRef(false);

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (reduce) {
      setReady(true);
      return;
    }
    const id = window.requestAnimationFrame(() => setReady(true));
    return () => window.cancelAnimationFrame(id);
  }, []);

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
          throw new Error("Local password login is not supported for Supabase-bridged accounts. Sign in with your email address.");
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
      <div className="ul-loading" role="status" aria-live="polite">
        <div className="ul-loading-inner">
          <div className="ul-loading-mark" aria-hidden="true">
            <div className="ul-spinner" />
          </div>
          <p className="ul-loading-text">Opening the ledger</p>
        </div>
      </div>
    );
  }

  const title =
    mode === "login" ? "Welcome back" :
    mode === "magic" ? "A quieter way in" :
    mode === "signup" ? "Claim your place" :
    "Recover access";

  const subtitle =
    mode === "login" ? "Sign in to continue your record in the House of Ravana." :
    mode === "magic" ? "Use a magic link or a one-time code. No password needed." :
    mode === "signup" ? "Create an account with an anonymous handle and begin building reputation." :
    "Enter your email and we’ll send a reset link.";

  return (
    <div className="ul-page" data-ready={ready ? "true" : "false"}>
      <div className="ul-bg" aria-hidden="true">
        <div className="ul-bg-base" />
        <div className="ul-bg-ledger" />
        <div className="ul-bg-orbit a" />
        <div className="ul-bg-orbit b" />
        <div className="ul-bg-orbit c" />
        <div className="ul-trail">
          <svg viewBox="0 0 420 220" preserveAspectRatio="none">
            <path d="M10 180 C 80 160, 110 120, 170 125 S 260 170, 320 110 S 380 40, 410 30" />
            <circle className="node" cx="10" cy="180" r="5" />
            <circle className="node-fill" cx="10" cy="180" r="2" />
            <circle className="node" cx="170" cy="125" r="5" />
            <circle className="node-fill" cx="170" cy="125" r="2" />
            <circle className="node" cx="320" cy="110" r="5" />
            <circle className="node-fill" cx="320" cy="110" r="2" />
            <circle className="node" cx="410" cy="30" r="5" />
            <circle className="node-fill" cx="410" cy="30" r="2" />
          </svg>
        </div>
        <span className="ul-ember e1" style={{ ["--ul-delay" as string]: "900ms" }} />
        <span className="ul-ember e2" style={{ ["--ul-delay" as string]: "1400ms" }} />
        <span className="ul-ember e3" style={{ ["--ul-delay" as string]: "1100ms" }} />
        <span className="ul-ember e4" style={{ ["--ul-delay" as string]: "1600ms" }} />
        <span className="ul-ember e5" style={{ ["--ul-delay" as string]: "1200ms" }} />
      </div>

      <div className="ul-shell">
        <header className="ul-header ul-reveal" style={{ ["--ul-delay" as string]: "60ms" }}>
          <Link className="ul-brand" to="/" aria-label="House of Ravana home">
            <span className="ul-brand-mark" aria-hidden="true"><Sparkles size={18} /></span>
            <span>
              <p className="ul-brand-name">House of Ravana</p>
              <p className="ul-brand-sub">The Living Ledger</p>
            </span>
          </Link>
          <div className="ul-header-right">
            <span className="ul-header-date">{today}</span>
            <Link className="ul-home-link" to="/">Back to home</Link>
          </div>
        </header>

        <main className="ul-main">
          <section className="ul-story" aria-label="Welcome">
            <p className="ul-kicker ul-reveal" style={{ ["--ul-delay" as string]: "120ms" }}>Enter the kingdom</p>
            <h1 className="ul-title ul-reveal" style={{ ["--ul-delay" as string]: "180ms" }}>
              Your name can be anonymous.
              <span className="accent"> Your work doesn’t have to be.</span>
            </h1>
            <p className="ul-lead ul-reveal" style={{ ["--ul-delay" as string]: "260ms" }}>
              House of Ravana is a place to create, play, join guilds, and build a reputation that reflects what you actually do.
            </p>

            <div className="ul-ledger-preview ul-reveal" style={{ ["--ul-delay" as string]: "340ms" }} aria-label="Sample reputation ledger preview">
              <div className="ul-ledger-row" style={{ ["--ul-delay" as string]: "420ms" }}>
                <span className="ul-ledger-index">01</span>
                <div>
                  <p className="ul-ledger-name">Create</p>
                  <p className="ul-ledger-desc">Publish something original and make your mark.</p>
                </div>
                <span className="ul-ledger-mark">+XP</span>
              </div>
              <div className="ul-ledger-row" style={{ ["--ul-delay" as string]: "500ms" }}>
                <span className="ul-ledger-index">02</span>
                <div>
                  <p className="ul-ledger-name">Play</p>
                  <p className="ul-ledger-desc">Games with real scores, not empty taps.</p>
                </div>
                <span className="ul-ledger-mark">Rank</span>
              </div>
              <div className="ul-ledger-row" style={{ ["--ul-delay" as string]: "580ms" }}>
                <span className="ul-ledger-index">03</span>
                <div>
                  <p className="ul-ledger-name">Belong</p>
                  <p className="ul-ledger-desc">Find a guild and contribute with people who care.</p>
                </div>
                <span className="ul-ledger-mark">Guild</span>
              </div>
            </div>

            <div className="ul-proof ul-reveal" style={{ ["--ul-delay" as string]: "660ms" }}>
              <span className="ul-proof-item"><Shield size={14} aria-hidden="true" />No ads on this page</span>
              <span className="ul-proof-item"><Compass size={14} aria-hidden="true" />Built for creators & players</span>
              <span className="ul-proof-item"><BookOpen size={14} aria-hidden="true" />Your actions become a record</span>
            </div>

            <div className="ul-note ul-reveal" style={{ ["--ul-delay" as string]: "740ms" }}>
              <p><strong>Private by design, honest by default.</strong> Your account controls belong to you. Read the policy for details.</p>
            </div>
          </section>

          <section className="ul-panel-wrap" aria-label="Account access">
            <div className="ul-panel ul-reveal" style={{ ["--ul-delay" as string]: "220ms" }}>
              <div className="ul-panel-head">
                <p className="ul-panel-kicker">Account access</p>
                <h2 className="ul-panel-title">{title}</h2>
                <p className="ul-panel-sub">{subtitle}</p>
                {mode === "signup" && invitedBy && (
                  <p className="ul-inline-invite"><Sparkles size={13} aria-hidden="true" />Invited by @{invitedBy}</p>
                )}
              </div>

              <div className="ul-tabs" role="tablist" aria-label="Authentication options">
                <TabButton active={mode === "login"} onClick={() => switchMode("login")}>Sign in</TabButton>
                <TabButton active={mode === "magic"} onClick={() => switchMode("magic")}>Magic link</TabButton>
                <TabButton active={mode === "signup"} onClick={() => switchMode("signup")}>New account</TabButton>
                <TabButton active={mode === "forgot"} onClick={() => switchMode("forgot")}>Recover</TabButton>
              </div>

              {error && (
                <div className="ul-alert ul-alert-error" role="alert">
                  <AlertTriangle size={16} className="ul-alert-icon" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="ul-alert ul-alert-success" role="status">
                  <CheckCircle2 size={16} className="ul-alert-icon" aria-hidden="true" />
                  <span>{success}</span>
                </div>
              )}

              {linkExpired && (
                <div className="ul-card-note center">
                  <div className="ul-card-note-icon" aria-hidden="true"><Shield size={18} /></div>
                  <h3 className="ul-card-note-title">Link expired</h3>
                  <p>Your verification link has expired or was already used. Request a new one to continue.</p>
                  <div className="ul-card-actions">
                    <button
                      type="button"
                      onClick={handleRequestNewLink}
                      disabled={busy || resendCooldown > 0}
                      className="ul-btn-secondary"
                    >
                      {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : busy ? "Sending..." : "Request new verification link"}
                    </button>
                    <button type="button" onClick={() => switchMode("login")} className="ul-link" style={{ justifySelf: "center" }}>
                      Back to sign in
                    </button>
                  </div>
                </div>
              )}

              {confirmationEmail && !error && !linkExpired && (
                <div className="ul-card-note center">
                  <div className="ul-card-note-icon" aria-hidden="true"><Mail size={18} /></div>
                  <h3 className="ul-card-note-title">Check your email</h3>
                  <p>We sent a verification link to <span className="email">{confirmationEmail}</span>.</p>
                  <p>Open the email and click the link to verify your account.</p>
                  <div className="ul-card-actions">
                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={busy || resendCooldown > 0}
                      className="ul-btn-secondary"
                    >
                      {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : busy ? "Sending..." : "Resend verification email"}
                    </button>
                    <button type="button" onClick={() => switchMode("login")} className="ul-link" style={{ justifySelf: "center" }}>
                      Back to sign in
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={handle} className="ul-form" noValidate>
                {mode === "signup" && (
                  <div className="ul-form" style={{ gap: "1rem" }}>
                    <div className="ul-avatar-card">
                      <div className="ul-avatar-preview">
                        <AnonymousAvatar
                          username={username}
                          style={avatarSetup.style}
                          seed={avatarSetup.seed}
                          config={avatarSetup.config}
                          size={68}
                        />
                      </div>
                      <div className="ul-avatar-meta">
                        <p className="ul-avatar-label">Anonymous avatar (no personal photo required)</p>
                        <div className="ul-style-row">
                          {AVATAR_STYLES.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setAvatarSetup((prev) => ({ ...prev, style: s.id }))}
                              className={`ul-style-btn ${avatarSetup.style === s.id ? "is-active" : ""}`}
                              aria-pressed={avatarSetup.style === s.id}
                            >
                              {s.label}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setAvatarSetup(randomAvatarSetup())}
                          className="ul-regen"
                        >
                          <RefreshCw size={12} aria-hidden="true" /> Regenerate avatar
                        </button>
                      </div>
                    </div>

                    <div className="ul-field">
                      <div className="ul-label-row">
                        <label htmlFor="signup-username" className="ul-label">Anonymous username</label>
                        <button type="button" onClick={handleRegenerateUsername} className="ul-regen">
                          <RefreshCw size={12} aria-hidden="true" /> Generate new handle
                        </button>
                      </div>
                      <div className="ul-input-wrap">
                        <User size={16} className="ul-input-icon" aria-hidden="true" />
                        <input
                          id="signup-username"
                          type="text"
                          value={username}
                          onChange={handleUsernameChange}
                          className="ul-input"
                          placeholder="SilentPhoenix"
                          required
                          minLength={3}
                          maxLength={30}
                          autoComplete="username"
                        />
                      </div>
                      <p className={`ul-hint ${usernameError ? "error" : (!usernameError && username && usernameAvailable === true ? "ok" : "")}`} aria-live="polite">
                        {usernameError
                          ? usernameError
                          : usernameChecking
                            ? "Checking availability..."
                            : (!usernameError && username && usernameAvailable === true ? "Handle is available." : "This is your public name in the kingdom.")}
                      </p>
                    </div>

                    <p className="ul-hint" style={{ marginTop: "-0.25rem" }}>
                      No real-world display name is required. While House of Ravana separates your public handle from credentials, no online service can promise absolute anonymity.
                    </p>
                  </div>
                )}

                <div className="ul-field">
                  <label htmlFor="login-email" className="ul-label">Email address</label>
                  <div className="ul-input-wrap">
                    <Mail size={16} className="ul-input-icon" aria-hidden="true" />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="ul-input"
                      placeholder="you@example.com"
                      required
                    />
                  </div>
                </div>

                {mode !== "forgot" && mode !== "magic" && (
                  <div className="ul-field">
                    <label htmlFor="login-password" className="ul-label">Password</label>
                    <div className="ul-input-wrap">
                      <Lock size={16} className="ul-input-icon" aria-hidden="true" />
                      <input
                        id="login-password"
                        type={showPw ? "text" : "password"}
                        autoComplete={mode === "signup" ? "new-password" : "current-password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="ul-input ul-input-password"
                        placeholder="Enter your password"
                        required
                        minLength={8}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw(!showPw)}
                        aria-label={showPw ? "Hide password" : "Show password"}
                        aria-pressed={showPw}
                        className="ul-toggle"
                      >
                        {showPw ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                      </button>
                    </div>
                  </div>
                )}

                <button type="submit" disabled={busy || (mode === "magic" && !!otpSentEmail && resendCooldown > 0)} className="ul-btn-primary">
                  {busy ? (
                    <>
                      <span className="ul-spinner" style={{ width: 16, height: 16, borderWidth: 1.5 }} aria-hidden="true" />
                      <span>Working...</span>
                    </>
                  ) : (
                    <>
                      <span>
                        {mode === "login" ? "Sign in" :
                         mode === "magic" ? (otpSentEmail && resendCooldown > 0 ? `Resend magic link (${resendCooldown}s)` : "Send magic link & code") :
                         mode === "signup" ? "Create account" :
                         "Send recovery link"}
                      </span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </>
                  )}
                </button>

                <div className="ul-divider"><span>or</span></div>

                <button type="button" onClick={handleGoogle} disabled={busy} className="ul-btn-google">
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                    <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                    <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                    <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                {SHOW_TEST_LOGIN && mode === "login" && (
                  <button
                    type="button"
                    onClick={() => { setEmail(TEST_USER_EMAIL); setPassword(TEST_USER_PASSWORD); }}
                    className="ul-btn-secondary"
                    style={{ borderStyle: "dashed" }}
                  >
                    Fill testing user credentials
                  </button>
                )}
              </form>

              {mode === "magic" && otpSentEmail && (
                <form onSubmit={handleVerifyOtp} className="ul-card-note" style={{ marginTop: "1rem", marginBottom: 0 }}>
                  <p style={{ marginBottom: "0.85rem" }}>
                    Click the magic link sent to <span className="email">{otpSentEmail}</span>, or enter the 6-digit code below.
                  </p>
                  <div className="ul-otp-row">
                    <div className="ul-field">
                      <label htmlFor="magic-otp-code" className="ul-label">Email code</label>
                      <div className="ul-input-wrap">
                        <Lock size={16} className="ul-input-icon" aria-hidden="true" />
                        <input
                          id="magic-otp-code"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value)}
                          className="ul-input"
                          placeholder="Enter 6-digit code"
                        />
                      </div>
                    </div>
                    <button type="submit" disabled={busy || !otpCode.trim()} className="ul-btn-secondary" style={{ minHeight: 50 }}>
                      Verify code
                    </button>
                  </div>
                </form>
              )}

              <div className="ul-actions-row">
                {mode !== "forgot" ? (
                  <button type="button" onClick={() => switchMode("forgot")} className="ul-link">
                    Lost your credentials?
                  </button>
                ) : (
                  <button type="button" onClick={() => switchMode("login")} className="ul-link">
                    <ArrowRight size={14} style={{ transform: "rotate(180deg)" }} aria-hidden="true" />
                    Back to sign in
                  </button>
                )}
              </div>
            </div>
          </section>
        </main>

        <footer className="ul-footer">
          <div className="ul-footer-links">
            {FOOT_LINKS.map(({ label, href }) => (
              <Link key={href} to={href} className="ul-footer-link">{label}</Link>
            ))}
          </div>
          <p className="ul-footer-note">Made in India · House of Ravana</p>
        </footer>
      </div>
    </div>
  );
}
