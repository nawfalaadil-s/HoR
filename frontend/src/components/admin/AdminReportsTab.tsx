import { ShieldCheck } from "lucide-react";
import { AdminPanelState } from "@/components/admin/AdminPanelState";
import type { ModerationCaseItem } from "@/services/adminApi";
import type { ReportStatus } from "@/types";

interface AdminReportRow {
  id: string;
  reported_post_id?: string | null;
  reported_user_id?: string | null;
  reported_comment_id?: string | null;
  reason: string;
  description?: string | null;
  status: string;
  post?: { content?: string | null } | null;
  user?: { username?: string | null; is_banned?: boolean | null } | null;
}

interface AdminReportsTabProps {
  reportFilter: string;
  statusStyles: Record<string, string>;
  reports?: AdminReportRow[];
  reportsLoading: boolean;
  reportsError: boolean;
  backendModeration?: { cases: ModerationCaseItem[] };
  backendModLoading: boolean;
  moderatorNote: Record<string, string>;
  onModeratorNoteChange: (caseId: string, note: string) => void;
  onBackendModerationAction: (
    caseId: string,
    status: "reviewing" | "actioned" | "dismissed",
    actionTaken?: string,
    appealStatus?: "accepted" | "rejected",
  ) => void;
  onUpdateReportStatus: (id: string, status: ReportStatus) => void;
  onBanUser: (userId: string, username?: string | null) => void;
  onRemovePost: (postId: string) => void;
}

