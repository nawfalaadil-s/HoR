import { useState, useCallback, useDeferredValue } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { RefreshCw, ShieldAlert, ShieldCheck, Users, FileText, AlertTriangle, ScrollText } from "lucide-react";
import {
  useAdminReports, useModerationLog, useBanUser,
  useUnbanUser, useRemovePost, useUpdateReport,
} from "@/hooks";
import type { Profile, Post, Report, ReportStatus } from "@/types";
import { MotionWrapper } from "@/components/MotionWrapper";

// ─── Helper ──────────────────────────────────────────────────────────────────────
function useCountUp(target: number) {
  const [val, setValue] = useState(0);
  useState(() => {
    if (!target) return;
    let n = 0; const s = Math.ceil(target/40);
    const id = setInterval(()=>{ n=Math.min(n+s,target); setValue(n); if(n>=target) clearInterval(id); },20);
    return ()=>clearInterval(id);
  });
  return val || target;
}

const REPORT_STATUS_STYLE: Record<ReportStatus, string> = {
  pending:   "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  reviewing: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  actioned:  "bg-red-500/20 text-red-400 border-red-500/30",
  dismissed: "bg-gray-500/20 text-gray-400 border-gray-500/30",
};

const today = new Date().toLocaleDateString("en-IN", {
  weekday:"long", day:"numeric", month:"long", year:"numeric",
});

type TabKey = "correspondents" | "dispatches" | "reports" | "moderation_log" | "pressroom";

