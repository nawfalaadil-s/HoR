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
    <div className="admin-tabpanel cosmic-card p-0 overflow-hidden">
      {modLogLoading ? (
        <AdminPanelState>Loading audit & moderation logs...</AdminPanelState>
      ) : modLogError && !backendAuditLogs?.admin_logs.length ? (
        <AdminPanelState tone="error">Failed to load audit logs.</AdminPanelState>
      ) : (modLog?.length ?? 0) === 0 && (backendAuditLogs?.admin_logs.length ?? 0) === 0 ? (
        <AdminPanelState>No moderation or admin audit actions recorded yet.</AdminPanelState>
      ) : (
        <div className="divide-y divide-border/60">
          {backendAuditLogs?.admin_logs.map((log) => (
            <div key={log.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-mono text-primary">{log.action}</span>
                <span className="text-muted-foreground ml-2">
                  Target: {log.target_type}:{log.target_id} · Actor: {log.actor_public_id || "system"}
                </span>
              </div>
              <span className="text-muted-foreground">
                {log.created_at ? new Date(log.created_at).toLocaleString() : ""}
              </span>
            </div>
          ))}
          {modLog?.map((entry) => (
            <div key={entry.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <span className="font-mono text-destructive">{entry.action}</span>
                <span className="text-muted-foreground ml-2">
                  @{entry.moderator?.username} — {entry.reason || "No reason"}
                </span>
              </div>
              <span className="text-muted-foreground">
                {new Date(entry.created_at).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
