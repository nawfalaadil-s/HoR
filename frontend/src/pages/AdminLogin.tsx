/**
 * Admin Login Page
 * @route /admin/login
 * Handles authentication for privileged administrator accounts.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect, useCallback, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/services/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { ArrowRight, Eye, EyeOff, Globe, Lock, Mail, Shield, Sparkles, Zap } from "lucide-react";
import "@/styles/admin-login.css";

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
  const [ready, setReady] = useState(false);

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
      <div className="al-loading" role="status" aria-live="polite">
        <div className="al-loading-inner">
          <div className="al-loading-mark" aria-hidden="true">
            <div className="al-spinner" />
          </div>
          <p className="al-loading-text">Verifying access</p>
        </div>
      </div>
    );
  }

  return (
    <div className="al-page" data-ready={ready ? "true" : "false"}>
      <div className="al-bg" aria-hidden="true">
        <div className="al-bg-grid" />
        <div className="al-bg-glow" />
        <div className="al-bg-axis" />
        <div className="al-bg-frame">
          <div className="al-bg-frame-inner" />
        </div>
      </div>

      <div className="al-shell">
        <header className="al-header al-reveal" style={{ ["--al-delay" as string]: "80ms" }}>
          <a className="al-brand" href="/" aria-label="House of Ravana home">
            <span className="al-brand-mark" aria-hidden="true">
              <Shield size={18} />
            </span>
            <span>
              <p className="al-brand-name">House of Ravana</p>
              <p className="al-brand-sub">Sovereign Chamber</p>
            </span>
          </a>

          <div className="al-header-meta">
            <span className="al-header-date">{today}</span>
            <button type="button" className="al-return" onClick={() => navigate("/")}>
              <ArrowRight size={14} style={{ transform: "rotate(180deg)" }} aria-hidden="true" />
              <span className="al-return-text">Return</span>
            </button>
          </div>
        </header>

        <main className="al-main">
          <aside className="al-aside al-aside-left al-reveal" style={{ ["--al-delay" as string]: "260ms" }} aria-label="Administrative responsibilities">
            <p className="al-aside-label">Command responsibilities</p>

            <div className="al-fact">
              <div className="al-fact-head">
                <Shield size={15} className="al-fact-icon" aria-hidden="true" />
                <h2 className="al-fact-title">Stewardship</h2>
              </div>
              <p className="al-fact-body">Moderation, reports, and community safety handled with care and accountability.</p>
            </div>

            <div className="al-fact">
              <div className="al-fact-head">
                <Globe size={15} className="al-fact-icon" aria-hidden="true" />
                <h2 className="al-fact-title">Operations</h2>
              </div>
              <p className="al-fact-body">Platform health, system signals, and editorial controls in one protected space.</p>
            </div>

            <div className="al-fact">
              <div className="al-fact-head">
                <Zap size={15} className="al-fact-icon" aria-hidden="true" />
                <h2 className="al-fact-title">Precision</h2>
              </div>
              <p className="al-fact-body">Every privileged action should be deliberate. Access is for authorized roles only.</p>
            </div>

            <div className="al-manifesto">
              <p><span>Authority</span> is not noise. It is clarity, control, and responsibility.</p>
            </div>
          </aside>

          <section className="al-chamber" aria-labelledby="admin-login-title">
            <div className="al-seal-wrap al-reveal-scale" style={{ ["--al-delay" as string]: "120ms" }}>
              <div className="al-seal" aria-hidden="true">
                <div className="al-seal-glow" />
                <div className="al-seal-trace">
                  <svg viewBox="0 0 112 112">
                    <circle cx="56" cy="56" r="52" />
                  </svg>
                </div>
                <div className="al-seal-ring" />
                <div className="al-seal-ring-inner" />
                <div className="al-seal-core">
                  <Sparkles size={24} />
                </div>
              </div>
            </div>

            <div className="al-panel al-reveal" style={{ ["--al-delay" as string]: "220ms" }}>
              <div className="al-panel-corners" aria-hidden="true"><span /><span /></div>

              <p className="al-kicker">Privileged access</p>
              <h1 id="admin-login-title" className="al-title">The Sovereign <span>Chamber</span></h1>
              <p className="al-subtitle">Authorized administrators only. Sign in to manage House of Ravana with care.</p>

              {error && (
                <div className="al-error" role="alert">
                  <Shield size={16} className="al-error-icon" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handle} className="al-form" noValidate>
                <div className="al-field al-reveal" style={{ ["--al-delay" as string]: "320ms" }}>
                  <label htmlFor="admin-email" className="al-label">Email address</label>
                  <div className="al-input-wrap">
                    <Mail size={16} className="al-input-icon" aria-hidden="true" />
                    <input
                      id="admin-email"
                      type="email"
                      autoComplete="email"
                      placeholder="editor@houseofravana.app"
                      value={email}
                      onChange={e => setEmail(e.target.value.trim())}
                      required
                      className="al-input"
                    />
                  </div>
                </div>

                <div className="al-field al-reveal" style={{ ["--al-delay" as string]: "390ms" }}>
                  <label htmlFor="admin-password" className="al-label">Password</label>
                  <div className="al-input-wrap">
                    <Lock size={16} className="al-input-icon" aria-hidden="true" />
                    <input
                      id="admin-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={e => setPassword(e.target.value)}
                      required
                      minLength={8}
                      className="al-input al-input-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      aria-pressed={showPassword}
                      className="al-toggle"
                    >
                      {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                    </button>
                  </div>
                  <div className="al-meta-row">
                    <button type="button" className="al-link" onClick={() => navigate("/forgot-password")}>
                      Forgot password?
                    </button>
                  </div>
                </div>

                <div className="al-mfa al-reveal" style={{ ["--al-delay" as string]: "450ms" }}>
                  <div className="al-mfa-head">
                    <p className="al-mfa-title">Two-factor authentication</p>
                    <span className="al-mfa-badge">
                      {mfaStep === "none" ? "Required" : mfaStep === "enroll" ? "Set up" : "Verify"}
                    </span>
                  </div>

                  {mfaStep === "none" ? (
                    <p className="al-mfa-note">Administrator accounts confirm identity with an authenticator code after password sign-in.</p>
                  ) : (
                    <div className="al-form" style={{ gap: "0.85rem" }}>
                      {mfaStep === "enroll" && mfaQrCode && (
                        <div className="al-qr">
                          <img src={mfaQrCode} alt="Scan this QR code in your authenticator app" />
                          {mfaSecret && <code>{mfaSecret}</code>}
                        </div>
                      )}
                      <div className="al-field">
                        <label htmlFor="admin-totp" className="al-label">Authenticator code</label>
                        <div className="al-input-wrap">
                          <Shield size={16} className="al-input-icon" aria-hidden="true" />
                          <input
                            id="admin-totp"
                            type="text"
                            inputMode="numeric"
                            pattern="[0-9]{6}"
                            maxLength={6}
                            autoComplete="one-time-code"
                            placeholder="6-digit code"
                            value={mfaCode}
                            onChange={(e) => setMfaCode(e.target.value.replace(/\D/g, ""))}
                            className="al-input"
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busy || mfaCode.length !== 6}
                        onClick={handleMfaVerify}
                        className="al-btn-primary"
                      >
                        {busy ? "Verifying..." : "Verify authenticator code"}
                      </button>
                    </div>
                  )}
                </div>

                <div className="al-reveal" style={{ ["--al-delay" as string]: "520ms" }}>
                  <button type="submit" disabled={busy} className="al-btn-primary">
                    {busy ? (
                      <>
                        <span className="al-spinner" style={{ width: 16, height: 16, borderWidth: 1.5 }} aria-hidden="true" />
                        <span>Authenticating</span>
                      </>
                    ) : (
                      <>
                        <span>Enter the chamber</span>
                        <ArrowRight size={16} aria-hidden="true" />
                      </>
                    )}
                  </button>
                </div>
              </form>

              {SHOW_TEST_ADMIN_LOGIN && (
                <>
                  <div className="al-divider"><span>Development</span></div>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail(TEST_ADMIN_EMAIL);
                      setPassword(TEST_ADMIN_PASSWORD);
                    }}
                    className="al-btn-ghost"
                  >
                    Fill testing admin credentials
                  </button>
                </>
              )}

              <div className="al-panel-footer">
                <p className="al-security-note">
                  <span className="dot" aria-hidden="true" />
                  Protected administrative access
                </p>
                <button type="button" className="al-link" onClick={() => navigate("/")}>
                  Return to House of Ravana
                </button>
              </div>
            </div>
          </section>

          <aside className="al-aside al-aside-right al-reveal" style={{ ["--al-delay" as string]: "320ms" }} aria-label="Access protocol">
            <p className="al-aside-label">Access protocol</p>
            <ul className="al-protocol">
              <li>
                <span className="al-protocol-index">01</span>
                <span>Use your authorized administrator email and password.</span>
              </li>
              <li>
                <span className="al-protocol-index">02</span>
                <span>Complete authenticator verification when prompted.</span>
              </li>
              <li>
                <span className="al-protocol-index">03</span>
                <span>Privileged access is role-gated. Unauthorized accounts are denied.</span>
              </li>
              <li>
                <span className="al-protocol-index">04</span>
                <span>Handle community data and moderation actions with discretion.</span>
              </li>
            </ul>

            <div className="al-manifesto">
              <p>"The truth is the first draft of history." <span>— House of Ravana</span></p>
            </div>
          </aside>
        </main>

        <footer className="al-footer al-reveal" style={{ ["--al-delay" as string]: "560ms" }}>
          <div className="al-footer-left">
            <span>House of Ravana</span>
            <span className="dot" aria-hidden="true" />
            <span>Admin Portal</span>
            <span className="dot" aria-hidden="true" />
            <span>Made in India</span>
          </div>
          <div className="al-footer-right">{today}</div>
        </footer>
      </div>
    </div>
  );
}