export function AdminReportsTab({
  reportFilter,
  statusStyles,
  reports,
  reportsLoading,
  reportsError,
  backendModeration,
  backendModLoading,
  moderatorNote,
  onModeratorNoteChange,
  onBackendModerationAction,
  onUpdateReportStatus,
  onBanUser,
  onRemovePost,
}: AdminReportsTabProps) {
  return (
    <div className="admin-tabpanel rounded-2xl border border-border bg-card overflow-hidden">
      {reportsLoading || backendModLoading ? (
        <AdminPanelState>Loading moderation queue...</AdminPanelState>
      ) : reportsError && !backendModeration ? (
        <AdminPanelState tone="error">Failed to load reports.</AdminPanelState>
      ) : (reports?.length ?? 0) === 0 && (backendModeration?.cases.length ?? 0) === 0 ? (
        <AdminPanelState>
          <div className="space-y-2 py-4">
            <ShieldCheck size={32} className="mx-auto text-[#B68A48]" aria-hidden="true" />
            <p className="font-display text-base text-[#F5F0E6]">No {reportFilter} cases in queue.</p>
          </div>
        </AdminPanelState>
      ) : (
        <div className="divide-y divide-border/60">
          {backendModeration?.cases.map((c) => (
            <div key={c.id} className="p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="uppercase font-mono px-2 py-0.5 rounded bg-[#1D121D] border border-border text-[#B68A48]">
                    {c.target_type}
                  </span>
                  <span className="text-[#F5F0E6] font-medium">{c.reason}</span>
                  {c.reported_username && (
                    <span className="font-mono text-[#D8CEC0]">
                      Target: @{c.reported_username} ({c.reported_public_id})
                    </span>
                  )}
                </div>
                <span className={`font-mono text-xs px-2.5 py-0.5 rounded border ${statusStyles[c.status] || ""}`}>
                  {c.status}
                </span>
              </div>
              {c.details && <p className="text-xs text-[#D8CEC0] leading-relaxed">{c.details}</p>}
              {c.appeal_text && (
                <div className="rounded-lg border border-[#B68A48]/35 bg-[#1D121D]/80 p-3 text-xs text-[#F5F0E6]">
                  <strong className="text-[#B68A48]">Appeal ({c.appeal_status}):</strong> {c.appeal_text}
                </div>
              )}
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  placeholder="Moderator notes..."
                  aria-label={`Moderator notes for case ${c.id}`}
                  value={moderatorNote[c.id] ?? c.moderator_notes ?? ""}
                  onChange={(e) => onModeratorNoteChange(c.id, e.target.value)}
                  className="min-h-[40px] flex-1 rounded-lg border border-border bg-[#1D121D] px-3 py-2 text-xs text-[#F5F0E6] placeholder:text-[#D8CEC0]/60"
                />
                <div className="flex flex-wrap gap-2">
                  {c.status === "pending" && (
                    <button
                      type="button"
                      onClick={() => onBackendModerationAction(c.id, "reviewing")}
                      className="min-h-[40px] rounded-lg border border-[#B68A48]/45 px-3 py-1.5 text-xs font-medium text-[#F5F0E6] hover:bg-[#B68A48]/15"
                    >
                      Start Review
                    </button>
                  )}
                  {(c.status === "pending" || c.status === "reviewing" || c.status === "appealed") && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onBackendModerationAction(
                            c.id,
                            "actioned",
                            "moderation_enforced",
                            c.status === "appealed" ? "rejected" : undefined,
                          )
                        }
                        className="min-h-[40px] rounded-lg border border-[#E58B7B]/45 px-3 py-1.5 text-xs font-medium text-[#F2A3A3] hover:bg-[#641E36]/30"
                      >
                        Enforce Action
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onBackendModerationAction(
                            c.id,
                            "dismissed",
                            "dismissed",
                            c.status === "appealed" ? "accepted" : undefined,
                          )
                        }
                        className="min-h-[40px] rounded-lg border border-border px-3 py-1.5 text-xs text-[#D8CEC0] hover:text-[#F5F0E6]"
                      >
                        {c.status === "appealed" ? "Accept Appeal & Dismiss" : "Dismiss"}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}

          {reports?.map((r) => (
            <div key={r.id} className="p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-[#D8CEC0]">
                  {r.reported_post_id && <span>Post: "{(r.post?.content ?? "").slice(0, 60)}…"</span>}
                  {r.reported_user_id && <span>User: @{r.user?.username || "member"}</span>}
                  {r.reported_comment_id && <span className="font-mono">Comment ID: {r.reported_comment_id.slice(0, 8)}…</span>}
                </div>
                <span className={`font-mono text-xs px-2.5 py-0.5 rounded border ${statusStyles[r.status] || ""}`}>
                  {r.status}
                </span>
              </div>
              <p className="text-xs text-[#F5F0E6] leading-relaxed">
                <strong>{r.reason.replace(/_/g, " ")}</strong> — {r.description || "No details provided"}
              </p>
              <div className="flex flex-wrap gap-2">
                {r.status === "pending" && (
                  <button
                    type="button"
                    onClick={() => onUpdateReportStatus(r.id, "reviewing")}
                    className="min-h-[38px] rounded-lg border border-[#B68A48]/45 px-3 py-1.5 text-xs font-medium text-[#F5F0E6] hover:bg-[#B68A48]/15"
                  >
                    Mark Reviewing
                  </button>
                )}
                {(r.status === "pending" || r.status === "reviewing") && (
                  <>
                    <button
                      type="button"
                      onClick={() => onUpdateReportStatus(r.id, "actioned")}
                      className="min-h-[38px] rounded-lg border border-[#E58B7B]/45 px-3 py-1.5 text-xs font-medium text-[#F2A3A3] hover:bg-[#641E36]/30"
                    >
                      Resolve Actioned
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateReportStatus(r.id, "dismissed")}
                      className="min-h-[38px] rounded-lg border border-border px-3 py-1.5 text-xs text-[#D8CEC0] hover:text-[#F5F0E6]"
                    >
                      Dismiss
                    </button>
                  </>
                )}
                {r.reported_user_id && !r.user?.is_banned && (r.status === "pending" || r.status === "reviewing") && (
                  <button
                    type="button"
                    onClick={() => onBanUser(r.reported_user_id!, r.user?.username)}
                    className="min-h-[38px] rounded-lg bg-[#641E36] px-3 py-1.5 text-xs font-medium text-[#F5F0E6] hover:bg-[#7A2643]"
                  >
                    Suspend User
                  </button>
                )}
                {r.reported_post_id && (r.status === "pending" || r.status === "reviewing") && (
                  <button
                    type="button"
                    onClick={() => onRemovePost(r.reported_post_id!)}
                    className="min-h-[38px] rounded-lg bg-[#641E36] px-3 py-1.5 text-xs font-medium text-[#F5F0E6] hover:bg-[#7A2643]"
                  >
                    Remove Post
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
