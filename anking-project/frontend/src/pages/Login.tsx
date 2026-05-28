import { useState, useEffect, useCallback, type FormEvent, type CSSProperties } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Eye, EyeOff } from "lucide-react";

type Mode = "login" | "signup" | "forgot";

// ─── Module-level constants ───────────────────────────────────────────────────
const today = new Date().toLocaleDateString("en-IN", {
  weekday: "long", year: "numeric", month: "long", day: "numeric",
});

const BENEFITS = [
  { head: "Zero Advertisements", body: "The Gazette carries no commercial interests. Your reading is your own." },
  { head: "Multilingual Editions", body: "Published daily in English and Hindi. Your language, your choice." },
  { head: "Cassie, Your Correspondent", body: "An AI companion available at all hours for your enquiries." },
  { head: "Complete Privacy", body: "No data sold. No tracking. Your correspondence is sealed." },
] as const;

const INFO_ITEMS = [
  { tag: "Privacy", head: "Your data remains sovereign under Gazette charter." },
  { tag: "Community", head: "Thousands of correspondents have joined since launch." },
  { tag: "Technology", head: "Gazette runs on encrypted, open infrastructure." },
  { tag: "India", head: "Published natively in Hindi and English for all readers." },
] as const;

// ─── Static styles (module-level — never recreated on render) ─────────────────
const S: Record<string, CSSProperties> = {
  page: { minHeight: "100dvh", background: "var(--gz-paper)", display: "flex", flexDirection: "column", fontFamily: "'Crimson Pro', serif" },
  mastTop: { borderTop: "4px solid var(--gz-ink)", borderBottom: "1px solid var(--gz-ink)", padding: "6px 3rem", display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--gz-cream)" },
  mastMain: { padding: "1.5rem 3rem 1rem", textAlign: "center", borderBottom: "3px double var(--gz-ink)" },
  mastTitle: { fontFamily: "'Playfair Display', serif", fontSize: "clamp(2.4rem, 6vw, 4.5rem)", fontWeight: 900, letterSpacing: "0.04em", color: "var(--gz-ink)", lineHeight: 1, margin: 0 },
  mastSub: { fontFamily: "'Courier Prime', monospace", fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase" as const, color: "var(--gz-muted)", marginTop: 6 },
  body: { flex: 1, display: "grid", gridTemplateColumns: "1fr 2fr 1fr", maxWidth: 1100, margin: "0 auto", width: "100%", padding: "0 2rem 3rem" },
  sideL: { padding: "2rem 1.5rem 2rem 0", borderRight: "1px solid var(--gz-rule)" },
  center: { padding: "2rem 2rem" },
  sideR: { padding: "2rem 0 2rem 1.5rem", borderLeft: "1px solid var(--gz-rule)" },
  errBox: { borderLeft: "3px solid var(--gz-burg)", background: "#f7eded", padding: "10px 14px", fontFamily: "'Courier Prime', monospace", fontSize: 12, color: "var(--gz-burg)", marginBottom: "1.25rem" },
  okBox: { borderLeft: "3px solid var(--gz-gold)", background: "#faf5e8", padding: "10px 14px", fontFamily: "'Courier Prime', monospace", fontSize: 12, color: "#7a6010", marginBottom: "1.25rem" },
  tabBase: { cursor: "pointer", fontFamily: "'Courier Prime', monospace", fontSize: 10, letterSpacing: "0.18em", textTransform: "uppercase" as const, padding: "6px 14px", background: "none", border: "1px solid var(--gz-rule)", borderBottom: "none", marginRight: 4 },
  formCard: { border: "1px solid var(--gz-rule)", borderTop: "3px solid var(--gz-burg)", padding: "1.75rem", background: "#fffdf7" },
  foot: { borderTop: "3px double var(--gz-ink)", padding: "1rem 3rem", display: "flex", justifyContent: "center", gap: "2rem", background: "var(--gz-cream)" },
  secLine: { fontFamily: "'Courier Prime', monospace", fontSize: 9, letterSpacing: "0.25em", textTransform: "uppercase" as const, color: "var(--gz-muted)" },
};

const FOOT_LINKS = [
  { label: "About", href: "/about" },
  { label: "Terms", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy-policy" },
  { label: "Help", href: "/help" },
] as const;

const USERNAME_RE = /^[a-zA-Z0-9_]{3,30}$/;

// ─── Component ────────────────────────────────────────────────────────────────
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

  useEffect(() => {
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
      if (mode === "login") {
        let loginEmail = emailValue;
        // Allow username login: if input lacks '@', treat as username and look up associated email
        if (!emailValue.includes("@")) {
          try {
            const { data, error: fetchErr } = await supabase
              .from("profiles")
              .select("email")
              .eq("username", emailValue)
              .single();
            if (fetchErr) throw fetchErr;
            if (!data?.email) throw new Error("No email found for that username.");
            loginEmail = data.email;
          } catch (e) {
            const msg = e instanceof Error ? e.message : "Failed to resolve username.";
            throw new Error(msg);
          }
        }

        const { error } = await supabase.auth.signInWithPassword({ email: loginEmail, password });
        if (error) {
          // Use Supabase's error message or fallback to generic message
          const msg = error.message?.includes('Invalid login credentials')
            ? 'Invalid email address or password'
            : error.message || 'Login failed';
          setError(msg);
          setBusy(false);
          return;
        }
        // Successful login – clear any previous error and navigate
        setError('');
        navigate(from, { replace: true });
        setBusy(false);
        return;
      } else if (mode === "signup") {
        if (!USERNAME_RE.test(usernameValue)) {
          throw new Error("Username must be 3-30 characters and use only letters, numbers, or underscores.");
        }
        const { error } = await supabase.auth.signUp({
          email: emailValue, password, options: { data: { username: usernameValue } },
        });
        if (error) throw error;
        setSuccess("Confirmation dispatched — check your post.");
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(emailValue, {
          redirectTo: `${window.location.origin}/settings/profile`,
        });
        if (error) throw error;
        setSuccess("Reset instructions sent to your address.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An error occurred.");
    } finally {
      setBusy(false);
    }
  }, [mode, email, password, username]);

  const tabStyle = useCallback((m: Mode): CSSProperties => ({
    ...S.tabBase,
    background: mode === m ? "var(--gz-ink)" : "transparent",
    color: mode === m ? "var(--gz-paper)" : "var(--gz-muted)",
  }), [mode]);

  return (
    <div style={S.page}>
      {/* Top banner */}
      <div style={S.mastTop}>
        <span style={S.secLine}>{today}</span>
        <span style={S.secLine}>Vol. I · Privacy-First · Made in India</span>
      </div>

      {/* Masthead */}
      <div style={S.mastMain}>
        <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 11, letterSpacing: "0.35em", textTransform: "uppercase", color: "var(--gz-muted)", marginBottom: 8 }}>✦ &nbsp; The &nbsp; ✦</p>
        <h1 style={S.mastTitle}>ANKING GAZETTE</h1>
        <p style={S.mastSub}>Social · Community · Privacy · Est. 2024</p>
      </div>

      {/* Body */}
      <div style={S.body}>
        {/* LEFT */}
        <aside style={S.sideL}>
          <div style={{ ...S.secLine, borderBottom: "1px solid var(--gz-rule)", paddingBottom: 8, marginBottom: "1rem" }}>
            Subscriber Benefits
          </div>
          {BENEFITS.map(({ head, body }) => (
            <div key={head} style={{ marginBottom: "1.25rem" }}>
              <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 13, fontWeight: 700, color: "var(--gz-ink)", marginBottom: 4 }}>{head}</p>
              <p style={{ fontFamily: "'Crimson Pro', serif", fontSize: 13, color: "var(--gz-muted)", lineHeight: 1.55, fontStyle: "italic" }}>{body}</p>
              <div style={{ height: 1, background: "var(--gz-soft)", marginTop: 10 }} />
            </div>
          ))}
          <div style={{ border: "1px solid var(--gz-rule)", padding: "12px", marginTop: "1rem", background: "var(--gz-cream)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
              <img src="/cassie-avatar.svg" alt="Cassie" style={{ width: 32, height: 32, borderRadius: "50%", border: "1.5px solid var(--gz-rule)" }} />
              <p style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: 12 }}>Cassie</p>
            </div>
            <p style={{ fontFamily: "'Crimson Pro', serif", fontStyle: "italic", fontSize: 12, color: "var(--gz-muted)", lineHeight: 1.5 }}>
              "Your AI companion is on duty — available from your dashboard at all times."
            </p>
          </div>
        </aside>

        {/* CENTRE */}
        <main style={S.center}>
          <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
            <div style={S.secLine}>─────  Subscriber Access  ─────</div>
          </div>
          <div style={{ display: "flex", marginBottom: 0, borderBottom: "1px solid var(--gz-ink)" }}>
            {(["login", "signup", "forgot"] as Mode[]).map((m) => (
              <button key={m} style={tabStyle(m)} onClick={() => switchMode(m)}>
                {m === "login" ? "Sign In" : m === "signup" ? "New Subscriber" : "Recover Access"}
              </button>
            ))}
          </div>
          <div style={S.formCard}>
            <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "1.8rem", fontWeight: 900, fontStyle: "italic", color: "var(--gz-ink)", marginBottom: 4, lineHeight: 1.1 }}>
              {mode === "login" && "Welcome Back, Reader"}
              {mode === "signup" && "Begin Your Subscription"}
              {mode === "forgot" && "Recover Your Credentials"}
            </h2>
            <p style={{ fontFamily: "'Crimson Pro', serif", fontSize: 14, color: "var(--gz-muted)", fontStyle: "italic", marginBottom: "1.5rem", lineHeight: 1.5 }}>
              {mode === "login" && "Enter your credentials to access the full edition."}
              {mode === "signup" && "Register to receive your personal edition of The Gazette."}
              {mode === "forgot" && "Provide your address and we shall dispatch a recovery notice."}
            </p>
            {error && <div style={S.errBox}>✕ &nbsp;{error}</div>}
            {success && <div style={S.okBox}>✓ &nbsp;{success}</div>}
            <form onSubmit={handle} noValidate>
              {mode === "signup" && (
                <div className="gz-field" style={{ marginBottom: "1.25rem" }}>
                  <label className="gz-label">Correspondent Name (Username)</label>
                  <input className="gz-input" type="text" placeholder="your_pen_name" value={username}
                    onChange={e => setUsername(e.target.value)} required minLength={3} maxLength={30} />
                </div>
              )}
              <div className="gz-field" style={{ marginBottom: "1.25rem" }}>
                <label className="gz-label">Postal Address (Email)</label>
                <input className="gz-input" type={mode === "login" ? "text" : "email"} placeholder="reader@example.com" value={email}
                  inputMode={mode === "login" ? "text" : "email"} onChange={e => setEmail(e.target.value.trim())} required />
              </div>
              {mode !== "forgot" && (
                <div className="gz-field" style={{ marginBottom: "1.5rem", position: "relative" }}>
                  <label className="gz-label">Secret Code (Password)</label>
                  <div style={{ position: "relative" }}>
                    <input className="gz-input" type={showPw ? "text" : "password"} placeholder="••••••••"
                      value={password} onChange={e => setPassword(e.target.value)} required minLength={8}
                      style={{ paddingRight: 40 }} />
                    <button type="button" onClick={() => setShowPw(v => !v)}
                      aria-label={showPw ? "Hide password" : "Show password"}
                      style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", color: "var(--gz-muted)", padding: 0 }}>
                      {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              )}
              <button className="gz-btn-primary" type="submit" disabled={busy}>
                {busy ? "Dispatching…" : mode === "login" ? "Access The Gazette" : mode === "signup" ? "Register as Subscriber" : "Send Recovery Notice"}
              </button>
            </form>
            <div style={{ marginTop: "1.25rem", display: "flex", gap: "1.5rem", flexWrap: "wrap", fontFamily: "'Courier Prime', monospace", fontSize: 11, color: "var(--gz-muted)" }}>
              {mode !== "forgot" && <button style={{ background: "none", border: "none", cursor: "pointer", color: "var(--gz-muted)", fontSize: "inherit", fontFamily: "inherit", textDecoration: "underline", padding: 0 }} onClick={() => switchMode("forgot")}>Lost your credentials?</button>}
              {mode === "forgot" && <button style={{ background: "none", border: "none", cursor: "pointer", color: "var(--gz-muted)", fontSize: "inherit", fontFamily: "inherit", textDecoration: "underline", padding: 0 }} onClick={() => switchMode("login")}>← Return to sign in</button>}
            </div>
          </div>
        </main>

        {/* RIGHT */}
        <aside style={S.sideR}>
          <div style={{ ...S.secLine, borderBottom: "1px solid var(--gz-rule)", paddingBottom: 8, marginBottom: "1rem" }}>
            From The Newsroom
          </div>
          {INFO_ITEMS.map(({ tag, head }) => (
            <div key={head} style={{ marginBottom: "1.1rem", paddingBottom: "1.1rem", borderBottom: "1px solid var(--gz-soft)" }}>
              <span style={{ fontFamily: "'Courier Prime', monospace", fontSize: 9, letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gz-burg)", display: "block", marginBottom: 3 }}>{tag}</span>
              <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 13, fontWeight: 700, lineHeight: 1.35, color: "var(--gz-dark)", margin: 0 }}>{head}</p>
            </div>
          ))}
          <div style={{ marginTop: "1.5rem", padding: "14px", border: "1px solid var(--gz-rule)", background: "var(--gz-cream)", textAlign: "center" }}>
            <p style={{ fontFamily: "'Playfair Display', serif", fontStyle: "italic", fontSize: 13, color: "var(--gz-muted)", lineHeight: 1.5 }}>
              "A free press is the guardian of a free people."
            </p>
            <p style={{ fontFamily: "'Courier Prime', monospace", fontSize: 9, letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gz-muted)", marginTop: 8 }}>— The Gazette Credo</p>
          </div>
        </aside>
      </div>

      {/* Footer */}
      <footer style={S.foot}>
        {FOOT_LINKS.map(({ label, href }) => (
          <a key={href} href={href}
            style={{ fontFamily: "'Courier Prime', monospace", fontSize: 10, letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gz-muted)", textDecoration: "none" }}
            onMouseEnter={e => (e.currentTarget.style.color = "var(--gz-burg)")}
            onMouseLeave={e => (e.currentTarget.style.color = "var(--gz-muted)")}>
            {label}
          </a>
        ))}
      </footer>
    </div>
  );
}