// ─── Main Component ──────────────────────────────────────────────────────────────
export default function Admin() {
  const qc = useQueryClient();
  const [tab, setTab]           = useState<TabKey>("correspondents");
  const [searchInput, setSearch] = useState("");
  const [reportFilter, setReportFilter] = useState<ReportStatus>("pending");
  const [banReason, setBanReason]        = useState("");
  const [removeReason, setRemoveReason]  = useState("");
  const search = useDeferredValue(searchInput);

  // Queries
  const { data: stats } = useQuery({
    queryKey: ["admin-stats"],
    staleTime: 60_000,
    queryFn: async () => {
      const [users, posts, notifs, reports] = await Promise.all([
        supabase.from("profiles").select("user_id",{ count:"exact",head:true }),
        supabase.from("posts").select("id",{ count:"exact",head:true }),
        supabase.from("notifications").select("id",{ count:"exact",head:true }).eq("read",false),
        supabase.from("reports").select("id",{ count:"exact",head:true }).eq("status","pending"),
      ]);
      return { users:users.count??0, posts:posts.count??0, notifs:notifs.count??0, pendingReports:reports.count??0 };
    },
  });

  const { data: users } = useQuery({
    queryKey: ["admin-users", search],
    staleTime: 60_000,
    queryFn: async (): Promise<Profile[]> => {
      let q = supabase.from("profiles").select("*").order("created_at",{ascending:false}).limit(50);
      if (search.trim()) q = q.ilike("username",`%${search.trim()}%`);
      const { data, error } = await q;
      if (error) throw error;
      return (data??[]) as Profile[];
    },
  });

  const { data: posts } = useQuery({
    queryKey: ["admin-posts"],
    staleTime: 60_000,
    queryFn: async (): Promise<Post[]> => {
      const { data, error } = await supabase.from("posts")
        .select("*, profiles(username)").order("created_at",{ascending:false}).limit(50);
      if (error) throw error;
      return (data??[]) as Post[];
    },
    enabled: tab==="dispatches",
  });

  const { data: reports }     = useAdminReports(reportFilter);
  const { data: modLog }       = useModerationLog();

  const banUser      = useBanUser();
  const unbanUser    = useUnbanUser();
  const removePost   = useRemovePost();
  const updateReport = useUpdateReport();

  const handleRefresh = useCallback(()=>qc.invalidateQueries({}), [qc]);

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg overflow-hidden">
        {/* Stars background */}
        <div className="stars-container">
          {[...Array(15)].map((_, i) => (
            <div key={i} className="star" />
          ))}
        </div>

        {/* Header */}
        <header className="relative z-10 cosmic-card mx-6 mt-6 px-6 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-cosmic-gold animate-pulse" />
                <span className="font-mono text-[10px] tracking-wider text-cosmic-text/50 uppercase">
                  Editorial Office
                </span>
              </div>
              <h1 className="font-orbitron text-3xl md:text-4xl font-bold bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent">
                The Editor's Desk
              </h1>
            </div>
            <div className="flex items-center gap-4">
              <span className="font-mono text-xs text-cosmic-text/40 tracking-wide">
                {today}
              </span>
              {(stats?.pendingReports??0) > 0 && (
                <span className="px-3 py-1 rounded-full text-[10px] font-mono tracking-wider uppercase bg-cosmic-terracotta/20 text-cosmic-terracotta border border-cosmic-terracotta/30">
                  {stats!.pendingReports} PENDING REPORTS
                </span>
              )}
              <button 
                onClick={handleRefresh} 
                className="p-2 rounded-lg cosmic-card hover:border-cosmic-gold/40 transition-all"
                aria-label="Refresh"
              >
                <RefreshCw size={14} className="text-cosmic-text/60" />
              </button>
            </div>
          </div>
        </header>

        <div className="relative z-10 max-w-7xl mx-auto px-6 py-8">
          {/* Stat cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            {[
              { label: "Correspondents", val: stats?.users ?? 0, icon: Users, color: "from-cosmic-gold to-cosmic-terracotta" },
              { label: "Dispatches", val: stats?.posts ?? 0, icon: FileText, color: "from-cosmic-text to-cosmic-gold" },
              { label: "Unread Notifs", val: stats?.notifs ?? 0, icon: ScrollText, color: "from-cosmic-terracotta to-cosmic-gold" },
              { label: "Pending Reports", val: stats?.pendingReports ?? 0, icon: AlertTriangle, color: "from-red-500 to-cosmic-terracotta" },
            ].map(({ label, val, icon: Icon, color }) => (
              <div key={label} className="cosmic-card p-6 text-center group hover:scale-[1.02] transition-all">
                <Icon size={24} className="text-cosmic-gold mx-auto mb-3 opacity-70 group-hover:opacity-100 transition-opacity" />
                <p className="font-orbitron text-3xl font-bold bg-gradient-to-r bg-clip-text text-transparent" style={{ backgroundImage: `linear-gradient(to right, var(--cosmic-gold), var(--cosmic-terracotta))` }}>
                  {val.toLocaleString()}
                </p>
                <p className="font-mono text-[10px] tracking-wider text-cosmic-text/40 uppercase mt-2">
                  {label}
                </p>
              </div>
            ))}
          </div>

          {/* Tab bar */}
          <div className="border-b border-cosmic-gold/20 mb-6">
            <div className="flex flex-wrap gap-1">
              {(["correspondents","dispatches","reports","moderation_log","pressroom"] as TabKey[]).map(t => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  className={`px-4 py-2 text-xs font-mono tracking-wider uppercase transition-all rounded-t-lg
                    ${tab === t 
                      ? 'bg-cosmic-gold/10 text-cosmic-gold border-b-2 border-cosmic-gold' 
                      : 'text-cosmic-text/40 hover:text-cosmic-text/70'
                    }`}
                >
                  {t === "moderation_log" ? "Mod Log" : t}
                  {t === "reports" && (stats?.pendingReports ?? 0) > 0 && (
                    <span className="ml-2 px-1.5 py-0.5 rounded-full bg-cosmic-terracotta/30 text-cosmic-terracotta text-[9px]">
                      {stats!.pendingReports}
                    </span>
                  )}
                </button>
              ))}
              {tab === "correspondents" && (
                <div className="ml-auto">
                  <input
                    value={searchInput}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search correspondents..."
                    className="px-3 py-1.5 rounded-lg bg-cosmic-space/50 border border-cosmic-gold/20 text-cosmic-text text-sm focus:outline-none focus:border-cosmic-gold/50 transition-colors w-48"
                  />
                </div>
              )}
              {tab === "reports" && (
                <div className="ml-auto flex gap-1">
                  {(["pending","reviewing","actioned","dismissed"] as ReportStatus[]).map(s => (
                    <button
                      key={s}
                      onClick={() => setReportFilter(s)}
                      className={`px-3 py-1 text-xs font-mono tracking-wider uppercase rounded transition-all
                        ${reportFilter === s 
                          ? 'bg-cosmic-gold/20 text-cosmic-gold' 
                          : 'text-cosmic-text/40 hover:text-cosmic-text/60'
                        }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* ── CORRESPONDENTS ── */}
          {tab === "correspondents" && (
            <div className="cosmic-card overflow-x-auto">
              <table className="w-full min-w-[800px]">
                <thead>
                  <tr className="border-b border-cosmic-gold/20">
                    {["Correspondent", "Handle", "Posts", "Followers", "Joined", "Status", "Actions"].map(h => (
                      <th key={h} className="text-left py-3 px-4 font-mono text-[10px] tracking-wider text-cosmic-text/40 uppercase">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users?.map((u, i) => (
                    <tr key={u.user_id} className={`border-b border-cosmic-gold/10 hover:bg-cosmic-gold/5 transition-colors`}>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full overflow-hidden border border-cosmic-gold/30 bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20 flex items-center justify-center">
                            {u.avatar_url ? (
                              <img src={u.avatar_url} className="w-full h-full object-cover" alt="" />
                            ) : (
                              <span className="font-orbitron text-sm font-bold text-cosmic-gold">
                                {u.username?.[0]?.toUpperCase()}
                              </span>
                            )}
                          </div>
                          <span className="font-orbitron text-sm text-cosmic-text">
                            {u.display_name || u.username}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40">
                        @{u.username}
                      </td>
                      <td className="py-3 px-4 font-mono text-sm text-cosmic-text/60">
                        {u.posts_count ?? 0}
                      </td>
                      <td className="py-3 px-4 font-mono text-sm text-cosmic-text/60">
                        {u.followers_count ?? 0}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40">
                        {new Date(u.created_at).toLocaleDateString("en-IN")}
                      </td>
                      <td className="py-3 px-4">
                        {u.is_banned ? (
                          <span className="flex items-center gap-1 text-xs text-cosmic-terracotta">
                            <ShieldAlert size={12} /> Banned
                          </span>
                        ) : u.is_admin ? (
                          <span className="text-xs px-2 py-1 rounded bg-cosmic-gold/20 text-cosmic-gold">
                            Editor
                          </span>
                        ) : (
                          <span className="text-xs text-cosmic-text/40">Correspondent</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {!u.is_banned ? (
                          <button
                            onClick={() => {
                              const r = prompt(`Ban reason for @${u.username}:`);
                              if (r) banUser.mutate({ userId: u.user_id, reason: r });
                            }}
                            className="text-xs px-3 py-1 rounded border border-cosmic-terracotta/50 text-cosmic-terracotta hover:bg-cosmic-terracotta/10 transition-all"
                          >
                            Ban
                          </button>
                        ) : (
                          <button
                            onClick={() => unbanUser.mutate(u.user_id)}
                            className="text-xs px-3 py-1 rounded border border-green-500/50 text-green-500 hover:bg-green-500/10 transition-all"
                          >
                            Unban
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ── DISPATCHES ── */}
          {tab === "dispatches" && (
            <div className="cosmic-card overflow-x-auto">
              <table className="w-full min-w-[800px]">
                <thead>
                  <tr className="border-b border-cosmic-gold/20">
                    {["Author", "Content", "Likes", "Status", "Date", "Action"].map(h => (
                      <th key={h} className="text-left py-3 px-4 font-mono text-[10px] tracking-wider text-cosmic-text/40 uppercase">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {posts?.map((p, i) => (
                    <tr key={p.id} className={`border-b border-cosmic-gold/10 hover:bg-cosmic-gold/5 transition-colors`}>
                      <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40">
                        @{p.profiles?.username}
                      </td>
                      <td className="py-3 px-4 text-sm text-cosmic-text/70 max-w-md truncate">
                        {p.content}
                      </td>
                      <td className="py-3 px-4 text-sm text-cosmic-text/60">
                        {p.likes_count}
                      </td>
                      <td className="py-3 px-4">
                        {p.is_removed ? (
                          <span className="text-xs text-cosmic-terracotta">◆ Removed</span>
                        ) : p.is_draft ? (
                          <span className="text-xs text-cosmic-text/40">Draft</span>
                        ) : (
                          <span className="text-xs text-cosmic-gold">◆ Live</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40">
                        {new Date(p.created_at).toLocaleDateString("en-IN")}
                      </td>
                      <td className="py-3 px-4">
                        {!p.is_removed ? (
                          <button
                            onClick={() => {
                              const r = prompt("Reason for removing this post:");
                              if (r) removePost.mutate({ postId: p.id, reason: r });
                            }}
                            className="text-xs px-3 py-1 rounded border border-cosmic-terracotta/50 text-cosmic-terracotta hover:bg-cosmic-terracotta/10 transition-all"
                          >
                            Remove
                          </button>
                        ) : (
                          <span className="text-xs text-cosmic-text/40">Removed</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* ── REPORTS ── */}
          {tab === "reports" && (
            <div className="cosmic-card overflow-x-auto">
              {!reports?.length ? (
                <div className="py-16 text-center">
                  <ShieldCheck size={40} className="text-cosmic-gold mx-auto mb-3 opacity-50" />
                  <p className="font-orbitron text-lg italic text-cosmic-text/40">
                    No {reportFilter} reports. The House of Ravana is in good order.
                  </p>
                </div>
              ) : (
                <table className="w-full min-w-[900px]">
                  <thead>
                    <tr className="border-b border-cosmic-gold/20">
                      {["Filed By", "Target", "Reason", "Description", "Status", "Actions"].map(h => (
                        <th key={h} className="text-left py-3 px-4 font-mono text-[10px] tracking-wider text-cosmic-text/40 uppercase">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {reports.map((r, i) => (
                      <tr key={r.id} className={`border-b border-cosmic-gold/10 hover:bg-cosmic-gold/5 transition-colors`}>
                        <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40">
                          @{r.reporter?.username}
                        </td>
                        <td className="py-3 px-4 text-sm text-cosmic-text/60">
                          {r.reported_post_id && (
                            <span>Post: "{(r.post?.content ?? '').slice(0,40)}…"</span>
                          )}
                          {r.reported_user_id && (
                            <span>
                              User: @{r.user?.username}
                              {r.user?.is_banned && <span className="ml-2 text-cosmic-terracotta">BANNED</span>}
                            </span>
                          )}
                          {r.reported_comment_id && <span>Comment</span>}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40">
                          {r.reason.replace(/_/g, " ")}
                        </td>
                        <td className="py-3 px-4 text-sm text-cosmic-text/50 max-w-xs truncate">
                          {r.description || <span className="italic opacity-50">None</span>}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`text-xs px-2 py-1 rounded border ${REPORT_STATUS_STYLE[r.status]}`}>
                            {r.status}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex gap-2 flex-wrap">
                            {r.status === "pending" && (
                              <>
                                <button
                                  onClick={() => updateReport.mutate({ id: r.id, status: "reviewing" })}
                                  className="text-xs px-2 py-1 rounded border border-cosmic-gold/30 text-cosmic-text/60 hover:bg-cosmic-gold/10 transition-all"
                                >
                                  Review
                                </button>
                                <button
                                  onClick={() => updateReport.mutate({ id: r.id, status: "actioned" })}
                                  className="text-xs px-2 py-1 rounded border border-cosmic-terracotta/50 text-cosmic-terracotta hover:bg-cosmic-terracotta/10 transition-all"
                                >
                                  Action
                                </button>
                                <button
                                  onClick={() => updateReport.mutate({ id: r.id, status: "dismissed" })}
                                  className="text-xs px-2 py-1 rounded border border-cosmic-text/20 text-cosmic-text/40 hover:bg-cosmic-gold/10 transition-all"
                                >
                                  Dismiss
                                </button>
                              </>
                            )}
                            {r.reported_user_id && !r.user?.is_banned && r.status === "reviewing" && (
                              <button
                                onClick={() => {
                                  const reason = prompt(`Ban @${r.user?.username}? Enter reason:`);
                                  if (reason) banUser.mutate({ userId: r.reported_user_id!, reason });
                                }}
                                className="text-xs px-2 py-1 rounded bg-cosmic-terracotta/20 text-cosmic-terracotta border border-cosmic-terracotta/30"
                              >
                                Ban User
                              </button>
                            )}
                            {r.reported_post_id && r.status === "reviewing" && (
                              <button
                                onClick={() => {
                                  const reason = prompt("Remove post? Enter reason:");
                                  if (reason) removePost.mutate({ postId: r.reported_post_id!, reason });
                                }}
                                className="text-xs px-2 py-1 rounded bg-cosmic-terracotta/20 text-cosmic-terracotta border border-cosmic-terracotta/30"
                              >
                                Remove Post
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* ── MODERATION LOG ── */}
          {tab === "moderation_log" && (
            <div className="cosmic-card overflow-x-auto">
              {!modLog?.length ? (
                <div className="py-16 text-center">
                  <p className="font-orbitron text-lg italic text-cosmic-text/40">
                    No moderation actions recorded yet.
                  </p>
                </div>
              ) : (
                <table className="w-full min-w-[800px]">
                  <thead>
                    <tr className="border-b border-cosmic-gold/20">
                      {["Time", "Moderator", "Action", "Target", "Reason"].map(h => (
                        <th key={h} className="text-left py-3 px-4 font-mono text-[10px] tracking-wider text-cosmic-text/40 uppercase">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {modLog.map((entry, i) => (
                      <tr key={entry.id} className={`border-b border-cosmic-gold/10 hover:bg-cosmic-gold/5 transition-colors`}>
                        <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40 whitespace-nowrap">
                          {new Date(entry.created_at).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40">
                          @{entry.moderator?.username}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`text-xs px-2 py-1 rounded ${
                            entry.action.includes("ban") ? "bg-cosmic-terracotta/20 text-cosmic-terracotta" :
                            entry.action.includes("remove") ? "bg-orange-500/20 text-orange-400" :
                            "bg-green-500/20 text-green-400"
                          }`}>
                            {entry.action.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40">
                          {entry.target_user_id ? `user:${entry.target_user_id.slice(0,8)}…` : ""}
                          {entry.target_post_id ? `post:${entry.target_post_id.slice(0,8)}…` : ""}
                        </td>
                        <td className="py-3 px-4 text-xs text-cosmic-text/50 max-w-xs truncate">
                          {entry.reason || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* ── PRESS ROOM ── */}
          {tab === "pressroom" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="cosmic-card p-6">
                <h3 className="font-orbitron text-sm tracking-wider text-cosmic-gold uppercase mb-4 border-b border-cosmic-gold/20 pb-2">
                  System Telegraph
                </h3>
                <div className="space-y-3">
                  {[
                    { time: "Now", msg: "Editorial console accessed and operational." },
                    { time: "Today", msg: `${stats?.users ?? "-"} total correspondents in the ledger.` },
                    { time: "Today", msg: `${stats?.posts ?? "-"} dispatches in the press archive.` },
                    { time: "Today", msg: `${stats?.pendingReports ?? "-"} reports awaiting review.` },
                  ].map(({ time, msg }, i) => (
                    <div key={i} className="flex gap-3 text-sm border-b border-cosmic-gold/10 pb-2">
                      <span className="font-mono text-xs text-cosmic-text/40 min-w-[45px]">{time}</span>
                      <span className="text-cosmic-terracotta">◆</span>
                      <span className="text-cosmic-text/60">{msg}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="cosmic-card p-6">
                <h3 className="font-orbitron text-sm tracking-wider text-cosmic-gold uppercase mb-4 border-b border-cosmic-gold/20 pb-2">
                  Moderation Directives
                </h3>
                <div className="space-y-3">
                  {[
                    "Review pending reports in the Reports tab daily.",
                    "Ban users who repeatedly violate community guidelines.",
                    "Remove posts containing spam, hate speech, or adult content.",
                    "All moderation actions are logged in the Mod Log for accountability.",
                    "Banned users see a suspension screen and cannot access the platform.",
                    "Removed posts show a tombstone to other users — not deleted from DB.",
                  ].map((item, i) => (
                    <div key={i} className="flex gap-2 text-sm border-b border-cosmic-gold/10 pb-2">
                      <span className="text-cosmic-gold">✦</span>
                      <span className="text-cosmic-text/60">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="mt-8 pt-4 border-t border-cosmic-gold/20 flex flex-wrap justify-between items-center gap-4">
            <span className="font-mono text-[10px] tracking-wider text-cosmic-text/30 uppercase">
              HOUSE OF RAVANA · Editorial Office · Moderation Active
            </span>
            <span className="font-orbitron text-xs italic text-cosmic-text/30">
              {stats?.users ?? "-"} correspondents · {stats?.pendingReports ?? "-"} pending reports
            </span>
          </div>
        </div>
      </div>
    </MotionWrapper>
  );
}