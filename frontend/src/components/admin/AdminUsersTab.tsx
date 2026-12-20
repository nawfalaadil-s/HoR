import { ShieldAlert } from "lucide-react";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";
import { AdminPanelState } from "@/components/admin/AdminPanelState";
import type { PrivacyPreservingAdminUser } from "@/services/adminApi";
import type { Profile } from "@/types";

interface AdminUsersTabProps {
  currentUserId?: string;
  users?: Profile[];
  usersLoading: boolean;
  usersError: boolean;
  backendUsers?: { users: PrivacyPreservingAdminUser[] };
  page: number;
  onPrevPage: () => void;
  onNextPage: () => void;
  onBanSupabaseUser: (userId: string, username: string) => void;
  onUnbanSupabaseUser: (userId: string) => void;
  onSuspendBackendUser: (publicId: string, username: string) => void;
  onReactivateBackendUser: (publicId: string) => void;
}

export function AdminUsersTab({
  currentUserId,
  users,
  usersLoading,
  usersError,
  backendUsers,
  page,
  onPrevPage,
  onNextPage,
  onBanSupabaseUser,
  onUnbanSupabaseUser,
  onSuspendBackendUser,
  onReactivateBackendUser,
}: AdminUsersTabProps) {
  return (
    <div className="admin-tabpanel cosmic-card p-0 overflow-hidden">
      {usersLoading ? (
        <AdminPanelState>Loading anonymous accounts...</AdminPanelState>
      ) : usersError && !backendUsers?.users.length ? (
        <AdminPanelState tone="error">Failed to load accounts.</AdminPanelState>
      ) : (users?.length ?? 0) === 0 && (backendUsers?.users.length ?? 0) === 0 ? (
        <AdminPanelState>No accounts found.</AdminPanelState>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-3 px-4">Public Identity</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 px-4">Activity Summary</th>
                <th className="py-3 px-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {(users && users.length > 0 ? users : []).map((u) => (
                <tr key={u.user_id} className="border-b border-border/60">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2.5">
                      <AnonymousAvatar username={u.username} avatarUrl={u.avatar_url} size={32} />
                      <div>
                        <p className="font-semibold text-foreground">@{u.username}</p>
                        <p className="text-[11px] font-mono text-muted-foreground">
                          {u.public_id || `sb_${u.user_id.slice(0, 8)}`}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {u.is_banned ? (
                      <span className="text-destructive inline-flex items-center gap-1">
                        <ShieldAlert size={12} aria-hidden="true" /> Suspended
                      </span>
                    ) : u.is_admin ? (
                      <span className="text-primary">Admin</span>
                    ) : u.is_moderator ? (
                      <span className="text-secondary">Moderator</span>
                    ) : (
                      <span className="text-emerald-400">Active</span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-muted-foreground">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4 text-muted-foreground">
                    {u.posts_count ?? 0} posts · {u.followers_count ?? 0} followers · {u.warning_count ?? 0} warnings
                  </td>
                  <td className="py-3 px-4">
                    {!u.is_banned ? (
                      u.user_id !== currentUserId ? (
                        <button
                          type="button"
                          onClick={() => onBanSupabaseUser(u.user_id, u.username)}
                          className="rounded-lg border border-destructive/50 px-3 py-1.5 text-xs text-destructive hover:bg-destructive/10"
                        >
                          Suspend
                        </button>
                      ) : (
                        <span className="text-muted-foreground">Current Account</span>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => onUnbanSupabaseUser(u.user_id)}
                        className="rounded-lg border border-emerald-500/50 px-3 py-1.5 text-xs text-emerald-400 hover:bg-emerald-500/10"
                      >
                        Reactivate
                      </button>
                    )}
                  </td>
                </tr>
              ))}

              {(!users || users.length === 0) &&
                backendUsers?.users.map((bu) => (
                  <tr key={bu.public_id} className="border-b border-border/60">
                    <td className="py-3 px-4">
                      <p className="font-semibold text-foreground">@{bu.username}</p>
                      <p className="text-[11px] font-mono text-muted-foreground">{bu.public_id}</p>
                    </td>
                    <td className="py-3 px-4">
                      {bu.is_banned ? (
                        <span className="text-destructive">Suspended</span>
                      ) : (
                        <span className="text-emerald-400">Active</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {bu.date_joined ? new Date(bu.date_joined).toLocaleDateString() : "—"}
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {bu.activity_summary.contributions} contrib · {bu.activity_summary.legacy_projects} legacy ·{" "}
                      {bu.activity_summary.moderation_reports} reports
                    </td>
                    <td className="py-3 px-4">
                      {!bu.is_banned ? (
                        <button
                          type="button"
                          onClick={() => onSuspendBackendUser(bu.public_id, bu.username)}
                          className="rounded-lg border border-destructive/50 px-3 py-1.5 text-xs text-destructive"
                        >
                          Suspend
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onReactivateBackendUser(bu.public_id)}
                          className="rounded-lg border border-emerald-500/50 px-3 py-1.5 text-xs text-emerald-400"
                        >
                          Reactivate
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between px-4 py-3 border-t border-border text-xs">
            <span className="text-muted-foreground">Page {page + 1}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onPrevPage}
                disabled={page === 0}
                className="rounded border border-border px-3 py-1 disabled:opacity-30"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={onNextPage}
                disabled={(users?.length ?? 0) < 50 && (backendUsers?.users.length ?? 0) < 50}
                className="rounded border border-border px-3 py-1 disabled:opacity-30"
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
