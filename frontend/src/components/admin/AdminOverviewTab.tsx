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
      <GlassCard className="admin-health-card hor-stagger-item p-5 space-y-3">
        <div className="flex items-center gap-2 text-primary text-xs font-mono uppercase tracking-wider">
          <Users size={16} aria-hidden="true" /> Account Activity (Real DB)
        </div>
        {overviewLoading ? (
          <p className="text-xs text-muted-foreground">Loading metrics...</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-muted-foreground">Total Accounts</p>
              <p className="text-lg font-bold tabular-nums">{m?.total_accounts ?? totalUsers}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Active Accounts</p>
              <p className="text-lg font-bold tabular-nums">{m?.active_accounts ?? totalUsers}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Suspended</p>
              <p className="text-lg font-bold tabular-nums">{m?.suspended_accounts ?? 0}</p>
            </div>
            <div>
              <p className="text-muted-foreground">New (24h / 7d / 30d)</p>
              <p className="text-sm font-bold tabular-nums">
                {m?.new_registrations_24h ?? 0} / {m?.new_registrations_7d ?? 0} / {m?.new_registrations_30d ?? 0}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">DAU / WAU / MAU</p>
              <p className="text-sm font-bold tabular-nums">
                {m?.dau ?? 0} / {m?.wau ?? 0} / {m?.mau ?? 0}
              </p>
            </div>
            <div>
              <p className="text-muted-foreground">Communities (Guilds)</p>
              <p className="text-lg font-bold tabular-nums">{m?.total_communities ?? 0}</p>
            </div>
          </div>
        )}
      </GlassCard>

      <GlassCard className="admin-health-card hor-stagger-item p-5 space-y-3">
        <div className="flex items-center gap-2 text-primary text-xs font-mono uppercase tracking-wider">
          <Server size={16} aria-hidden="true" /> System & API Health
        </div>
        <div className="space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">FastAPI Admin API</span>
            <span className={overviewError ? "text-destructive font-semibold" : "text-emerald-400 font-semibold"}>
              {apiStatus}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Backend Database</span>
            <span className={overviewError ? "text-destructive font-semibold" : "text-emerald-400 font-semibold"}>
              {dbStatus}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Cache Backend</span>
            <span className="text-foreground">{backendOverview?.health.cache_backend ?? "unavailable"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Background Tasks</span>
            <span className="text-foreground">{backendOverview?.health.background_tasks_status ?? "unavailable"}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">System Errors (24h)</span>
            <span className="text-foreground tabular-nums">{backendOverview?.health.system_errors_24h ?? 0}</span>
          </div>
        </div>
      </GlassCard>

      <GlassCard className="admin-health-card hor-stagger-item p-5 space-y-3">
        <div className="flex items-center gap-2 text-primary text-xs font-mono uppercase tracking-wider">
          <Database size={16} aria-hidden="true" /> Aggregated Feature Usage
        </div>
        <div className="space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Published Posts / Legacy</span>
            <span className="font-bold tabular-nums">{totalPosts}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Contributions Logged</span>
            <span className="font-bold tabular-nums">{m?.total_contributions ?? 0}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Daily Reflections</span>
            <span className="font-bold tabular-nums">{m?.total_reflections ?? 0}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted-foreground">Total Reports / Pending</span>
            <span className="font-bold tabular-nums">
              {m?.reported_content ?? 0} / {pendingCount}
            </span>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}
