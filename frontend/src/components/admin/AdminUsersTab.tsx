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
  const hasSupabaseUsers = Boolean(users && users.length > 0);
  const hasBackendUsers = Boolean(backendUsers?.users.length);

  return (
    <div className="admin-tabpanel rounded-2xl border border-border bg-card overflow-hidden">
      {usersLoading ? (
        <AdminPanelState>Loading anonymous accounts...</AdminPanelState>
      ) : usersError && !hasBackendUsers ? (
        <AdminPanelState tone="error">Failed to load accounts.</AdminPanelState>
      ) : !hasSupabaseUsers && !hasBackendUsers ? (
        <AdminPanelState>No accounts found.</AdminPanelState>
      ) : (
        <>
          {/* Mobile stacked cards (< 768px) — prevents horizontal table overflow */}
          <div className="md:hidden divide-y divide-border/70">
            {hasSupabaseUsers &&
              users!.map((u) => (
                <div key={u.user_id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AnonymousAvatar username={u.username} avatarUrl={u.avatar_url} size={36} />
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-[#F5F0E6] truncate">@{u.username}</p>
                        <p className="text-xs font-mono text-[#D8CEC0] truncate">
                          {u.public_id || `sb_${u.user_id.slice(0, 8)}`}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-xs font-mono">
                      {u.is_banned ? (
                        <span className="text-[#F2A3A3] inline-flex items-center gap-1">
                          <ShieldAlert size={12} aria-hidden="true" /> Suspended
                        </span>
                      ) : u.is_admin ? (
                        <span className="text-[#B68A48]">Admin</span>
                      ) : u.is_moderator ? (
                        <span className="text-[#D8CEC0]">Moderator</span>
                      ) : (
                        <span className="text-emerald-300">Active</span>
                      )}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#D8CEC0]">
                    <span className="tabular-nums">
                      Joined {new Date(u.created_at).toLocaleDateString()} · {u.posts_count ?? 0} posts ·{" "}
                      {u.followers_count ?? 0} followers · {u.warning_count ?? 0} warnings
                    </span>
                  </div>
                  <div className="pt-1">
                    {!u.is_banned ? (
                      u.user_id !== currentUserId ? (
                        <button
                          type="button"
                          onClick={() => onBanSupabaseUser(u.user_id, u.username)}
                          className="min-h-[40px] w-full rounded-lg border border-[#E58B7B]/45 px-3 py-2 text-xs font-medium text-[#F2A3A3] hover:bg-[#641E36]/30"
                        >
                          Suspend Account
                        </button>
                      ) : (
                        <span className="text-xs font-mono text-[#D8CEC0]">Current Account</span>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => onUnbanSupabaseUser(u.user_id)}
                        className="min-h-[40px] w-full rounded-lg border border-emerald-400/45 px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/10"
                      >
                        Reactivate Account
                      </button>
                    )}
                  </div>
                </div>
              ))}

            {!hasSupabaseUsers &&
              backendUsers?.users.map((bu) => (
                <div key={bu.public_id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#F5F0E6] truncate">@{bu.username}</p>
                      <p className="text-xs font-mono text-[#D8CEC0] truncate">{bu.public_id}</p>
                    </div>
                    <span className={`text-xs font-mono ${bu.is_banned ? "text-[#F2A3A3]" : "text-emerald-300"}`}>
                      {bu.is_banned ? "Suspended" : "Active"}
                    </span>
                  </div>
                  <p className="text-xs text-[#D8CEC0] tabular-nums">
                    {bu.date_joined ? new Date(bu.date_joined).toLocaleDateString() : "—"} ·{" "}
                    {bu.activity_summary.contributions} contrib · {bu.activity_summary.legacy_projects} legacy ·{" "}
                    {bu.activity_summary.moderation_reports} reports
                  </p>
                  {!bu.is_banned ? (
                    <button
                      type="button"
                      onClick={() => onSuspendBackendUser(bu.public_id, bu.username)}
                      className="min-h-[40px] w-full rounded-lg border border-[#E58B7B]/45 px-3 py-2 text-xs font-medium text-[#F2A3A3] hover:bg-[#641E36]/30"
                    >
                      Suspend Account
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onReactivateBackendUser(bu.public_id)}
                      className="min-h-[40px] w-full rounded-lg border border-emerald-400/45 px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/10"
                    >
                      Reactivate Account
                    </button>
                  )}
                </div>
              ))}
          </div>

          {/* Desktop 1px hairline table (>= 768px) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border bg-[#1D121D]/60 font-mono uppercase tracking-wider text-[#D8CEC0]">
                  <th className="py-3.5 px-4 font-medium">Public Identity</th>
                  <th className="py-3.5 px-4 font-medium">Status</th>
                  <th className="py-3.5 px-4 font-medium">Joined</th>
                  <th className="py-3.5 px-4 font-medium text-right">Activity Summary</th>
                  <th className="py-3.5 px-4 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {hasSupabaseUsers &&
                  users!.map((u) => (
                    <tr key={u.user_id} className="hover:bg-[#1D121D]/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <AnonymousAvatar username={u.username} avatarUrl={u.avatar_url} size={32} />
                          <div>
                            <p className="font-semibold text-[#F5F0E6]">@{u.username}</p>
                            <p className="text-xs font-mono text-[#D8CEC0]">
                              {u.public_id || `sb_${u.user_id.slice(0, 8)}`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        {u.is_banned ? (
                          <span className="text-[#F2A3A3] inline-flex items-center gap-1">
                            <ShieldAlert size={12} aria-hidden="true" /> Suspended
                          </span>
                        ) : u.is_admin ? (
                          <span className="text-[#B68A48]">Admin</span>
                        ) : u.is_moderator ? (
                          <span className="text-[#D8CEC0]">Moderator</span>
                        ) : (
                          <span className="text-emerald-300">Active</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums text-[#D8CEC0]">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-[#D8CEC0]">
                        {u.posts_count ?? 0} posts · {u.followers_count ?? 0} followers · {u.warning_count ?? 0} warnings
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {!u.is_banned ? (
                          u.user_id !== currentUserId ? (
                            <button
                              type="button"
                              onClick={() => onBanSupabaseUser(u.user_id, u.username)}
                              className="rounded-lg border border-[#E58B7B]/45 px-3 py-1.5 text-xs font-medium text-[#F2A3A3] hover:bg-[#641E36]/30"
                            >
                              Suspend
                            </button>
                          ) : (
                            <span className="font-mono text-[#D8CEC0]">Current Account</span>
                          )
                        ) : (
                          <button
                            type="button"
                            onClick={() => onUnbanSupabaseUser(u.user_id)}
                            className="rounded-lg border border-emerald-400/45 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/10"
                          >
                            Reactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}

                {!hasSupabaseUsers &&
                  backendUsers?.users.map((bu) => (
                    <tr key={bu.public_id} className="hover:bg-[#1D121D]/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-[#F5F0E6]">@{bu.username}</p>
                        <p className="text-xs font-mono text-[#D8CEC0]">{bu.public_id}</p>
                      </td>
                      <td className="py-3.5 px-4 font-mono">
                        {bu.is_banned ? (
                          <span className="text-[#F2A3A3]">Suspended</span>
                        ) : (
                          <span className="text-emerald-300">Active</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 tabular-nums text-[#D8CEC0]">
                        {bu.date_joined ? new Date(bu.date_joined).toLocaleDateString() : "—"}
                      </td>
                      <td className="py-3.5 px-4 text-right tabular-nums text-[#D8CEC0]">
                        {bu.activity_summary.contributions} contrib · {bu.activity_summary.legacy_projects} legacy ·{" "}
                        {bu.activity_summary.moderation_reports} reports
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {!bu.is_banned ? (
                          <button
                            type="button"
                            onClick={() => onSuspendBackendUser(bu.public_id, bu.username)}
                            className="rounded-lg border border-[#E58B7B]/45 px-3 py-1.5 text-xs font-medium text-[#F2A3A3] hover:bg-[#641E36]/30"
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onReactivateBackendUser(bu.public_id)}
                            className="rounded-lg border border-emerald-400/45 px-3 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/10"
                          >
                            Reactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between px-4 py-3 border-t border-border bg-[#1D121D]/40 text-xs">
            <span className="font-mono text-[#D8CEC0] tabular-nums">Page {page + 1}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onPrevPage}
                disabled={page === 0}
                className="min-h-[36px] rounded-lg border border-border px-3 py-1 text-[#F5F0E6] hover:border-[#B68A48]/50 disabled:opacity-35"
              >
                ← Prev
              </button>
              <button
                type="button"
                onClick={onNextPage}
                disabled={(users?.length ?? 0) < 50 && (backendUsers?.users.length ?? 0) < 50}
                className="min-h-[36px] rounded-lg border border-border px-3 py-1 text-[#F5F0E6] hover:border-[#B68A48]/50 disabled:opacity-35"
              >
                Next →
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
