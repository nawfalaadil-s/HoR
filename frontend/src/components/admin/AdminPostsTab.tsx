import { AdminPanelState } from "@/components/admin/AdminPanelState";
import type { Post } from "@/types";

interface AdminPostsTabProps {
  posts?: Post[];
  postsLoading: boolean;
  postsError: boolean;
  onRemovePost: (postId: string) => void;
}

export function AdminPostsTab({ posts, postsLoading, postsError, onRemovePost }: AdminPostsTabProps) {
  return (
    <div className="admin-tabpanel rounded-2xl border border-border bg-card overflow-hidden">
      {postsLoading ? (
        <AdminPanelState>Loading posts...</AdminPanelState>
      ) : postsError ? (
        <AdminPanelState tone="error">Failed to load posts.</AdminPanelState>
      ) : !posts?.length ? (
        <AdminPanelState>No posts found.</AdminPanelState>
      ) : (
        <div className="divide-y divide-border/60">
          {posts.map((p) => (
            <div key={p.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#1D121D]/35 transition-colors">
              <div className="min-w-0 space-y-1">
                <p className="font-mono text-xs text-[#B68A48]">@{p.profiles?.username || "anonymous"}</p>
                <p className="text-sm text-[#F5F0E6] leading-relaxed break-words">{p.content}</p>
                <p className="font-mono text-xs text-[#D8CEC0] tabular-nums">
                  {new Date(p.created_at).toLocaleString()} · {p.is_removed ? "Removed" : "Published"}
                </p>
              </div>
              {!p.is_removed && (
                <button
                  type="button"
                  onClick={() => onRemovePost(p.id)}
                  className="shrink-0 min-h-[38px] rounded-lg border border-[#E58B7B]/45 px-3.5 py-1.5 text-xs font-medium text-[#F2A3A3] hover:bg-[#641E36]/30"
                >
                  Remove Post
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
