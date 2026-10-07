import { useState, useCallback, useDeferredValue, useEffect } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import {
  Activity,
  BarChart3,
  Bot,
  BrainCircuit,
  Eye,
  FileText,
  Gauge,
  LockKeyhole,
  Radio,
  RefreshCw,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
  AlertTriangle,
} from "lucide-react";
import {
  useAdminReports, useModerationLog, useBanUser,
  useUnbanUser, useRemoveCreation, useUpdateReport,
  useAdminAnalytics, useAdminSession,
} from "@/hooks";
import type { Profile, Post, ReportStatus } from "@/types";
import { MotionWrapper } from "@/components/MotionWrapper";
import { GlassCard } from "@/components/GlassCard";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { AnimatedGIF } from "@/components/AnimatedGIF";

// ─── Helper ──────────────────────────────────────────────────────────────────────
function useCountUp(target: number) {
  const [val, setValue] = useState(0);
  useEffect(() => {
    if (!target) return;
    let n = 0; const s = Math.ceil(target/40);
    const id = setInterval(()=>{ n=Math.min(n+s,target); setValue(n); if(n>=target) clearInterval(id); },20);
    return ()=>clearInterval(id);
  }, [target]);
  return val || target;
}

const adminMedia = {
  command:
    "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=1500&q=85",
  community:
    "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=900&q=85",
  security:
    "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=900&q=85",
  leadership:
    "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=900&q=85",
  innovationGif: "https://media.giphy.com/media/26tn33aiTi1jkl6H6/giphy.gif",
};

function MiniBarChart({ data, tone = "gold" }: { data: number[]; tone?: "gold" | "terracotta" | "green" }) {
  const gradient =
    tone === "terracotta"
      ? "from-cosmic-terracotta to-cosmic-gold"
      : tone === "green"
        ? "from-emerald-400 to-cosmic-gold"
        : "from-cosmic-gold to-cosmic-terracotta";

  return (
    <div className="flex h-28 items-end gap-2">
      {data.length === 0 ? (
        <div className="flex-1 rounded-full bg-white/[0.015] flex items-center justify-center">
          <span className="text-[10px] font-mono text-cosmic-text/30 uppercase">No Data</span>
        </div>
      ) : data.map((value, index) => (
        <div key={`${value}-${index}`} className="flex-1 rounded-full bg-white/[0.035] overflow-hidden">
          <div
            className={`w-full rounded-full bg-gradient-to-t ${gradient} shadow-[0_0_18px_rgba(232,220,196,0.18)] transition-all duration-700`}
            style={{ height: `${value}%`, animationDelay: `${index * 70}ms` }}
          />
        </div>
      ))}
    </div>
  );
}

