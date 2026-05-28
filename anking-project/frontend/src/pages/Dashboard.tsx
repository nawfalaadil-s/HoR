import { useEffect, useState, useCallback, type CSSProperties, type MouseEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useFeedPosts } from "@/hooks";
import { formatRelativeTime } from "@/lib/utils";
import type { Post } from "@/types";

// ─── Animated counter ─────────────────────────────────────────────────────────
function useCountUp(target: number, duration = 1000): number {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!target) { setVal(0); return; }
    let current = 0;
    const step = Math.ceil(target / (duration / 16));
    const id = setInterval(() => {
      current = Math.min(current + step, target);
      setVal(current);
      if (current >= target) clearInterval(id);
    }, 16);
    return () => clearInterval(id);
  }, [target, duration]);
  return val;
}

// ─── Static styles (module-level — never recreated on render) ─────────────────
const S: Record<string, CSSProperties> = {
  page:     { background: "var(--gz-paper)", minHeight: "100%", fontFamily: "'Crimson Pro', serif", color: "var(--gz-ink)" },
  mast:     { borderBottom: "3px double var(--gz-ink)", padding: "1rem 1.5rem 0.75rem", display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" },
  mastName: { fontFamily: "'Playfair Display', serif", fontSize: "clamp(1.5rem, 3vw, 2.5rem)", fontWeight: 900, lineHeight: 1, letterSpacing: "0.02em" },
  strap:    { fontFamily: "'Courier Prime', monospace", fontSize: 9, letterSpacing: "0.2em", textTransform: "uppercase" as const, color: "var(--gz-muted)" },
  columns:  { display: "grid", gridTemplateColumns: "220px 1fr 200px", gap: 0, minHeight: 0 },
  leftCol:  { borderRight: "1px solid var(--gz-rule)", padding: "1.25rem 1rem" },
  midCol:   { padding: "1.25rem", borderRight: "1px solid var(--gz-rule)" },
  rightCol: { padding: "1.25rem 1rem" },
  secHdr:   { fontFamily: "'Courier Prime', monospace", fontSize: 8.5, letterSpacing: "0.28em", textTransform: "uppercase" as const, color: "var(--gz-muted)", borderBottom: "1px solid var(--gz-rule)", paddingBottom: 6, marginBottom: "0.9rem" },
  hl:       { fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: "1.15rem", lineHeight: 1.25, color: "var(--gz-ink)", marginBottom: 4, cursor: "pointer" },
  dek:      { fontFamily: "'Crimson Pro', serif", fontSize: 13, color: "var(--gz-muted)", lineHeight: 1.55, fontStyle: "italic" },
  byline:   { fontFamily: "'Courier Prime', monospace", fontSize: 9.5, color: "var(--gz-muted)", letterSpacing: "0.05em" },
  footerBar:{ borderTop: "3px double var(--gz-ink)", padding: "0.6rem 1.5rem", display: "flex", gap: "1.5rem", alignItems: "center", background: "var(--gz-cream)", flexWrap: "wrap" },
};

const ACTION_BTN: CSSProperties = {
  display: "block", width: "100%", textAlign: "left" as const, background: "none",
  border: "none", borderBottom: "1px solid var(--gz-soft)", padding: "8px 0",
  cursor: "pointer", fontFamily: "'Crimson Pro', serif", fontSize: 14,
  color: "var(--gz-ink)", transition: "color .15s, padding-left .15s",
};

// ─── Static data ──────────────────────────────────────────────────────────────
const ACTIONS = [
  { label: "✍  Compose a New Post",      to: "/create" },
  { label: "🔭  Browse The Explore Page", to: "/explore" },
  { label: "💬  Open Correspondence",     to: "/messages" },
  { label: "👥  Manage Associates",        to: "/friends" },
  { label: "🎮  Visit The Games Room",     to: "/games" },
  { label: "🔔  Check Notifications",     to: "/notifications" },
  { label: "✦  Speak with Cassie",        to: "/cassie" },
] as const;

const ARCHIVE = [
  { label: "My Published Editions", to: "/my-posts" },
  { label: "Saved Cuttings",         to: "/bookmarks" },
  { label: "Liked Dispatches",        to: "/liked" },
  { label: "Draft Editions",          to: "/drafts" },
  { label: "Photo Albums",            to: "/albums" },
] as const;

const SETTINGS_LINKS = [
  { label: "Language Edition", to: "/language" },
  { label: "Visual Theme",      to: "/theme" },
  { label: "Privacy Controls",  to: "/privacy" },
  { label: "Account Security",  to: "/security" },
] as const;

const today = new Date().toLocaleDateString("en-IN", {
  weekday: "long", day: "numeric", month: "long", year: "numeric",
});

// ─── Sub-component: Mini post article ─────────────────────────────────────────
function MiniPost({ post, index, onAuthorClick }: {
  post: Post;
  index: number;
  onAuthorClick: (userId: string) => void;
}) {
  return (
    <article style={{ paddingBottom: "1.1rem", marginBottom: "1.1rem", borderBottom: "1px solid var(--gz-soft)" }}>
      {index === 0 && (
        <div style={{ fontFamily: "'Courier Prime', monospace", fontSize: 8, letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gz-burg)", marginBottom: 4 }}>
          ◆  Top Dispatch
        </div>
      )}
      <h3 style={{ ...S.hl, fontSize: index === 0 ? "1.35rem" : "1.05rem" }}>
        {post.content.slice(0, 80)}{post.content.length > 80 ? "…" : ""}
      </h3>
      {index === 0 && post.content.length > 80 && (
        <p style={S.dek}>{post.content.slice(80, 180)}{post.content.length > 180 ? "…" : ""}</p>
      )}
      <p style={S.byline}>
        By{" "}
        <span
          style={{ textDecoration: "underline", cursor: "pointer" }}
          onClick={() => onAuthorClick(post.user_id)}
        >
          {post.profiles?.display_name || post.profiles?.username}
        </span>
        {" "}— {formatRelativeTime(post.created_at)} · ❤ {post.likes_count} · 💬 {post.comments_count}
      </p>
    </article>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
import { MotionWrapper } from "@/components/MotionWrapper";

export default function Dashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const { data: posts } = useFeedPosts();

  const postsCount     = useCountUp(profile?.posts_count ?? 0);
  const followersCount = useCountUp(profile?.followers_count ?? 0);
  const followingCount = useCountUp(profile?.following_count ?? 0);

  const goTo = useCallback((path: string) => navigate(path), [navigate]);

  const onActionHover = useCallback((e: MouseEvent<HTMLButtonElement>, enter: boolean) => {
    const btn = e.currentTarget;
    btn.style.color = enter ? "var(--gz-burg)" : "var(--gz-ink)";
    btn.style.paddingLeft = enter ? "8px" : "0";
  }, []);

  const onLinkHover = useCallback((e: MouseEvent<HTMLDivElement>, enter: boolean) => {
    e.currentTarget.style.color = enter ? "var(--gz-burg)" : "var(--gz-ink)";
  }, []);

  const onAuthorClick = useCallback((userId: string) => navigate(`/profile/${userId}`), [navigate]);

  return (
    <MotionWrapper>
      <div style={S.page}>
      {/* Masthead */}
      <div style={S.mast}>
        <div>
          <p style={S.strap}>The Anking Gazette · Personal Edition</p>
          <h1 style={S.mastName}>Your Dashboard</h1>
        </div>
        <div style={{ textAlign: "right" }}>
          <p style={{ fontFamily: "'Courier Prime', monospace", fontSize: 9, letterSpacing: "0.12em", color: "var(--gz-muted)", textTransform: "uppercase" }}>
            {today}
          </p>
          {profile?.is_admin && (
            <span style={{ fontFamily: "'Courier Prime', monospace", fontSize: 8, letterSpacing: "0.15em", textTransform: "uppercase", background: "var(--gz-burg)", color: "var(--gz-paper)", padding: "2px 8px", marginTop: 4, display: "inline-block" }}>
              Editor-in-Chief
            </span>
          )}
        </div>
      </div>

      {/* Three columns */}
      <div style={S.columns}>
        {/* LEFT — Profile */}
        <aside style={S.leftCol}>
          <p style={S.secHdr}>Correspondent</p>
          <div style={{ textAlign: "center", marginBottom: "1rem" }}>
            <div style={{ width: 72, height: 72, border: "2px solid var(--gz-rule)", overflow: "hidden", margin: "0 auto 8px", background: "var(--gz-cream)" }}>
              {profile?.avatar_url
                ? <img src={profile.avatar_url} style={{ width: "100%", height: "100%", objectFit: "cover" }} alt="Your avatar" />
                : <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Playfair Display', serif", fontWeight: 900, fontSize: 28, color: "var(--gz-burg)" }}>
                    {profile?.username?.[0]?.toUpperCase()}
                  </div>
              }
            </div>
            <p style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: 15, marginBottom: 2 }}>
              {profile?.display_name || profile?.username}
            </p>
            <p style={{ fontFamily: "'Courier Prime', monospace", fontSize: 10, color: "var(--gz-muted)", letterSpacing: "0.08em" }}>
              @{profile?.username}
            </p>
            {profile?.bio && (
              <p style={{ fontFamily: "'Crimson Pro', serif", fontStyle: "italic", fontSize: 12, color: "var(--gz-muted)", marginTop: 6, lineHeight: 1.5 }}>
                {profile.bio}
              </p>
            )}
          </div>

          {/* Stats */}
          <div style={{ borderTop: "1px solid var(--gz-rule)", borderBottom: "1px solid var(--gz-rule)", padding: "0.75rem 0", marginBottom: "1rem" }}>
            {[
              { label: "Editions Published", val: postsCount,     to: "/my-posts" },
              { label: "Readership",          val: followersCount, to: `/followers/${profile?.user_id}` },
              { label: "Following",           val: followingCount, to: undefined },
            ].map(({ label, val, to }) => (
              <div
                key={label}
                style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6, cursor: to ? "pointer" : "default" }}
                onClick={() => to && navigate(to)}
              >
                <span style={{ fontFamily: "'Courier Prime', monospace", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--gz-muted)" }}>
                  {label}
                </span>
                <span style={{ fontFamily: "'Playfair Display', serif", fontWeight: 900, fontSize: 18, color: to ? "var(--gz-burg)" : "var(--gz-ink)" }}>
                  {val.toLocaleString()}
                </span>
              </div>
            ))}
          </div>

          <button className="gz-btn-ghost" style={{ width: "100%", fontSize: 9 }} onClick={() => goTo("/settings/profile")}>
            Edit Profile
          </button>
          <button className="gz-btn-ghost" style={{ width: "100%", fontSize: 9, marginTop: 6 }} onClick={() => goTo("/theme")}>
            Change Edition Theme
          </button>

          {/* Cassie */}
          <div
            style={{ marginTop: "1.25rem", border: "1px solid var(--gz-rule)", padding: 10, background: "var(--gz-cream)", cursor: "pointer" }}
            onClick={() => goTo("/cassie")}
            role="button"
            aria-label="Open Cassie AI chat"
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <img src="/cassie-avatar.svg" alt="Cassie" style={{ width: 28, height: 28, borderRadius: "50%", border: "1px solid var(--gz-rule)" }} />
              <p style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700, fontSize: 12 }}>Cassie</p>
              <span style={{ fontFamily: "'Courier Prime', monospace", fontSize: 8, background: "#2a6e2a", color: "#fff", padding: "1px 5px", marginLeft: "auto" }}>
                ON DUTY
              </span>
            </div>
            <p style={{ fontFamily: "'Crimson Pro', serif", fontStyle: "italic", fontSize: 12, color: "var(--gz-muted)", lineHeight: 1.45 }}>
              Your AI correspondent awaits enquiries.
            </p>
          </div>
        </aside>

        {/* CENTRE — Feed */}
        <main style={S.midCol}>
          <p style={S.secHdr}>Today's Dispatches</p>

          {!posts && (
            <p style={{ fontFamily: "'Crimson Pro', serif", fontStyle: "italic", color: "var(--gz-muted)", textAlign: "center", padding: "3rem 0" }}>
              The press is still running — dispatches arriving…
            </p>
          )}
          {posts?.length === 0 && (
            <div style={{ textAlign: "center", padding: "3rem 0" }}>
              <p style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontStyle: "italic", color: "var(--gz-muted)" }}>
                No dispatches filed today.
              </p>
              <button className="gz-btn-ghost" style={{ marginTop: 12 }} onClick={() => goTo("/create")}>
                File a Dispatch
              </button>
            </div>
          )}
          {posts?.slice(0, 5).map((post, i) => (
            <MiniPost key={post.id} post={post} index={i} onAuthorClick={onAuthorClick} />
          ))}
          {posts && posts.length > 0 && (
            <div style={{ textAlign: "center", marginTop: "0.5rem" }}>
              <button className="gz-btn-ghost" style={{ fontSize: 9 }} onClick={() => goTo("/home")}>
                Continue Reading The Full Edition →
              </button>
            </div>
          )}

          {/* Compose CTA */}
          <div style={{ marginTop: "1.5rem", borderTop: "3px double var(--gz-ink)", paddingTop: "1rem" }}>
            <p style={S.secHdr}>File a Dispatch</p>
            <div
              style={{ border: "1px solid var(--gz-rule)", borderTop: "2px solid var(--gz-burg)", padding: "1rem", background: "#fffdf7", cursor: "pointer", textAlign: "center" }}
              onClick={() => goTo("/create")}
              role="button"
              aria-label="Compose new post"
            >
              <p style={{ fontFamily: "'Playfair Display', serif", fontStyle: "italic", fontSize: 15, color: "var(--gz-muted)" }}>
                "What news do you carry today, Correspondent?"
              </p>
              <p style={{ fontFamily: "'Courier Prime', monospace", fontSize: 9, letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--gz-burg)", marginTop: 8 }}>
                Click to Compose →
              </p>
            </div>
          </div>
        </main>

        {/* RIGHT — Navigation */}
        <aside style={S.rightCol}>
          <p style={S.secHdr}>Quick Dispatch</p>
          <nav>
            {ACTIONS.map(({ label, to }) => (
              <button
                key={to}
                style={ACTION_BTN}
                onClick={() => goTo(to)}
                onMouseEnter={e => onActionHover(e, true)}
                onMouseLeave={e => onActionHover(e, false)}
              >
                {label}
              </button>
            ))}
          </nav>

          <div style={{ marginTop: "1.25rem" }}>
            <p style={S.secHdr}>The Archive</p>
            {ARCHIVE.map(({ label, to }) => (
              <div
                key={to}
                style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid var(--gz-soft)", cursor: "pointer" }}
                onClick={() => goTo(to)}
                onMouseEnter={e => onLinkHover(e, true)}
                onMouseLeave={e => onLinkHover(e, false)}
                role="button"
              >
                <span style={{ fontFamily: "'Crimson Pro', serif", fontSize: 13 }}>{label}</span>
                <span style={{ fontFamily: "'Courier Prime', monospace", fontSize: 10, color: "var(--gz-muted)" }}>→</span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: "1.25rem" }}>
            <p style={S.secHdr}>Settings</p>
            {SETTINGS_LINKS.map(({ label, to }) => (
              <div
                key={to}
                style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid var(--gz-soft)", cursor: "pointer" }}
                onClick={() => goTo(to)}
                role="button"
              >
                <span style={{ fontFamily: "'Crimson Pro', serif", fontSize: 12, color: "var(--gz-muted)" }}>{label}</span>
                <span style={{ fontFamily: "'Courier Prime', monospace", fontSize: 9, color: "var(--gz-muted)" }}>→</span>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {/* Footer */}
      <div style={S.footerBar}>
        <span style={{ fontFamily: "'Courier Prime', monospace", fontSize: 9, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--gz-muted)" }}>
          The Anking Gazette · Personal Edition · Privacy-First
        </span>
        <span style={{ fontFamily: "'Courier Prime', monospace", fontSize: 9, color: "var(--gz-muted)", marginLeft: "auto" }}>
          {today}
        </span>
      </div>
    </div>
    </MotionWrapper>
  );
}
