import { AdminPanelState } from "@/components/admin/AdminPanelState";
import type { AdminAuditEntry } from "@/services/adminApi";

interface SupabaseModLogEntry {
  id: string;
  action: string;
  reason?: string | null;
  created_at: string;
  moderator?: { username?: string | null } | null;
}

interface AdminAuditLogTabProps {
  modLog?: SupabaseModLogEntry[];
  modLogLoading: boolean;
  modLogError: boolean;
  backendAuditLogs?: { admin_logs: AdminAuditEntry[] };
}

export function AdminAuditLogTab({
  modLog,
  modLogLoading,
  modLogError,
  backendAuditLogs,
}: AdminAuditLogTabProps) {
  return (
    <div className="admin-tabpanel rounded-2xl border border-border bg-card overflow-hidden">
      {modLogLoading ? (
        <AdminPanelState>Loading audit & moderation logs...</AdminPanelState>
      ) : modLogError && !backendAuditLogs?.admin_logs.length ? (
        <AdminPanelState tone="error">Failed to load audit logs.</AdminPanelState>
      ) : (modLog?.length ?? 0) === 0 && (backendAuditLogs?.admin_logs.length ?? 0) === 0 ? (
        <AdminPanelState>No moderation or admin audit actions recorded yet.</AdminPanelState>
      ) : (
        <div className="divide-y divide-border/60">
          {backendAuditLogs?.admin_logs.map((log) => (
            <div key={log.id} className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <span className="font-mono font-semibold text-[#B68A48]">{log.action}</span>
                <span className="text-[#D8CEC0] ml-2">
                  Target: {log.target_type}:{log.target_id} · Actor: {log.actor_public_id || "system"}
                </span>
              </div>
              <span className="font-mono text-[#D8CEC0] tabular-nums">
                {log.created_at ? new Date(log.created_at).toLocaleString() : ""}
              </span>
            </div>
          ))}
          {modLog?.map((entry) => (
            <div key={entry.id} className="p-4 sm:p-5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <span className="font-mono font-semibold text-[#F2A3A3]">{entry.action}</span>
                <span className="text-[#D8CEC0] ml-2">
                  @{entry.moderator?.username} — {entry.reason || "No reason"}
                </span>
              </div>
              <span className="font-mono text-[#D8CEC0] tabular-nums">
                {new Date(entry.created_at).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
