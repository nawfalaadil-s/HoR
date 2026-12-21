import { Database, Server, Users } from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import type { AdminOverviewData } from "@/services/adminApi";

interface AdminOverviewTabProps {
  overviewLoading: boolean;
  overviewError?: boolean;
  backendOverview?: AdminOverviewData;
  totalUsers: number;
  totalPosts: number;
  pendingCount: number;
}

export function AdminOverviewTab({
  overviewLoading,
  overviewError = false,
  backendOverview,
  totalUsers,
  totalPosts,
  pendingCount,
}: AdminOverviewTabProps) {
  const m = backendOverview?.metrics;
  const apiStatus = overviewError
    ? "unreachable"
    : backendOverview?.health.api_status || (overviewLoading ? "checking..." : "unavailable");
  const dbStatus = overviewError
    ? "unverified"
    : backendOverview?.health.database_status || (overviewLoading ? "checking..." : "unavailable");

  return (
    <div className="admin-tabpanel hor-stagger grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      <GlassCard className="admin-health-card hor-stagger-item p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-border pb-3 text-[#B68A48] text-xs font-mono uppercase tracking-wider">
          <Users size={15} aria-hidden="true" /> Account Activity (Real DB)
        </div>
        {overviewLoading ? (
          <p className="text-xs text-[#D8CEC0]">Loading metrics...</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="text-[#D8CEC0]">Total Accounts</p>
              <p className="font-display text-xl font-bold tabular-nums text-[#F5F0E6] mt-0.5">
                {m?.total_accounts ?? totalUsers}
              </p>
            </div>
            <div>
              <p className="text-[#D8CEC0]">Active Accounts</p>
              <p className="font-display text-xl font-bold tabular-nums text-[#F5F0E6] mt-0.5">
                {m?.active_accounts ?? totalUsers}
              </p>
            </div>
            <div>
              <p className="text-[#D8CEC0]">Suspended</p>
              <p className="font-display text-xl font-bold tabular-nums text-[#F5F0E6] mt-0.5">
                {m?.suspended_accounts ?? 0}
              </p>
            </div>
            <div>
              <p className="text-[#D8CEC0]">New (24h / 7d / 30d)</p>
              <p className="font-mono text-sm font-semibold tabular-nums text-[#F5F0E6] mt-1">
                {m?.new_registrations_24h ?? 0} / {m?.new_registrations_7d ?? 0} / {m?.new_registrations_30d ?? 0}
              </p>
            </div>
            <div>
              <p className="text-[#D8CEC0]">DAU / WAU / MAU</p>
              <p className="font-mono text-sm font-semibold tabular-nums text-[#F5F0E6] mt-1">
                {m?.dau ?? 0} / {m?.wau ?? 0} / {m?.mau ?? 0}
              </p>
            </div>
            <div>
              <p className="text-[#D8CEC0]">Communities (Guilds)</p>
              <p className="font-display text-xl font-bold tabular-nums text-[#F5F0E6] mt-0.5">
                {m?.total_communities ?? 0}
              </p>
            </div>
          </div>
        )}
      </GlassCard>

      <GlassCard className="admin-health-card hor-stagger-item p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-border pb-3 text-[#B68A48] text-xs font-mono uppercase tracking-wider">
          <Server size={15} aria-hidden="true" /> System & API Health
        </div>
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#D8CEC0]">FastAPI Admin API</span>
            <span className={overviewError ? "font-mono text-[#F2A3A3] font-semibold" : "font-mono text-emerald-300 font-semibold"}>
              {apiStatus}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#D8CEC0]">Backend Database</span>
            <span className={overviewError ? "font-mono text-[#F2A3A3] font-semibold" : "font-mono text-emerald-300 font-semibold"}>
              {dbStatus}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#D8CEC0]">Cache Backend</span>
            <span className="font-mono text-[#F5F0E6]">{backendOverview?.health.cache_backend ?? "unavailable"}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#D8CEC0]">Background Tasks</span>
            <span className="font-mono text-[#F5F0E6]">{backendOverview?.health.background_tasks_status ?? "unavailable"}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#D8CEC0]">System Errors (24h)</span>
            <span className="font-mono font-semibold text-[#F5F0E6] tabular-nums">{backendOverview?.health.system_errors_24h ?? 0}</span>
          </div>
        </div>
      </GlassCard>

      <GlassCard className="admin-health-card hor-stagger-item p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2 border-b border-border pb-3 text-[#B68A48] text-xs font-mono uppercase tracking-wider">
          <Database size={15} aria-hidden="true" /> Aggregated Feature Usage
        </div>
        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#D8CEC0]">Published Posts / Legacy</span>
            <span className="font-mono font-bold tabular-nums text-[#F5F0E6]">{totalPosts}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#D8CEC0]">Contributions Logged</span>
            <span className="font-mono font-bold tabular-nums text-[#F5F0E6]">{m?.total_contributions ?? 0}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#D8CEC0]">Daily Reflections</span>
            <span className="font-mono font-bold tabular-nums text-[#F5F0E6]">{m?.total_reflections ?? 0}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[#D8CEC0]">Total Reports / Pending</span>
            <span className="font-mono font-bold tabular-nums text-[#F5F0E6]">
              {m?.reported_content ?? 0} / {pendingCount}
            </span>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
