import { useState, useEffect, useCallback, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

const today = new Date().toLocaleDateString("en-IN", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
});

const S: Record<string, React.CSSProperties> = {
  page: { minHeight: "100dvh", background: "var(--gz-paper)", display: "flex", flexDirection: "column", fontFamily: "'Crimson Pro', serif" },
  mastTop: { borderTop: "4px solid var(--gz-ink)", borderBottom: "1px solid var(--gz-ink)", padding: "6px 3rem", display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--gz-cream)" },
  mastMain: { padding: "1.5rem 3rem 1rem", textAlign: "center", borderBottom: "3px double var(--gz-ink)" },
  mastTitle: { fontFamily: "'Playfair Display', serif", fontSize: "clamp(2.4rem, 6vw, 4.5rem)", fontWeight: 900, letterSpacing: "0.04em", color: "var(--gz-ink)", lineHeight: 1, margin: 0 },
  mastSub: { fontFamily: "'Courier Prime', monospace", fontSize: 11, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gz-muted)", marginTop: 6 },
  body: { flex: 1, display: "grid", gridTemplateColumns: "1fr 2fr 1fr", maxWidth: 1100, margin: "0 auto", width: "100%", padding: "0 2rem 3rem" },
  sideL: { padding: "2rem 1.5rem 2rem 0", borderRight: "1px solid var(--gz-rule)" },
  center: { padding: "2rem 2rem" },
  sideR: { padding: "2rem 0 2rem 1.5rem", borderLeft: "1px solid var(--gz-rule)" },
  formCard: { border: "1px solid var(--gz-rule)", borderTop: "3px solid var(--gz-burg)", padding: "1.75rem", background: "#fffdf7" },
  errBox: { borderLeft: "3px solid var(--gz-burg)", background: "#f7eded", padding: "10px 14px", fontFamily: "'Courier Prime', monospace", fontSize: 12, color: "var(--gz-burg)", marginBottom: "1.25rem" },
  okBox: { borderLeft: "3px solid var(--gz-gold)", background: "#faf5e8", padding: "10px 14px", fontFamily: "'Courier Prime', monospace", fontSize: 12, color: "#7a6010", marginBottom: "1.25rem" },
  secLine: { fontFamily: "'Courier Prime', monospace", fontSize: 9, letterSpacing: "0.25em", textTransform: "uppercase", color: "var(--gz-muted)" },
  inputGroup: { marginBottom: "1.25rem" },
  label: { display: "block", marginBottom: "0.5rem", fontFamily: "'Courier Prime', monospace", fontSize: 10, color: "var(--gz-burg)" },
  input: { width: "100%", padding: "8px", border: "1px solid var(--gz-rule)", borderRadius: 4, fontFamily: "'Crimson Pro', serif", fontSize: 14, outline: "none" },
  button: { width: "100%", padding: "10px", border: "none", borderRadius: 4, background: "#dc2626", color: "#fff", fontFamily: "'Courier Prime', monospace", fontSize: 14, cursor: "pointer" },
};

