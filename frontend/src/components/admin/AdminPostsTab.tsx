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
    <div className="admin-tabpanel cosmic-card p-0 overflow-hidden">
      {postsLoading ? (
        <AdminPanelState>Loading posts...</AdminPanelState>
      ) : postsError ? (
        <AdminPanelState tone="error">Failed to load posts.</AdminPanelState>
      ) : !posts?.length ? (
        <AdminPanelState>No posts found.</AdminPanelState>
      ) : (
        <div className="divide-y divide-border/60">
          {posts.map((p) => (
            <div key={p.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs text-primary">@{p.profiles?.username || "anonymous"}</p>
                <p className="text-sm text-foreground mt-1 break-words">{p.content}</p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  {new Date(p.created_at).toLocaleString()} · {p.is_removed ? "Removed" : "Published"}
                </p>
              </div>
              {!p.is_removed && (
                <button
                  type="button"
                  onClick={() => onRemovePost(p.id)}
                  className="shrink-0 rounded-lg border border-destructive/50 px-3 py-1.5 text-xs text-destructive hover:bg-destructive/10"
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