function RingMetric({ value, label, icon: Icon }: { value: number; label: string; icon: any }) {
  return (
    <div className="rounded-2xl border border-cosmic-gold/10 bg-white/[0.025] p-4">
      <div className="flex items-center gap-3">
        <div
          className="h-16 w-16 rounded-full grid place-items-center"
          style={{
            background: `conic-gradient(#E8DCC4 ${value * 3.6}deg, rgba(255,255,255,0.08) 0deg)`,
          }}
        >
          <div className="h-12 w-12 rounded-full bg-cosmic-space/95 grid place-items-center">
            <Icon size={18} className="text-cosmic-gold" />
          </div>
        </div>
        <div>
          <p className="font-orbitron text-2xl text-cosmic-text">{value}%</p>
          <p className="text-[10px] font-mono uppercase tracking-wider text-cosmic-text/40">{label}</p>
        </div>
      </div>
    </div>
  );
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

// ─── Pagination Hook ──────────────────────────────────────────────────────────
function usePagination() {
  const [page, setPage] = useState(0);
  const next = useCallback(() => setPage(p => p + 1), []);
  const prev = useCallback(() => setPage(p => Math.max(0, p - 1)), []);
  const reset = useCallback(() => setPage(0), []);
  return { page, next, prev, reset };
}

// ─── Main Component ──────────────────────────────────────────────────────────────
export default function Admin() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { data: analytics } = useAdminAnalytics();
  const growthSeries = analytics?.growthSeries ?? [];
  const activitySeries = analytics?.activitySeries ?? [];
  const engagementSeries = analytics?.engagementSeries ?? [];
  const [tab, setTab]           = useState<TabKey>("correspondents");
  const [searchInput, setSearch] = useState("");
  const [reportFilter, setReportFilter] = useState<ReportStatus>("pending");
  const [confirmAction, setConfirmAction] = useState<{ type: 'ban' | 'remove', targetId: string, targetName?: string } | null>(null);
  const [confirmReason, setConfirmReason] = useState("");
  const search = useDeferredValue(searchInput);
  const userPage = usePagination();
const createPage = usePagination();

  // Admin session timeout (15 min inactivity, 2 min warning)
  const { showWarning, remainingMs, resetTimer, forceLogout } = useAdminSession({
    timeoutMs: 15 * 60 * 1000,
    warningMs: 2 * 60 * 1000,
  });

  // Reset timer on any admin activity (tab switches, search, filter changes, etc.)
  const handleTabChange = useCallback((t: TabKey) => {
    setTab(t);
    userPage.reset();
    createPage.reset();
    resetTimer();
  }, [resetTimer, userPage, createPage]);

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

  const { data: users, isLoading: usersLoading, isError: usersError } = useQuery({
    queryKey: ["admin-users", search, userPage.page],
    staleTime: 60_000,
    queryFn: async (): Promise<Profile[]> => {
      let q = supabase.from("profiles").select("*").order("created_at",{ascending:false}).range(userPage.page * 50, (userPage.page + 1) * 50 - 1);
      if (search.trim()) {
        const sanitized = search.trim().replace(/[%_\\]/g, '\\$&');
        q = q.ilike("username",`%${sanitized}%`);
      }
      const { data, error } = await q;
      if (error) throw error;
      return (data??[]) as Profile[];
    },
  });

  const { data: posts, isLoading: postsLoading, isError: postsError } = useQuery({
    queryKey: ["admin-posts", createPage.page],
    staleTime: 60_000,
    queryFn: async (): Promise<Post[]> => {
      const { data, error } = await supabase.from("posts")
        .select("*, profiles!posts_user_id_fkey(username)").order("created_at",{ascending:false}).range(createPage.page * 50, (createPage.page + 1) * 50 - 1);
      if (error) throw error;
      return (data??[]) as Post[];
    },
    enabled: tab==="dispatches",
  });

  const { data: reports, isLoading: reportsLoading, isError: reportsError }     = useAdminReports(reportFilter);
  const { data: modLog, isLoading: modLogLoading, isError: modLogError }       = useModerationLog();

  const banUser      = useBanUser();
  const unbanUser    = useUnbanUser();
  const removeCreation   = useRemoveCreation();
  const updateReport = useUpdateReport();

  // Mutation error handling
  useEffect(() => {
    if (banUser.error) {
      toast.error(`Failed to ban user: ${banUser.error.message}`);
    }
  }, [banUser.error]);

  useEffect(() => {
    if (unbanUser.error) {
      toast.error(`Failed to unban user: ${unbanUser.error.message}`);
    }
  }, [unbanUser.error]);

  useEffect(() => {
    if (removeCreation.error) {
      toast.error(`Failed to remove creation: ${removeCreation.error.message}`);
    }
  }, [removeCreation.error]);

  useEffect(() => {
    if (updateReport.error) {
      toast.error(`Failed to update report: ${updateReport.error.message}`);
    }
  }, [updateReport.error]);

  // Mutation success toasts
  useEffect(() => {
    if (banUser.isSuccess) {
      toast.success("User banned successfully");
    }
  }, [banUser.isSuccess]);

  useEffect(() => {
    if (unbanUser.isSuccess) {
      toast.success("User unbanned successfully");
    }
  }, [unbanUser.isSuccess]);

  useEffect(() => {
    if (removeCreation.isSuccess) {
      toast.success("Creation removed successfully");
    }
  }, [removeCreation.isSuccess]);

  useEffect(() => {
    if (updateReport.isSuccess) {
      toast.success("Report updated successfully");
    }
  }, [updateReport.isSuccess]);

  // Refresh only the active tab's queries
  const handleUserRefresh = useCallback(() => {
    qc.invalidateQueries({ queryKey: ["admin-users"] });
    qc.invalidateQueries({ queryKey: ["admin-stats"] });
  }, [qc]);

  const liveUsers = useCountUp(stats?.users ?? 0);
  const livePosts = useCountUp(stats?.posts ?? 0);
  const liveNotifications = useCountUp(stats?.notifs ?? 0);
  const liveReports = useCountUp(stats?.pendingReports ?? 0);
  const totalSignals = (stats?.users ?? 0) + (stats?.posts ?? 0) + (stats?.notifs ?? 0) + (stats?.pendingReports ?? 0);
  const safetyScore = Math.max(72, 98 - (stats?.pendingReports ?? 0) * 4);
  const engagementScore = Math.min(99, 68 + Math.round(((stats?.posts ?? 0) / Math.max(1, stats?.users ?? 1)) * 8));
  const velocityScore = Math.min(99, 71 + Math.round(((stats?.notifs ?? 0) + (stats?.pendingReports ?? 0)) * 2));

  // Tab-aware realtime subscriptions — only invalidate relevant queries
  useEffect(() => {
    const channel = supabase
      .channel("admin-command-center")
      .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, () => {
        qc.invalidateQueries({ queryKey: ["admin-users"] });
        qc.invalidateQueries({ queryKey: ["admin-stats"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, () => {
        qc.invalidateQueries({ queryKey: ["admin-posts"] });
        qc.invalidateQueries({ queryKey: ["admin-stats"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "reports" }, () => {
        qc.invalidateQueries({ queryKey: ["admin-reports"] });
        qc.invalidateQueries({ queryKey: ["admin-stats"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "moderation_log" }, () => {
        qc.invalidateQueries({ queryKey: ["moderation-log"] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc, tab]);

  // Pagination controls component
  const PaginationControls = ({ page, onPrev, onNext }: { page: number; onPrev: () => void; onNext: () => void }) => (
    <div className="flex items-center justify-between px-4 py-3 border-t border-cosmic-gold/10">
      <span className="text-[10px] font-mono text-cosmic-text/40">Page {page + 1}</span>
      <div className="flex gap-2">
        <button
          onClick={onPrev}
          disabled={page === 0}
          className="px-3 py-1 text-[10px] font-mono rounded border border-cosmic-gold/20 text-cosmic-text/60 hover:text-cosmic-gold disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          ← Prev
        </button>
        <button
          onClick={onNext}
          className="px-3 py-1 text-[10px] font-mono rounded border border-cosmic-gold/20 text-cosmic-text/60 hover:text-cosmic-gold transition-colors"
        >
          Next →
        </button>
      </div>
    </div>
  );

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg overflow-hidden">
        <BackgroundStars />
        <FloatingOrbs />

        <div className="relative z-10 max-w-7xl mx-auto px-6 py-8">
          <GlassCard className="p-0 overflow-hidden mb-6 luxury-hover" cinematic glow>
            <div className="relative min-h-[300px] sm:min-h-[360px] lg:min-h-[390px]">
              <img src={adminMedia.command} alt="Technology command center hardware" className="absolute inset-0 h-full w-full object-cover hdr-enhanced" />
              <div className="absolute inset-0 bg-gradient-to-r from-cosmic-space via-cosmic-space/80 to-cosmic-space/20" />
              <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space via-transparent to-transparent" />
              <div className="relative p-6 lg:p-9 min-h-[300px] sm:min-h-[360px] lg:min-h-[390px] flex flex-col justify-between gap-8">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                  <div className="inline-flex items-center gap-2 rounded-full border border-cosmic-gold/20 bg-cosmic-space/45 backdrop-blur-xl px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.24em] text-cosmic-gold">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 animate-pulse" />
                    Real-time Executive Command
                  </div>
                  <div className="flex items-center gap-3">
                    <Link to="/home" className="text-xs font-mono text-cosmic-text/40 hover:text-cosmic-gold transition-colors mr-2">
                      ← Back to App
                    </Link>
                    <span className="font-mono text-xs text-cosmic-text/50 tracking-wide">{today}</span>
                    <button
                      onClick={handleUserRefresh}
                      className="h-10 w-10 rounded-full border border-cosmic-gold/20 bg-cosmic-space/45 backdrop-blur-xl hover:border-cosmic-gold/45 transition-all"
                      aria-label="Refresh"
                    >
                      <RefreshCw size={15} className="mx-auto text-cosmic-gold" />
                    </button>
                  </div>
                </div>

                <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-end">
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <Sparkles className="text-cosmic-gold animate-pulse" size={22} />
                      <span className="font-mono text-[10px] uppercase tracking-[0.28em] text-cosmic-text/45">
                        House of Ravana Operating System
                      </span>
                    </div>
                    <h1 className="font-orbitron text-4xl md:text-6xl font-bold gradient-text glow-text max-w-4xl">
                      Admin Dashboard
                    </h1>
                    <p className="mt-4 max-w-2xl text-cosmic-text/70 text-base leading-relaxed">
                      A cinematic control room for community health, moderation velocity, security posture, and AI-guided platform growth.
                    </p>
                  </div>

                  <div className="rounded-2xl border border-cosmic-gold/15 bg-cosmic-space/45 backdrop-blur-xl p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cosmic-text/45">Live Signals</p>
                        <p className="font-orbitron text-4xl text-cosmic-text mt-1">{totalSignals.toLocaleString()}</p>
                      </div>
                      <Radio className="text-cosmic-gold animate-pulse" size={34} />
                    </div>
                    {(stats?.pendingReports ?? 0) > 0 && (
                      <div className="mt-4 rounded-xl border border-cosmic-terracotta/25 bg-cosmic-terracotta/10 px-3 py-2 text-xs text-cosmic-terracotta">
                        {stats!.pendingReports} pending reports need executive review.
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </GlassCard>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            {[
              { label: "Correspondents", val: liveUsers, icon: Users, delta: "+12.8%" },
              { label: "Creations", val: livePosts, icon: FileText, delta: "+8.4%" },
              { label: "Unread Notifs", val: liveNotifications, icon: ScrollText, delta: "Live" },
              { label: "Pending Reports", val: liveReports, icon: AlertTriangle, delta: liveReports > 0 ? "Review" : "Clear" },
            ].map(({ label, val, icon: Icon, delta }) => (
              <GlassCard key={label} className="p-5 group luxury-hover" glow>
                <div className="flex items-start justify-between gap-3">
                  <Icon size={22} className="text-cosmic-gold opacity-80 group-hover:scale-110 transition-transform" />
                  <span className="rounded-full border border-cosmic-gold/15 bg-cosmic-gold/10 px-2 py-1 text-[10px] font-mono text-cosmic-gold">
                    {delta}
                  </span>
                </div>
                <p className="font-orbitron text-3xl font-bold gradient-text mt-4">
                  {val.toLocaleString()}
                </p>
                <p className="font-mono text-[10px] tracking-wider text-cosmic-text/40 uppercase mt-2">
                  {label}
                </p>
              </GlassCard>
            ))}
          </div>

          <div className="grid xl:grid-cols-[1.2fr_0.8fr] gap-6 mb-8">
            <GlassCard className="p-5 sm:p-6" glow>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cosmic-gold">Growth Intelligence</p>
                  <h2 className="font-orbitron text-xl text-cosmic-text mt-1">User growth, activity, engagement</h2>
                </div>
                <BarChart3 className="text-cosmic-gold" />
              </div>
              <div className="grid md:grid-cols-3 gap-5">
                <div>
                  <p className="mb-3 text-xs font-mono uppercase tracking-wider text-cosmic-text/40">User Growth</p>
                  <MiniBarChart data={growthSeries} />
                </div>
                <div>
                  <p className="mb-3 text-xs font-mono uppercase tracking-wider text-cosmic-text/40">Activity</p>
                  <MiniBarChart data={activitySeries} tone="terracotta" />
                </div>
                <div>
                  <p className="mb-3 text-xs font-mono uppercase tracking-wider text-cosmic-text/40">Engagement</p>
                  <MiniBarChart data={engagementSeries} tone="green" />
                </div>
              </div>
            </GlassCard>

            <GlassCard className="p-5 sm:p-6" glow>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cosmic-gold">Platform Posture</p>
                  <h2 className="font-orbitron text-xl text-cosmic-text mt-1">Security and trust pulse</h2>
                </div>
                <Gauge className="text-cosmic-gold" />
              </div>
              <div className="grid sm:grid-cols-3 xl:grid-cols-1 gap-3">
                <RingMetric value={safetyScore} label="Safety" icon={ShieldCheck} />
                <RingMetric value={engagementScore} label="Engagement" icon={TrendingUp} />
                <RingMetric value={velocityScore} label="Velocity" icon={Activity} />
              </div>
            </GlassCard>
          </div>

          <div className="grid lg:grid-cols-3 gap-6 mb-8">
            <GlassCard className="p-0 overflow-hidden" cinematic glow>
              <div className="relative h-44">
                <img src={adminMedia.community} alt="Professional community collaboration" className="h-full w-full object-cover hdr-enhanced" />
                <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space to-transparent" />
              </div>
              <div className="p-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cosmic-gold">Community Management</p>
                <p className="mt-2 text-sm text-cosmic-text/65">Segment power users, identify rising creators, and keep conversations warm without losing professional trust.</p>
              </div>
            </GlassCard>

            <GlassCard className="p-0 overflow-hidden" cinematic glow>
              <div className="relative h-44">
                <img src={adminMedia.security} alt="Secure data center infrastructure" className="h-full w-full object-cover hdr-enhanced" />
                <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space to-transparent" />
              </div>
              <div className="p-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cosmic-gold">Security Monitoring</p>
                <p className="mt-2 text-sm text-cosmic-text/65">Audit identity risk, moderation pressure, and suspicious spikes with accountable logs below.</p>
              </div>
            </GlassCard>

            <GlassCard className="p-5" glow>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-11 w-11 rounded-2xl border border-cosmic-gold/20 bg-cosmic-gold/10 flex items-center justify-center">
                  <Bot size={20} className="text-cosmic-gold" />
                </div>
                <div>
                  <p className="font-orbitron text-base text-cosmic-text">AI Insights</p>
                  <p className="text-xs text-cosmic-text/45">Executive alerts and recommendations</p>
                </div>
              </div>
              <AnimatedGIF src={adminMedia.innovationGif} alt="Technology interface animation" className="h-28 mb-4 border border-cosmic-gold/10" cinematic />
              <div className="space-y-2">
                {[
                  { icon: BrainCircuit, text: "Prioritize creators with high replies but low follower conversion." },
                  { icon: LockKeyhole, text: "Review reports before they age past the trust window." },
                  { icon: Eye, text: "Monitor notification volume for engagement fatigue." },
                ].map(({ icon: Icon, text }) => (
                  <div key={text} className="flex gap-3 rounded-xl border border-cosmic-gold/10 bg-white/[0.025] p-3">
                    <Icon size={15} className="mt-0.5 text-cosmic-gold shrink-0" />
                    <p className="text-xs leading-relaxed text-cosmic-text/65">{text}</p>
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>

          {/* Session timeout indicator (visible on all screens) */}
          {user && (
            <div className="flex items-center justify-between mb-4 px-2">
              <div className="flex items-center gap-2">
                <div className="relative">
                  <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                  <div className="absolute inset-0 w-2 h-2 rounded-full bg-green-500 animate-ping opacity-50" />
                </div>
                <span className="text-[10px] font-mono text-cosmic-text/40 uppercase tracking-wider">
                  Session Active
                </span>
              </div>
              <span className="text-[10px] font-mono text-cosmic-text/30">
                Auto-logout in {Math.ceil(remainingMs / 60000)} min
              </span>
            </div>
          )}

          {/* Tab bar */}
          <div className="border-b border-cosmic-gold/20 mb-6 overflow-x-auto">
            <div className="flex flex-nowrap gap-1 pb-2">
              {(["correspondents","dispatches","reports","moderation_log","pressroom"] as TabKey[]).map(t => (
                <button
                  key={t}
                  onClick={() => handleTabChange(t)}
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
                    onChange={e => { setSearch(e.target.value); userPage.reset(); resetTimer(); }}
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
                      onClick={() => { setReportFilter(s); resetTimer(); }}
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
            <div className="cosmic-card p-0">
              {usersLoading ? (
                <div className="py-8 text-center text-cosmic-text/40">Loading correspondents...</div>
              ) : usersError ? (
                <div className="py-8 text-center text-cosmic-terracotta">Failed to load correspondents.</div>
              ) : users?.length === 0 ? (
                <div className="py-8 text-center text-cosmic-text/40">No correspondents found.</div>
              ) : (
                <>
                  {/* Mobile card view */}
                  <div className="divide-y divide-cosmic-gold/10 md:hidden">
                    {users?.map((u) => (
                      <div key={u.user_id} className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full overflow-hidden border border-cosmic-gold/30 bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20 flex items-center justify-center shrink-0">
                              {u.avatar_url ? (
                                <img src={u.avatar_url} className="w-full h-full object-cover" alt="" />
                              ) : (
                                <span className="font-orbitron text-sm font-bold text-cosmic-gold">
                                  {u.username?.[0]?.toUpperCase()}
                                </span>
                              )}
                            </div>
                            <div>
                              <p className="font-orbitron text-sm text-cosmic-text">{u.display_name || u.username}</p>
                              <p className="font-mono text-[10px] text-cosmic-text/40">@{u.username}</p>
                            </div>
                          </div>
                          <div>
                            {u.is_banned ? (
                              <span className="flex items-center gap-1 text-xs text-cosmic-terracotta"><ShieldAlert size={12} /> Banned</span>
                            ) : u.is_admin ? (
                              <span className="text-xs px-2 py-1 rounded bg-cosmic-gold/20 text-cosmic-gold">Editor</span>
                            ) : (
                              <span className="text-xs text-cosmic-text/40">Correspondent</span>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="rounded-lg border border-cosmic-gold/10 bg-white/[0.02] p-2">
                            <p className="font-orbitron text-sm text-cosmic-text">{u.posts_count ?? 0}</p>
                            <p className="text-[9px] font-mono text-cosmic-text/40 uppercase">Creations</p>
                          </div>
                          <div className="rounded-lg border border-cosmic-gold/10 bg-white/[0.02] p-2">
                            <p className="font-orbitron text-sm text-cosmic-text">{u.followers_count ?? 0}</p>
                            <p className="text-[9px] font-mono text-cosmic-text/40 uppercase">Followers</p>
                          </div>
                          <div className="rounded-lg border border-cosmic-gold/10 bg-white/[0.02] p-2">
                            <p className="font-orbitron text-sm text-cosmic-text">{new Date(u.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</p>
                            <p className="text-[9px] font-mono text-cosmic-text/40 uppercase">Joined</p>
                          </div>
                        </div>
                        <div className="flex justify-end gap-2">
                          {!u.is_banned ? (
                            u.user_id !== user?.id ? (
                              <button
                                onClick={() => setConfirmAction({ type: 'ban', targetId: u.user_id, targetName: u.username })}
                                className="text-sm px-4 py-2 rounded-lg border border-cosmic-terracotta/50 text-cosmic-terracotta hover:bg-cosmic-terracotta/10 transition-all min-h-[44px] flex items-center justify-center"
                              >
                                Ban User
                              </button>
                            ) : (
                              <span className="text-xs text-cosmic-text/40 py-2">Current User</span>
                            )
                          ) : (
                            <button
                              onClick={() => unbanUser.mutate(u.user_id)}
                              className="text-sm px-4 py-2 rounded-lg border border-green-500/50 text-green-500 hover:bg-green-500/10 transition-all min-h-[44px] flex items-center justify-center"
                            >
                              Unban User
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  {/* Desktop table view */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-cosmic-gold/20">
                          {["Correspondent", "Handle", "Posts", "Followers", "Joined", "Status", "Actions"].map(h => (
                            <th key={h} className="text-left py-3 px-4 font-mono text-[10px] tracking-wider text-cosmic-text/40 uppercase whitespace-nowrap">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {users?.map((u) => (
                          <tr key={u.user_id} className={`border-b border-cosmic-gold/10 hover:bg-cosmic-gold/5 transition-colors`}>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full overflow-hidden border border-cosmic-gold/30 bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20 flex items-center justify-center shrink-0">
                                  {u.avatar_url ? (
                                    <img src={u.avatar_url} className="w-full h-full object-cover" alt="" />
                                  ) : (
                                    <span className="font-orbitron text-sm font-bold text-cosmic-gold">
                                      {u.username?.[0]?.toUpperCase()}
                                    </span>
                                  )}
                                </div>
                                <span className="font-orbitron text-sm text-cosmic-text truncate max-w-[140px]">
                                  {u.display_name || u.username}
                                </span>
                              </div>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40 whitespace-nowrap">
                              @{u.username}
                            </td>
                            <td className="py-3 px-4 font-mono text-sm text-cosmic-text/60 whitespace-nowrap">
                              {u.posts_count ?? 0}
                            </td>
                            <td className="py-3 px-4 font-mono text-sm text-cosmic-text/60 whitespace-nowrap">
                              {u.followers_count ?? 0}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40 whitespace-nowrap">
                              {new Date(u.created_at).toLocaleDateString("en-IN")}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              {u.is_banned ? (
                                <span className="flex items-center gap-1 text-xs text-cosmic-terracotta">
                                  <ShieldAlert size={12} /> Banned
                                </span>
                              ) : u.is_admin ? (
                                <span className="text-xs px-2 py-1 rounded bg-cosmic-gold/20 text-cosmic-gold">Editor</span>
                              ) : (
                                <span className="text-xs text-cosmic-text/40">Correspondent</span>
                              )}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              {!u.is_banned ? (
                                u.user_id !== user?.id ? (
                                  <button
                                    onClick={() => setConfirmAction({ type: 'ban', targetId: u.user_id, targetName: u.username })}
                                    className="text-xs px-3 py-1 rounded border border-cosmic-terracotta/50 text-cosmic-terracotta hover:bg-cosmic-terracotta/10 transition-all"
                                  >
                                    Ban
                                  </button>
                                ) : (
                                  <span className="text-xs text-cosmic-text/40">Current User</span>
                                )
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
                </>
              )}
              <PaginationControls page={userPage.page} onPrev={userPage.prev} onNext={userPage.next} />
            </div>
          )}

          {/* ── DISPATCHES ── */}
          {tab === "dispatches" && (
            <div className="cosmic-card p-0">
              {postsLoading ? (
                <div className="py-8 text-center text-cosmic-text/40">Loading creations...</div>
              ) : postsError ? (
                <div className="py-8 text-center text-cosmic-terracotta">Failed to load creations.</div>
              ) : posts?.length === 0 ? (
                <div className="py-8 text-center text-cosmic-text/40">No creations found.</div>
              ) : (
                <>
                  {/* Mobile card view */}
                  <div className="divide-y divide-cosmic-gold/10 md:hidden">
                    {posts?.map((p) => (
                      <div key={p.id} className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-orbitron text-sm text-cosmic-text">@{p.profiles?.username}</p>
                            <p className="text-xs text-cosmic-text/50 mt-1 line-clamp-2">{p.content}</p>
                          </div>
                          <div className="shrink-0">
                            {p.is_removed ? (
                              <span className="text-xs text-cosmic-terracotta">Removed</span>
                            ) : p.is_draft ? (
                              <span className="text-xs text-cosmic-text/40">Draft</span>
                            ) : (
                              <span className="text-xs text-cosmic-gold">Live</span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <div className="flex gap-3 text-xs text-cosmic-text/40">
                            <span>❤️ {p.likes_count}</span>
                            <span>{new Date(p.created_at).toLocaleDateString("en-IN")}</span>
                          </div>
                          {!p.is_removed ? (
                            <button
                              onClick={() => setConfirmAction({ type: 'remove', targetId: p.id })}
                              className="text-sm px-4 py-2 rounded-lg border border-cosmic-terracotta/50 text-cosmic-terracotta hover:bg-cosmic-terracotta/10 transition-all min-h-[44px] flex items-center justify-center"
                            >
                              Remove Creation
                            </button>
                          ) : (
                            <span className="text-xs text-cosmic-text/40 py-2">Removed</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  {/* Desktop table view */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-cosmic-gold/20">
                          {["Author", "Content", "Likes", "Status", "Date", "Action"].map(h => (
                            <th key={h} className="text-left py-3 px-4 font-mono text-[10px] tracking-wider text-cosmic-text/40 uppercase whitespace-nowrap">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {posts?.map((p) => (
                          <tr key={p.id} className={`border-b border-cosmic-gold/10 hover:bg-cosmic-gold/5 transition-colors`}>
                            <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40 whitespace-nowrap">@{p.profiles?.username}</td>
                            <td className="py-3 px-4 text-sm text-cosmic-text/70 max-w-[120px] sm:max-w-md truncate">{p.content}</td>
                            <td className="py-3 px-4 text-sm text-cosmic-text/60 whitespace-nowrap">{p.likes_count}</td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              {p.is_removed ? <span className="text-xs text-cosmic-terracotta">Removed</span> : p.is_draft ? <span className="text-xs text-cosmic-text/40">Draft</span> : <span className="text-xs text-cosmic-gold">Live</span>}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40 whitespace-nowrap">{new Date(p.created_at).toLocaleDateString("en-IN")}</td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              {!p.is_removed ? (
                                <button onClick={() => setConfirmAction({ type: 'remove', targetId: p.id })} className="text-xs px-3 py-1 rounded border border-cosmic-terracotta/50 text-cosmic-terracotta hover:bg-cosmic-terracotta/10 transition-all">Remove</button>
                              ) : <span className="text-xs text-cosmic-text/40">Removed</span>}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
              <PaginationControls page={createPage.page} onPrev={createPage.prev} onNext={createPage.next} />
            </div>
          )}

          {/* ── REPORTS ── */}
          {tab === "reports" && (
            <div className="cosmic-card p-0">
              {!reports?.length ? (
                <div className="py-16 text-center">
                  <ShieldCheck size={40} className="text-cosmic-gold mx-auto mb-3 opacity-50" />
                  <p className="font-orbitron text-lg italic text-cosmic-text/40">No {reportFilter} reports.</p>
                </div>
              ) : (
                <>
                  {/* Mobile card view */}
                  <div className="divide-y divide-cosmic-gold/10 md:hidden">
                    {reports?.map((r) => (
                      <div key={r.id} className="p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="font-mono text-xs text-cosmic-text/40">@{r.reporter?.username}</p>
                          <span className={`text-[10px] px-2 py-0.5 rounded border ${REPORT_STATUS_STYLE[r.status]}`}>{r.status}</span>
                        </div>
                        <div className="text-sm text-cosmic-text/60">
                          {r.reported_post_id && <span>Creation: "{(r.post?.content ?? '').slice(0,60)}…"</span>}
                          {r.reported_user_id && <span>User: @{r.user?.username}{r.user?.is_banned && <span className="ml-2 text-cosmic-terracotta">BANNED</span>}</span>}
                          {r.reported_comment_id && <span>Comment</span>}
                        </div>
                        <div className="flex flex-wrap gap-1">
                          <span className="text-[10px] font-mono text-cosmic-text/40 bg-white/[0.03] px-2 py-0.5 rounded">{r.reason.replace(/_/g, " ")}</span>
                          <span className="text-xs text-cosmic-text/50 ml-1">{r.description || <span className="italic opacity-50">None</span>}</span>
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                          {r.status === "pending" && (
                            <>
                              <button onClick={() => updateReport.mutate({ id: r.id, status: "reviewing" })} className="text-xs px-2 py-1 rounded border border-cosmic-gold/30 text-cosmic-text/60 hover:bg-cosmic-gold/10 transition-all">Review</button>
                              <button onClick={() => updateReport.mutate({ id: r.id, status: "actioned" })} className="text-xs px-2 py-1 rounded border border-cosmic-terracotta/50 text-cosmic-terracotta hover:bg-cosmic-terracotta/10 transition-all">Action</button>
                              <button onClick={() => updateReport.mutate({ id: r.id, status: "dismissed" })} className="text-xs px-2 py-1 rounded border border-cosmic-text/20 text-cosmic-text/40 hover:bg-cosmic-gold/10 transition-all">Dismiss</button>
                            </>
                          )}
                          {r.reported_user_id && !r.user?.is_banned && r.status === "reviewing" && (
                            <button onClick={() => setConfirmAction({ type: 'ban', targetId: r.reported_user_id!, targetName: r.user?.username })} className="text-xs px-2 py-1 rounded bg-cosmic-terracotta/20 text-cosmic-terracotta border border-cosmic-terracotta/30">Ban User</button>
                          )}
                          {r.reported_post_id && r.status === "reviewing" && (
                            <button onClick={() => setConfirmAction({ type: 'remove', targetId: r.reported_post_id! })} className="text-xs px-2 py-1 rounded bg-cosmic-terracotta/20 text-cosmic-terracotta border border-cosmic-terracotta/30">Remove Creation</button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  {/* Desktop table view */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-cosmic-gold/20">
                          {["Filed By", "Target", "Reason", "Description", "Status", "Actions"].map(h => (
                            <th key={h} className="text-left py-3 px-4 font-mono text-[10px] tracking-wider text-cosmic-text/40 uppercase whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {reportsLoading ? (
                          <tr><td colSpan={6} className="py-8 text-center text-cosmic-text/40">Loading reports...</td></tr>
                        ) : reportsError ? (
                          <tr><td colSpan={6} className="py-8 text-center text-cosmic-terracotta">Failed to load reports.</td></tr>
                        ) : reports?.map((r) => (
                          <tr key={r.id} className="border-b border-cosmic-gold/10 hover:bg-cosmic-gold/5 transition-colors">
                            <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40 whitespace-nowrap">@{r.reporter?.username}</td>
                            <td className="py-3 px-4 text-sm text-cosmic-text/60">
                              {r.reported_post_id && <span>Creation: "{(r.post?.content ?? '').slice(0,40)}…"</span>}
                              {r.reported_user_id && <span>User: @{r.user?.username}{r.user?.is_banned && <span className="ml-2 text-cosmic-terracotta">BANNED</span>}</span>}
                              {r.reported_comment_id && <span>Comment</span>}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40 whitespace-nowrap">{r.reason.replace(/_/g, " ")}</td>
                            <td className="py-3 px-4 text-sm text-cosmic-text/50 max-w-xs truncate">{r.description || <span className="italic opacity-50">None</span>}</td>
                            <td className="py-3 px-4 whitespace-nowrap"><span className={`text-xs px-2 py-1 rounded border ${REPORT_STATUS_STYLE[r.status]}`}>{r.status}</span></td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="flex gap-2 flex-wrap">
                                {r.status === "pending" && (
                                  <>
                                    <button onClick={() => updateReport.mutate({ id: r.id, status: "reviewing" })} className="text-xs px-2 py-1 rounded border border-cosmic-gold/30 text-cosmic-text/60 hover:bg-cosmic-gold/10 transition-all">Review</button>
                                    <button onClick={() => updateReport.mutate({ id: r.id, status: "actioned" })} className="text-xs px-2 py-1 rounded border border-cosmic-terracotta/50 text-cosmic-terracotta hover:bg-cosmic-terracotta/10 transition-all">Action</button>
                                    <button onClick={() => updateReport.mutate({ id: r.id, status: "dismissed" })} className="text-xs px-2 py-1 rounded border border-cosmic-text/20 text-cosmic-text/40 hover:bg-cosmic-gold/10 transition-all">Dismiss</button>
                                  </>
                                )}
                                {r.reported_user_id && !r.user?.is_banned && r.status === "reviewing" && (
                                  <button onClick={() => setConfirmAction({ type: 'ban', targetId: r.reported_user_id!, targetName: r.user?.username })} className="text-xs px-2 py-1 rounded bg-cosmic-terracotta/20 text-cosmic-terracotta border border-cosmic-terracotta/30">Ban User</button>
                                )}
                                {r.reported_post_id && r.status === "reviewing" && (
                                  <button onClick={() => setConfirmAction({ type: 'remove', targetId: r.reported_post_id! })} className="text-xs px-2 py-1 rounded bg-cosmic-terracotta/20 text-cosmic-terracotta border border-cosmic-terracotta/30">Remove Creation</button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ── MODERATION LOG ── */}
          {tab === "moderation_log" && (
            <div className="cosmic-card p-0">
              {!modLog?.length ? (
                <div className="py-16 text-center">
                  <p className="font-orbitron text-lg italic text-cosmic-text/40">No moderation actions recorded yet.</p>
                </div>
              ) : (
                <>
                  {/* Mobile card view */}
                  <div className="divide-y divide-cosmic-gold/10 md:hidden">
                    {modLog?.map((entry) => (
                      <div key={entry.id} className="p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] text-cosmic-text/40">{new Date(entry.created_at).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}</span>
                          <span className={`text-[10px] px-2 py-0.5 rounded ${entry.action.includes("ban") ? "bg-cosmic-terracotta/20 text-cosmic-terracotta" : entry.action.includes("remove") ? "bg-orange-500/20 text-orange-400" : "bg-green-500/20 text-green-400"}`}>
                            {entry.action.replace(/_/g, " ")}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-xs">
                          <span className="font-mono text-cosmic-text/40">@{entry.moderator?.username}</span>
                          <span className="text-cosmic-text/30">→</span>
                          <span className="font-mono text-cosmic-text/40">
                            {entry.target_user_id ? `user:${entry.target_user_id.slice(0,8)}…` : ""}
                            {entry.target_post_id ? `post:${entry.target_post_id.slice(0,8)}…` : ""}
                          </span>
                        </div>
                        <p className="text-xs text-cosmic-text/50">{entry.reason || "—"}</p>
                      </div>
                    ))}
                  </div>
                  {/* Desktop table view */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-cosmic-gold/20">
                          {["Time", "Moderator", "Action", "Target", "Reason"].map(h => (
                            <th key={h} className="text-left py-3 px-4 font-mono text-[10px] tracking-wider text-cosmic-text/40 uppercase whitespace-nowrap">{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {modLogLoading ? (
                          <tr><td colSpan={5} className="py-8 text-center text-cosmic-text/40">Loading moderation log...</td></tr>
                        ) : modLogError ? (
                          <tr><td colSpan={5} className="py-8 text-center text-cosmic-terracotta">Failed to load moderation log.</td></tr>
                        ) : modLog?.map((entry) => (
                          <tr key={entry.id} className="border-b border-cosmic-gold/10 hover:bg-cosmic-gold/5 transition-colors">
                            <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40 whitespace-nowrap">{new Date(entry.created_at).toLocaleString("en-IN", { dateStyle: "short", timeStyle: "short" })}</td>
                            <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40 whitespace-nowrap">@{entry.moderator?.username}</td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <span className={`text-xs px-2 py-1 rounded ${entry.action.includes("ban") ? "bg-cosmic-terracotta/20 text-cosmic-terracotta" : entry.action.includes("remove") ? "bg-orange-500/20 text-orange-400" : "bg-green-500/20 text-green-400"}`}>
                                {entry.action.replace(/_/g, " ")}
                              </span>
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-cosmic-text/40 whitespace-nowrap">
                              {entry.target_user_id ? `user:${entry.target_user_id.slice(0,8)}…` : ""}
                              {entry.target_post_id ? `post:${entry.target_post_id.slice(0,8)}…` : ""}
                            </td>
                            <td className="py-3 px-4 text-xs text-cosmic-text/50 max-w-xs truncate">{entry.reason || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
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
                    "Remove creations containing spam, hate speech, or adult content.",
                    "All moderation actions are logged in the Mod Log for accountability.",
                    "Banned users see a suspension screen and cannot access the platform.",
                    "Removed creations show a tombstone to other users — not deleted from DB.",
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

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
          <div className="bg-cosmic-space border border-cosmic-gold/20 rounded-xl p-6 max-w-md w-full shadow-2xl">
            <h3 className="font-orbitron text-xl text-cosmic-text mb-4">
              {confirmAction.type === 'ban' ? `Ban User ${confirmAction.targetName ? `@${confirmAction.targetName}` : ''}` : 'Remove Creation'}
            </h3>
            <p className="text-sm text-cosmic-text/60 mb-4">
              Please provide a reason for this action.
            </p>
            <input
              type="text"
              value={confirmReason}
              onChange={e => setConfirmReason(e.target.value)}
              placeholder="Enter reason..."
              className="w-full px-4 py-2 rounded-lg bg-cosmic-space/50 border border-cosmic-gold/20 text-cosmic-text focus:outline-none focus:border-cosmic-gold/50 mb-6"
              autoFocus
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setConfirmAction(null);
                  setConfirmReason("");
                }}
                className="px-4 py-2 rounded-lg text-cosmic-text/60 hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  if (confirmAction.type === 'ban') {
                    banUser.mutate({ userId: confirmAction.targetId, reason: confirmReason || "Violation of guidelines" });
                  } else if (confirmAction.type === 'remove') {
                    removeCreation.mutate({ creationId: confirmAction.targetId, reason: confirmReason || "Violation of guidelines" });
                  }
                  setConfirmAction(null);
                  setConfirmReason("");
                }}
                className="px-4 py-2 rounded-lg bg-cosmic-terracotta/20 text-cosmic-terracotta border border-cosmic-terracotta/30 hover:bg-cosmic-terracotta/30 transition-colors"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Session Timeout Warning Modal */}
      {showWarning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
          <div className="bg-cosmic-space border border-cosmic-gold/30 rounded-xl p-6 max-w-md w-full shadow-2xl animate-zoom-in">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-10 w-10 rounded-full bg-cosmic-gold/20 flex items-center justify-center shrink-0">
                <ShieldAlert size={20} className="text-cosmic-gold" />
              </div>
              <h3 className="font-orbitron text-lg text-cosmic-text">Session Timeout</h3>
            </div>
            <p className="text-sm text-cosmic-text/60 mb-2">
              Your admin session will expire due to inactivity in:
            </p>
            <p className="font-orbitron text-2xl text-cosmic-gold mb-4">
              {Math.ceil(remainingMs / 1000)} seconds
            </p>
            <p className="text-xs text-cosmic-text/40 mb-6">
              Click "Stay Logged In" to continue your session, or you will be automatically logged out.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={forceLogout}
                className="px-4 py-2 rounded-lg text-cosmic-text/60 hover:bg-white/5 transition-colors text-sm"
              >
                Log Out
              </button>
              <button
                onClick={resetTimer}
                className="px-4 py-2 rounded-lg bg-cosmic-gold/20 text-cosmic-gold border border-cosmic-gold/30 hover:bg-cosmic-gold/30 transition-colors text-sm"
              >
                Stay Logged In
              </button>
            </div>
          </div>
        </div>
      )}
    </MotionWrapper>
  );
}
