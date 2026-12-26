/**
 * Login & Signup Page
 * @route /login
 * Direction C: "The Threshold" — continues the finished landing-page system.
 * Preserves existing email/password, magic link/OTP, Google OAuth, and anonymous handle setup.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect, useCallback, useRef, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import { supabase } from "@/services/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  RefreshCw,
  Shield,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";
import { BrandLogo } from "@/components/BrandLogo";
import { LivingWorldCanvas } from "@/components/LivingWorldCanvas";
import { checkUsernameAvailability, generateAnonymousUsernames } from "@/services/identityApi";
import { encodeAvatarUrl, randomAvatarSetup, AVATAR_STYLES } from "@/utils/avatarGenerator";
import { generateUsername, validateUsername as validateHandle } from "@/utils/username";
import "@/styles/user-login.css";

type Mode = "login" | "signup" | "magic" | "forgot";

const FOOT_LINKS = [
  { label: "About", href: "/about" },
  { label: "Terms", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Help", href: "/help" },
] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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
    return "Email not confirmed. Open the confirmation email, then sign in again.";
  }

  if (lowerMessage.includes("rate limit")) {
    return "Too many attempts. Wait a minute, then try again.";
  }

  if (lowerMessage.includes("signup") && lowerMessage.includes("disabled")) {
    return "New account registration is currently unavailable.";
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
    initialParamMode === "signup"
      ? "signup"
      : initialParamMode === "magic"
        ? "magic"
        : initialParamMode === "forgot"
          ? "forgot"
          : "login"
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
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
  const alertRef = useRef<HTMLDivElement | null>(null);
  const justLoggedIn = useRef(false);

  useEffect(() => {
    if (!loading && user && !justLoggedIn.current) {
      if (profile?.is_admin && from === "/home") {
        navigate("/admin", { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    }
  }, [user, loading, profile, navigate, from]);

  useEffect(() => {
    const hash = window.location.hash;
    if (!hash) return;
    const params = new URLSearchParams(hash.substring(1));
    const errParam = params.get("error") || params.get("error_description");
    const errorCode = params.get("error_code");
    if (errParam || errorCode === "otp_expired") {
      setLinkExpired(true);
      setError("This verification link has expired or is invalid. Request a new one to continue.");
    }
  }, []);

  const focusAlert = useCallback(() => {
    window.requestAnimationFrame(() => alertRef.current?.focus());
  }, []);

  const switchMode = useCallback((m: Mode) => {
    setMode(m);
    setError("");
    setSuccess("");
    setEmailError("");
    setPasswordError("");
    setConfirmationEmail("");
    setOtpSentEmail("");
    setOtpCode("");
    setLinkExpired(false);
    setUsernameError("");
  }, []);

  const validateEmailField = useCallback((value: string): string => {
    const trimmed = value.trim();
    if (!trimmed) return "Enter your email address.";
    if (!EMAIL_RE.test(trimmed)) return "Enter a valid email address (for example, name@example.com).";
    return "";
  }, []);

  const validatePasswordField = useCallback(
    (value: string, currentMode: Mode): string => {
      if (currentMode === "forgot" || currentMode === "magic") return "";
      if (!value) return "Enter your password.";
      if (currentMode === "signup" && value.length < 8) return "Use at least 8 characters for your password.";
      return "";
    },
    []
  );

  const doResend = useCallback(async (target: string) => {
    const { error: resendErr } = await supabase.auth.resend({ type: "signup", email: target });
    return resendErr;
  }, []);

  const handleResend = useCallback(async () => {
    if (resendCooldown > 0 || !confirmationEmail) return;
    setError("");
    setBusy(true);
    const resendErr = await doResend(confirmationEmail);
    if (resendErr) {
      const msg = resendErr.message || "";
      if (msg.toLowerCase().includes("expired") || msg.toLowerCase().includes("invalid") || resendErr.status === 404) {
        setLinkExpired(true);
        setError("This verification link has expired or is invalid. Request a new one to continue.");
      } else {
        setError(getAuthErrorMessage(resendErr));
      }
      focusAlert();
    } else {
      setSuccess("Verification email resent. Please check your inbox.");
    }
    setBusy(false);
    setResendCooldown(60);
  }, [confirmationEmail, resendCooldown, doResend, focusAlert]);

  const handleRequestNewLink = useCallback(async () => {
    const targetEmail = (confirmationEmail || email).trim().toLowerCase();
    const errMsg = validateEmailField(targetEmail);
    if (errMsg) {
      setEmailError(errMsg);
      setError("Enter a valid email address below first, then request a new verification link.");
      focusAlert();
      return;
    }
    setError("");
    setBusy(true);
    const resendErr = await doResend(targetEmail);
    if (resendErr) {
      setError(getAuthErrorMessage(resendErr));
      focusAlert();
    } else {
      setConfirmationEmail(targetEmail);
      setSuccess("New verification link sent. Please check your inbox.");
      setLinkExpired(false);
    }
    setBusy(false);
    setResendCooldown(60);
  }, [confirmationEmail, email, doResend, validateEmailField, focusAlert]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const handleGoogle = useCallback(async () => {
    setError("");
    setBusy(true);
    const { error: oauthErr } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (oauthErr) {
      setError(getAuthErrorMessage(oauthErr));
      focusAlert();
      setBusy(false);
    }
  }, [focusAlert]);

  const validateUsername = useCallback((value: string): string => {
    if (!value) return "Choose or generate an anonymous username.";
    const check = validateHandle(value);
    return check.valid ? "" : check.reason || "Invalid username.";
  }, []);

  const checkAvailability = useCallback(
    async (candidate: string) => {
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
    },
    [validateUsername]
  );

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

  const handleUsernameChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setUsername(value);
      setUsernameAvailable(null);
      setUsernameError(validateUsername(value));
    },
    [validateUsername]
  );

  const handle = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      const emailValue = email.trim().toLowerCase();
      const usernameValue = username.trim();
      setError("");
      setSuccess("");

      const nextEmailErr = validateEmailField(emailValue);
      const nextPasswordErr = validatePasswordField(password, mode);
      const nextUsernameErr = mode === "signup" ? validateUsername(usernameValue) : "";

      setEmailError(nextEmailErr);
      setPasswordError(nextPasswordErr);
      if (mode === "signup") setUsernameError(nextUsernameErr);

      if (nextEmailErr || nextPasswordErr || nextUsernameErr) {
        setError("Check the highlighted field below and try again.");
        focusAlert();
        return;
      }

      setBusy(true);
      try {
        if (mode === "login") {
          const { error: signInErr } = await supabase.auth.signInWithPassword({ email: emailValue, password });
          if (signInErr) {
            setError(getAuthErrorMessage(signInErr));
            focusAlert();
            setBusy(false);
            return;
          }
          setError("");
          justLoggedIn.current = true;
          navigate(from, { replace: true });
          setBusy(false);
          return;
        } else if (mode === "signup") {
          const validation = validateHandle(usernameValue);
          if (!validation.valid) {
            throw new Error(validation.reason || "Invalid anonymous username.");
          }
          if (usernameAvailable === false) {
            throw new Error("That anonymous handle is already taken. Generate another one.");
          }
          setUsernameError("");
          const avatarUrl = encodeAvatarUrl(avatarSetup.style, avatarSetup.seed, avatarSetup.config);
          const { data, error: signUpErr } = await supabase.auth.signUp({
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
          if (signUpErr) throw new Error(getAuthErrorMessage(signUpErr));
          const needsEmailConfirmation = !data?.session;
          setConfirmationEmail(needsEmailConfirmation ? emailValue : "");
          setSuccess(
            needsEmailConfirmation
              ? "Confirmation sent. Check your email inbox to verify your account."
              : "Account created — signing you in."
          );
        } else if (mode === "magic") {
          const { error: otpErr } = await supabase.auth.signInWithOtp({
            email: emailValue,
            options: {
              emailRedirectTo: window.location.origin,
              shouldCreateUser: true,
            },
          });
          if (otpErr) throw new Error(getAuthErrorMessage(otpErr));
          setOtpSentEmail(emailValue);
          setOtpCode("");
          setResendCooldown(60);
          setSuccess("Sign-in link and code sent. Check your inbox.");
        } else {
          const { error: resetErr } = await supabase.auth.resetPasswordForEmail(emailValue, {
            redirectTo: `${window.location.origin}/reset-password`,
          });
          if (resetErr) throw new Error(getAuthErrorMessage(resetErr));
          setSuccess("Password reset instructions sent to your email address.");
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : "An error occurred.";
        setError(
          /failed to fetch|networkerror|load failed/i.test(message)
            ? "Unable to reach the authentication service. Check your connection and try again."
            : message
        );
        focusAlert();
      } finally {
        setBusy(false);
      }
    },
    [
      mode,
      email,
      password,
      username,
      usernameAvailable,
      avatarSetup,
      invitedBy,
      navigate,
      from,
      validateEmailField,
      validatePasswordField,
      validateUsername,
      focusAlert,
    ]
  );

  const handleVerifyOtp = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      const token = otpCode.trim();
      if (!otpSentEmail || !token) {
        setError("Enter the verification code from your email.");
        focusAlert();
        return;
      }
      setError("");
      setSuccess("");
      setBusy(true);
      try {
        const { error: verifyErr } = await supabase.auth.verifyOtp({
          email: otpSentEmail,
          token,
          type: "email",
        });
        if (verifyErr) {
          setError(getAuthErrorMessage(verifyErr));
          focusAlert();
          return;
        }
        justLoggedIn.current = true;
        navigate(from, { replace: true });
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Failed to verify code.");
        focusAlert();
      } finally {
        setBusy(false);
      }
    },
    [otpCode, otpSentEmail, navigate, from, focusAlert]
  );

  useEffect(() => {
    document.title = `${mode === "signup" ? "Create Account" : mode === "magic" ? "Magic Link Sign In" : mode === "forgot" ? "Reset Password" : "Sign In"} — House of Ravana`;
    let metaDesc = document.querySelector('meta[name="description"]');
    if (!metaDesc) {
      metaDesc = document.createElement("meta");
      metaDesc.setAttribute("name", "description");
      document.head.appendChild(metaDesc);
    }
    metaDesc.setAttribute(
      "content",
      "Sign in or create an anonymous handle on House of Ravana, a privacy-first social platform for creations, guilds, and Cassie AI.",
    );
  }, [mode]);

  const handleVisualMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    e.currentTarget.style.setProperty("--mx", `${x.toFixed(1)}%`);
    e.currentTarget.style.setProperty("--my", `${y.toFixed(1)}%`);
  }, []);

  if (loading) {
    return (
      <div className="ul-loading" role="status" aria-live="polite">
        <div className="ul-loading-inner">
          <div className="ul-spinner" aria-hidden="true" />
          <p className="ul-loading-text">Loading account access…</p>
        </div>
      </div>
    );
  }

  const title =
    mode === "login"
      ? "Return to your circle"
      : mode === "magic"
        ? "Sign in with a link"
        : mode === "signup"
          ? "Create your account"
          : "Reset your password";

  const subtitle =
    mode === "login"
      ? "Pick up where you left off across creations, guilds, and conversations."
      : mode === "magic"
        ? "We will email you a sign-in link and one-time code. No password required."
        : mode === "signup"
          ? "Choose an anonymous handle and start building a lasting record."
          : "Enter your email address and we will send password reset instructions.";

  return (
    <div className="ul-page">
      <div className="ul-ambient-field" aria-hidden="true">
        <div className="ul-beam ul-beam--left" />
        <div className="ul-beam ul-beam--right" />
      </div>
      <LivingWorldCanvas mode="login" />
      <div className="ul-layout">
        {/* Left: Sanctuary Threshold Visual Panel (desktop) */}
        <aside
          className="ul-visual"
          aria-label="About House of Ravana"
          onPointerMove={handleVisualMove}
        >
          <div className="ul-threshold-arch" aria-hidden="true">
            <svg viewBox="0 0 600 900" className="ul-threshold-svg" fill="none" preserveAspectRatio="xMidYMid slice">
              <rect x="130" y="90" width="340" height="720" stroke="#F5F0E9" strokeOpacity="0.12" strokeWidth="1" />
              <rect x="210" y="150" width="180" height="600" stroke="#E32636" strokeOpacity="0.32" strokeWidth="1" />
              <line x1="300" y1="0" x2="300" y2="900" stroke="#F5F0E9" strokeOpacity="0.06" strokeWidth="1" />
            </svg>
          </div>
          <div className="ul-visual-scrim" aria-hidden="true" />

          <div className="ul-visual-top">
            <Link className="ul-brand" to="/" aria-label="House of Ravana home">
              <BrandLogo variant="secondary" surface="dark" className="h-9" alt="" />
              <span className="ul-brand-name">House of Ravana</span>
            </Link>
          </div>

          <div className="ul-visual-bottom">
            <p className="ul-story-kicker">Privacy-first social platform</p>
            <h2 className="ul-story-title">
              Your name stays yours. Your work stands on its own.
            </h2>
            <p className="ul-story-lead">
              A calmer digital space for creations, games, guilds, and community participation — without ad-driven feeds.
            </p>
            <ul className="ul-trust-strip">
              <li>
                <Shield size={16} aria-hidden="true" />
                <span>No real-world display name required</span>
              </li>
              <li>
                <Users size={16} aria-hidden="true" />
                <span>Focused guilds and shared participation</span>
              </li>
              <li>
                <BookOpen size={16} aria-hidden="true" />
                <span>Transparent public privacy terms</span>
              </li>
            </ul>
            <div className="ul-pillars" aria-label="Core platform spaces">
              <span className="ul-pillar-chip">Creations</span>
              <span className="ul-pillar-chip">Guild Circles</span>
              <span className="ul-pillar-chip">Cassie Guide</span>
            </div>
          </div>
        </aside>

        {/* Right: Daylight Warm Paper Access Surface */}
        <div className="ul-surface">
          <header className="ul-surface-header">
            <Link className="ul-mobile-brand" to="/" aria-label="House of Ravana home">
              <BrandLogo variant="secondary" surface="dark" className="h-8" alt="" />
              <span className="ul-brand-name">House of Ravana</span>
            </Link>
            <Link className="ul-home-link" to="/">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Back to home</span>
            </Link>
          </header>

          <main className="ul-form-area" id="main-content">
            <div className="ul-panel-head ul-mode-swap" key={`head-${mode}`}>
              <h1 className="ul-panel-title">{title}</h1>
              <p className="ul-panel-sub">{subtitle}</p>
              {mode === "signup" && invitedBy && (
                <p className="ul-inline-invite">
                  <Sparkles size={13} aria-hidden="true" />
                  Invited by @{invitedBy}
                </p>
              )}
            </div>

            <div className="ul-tabs" role="tablist" aria-label="Account access options">
              <TabButton active={mode === "login"} onClick={() => switchMode("login")}>
                Sign in
              </TabButton>
              <TabButton active={mode === "magic"} onClick={() => switchMode("magic")}>
                Magic link
              </TabButton>
              <TabButton active={mode === "signup"} onClick={() => switchMode("signup")}>
                New account
              </TabButton>
              <TabButton active={mode === "forgot"} onClick={() => switchMode("forgot")}>
                Recover
              </TabButton>
            </div>

            {error && (
              <div ref={alertRef} className="ul-alert ul-alert-error" role="alert" tabIndex={-1}>
                <AlertTriangle size={18} className="ul-alert-icon" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="ul-alert ul-alert-success" role="status">
                <CheckCircle2 size={18} className="ul-alert-icon" aria-hidden="true" />
                <span>{success}</span>
              </div>
            )}

            {linkExpired && (
              <div className="ul-card-note center">
                <div className="ul-card-note-icon" aria-hidden="true">
                  <Shield size={18} />
                </div>
                <h2 className="ul-card-note-title">Link expired</h2>
                <p>Your verification link has expired or was already used. Request a new one to continue.</p>
                <div className="ul-card-actions">
                  <button
                    type="button"
                    onClick={handleRequestNewLink}
                    disabled={busy || resendCooldown > 0}
                    className="ul-btn-secondary"
                  >
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : busy ? "Sending…" : "Request new verification link"}
                  </button>
                  <button type="button" onClick={() => switchMode("login")} className="ul-link" style={{ justifySelf: "center" }}>
                    Back to sign in
                  </button>
                </div>
              </div>
            )}

            {confirmationEmail && !error && !linkExpired && (
              <div className="ul-card-note center">
                <div className="ul-card-note-icon" aria-hidden="true">
                  <Mail size={18} />
                </div>
                <h2 className="ul-card-note-title">Check your email</h2>
                <p>
                  We sent a verification link to <span className="email">{confirmationEmail}</span>.
                </p>
                <p>Open the email and follow the link to verify your account.</p>
                <div className="ul-card-actions">
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={busy || resendCooldown > 0}
                    className="ul-btn-secondary"
                  >
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : busy ? "Sending…" : "Resend verification email"}
                  </button>
                  <button type="button" onClick={() => switchMode("login")} className="ul-link" style={{ justifySelf: "center" }}>
                    Back to sign in
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handle} className="ul-form ul-mode-swap" key={`form-${mode}`} noValidate>
              {mode === "signup" && (
                <>
                  <div className="ul-avatar-card">
                    <div className="ul-avatar-preview">
                      <AnonymousAvatar
                        username={username}
                        style={avatarSetup.style}
                        seed={avatarSetup.seed}
                        config={avatarSetup.config}
                        size={64}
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
                      <button type="button" onClick={() => setAvatarSetup(randomAvatarSetup())} className="ul-regen">
                        <RefreshCw size={13} aria-hidden="true" /> Regenerate avatar
                      </button>
                    </div>
                  </div>

                  <div className="ul-field">
                    <div className="ul-label-row">
                      <label htmlFor="signup-username" className="ul-label">
                        Anonymous username
                      </label>
                      <button type="button" onClick={handleRegenerateUsername} className="ul-regen">
                        <RefreshCw size={13} aria-hidden="true" /> Generate new handle
                      </button>
                    </div>
                    <div className="ul-input-wrap">
                      <User size={16} className="ul-input-icon" aria-hidden="true" />
                      <input
                        id="signup-username"
                        type="text"
                        value={username}
                        onChange={handleUsernameChange}
                        aria-invalid={!!usernameError}
                        aria-describedby="signup-username-hint"
                        className="ul-input"
                        placeholder="SilentPhoenix"
                        required
                        minLength={3}
                        maxLength={30}
                        autoComplete="username"
                      />
                    </div>
                    <p
                      id="signup-username-hint"
                      className={`ul-hint ${usernameError ? "error" : !usernameError && username && usernameAvailable === true ? "ok" : ""}`}
                      aria-live="polite"
                    >
                      {usernameError
                        ? usernameError
                        : usernameChecking
                          ? "Checking availability…"
                          : !usernameError && username && usernameAvailable === true
                            ? "Handle is available."
                            : "This is your public handle inside the platform."}
                    </p>
                  </div>
                </>
              )}

              <div className="ul-field">
                <label htmlFor="login-email" className="ul-label">
                  Email address
                </label>
                <div className="ul-input-wrap">
                  <Mail size={16} className="ul-input-icon" aria-hidden="true" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (emailError) setEmailError(validateEmailField(e.target.value));
                    }}
                    onBlur={() => setEmailError(validateEmailField(email))}
                    aria-invalid={!!emailError}
                    aria-describedby={emailError ? "login-email-error" : undefined}
                    className="ul-input"
                    placeholder="you@example.com"
                    required
                  />
                </div>
                {emailError && (
                  <p id="login-email-error" className="ul-field-error">
                    <AlertTriangle size={14} aria-hidden="true" />
                    <span>{emailError}</span>
                  </p>
                )}
              </div>

              {mode !== "forgot" && mode !== "magic" && (
                <div className="ul-field">
                  <div className="ul-label-row">
                    <label htmlFor="login-password" className="ul-label">
                      Password
                    </label>
                    {mode === "login" && (
                      <button type="button" onClick={() => switchMode("forgot")} className="ul-inline-link">
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="ul-input-wrap">
                    <Lock size={16} className="ul-input-icon" aria-hidden="true" />
                    <input
                      id="login-password"
                      type={showPw ? "text" : "password"}
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (passwordError) setPasswordError(validatePasswordField(e.target.value, mode));
                      }}
                      onBlur={() => setPasswordError(validatePasswordField(password, mode))}
                      aria-invalid={!!passwordError}
                      aria-describedby={passwordError ? "login-password-error" : undefined}
                      className="ul-input ul-input-password"
                      placeholder={mode === "signup" ? "At least 8 characters" : "Enter your password"}
                      required
                      minLength={mode === "signup" ? 8 : undefined}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? "Hide password" : "Show password"}
                      aria-pressed={showPw}
                      className="ul-toggle"
                    >
                      {showPw ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                    </button>
                  </div>
                  {passwordError && (
                    <p id="login-password-error" className="ul-field-error">
                      <AlertTriangle size={14} aria-hidden="true" />
                      <span>{passwordError}</span>
                    </p>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={busy || (mode === "magic" && !!otpSentEmail && resendCooldown > 0)}
                className="ul-btn-primary"
              >
                {busy ? (
                  <>
                    <span className="ul-spinner-inline" aria-hidden="true" />
                    <span>Signing in…</span>
                  </>
                ) : (
                  <>
                    <span>
                      {mode === "login"
                        ? "Sign in"
                        : mode === "magic"
                          ? otpSentEmail && resendCooldown > 0
                            ? `Resend link (${resendCooldown}s)`
                            : "Send magic link & code"
                          : mode === "signup"
                            ? "Create account"
                            : "Send reset instructions"}
                    </span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </>
                )}
              </button>

              {mode !== "forgot" && (
                <>
                  <div className="ul-divider">
                    <span>or</span>
                  </div>

                  <button type="button" onClick={handleGoogle} disabled={busy} className="ul-btn-google">
                    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                    </svg>
                    <span>Continue with Google</span>
                  </button>
                </>
              )}

              {SHOW_TEST_LOGIN && mode === "login" && (
                <button
                  type="button"
                  onClick={() => {
                    setEmail(TEST_USER_EMAIL);
                    setPassword(TEST_USER_PASSWORD);
                  }}
                  className="ul-btn-secondary"
                  style={{ borderStyle: "dashed" }}
                >
                  Fill testing user credentials
                </button>
              )}
            </form>

            {mode === "magic" && otpSentEmail && (
              <form onSubmit={handleVerifyOtp} className="ul-card-note" style={{ marginTop: "16px", marginBottom: 0 }}>
                <p style={{ marginBottom: "12px" }}>
                  Open the link sent to <span className="email">{otpSentEmail}</span>, or enter the 6-digit code below.
                </p>
                <div className="ul-otp-row">
                  <div className="ul-field">
                    <label htmlFor="magic-otp-code" className="ul-label">
                      Email code
                    </label>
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
                  <button type="submit" disabled={busy || !otpCode.trim()} className="ul-btn-secondary" style={{ minHeight: 48, paddingInline: 16 }}>
                    Verify code
                  </button>
                </div>
              </form>
            )}

            <p className="ul-switch-prompt">
              {mode === "login" ? (
                <>
                  New to House of Ravana?{" "}
                  <button type="button" onClick={() => switchMode("signup")} className="ul-link">
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already have an account?{" "}
                  <button type="button" onClick={() => switchMode("login")} className="ul-link">
                    Sign in
                  </button>
                </>
              )}
            </p>

            <p className="ul-privacy-foot">
              <Shield size={15} aria-hidden="true" />
              <span>
                Your public handle is kept separate from your sign-in email. No online service can guarantee absolute anonymity — review our{" "}
                <Link to="/privacy-policy" className="ul-inline-link">
                  Privacy Policy
                </Link>
                .
              </span>
            </p>
          </main>

          <footer className="ul-footer">
            <div className="ul-footer-links">
              {FOOT_LINKS.map(({ label, href }) => (
                <Link key={href} to={href} className="ul-footer-link">
                  {label}
                </Link>
              ))}
            </div>
            <p className="ul-footer-note">© {new Date().getFullYear()} House of Ravana</p>
          </footer>
        </div>
      </div>
    </div>
  );
}