export default function AdminLogin() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authLoading && user) {
      navigate("/admin", { replace: true });
    }
  }, [user, authLoading, navigate]);

  const handle = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    const emailValue = email.trim();
    setBusy(true);
    setError("");
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: emailValue,
        password: password,
      });
      if (error) throw error;
      navigate("/admin", { replace: true });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }, [email, password, navigate]);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div style={S.page}>
      <div style={S.mastTop}>
        <span style={S.secLine}>{today}</span>
        <span style={S.secLine}>Vol. I · Privacy-First · Made in India</span>
      </div>

      <div style={S.mastMain}>
        <p style={{fontFamily: "'Playfair Display', serif", fontSize: 11, letterSpacing: "0.35em", textTransform: "uppercase", color: "var(--gz-muted)", marginBottom: 8}}>
          ✦ &nbsp; The &nbsp; ✦
        </p>
        <h1 style={S.mastTitle}>ADMIN LOGIN</h1>
        <p style={S.mastSub}>Editorial Access</p>
      </div>

      <div style={S.body}>
        <aside style={S.sideL}>
          <div style={{...S.secLine, borderBottom: "1px solid var(--gz-rule)", paddingBottom: 8, marginBottom: "1rem"}}>
            Admin Benefits
          </div>
          <div style={{marginBottom: "1.25rem"}}>
            <p style={{fontFamily: "'Playfair Display', serif", fontSize: 13, fontWeight: 700, color: "var(--gz-ink)", marginBottom: 4}}>Content Moderation</p>
            <p style={{fontFamily: "'Crimson Pro', serif", fontSize: 13, color: "var(--gz-muted)", lineHeight: 1.55, fontStyle: "italic"}}>Manage posts, users, and reports.</p>
            <div style={{height: 1, background: "var(--gz-soft)", marginTop: 10}}/>
          </div>
          <div style={{marginBottom: "1.25rem"}}>
            <p style={{fontFamily: "'Playfair Display', serif", fontSize: 13, fontWeight: 700, color: "var(--gz-ink)", marginBottom: 4}}>Analytics</p>
            <p style={{fontFamily: "'Crimson Pro', serif", fontSize: 13, color: "var(--gz-muted)", lineHeight: 1.55, fontStyle: "italic"}}>Access platform metrics and reports.</p>
            <div style={{height: 1, background: "var(--gz-soft)", marginTop: 10}}/>
          </div>
          <div style={{marginBottom: "1.25rem"}}>
            <p style={{fontFamily: "'Playfair Display', serif", fontSize: 13, fontWeight: 700, color: "var(--gz-ink)", marginBottom: 4}}>System Health</p>
            <p style={{fontFamily: "'Crimson Pro', serif", fontSize: 13, color: "var(--gz-muted)", lineHeight: 1.55, fontStyle: "italic"}}>Monitor performance and logs.</p>
            <div style={{height: 1, background: "var(--gz-soft)", marginTop: 10}}/>
          </div>
        </aside>

        <main style={S.center}>
          <div style={{textAlign: "center", marginBottom: "1.5rem"}}>
            <div style={S.secLine}>─────  Editor Access  ─────</div>
          </div>
          <div style={S.formCard}>
            <h2 style={{fontFamily: "'Playfair Display', serif", fontSize: "1.8rem", fontWeight: 900, fontStyle: "italic", color: "var(--gz-ink)", marginBottom: 4, lineHeight: 1.1}}>
              Editor Sign In
            </h2>
            <p style={{fontFamily: "'Crimson Pro', serif", fontSize: 14, color: "var(--gz-muted)", fontStyle: "italic", marginBottom: "1.5rem", lineHeight: 1.5}}>
              Enter your credentials to access the editorial dashboard.
            </p>
            {error && <div style={S.errBox}>✕ &nbsp;{error}</div>}
            <form onSubmit={handle} noValidate>
              <div style={S.inputGroup}>
                <label style={S.label}>Editor Email</label>
                <input style={S.input} type="email" placeholder="editor@anking.app" value={email}
                  onChange={e => setEmail(e.target.value.trim())} required />
              </div>
              <div style={S.inputGroup}>
                <label style={S.label}>Secret Code (Password)</label>
                <input style={S.input} type="password" placeholder="••••••••" value={password}
                  onChange={e => setPassword(e.target.value)} required minLength={8} />
              </div>
              <button style={S.button} type="submit" disabled={busy}>
                {busy ? "Authenticating…" : "Sign In as Editor"}
              </button>
            </form>
            <div style={{marginTop: "1.25rem", display: "flex", gap: "1.5rem", flexWrap: "wrap", fontFamily: "'Courier Prime', monospace", fontSize: 11, color: "var(--gz-muted)"}}>
              <button style={{background: "none", border: "none", cursor: "pointer", color: "var(--gz-muted)", fontSize: "inherit", fontFamily: "inherit", textDecoration: "underline", padding: 0}} onClick={() => navigate("/")}
                >Return to Gazette
              </button>
            </div>
          </div>
        </main>

        <aside style={S.sideR}>
          <div style={{...S.secLine, borderBottom: "1px solid var(--gz-rule)", paddingBottom: 8, marginBottom: "1rem"}}>
            From The Newsroom
          </div>
          <div style={{marginBottom: "1.1rem", paddingBottom: "1.1rem", borderBottom: "1px solid var(--gz-soft)"}}>
            <span style={{fontFamily: "'Courier Prime', monospace", fontSize: 9, letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gz-burg)", display: "block", marginBottom: 3}}>Security</span>
            <p style={{fontFamily: "'Playfair Display', serif", fontSize: 13, fontWeight: 700, lineHeight: 1.35, color: "var(--gz-dark)", margin: 0}}>All access is logged and monitored.</p>
          </div>
          <div style={{marginTop: "1.5rem", padding: "14px", border: "1px solid var(--gz-rule)", background: "var(--gz-cream)", textAlign: "center"}}>
            <p style={{fontFamily: "'Playfair Display', serif", fontStyle: "italic", fontSize: 13, color: "var(--gz-muted)", lineHeight: 1.5}}>
              "The truth is the first draft of history."
            </p>
            <p style={{fontFamily: "'Courier Prime', monospace", fontSize: 9, letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gz-muted)", marginTop: 8}}>— The Gazette Credo</p>
          </div>
        </aside>
      </div>
    </div>
  );
}