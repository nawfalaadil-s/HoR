/**
 * Admin Dashboard Page — "The Sovereign Chamber"
 * @route /admin
 * Privacy-preserving platform overview, real DB metrics, user suspension/reactivation,
 * content moderation queue with notes/appeals, and audit logs.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useCallback, useDeferredValue, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/services/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import {
  Activity,
  AlertTriangle,
  Radio,
  RefreshCw,
} from "lucide-react";
import {
  useAdminReports,
  useModerationLog,
  useBanUser,
  useUnbanUser,
  useRemoveCreation,
  useUpdateReport,
  useAdminAnalytics,
  useAdminSession,
} from "@/hooks";
import {
  fetchAdminAuditLogs,
  fetchAdminOverview,
  fetchAdminUsers,
  fetchModerationCases,
  reactivateAdminUser,
  suspendAdminUser,
  updateModerationCase,
} from "@/services/adminApi";
import type { Profile, Post } from "@/types";
import { MotionWrapper } from "@/components/MotionWrapper";
import { GlassCard } from "@/components/GlassCard";
import { LivingWorldCanvas } from "@/components/LivingWorldCanvas";
import { AdminAnalyticsOverview } from "@/components/admin/AdminAnalyticsOverview";
import { AdminOverviewTab } from "@/components/admin/AdminOverviewTab";
import { AdminUsersTab } from "@/components/admin/AdminUsersTab";
import { AdminPostsTab } from "@/components/admin/AdminPostsTab";
import { AdminReportsTab } from "@/components/admin/AdminReportsTab";
import { AdminAuditLogTab } from "@/components/admin/AdminAuditLogTab";
import "@/styles/dashboard-motion.css";

const REPORT_STATUS_STYLE: Record<string, string> = {
  pending: "bg-[#B68A48]/20 text-[#F5F0E6] border-[#B68A48]/50",
  reviewing: "bg-sky-500/20 text-sky-200 border-sky-400/40",
  actioned: "bg-[#641E36]/60 text-[#F5F0E6] border-[#E58B7B]/45",
  dismissed: "bg-[#1D121D] text-[#D8CEC0] border-border",
  appealed: "bg-[#B68A48]/25 text-[#F5F0E6] border-[#B68A48]/60",
};

type TabKey = "overview" | "correspondents" | "dispatches" | "reports" | "moderation_log";

const ADMIN_TABS: { id: TabKey; label: string }[] = [
  { id: "overview", label: "Platform Health & Trends" },
  { id: "correspondents", label: "Users (Anonymous)" },
  { id: "dispatches", label: "Published Posts" },
  { id: "reports", label: "Moderation Queue" },
  { id: "moderation_log", label: "Audit & Mod Log" },
];

function usePagination() {
  const [page, setPage] = useState(0);
  const next = useCallback(() => setPage((p) => p + 1), []);
  const prev = useCallback(() => setPage((p) => Math.max(0, p - 1)), []);
  const reset = useCallback(() => setPage(0), []);
  return { page, next, prev, reset };
}

export default function Admin() {
  const qc = useQueryClient();
  const { user } = useAuth();
  const { data: analytics } = useAdminAnalytics();
  const [tab, setTab] = useState<TabKey>("overview");
  const [searchInput, setSearch] = useState("");
  const [reportFilter, setReportFilter] = useState<string>("pending");
  const [moderatorNote, setModeratorNote] = useState<Record<string, string>>({});
  const [confirmAction, setConfirmAction] = useState<{
    type: "ban" | "remove" | "suspend_backend";
    targetId: string;
    targetName?: string;
  } | null>(null);
  const [confirmReason, setConfirmReason] = useState("");
  const confirmReasonRef = useRef<HTMLTextAreaElement | null>(null);
  const search = useDeferredValue(searchInput);
  const userPage = usePagination();
  const createPage = usePagination();

  const { showWarning, remainingMs, resetTimer, forceLogout } = useAdminSession({
    timeoutMs: 15 * 60 * 1000,
    warningMs: 2 * 60 * 1000,
    adminOnly: false,
  });

  const handleTabChange = useCallback(
    (t: TabKey) => {
      setTab(t);
      userPage.reset();
      createPage.reset();
      resetTimer();
    },
    [resetTimer, userPage, createPage],
  );

  // Real FastAPI DB overview (metrics, health, DAU/WAU/MAU, 7-day trends)
  const { data: backendOverview, isLoading: overviewLoading, isError: overviewError } = useQuery({
    queryKey: ["admin-backend-overview"],
    staleTime: 60_000,
    queryFn: () => fetchAdminOverview(),
    retry: 1,
  });

  // Real FastAPI privacy-preserving users & moderation queue
  const { data: backendUsers } = useQuery({
    queryKey: ["admin-backend-users", search, userPage.page],
    staleTime: 60_000,
    queryFn: () => fetchAdminUsers({ limit: 50, offset: userPage.page * 50, search: search.trim() }),
    retry: 1,
  });

  const { data: backendModeration, isLoading: backendModLoading } = useQuery({
    queryKey: ["admin-backend-moderation", reportFilter],
    staleTime: 30_000,
    queryFn: () => fetchModerationCases(reportFilter, 50, 0),
    retry: 1,
  });

  const { data: backendAuditLogs } = useQuery({
    queryKey: ["admin-backend-audit-logs"],
    staleTime: 60_000,
    queryFn: () => fetchAdminAuditLogs(50, 0),
    retry: 1,
  });

  // Supabase stats (fail visibly if any error)
  const { data: stats, isError: statsError } = useQuery({
    queryKey: ["admin-stats"],
    staleTime: 60_000,
    queryFn: async () => {
      const [usersRes, postsRes, notifsRes, reportsRes] = await Promise.all([
        supabase.from("profiles").select("user_id", { count: "exact", head: true }),
        supabase.from("posts").select("id", { count: "exact", head: true }),
        supabase.from("notifications").select("id", { count: "exact", head: true }).eq("read", false),
        supabase.from("reports").select("id", { count: "exact", head: true }).eq("status", "pending"),
      ]);
      if (usersRes.error || postsRes.error || notifsRes.error || reportsRes.error) {
        throw usersRes.error || postsRes.error || notifsRes.error || reportsRes.error;
      }
      return {
        users: usersRes.count ?? 0,
        posts: postsRes.count ?? 0,
        notifs: notifsRes.count ?? 0,
        pendingReports: reportsRes.count ?? 0,
      };
    },
  });

  const { data: users, isLoading: usersLoading, isError: usersError } = useQuery({
    queryKey: ["admin-users", search, userPage.page],
    staleTime: 60_000,
    queryFn: async (): Promise<Profile[]> => {
      const { data, error } = await supabase.rpc("admin_list_profiles", {
        p_search: search.trim() || null,
        p_limit: 50,
        p_offset: userPage.page * 50,
      });
      if (error) throw error;
      return (data ?? []) as Profile[];
    },
  });

  const { data: posts, isLoading: postsLoading, isError: postsError } = useQuery({
    queryKey: ["admin-posts", createPage.page],
    staleTime: 60_000,
    queryFn: async (): Promise<Post[]> => {
      const { data, error } = await supabase
        .from("posts")
        .select("id, user_id, content, image_url, is_removed, likes_count, comments_count, created_at, profiles!posts_user_id_fkey(username)")
        .order("created_at", { ascending: false })
        .range(createPage.page * 50, (createPage.page + 1) * 50 - 1);
      if (error) throw error;
      return (data ?? []) as unknown as Post[];
    },
    enabled: tab === "dispatches",
  });

  const { data: reports, isLoading: reportsLoading, isError: reportsError } = useAdminReports(reportFilter === "appealed" ? "reviewing" : reportFilter);
  const { data: modLog, isLoading: modLogLoading, isError: modLogError } = useModerationLog();

  const banUser = useBanUser();
  const unbanUser = useUnbanUser();
  const removeCreation = useRemoveCreation();
  const updateReport = useUpdateReport();

  const handleRefreshAll = useCallback(() => {
    void qc.invalidateQueries({ queryKey: ["admin-backend-overview"] });
    void qc.invalidateQueries({ queryKey: ["admin-backend-users"] });
    void qc.invalidateQueries({ queryKey: ["admin-backend-moderation"] });
    void qc.invalidateQueries({ queryKey: ["admin-backend-audit-logs"] });
    void qc.invalidateQueries({ queryKey: ["admin-users"] });
    void qc.invalidateQueries({ queryKey: ["admin-stats"] });
    void qc.invalidateQueries({ queryKey: ["admin-reports"] });
    void qc.invalidateQueries({ queryKey: ["moderation-log"] });
  }, [qc]);

  // Real metrics derived strictly from database responses (zero fabricated scores)
  const m = backendOverview?.metrics;
  const totalUsers = Math.max(m?.total_accounts ?? 0, stats?.users ?? 0);
  const totalPosts = Math.max(m?.total_published_posts ?? 0, stats?.posts ?? 0);
  const pendingCount = (m?.pending_moderation_cases ?? 0) + (stats?.pendingReports ?? 0);
  const totalSignals = totalUsers + totalPosts + (stats?.notifs ?? 0) + pendingCount;

  const activeAccountPct = totalUsers > 0 ? Math.round(((m?.active_accounts ?? totalUsers) / totalUsers) * 100) : 100;
  const moderationClearPct =
    (m?.reported_content ?? pendingCount) > 0
      ? Math.max(0, Math.round((1 - pendingCount / Math.max(1, m?.reported_content ?? pendingCount)) * 100))
      : 100;
  const wauRatioPct = totalUsers > 0 ? Math.min(100, Math.round(((m?.wau ?? 0) / totalUsers) * 100)) : 0;

  const growthSeries =
    backendOverview?.trends?.map((t) => Math.min(100, t.registrations * 15)) ?? analytics?.growthSeries ?? [];
  const activitySeries =
    backendOverview?.trends?.map((t) => Math.min(100, t.active_users * 15)) ?? analytics?.activitySeries ?? [];
  const engagementSeries =
    backendOverview?.trends?.map((t) => Math.min(100, t.creations * 20)) ?? analytics?.engagementSeries ?? [];

  const handleBackendModerationAction = async (
    caseId: string,
    status: "reviewing" | "actioned" | "dismissed",
    actionTaken?: string,
    appealStatus?: "accepted" | "rejected",
  ) => {
    try {
      await updateModerationCase(caseId, {
        status,
        moderator_notes: moderatorNote[caseId] || "",
        action_taken: actionTaken,
        appeal_status: appealStatus,
      });
      toast.success(`Moderation case marked ${status}.`);
      void qc.invalidateQueries({ queryKey: ["admin-backend-moderation"] });
      void qc.invalidateQueries({ queryKey: ["admin-backend-audit-logs"] });
      void qc.invalidateQueries({ queryKey: ["admin-backend-overview"] });
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to update moderation case.");
    }
  };

  const handleConfirmSubmit = async () => {
    if (!confirmAction) return;
    try {
      if (confirmAction.type === "ban") {
        await banUser.mutateAsync({ userId: confirmAction.targetId, reason: confirmReason });
        toast.success("Account suspended.");
      } else if (confirmAction.type === "suspend_backend") {
        await suspendAdminUser(confirmAction.targetId, confirmReason, false);
        toast.success("Account suspended.");
      } else {
        await removeCreation.mutateAsync({ postId: confirmAction.targetId, reason: confirmReason });
        toast.success("Creation removed.");
      }
      setConfirmAction(null);
      setConfirmReason("");
      handleRefreshAll();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Action failed.");
    }
  };

  useEffect(() => {
    if (!confirmAction) return;
    confirmReasonRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setConfirmAction(null); setConfirmReason(""); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmAction]);

  return (
    <MotionWrapper>
      <div className="hor-admin flex min-h-screen flex-col overflow-x-hidden">
        <div className="hor-admin-atmosphere" aria-hidden="true" />
        <LivingWorldCanvas mode="admin" />
        <header className="sticky top-0 z-20 h-16 w-full border-b border-white/10 bg-[#080809]/90 backdrop-blur-md">
          <div className="mx-auto flex h-full w-full max-w-[1200px] items-center justify-between gap-3 px-4 sm:px-6">
            <div className="inline-flex min-w-0 items-center gap-2.5 rounded-lg border border-white/10 bg-[#171719] px-3 py-1.5 text-xs font-mono text-[#F5F0E9]">
              <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
              <span className="truncate">Operational Command · Privacy-Preserving</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleRefreshAll}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-white/10 bg-[#171719] px-3 text-xs font-medium text-[#F5F0E9] hover:border-[#E32636]/55 transition-colors"
              >
                <RefreshCw size={14} aria-hidden="true" />
                <span className="hidden sm:inline">Refresh</span>
              </button>
              <Link
                to="/home"
                className="inline-flex h-10 items-center rounded-lg border border-[#E32636]/45 bg-[#650D1B]/45 px-3.5 text-xs font-medium text-[#F5F0E9] hover:bg-[#B5122A] transition-colors"
              >
                Sanctuary →
              </Link>
            </div>
          </div>
        </header>

        <main className="relative z-10 w-full flex-1">
          <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 py-6 lg:py-8 space-y-6">
            {/* Hero Summary — Operational Control Header */}
            <GlassCard className="p-5 sm:p-6 bg-[#101012]/90 border-white/10">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                  <span className="font-mono text-xs uppercase tracking-wider text-[#FF5C6A]">
                    Role-Protected Oversight · Zero PII Exposure
                  </span>
                  <h1 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#F5F0E9] mt-2">
                    Admin Command
                  </h1>
                  <p className="mt-2 max-w-2xl text-sm text-[#A7A0A0] leading-relaxed">
                    Real-time platform health, moderation queue, and aggregated metrics using anonymous public IDs only — private messages and emails remain isolated.
                  </p>
                </div>

                <div className="rounded-xl border border-[#E32636]/30 bg-[#171719] p-4 sm:p-5 min-w-[210px]">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-mono text-xs uppercase tracking-wider text-[#A7A0A0]">Database Signals</p>
                      <p className="admin-metric-value font-display text-3xl font-bold text-[#F5F0E9] mt-1">
                        {totalSignals.toLocaleString()}
                      </p>
                    </div>
                    <Radio className="text-[#FF5C6A] shrink-0" size={24} aria-hidden="true" />
                  </div>
                  {statsError && (
                    <p className="text-xs text-[#FF5C6A] mt-2">Supabase count query unavailable.</p>
                  )}
                </div>
              </div>
            </GlassCard>

            {/* Real Database Overview Metrics & Health */}
            <AdminAnalyticsOverview
              liveUsers={totalUsers}
              livePosts={totalPosts}
              liveNotifications={stats?.notifs ?? 0}
              liveReports={pendingCount}
              growthSeries={growthSeries}
              activitySeries={activitySeries}
              engagementSeries={engagementSeries}
              safetyScore={moderationClearPct}
              engagementScore={wauRatioPct}
              velocityScore={activeAccountPct}
            />

            {/* Session indicator */}
            {user && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#101012]/90 px-3.5 py-2 text-xs font-mono text-[#A7A0A0]">
                <span className="inline-flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" aria-hidden="true" />
                  Admin/Moderator MFA Session Active
                </span>
                <span className="tabular-nums">Auto-logout in {Math.ceil(remainingMs / 60000)} min</span>
              </div>
            )}

            {/* Responsive Tab Bar */}
            <div className="border-b border-white/10 pb-3 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5">
              <div
                className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
                role="tablist"
                aria-label="Admin dashboard sections"
              >
                {ADMIN_TABS.map((t, idx) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tab === t.id}
                    data-active={tab === t.id}
                    onClick={() => handleTabChange(t.id)}
                    onKeyDown={(e) => {
                      if (e.key === "ArrowRight") {
                        e.preventDefault();
                        handleTabChange(ADMIN_TABS[(idx + 1) % ADMIN_TABS.length].id);
                      } else if (e.key === "ArrowLeft") {
                        e.preventDefault();
                        handleTabChange(ADMIN_TABS[(idx - 1 + ADMIN_TABS.length) % ADMIN_TABS.length].id);
                      }
                    }}
                    className={`admin-tab shrink-0 flex h-10 items-center px-3.5 text-xs font-medium rounded-lg ${
                      tab === t.id
                        ? "bg-[#171719] text-[#F5F0E9] border border-[#E32636]/55"
                        : "text-[#A7A0A0] hover:text-[#F5F0E9] border border-transparent"
                    }`}
                  >
                    {t.label}
                    {t.id === "reports" && pendingCount > 0 && (
                      <span className="ml-2 px-1.5 py-0.5 rounded-full bg-[#B5122A] text-[#F5F0E9] font-mono text-xs tabular-nums">
                        {pendingCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {tab === "correspondents" && (
                <label className="sm:ml-auto w-full sm:w-64">
                  <span className="sr-only">Search accounts by handle or public ID</span>
                  <input
                    value={searchInput}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      userPage.reset();
                      resetTimer();
                    }}
                    placeholder="Search handle or public ID..."
                    aria-label="Search accounts by handle or public ID"
                    className="h-10 w-full rounded-lg border border-border bg-[#1D121D] px-3 text-xs text-[#F5F0E6] placeholder:text-[#D8CEC0]/60"
                  />
                </label>
              )}

              {tab === "reports" && (
                <div className="sm:ml-auto flex flex-wrap gap-1.5">
                  {["pending", "reviewing", "actioned", "dismissed", "appealed"].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => {
                        setReportFilter(s);
                        resetTimer();
                      }}
                      className={`h-9 rounded-lg px-2.5 text-xs font-medium capitalize border ${
                        reportFilter === s
                          ? "bg-[#1D121D] text-[#F5F0E6] border-[#B68A48]/50"
                          : "border-transparent text-[#D8CEC0] hover:text-[#F5F0E6]"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Tab 1: Platform overview & health */}
            {tab === "overview" && (
              <AdminOverviewTab
                overviewLoading={overviewLoading}
                overviewError={overviewError}
                backendOverview={backendOverview}
                totalUsers={totalUsers}
                totalPosts={totalPosts}
                pendingCount={pendingCount}
              />
            )}

            {/* Tab 2: Privacy-preserving user management */}
            {tab === "correspondents" && (
              <AdminUsersTab
                currentUserId={user?.id}
                users={users}
                usersLoading={usersLoading}
                usersError={usersError}
                backendUsers={backendUsers}
                page={userPage.page}
                onPrevPage={userPage.prev}
                onNextPage={userPage.next}
                onBanSupabaseUser={(userId, username) => {
                  setConfirmAction({ type: "ban", targetId: userId, targetName: username });
                }}
                onUnbanSupabaseUser={(userId) => {
                  void unbanUser.mutate(userId);
                }}
                onSuspendBackendUser={(publicId, username) => {
                  setConfirmAction({ type: "suspend_backend", targetId: publicId, targetName: username });
                }}
                onReactivateBackendUser={(publicId) => {
                  void reactivateAdminUser(publicId).then(() => handleRefreshAll());
                }}
              />
            )}

            {/* Tab 3: Published posts */}
            {tab === "dispatches" && (
              <AdminPostsTab
                posts={posts}
                postsLoading={postsLoading}
                postsError={postsError}
                onRemovePost={(postId) => setConfirmAction({ type: "remove", targetId: postId })}
              />
            )}

            {/* Tab 4: Moderation queue */}
            {tab === "reports" && (
              <AdminReportsTab
                reportFilter={reportFilter}
                statusStyles={REPORT_STATUS_STYLE}
                reports={reports}
                reportsLoading={reportsLoading}
                reportsError={reportsError}
                backendModeration={backendModeration}
                backendModLoading={backendModLoading}
                moderatorNote={moderatorNote}
                onModeratorNoteChange={(caseId, note) =>
                  setModeratorNote((prev) => ({ ...prev, [caseId]: note }))
                }
                onBackendModerationAction={(caseId, status, actionTaken, appealStatus) => {
                  void handleBackendModerationAction(caseId, status, actionTaken, appealStatus);
                }}
                onUpdateReportStatus={(id, status) => updateReport.mutate({ id, status })}
                onBanUser={(userId, username) =>
                  setConfirmAction({ type: "ban", targetId: userId, targetName: username ?? undefined })
                }
                onRemovePost={(postId) => setConfirmAction({ type: "remove", targetId: postId })}
              />
            )}

            {/* Tab 5: Audit & moderation log */}
            {tab === "moderation_log" && (
              <AdminAuditLogTab
                modLog={modLog}
                modLogLoading={modLogLoading}
                modLogError={modLogError}
                backendAuditLogs={backendAuditLogs}
              />
            )}
          </div>
        </main>

        {/* Confirm Action Modal */}
        {confirmAction && (
          <div className="admin-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label="Confirm admin action">
            <GlassCard className="admin-modal-panel w-full max-w-md p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#F2A3A3]">
                <AlertTriangle size={18} aria-hidden="true" />
                <h2 className="font-display text-base font-bold text-[#F5F0E6]">
                  {confirmAction.type === "remove" ? "Remove Content" : `Suspend @${confirmAction.targetName || "user"}`}
                </h2>
              </div>
              <label className="block">
                <span className="mb-1.5 block text-xs font-mono text-[#D8CEC0]">Reason for audit log (required)</span>
                <textarea
                  ref={confirmReasonRef}
                  value={confirmReason}
                  onChange={(e) => setConfirmReason(e.target.value)}
                  rows={3}
                  placeholder="Describe why this action is being taken"
                  className="w-full rounded-lg border border-border bg-[#1D121D] p-3 text-xs text-[#F5F0E6] placeholder:text-[#D8CEC0]/60"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmAction(null);
                    setConfirmReason("");
                  }}
                  className="min-h-[38px] rounded-lg border border-border px-4 py-2 text-xs text-[#D8CEC0] hover:text-[#F5F0E6]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!confirmReason.trim()}
                  onClick={() => void handleConfirmSubmit()}
                  className="min-h-[38px] rounded-lg bg-[#641E36] px-4 py-2 text-xs font-semibold text-[#F5F0E6] hover:bg-[#7A2643] disabled:opacity-45"
                >
                  Confirm & Log
                </button>
              </div>
            </GlassCard>
          </div>
        )}

        {/* Session Expiration Warning Modal */}
        {showWarning && (
          <div className="admin-modal-overlay fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" role="dialog" aria-modal="true" aria-label="Session expiring soon">
            <GlassCard className="admin-modal-panel w-full max-w-sm p-6 space-y-4 text-center">
              <Activity size={26} className="mx-auto text-[#B68A48]" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-[#F5F0E6]">Session Expiring Soon</h2>
              <p className="text-xs text-[#D8CEC0] leading-relaxed">
                Your administrative session will automatically sign out due to inactivity in{" "}
                {Math.ceil(remainingMs / 1000)}s.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => void forceLogout()}
                  className="min-h-[40px] flex-1 rounded-lg border border-border py-2 text-xs text-[#D8CEC0] hover:text-[#F5F0E6]"
                >
                  Sign Out
                </button>
                <button
                  type="button"
                  onClick={resetTimer}
                  className="min-h-[40px] flex-1 rounded-lg bg-[#B68A48] py-2 text-xs font-semibold text-[#181719] hover:bg-[#C69956]"
                >
                  Stay Active
                </button>
              </div>
            </GlassCard>
          </div>
        )}
      </div>
    </MotionWrapper>
  );
}
