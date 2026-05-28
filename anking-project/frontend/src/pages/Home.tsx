import { useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useFeedPosts, useCreatePost, useLike, useBookmark } from "@/hooks";
import { formatRelativeTime } from "@/lib/utils";
import { Heart, MessageCircle, Bookmark, Image, Send, Flag, AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ReportModal from "@/components/ReportModal";
import { MotionWrapper } from "@/components/MotionWrapper";
import type { Post } from "@/types";

// ─── Post card ────────────────────────────────────────────────────────────────
function PostCard({ post }: { post: Post }) {
  const navigate = useNavigate();
  const { liked, toggle: toggleLike } = useLike(post.id);
  const { bookmarked, toggle: toggleBookmark } = useBookmark(post.id);
  const [reporting, setReporting] = useState(false);

  // Removed posts show a tombstone
  if (post.is_removed) {
    return (
      <div className="post-card p-4 flex items-center gap-3 opacity-60">
        <AlertTriangle size={16} className="text-muted-foreground shrink-0" />
        <p className="text-sm text-muted-foreground italic">
          This post was removed for violating community guidelines.
        </p>
      </div>
    );
  }

  return (
    <>
      <article className="post-card p-4 animate-fade-in">
        {/* Author */}
        <div className="flex items-center gap-3 mb-3">
          <button onClick={() => navigate(`/profile/${post.user_id}`)}
            className="w-9 h-9 rounded-full bg-primary/20 overflow-hidden shrink-0"
            aria-label="View profile">
            {post.profiles?.avatar_url
              ? <img src={post.profiles.avatar_url} className="w-full h-full object-cover" alt="" />
              : <div className="w-full h-full flex items-center justify-center text-primary text-sm font-bold">
                {post.profiles?.username?.[0]?.toUpperCase()}
              </div>
            }
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">
              {post.profiles?.display_name || post.profiles?.username}
              {post.profiles?.is_verified && <span className="ml-1 text-primary text-xs">✓</span>}
            </p>
            <p className="text-xs text-muted-foreground">
              @{post.profiles?.username} · {formatRelativeTime(post.created_at)}
            </p>
          </div>
          {/* Report button */}
          <button onClick={() => setReporting(true)}
            aria-label="Report post"
            className="p-1.5 rounded-lg text-muted-foreground hover:text-red-400 hover:bg-red-400/10 transition-colors opacity-0 group-hover:opacity-100">
            <Flag size={13} />
          </button>
        </div>

        {/* Content */}
        <p className="text-sm leading-relaxed mb-3 whitespace-pre-wrap">{post.content}</p>
        {post.image_url && (
          <img src={post.image_url} alt="" className="w-full rounded-xl object-cover max-h-72 mb-3 border border-border/40" />
        )}

        {/* Actions */}
        <div className="flex items-center gap-1 -mx-1">
          <button onClick={() => toggleLike()}
            aria-label={liked ? "Unlike" : "Like"}
            className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-sm transition-colors
              ${liked ? "text-red-400 bg-red-400/10" : "text-muted-foreground hover:text-red-400 hover:bg-red-400/10"}`}>
            <Heart size={16} className={liked ? "fill-current" : ""} />
            <span>{post.likes_count}</span>
          </button>
          <button aria-label="Comments"
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors">
            <MessageCircle size={16} />
            <span>{post.comments_count}</span>
          </button>
          <button onClick={() => setReporting(true)}
            aria-label="Report post"
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-sm text-muted-foreground hover:text-red-400 hover:bg-red-400/10 transition-colors">
            <Flag size={14} />
          </button>
          <button onClick={() => toggleBookmark()}
            aria-label={bookmarked ? "Remove bookmark" : "Bookmark"}
            className={`ml-auto px-2 py-1.5 rounded-lg text-sm transition-colors
              ${bookmarked ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-primary hover:bg-primary/10"}`}>
            <Bookmark size={16} className={bookmarked ? "fill-current" : ""} />
          </button>
        </div>
      </article>

      {reporting && (
        <ReportModal postId={post.id} onClose={() => setReporting(false)} />
      )}
    </>
  );
}

// ─── Create post ──────────────────────────────────────────────────────────────
function CreatePost() {
  const { profile } = useAuth();
  const [content, setContent] = useState("");
  const { mutate, isPending } = useCreatePost();

  const submit = useCallback(() => {
    if (!content.trim()) return;
    mutate({ content: content.trim() }, { onSuccess: () => setContent("") });
  }, [content, mutate]);

  return (
    <div className="post-card p-4">
      <div className="flex gap-3">
        <div className="w-9 h-9 rounded-full bg-primary/20 shrink-0 overflow-hidden">
          {profile?.avatar_url
            ? <img src={profile.avatar_url} className="w-full h-full object-cover" alt="" />
            : <div className="w-full h-full flex items-center justify-center text-primary font-bold">
              {profile?.username?.[0]?.toUpperCase()}
            </div>
          }
        </div>
        <div className="flex-1">
          <textarea value={content} onChange={e => setContent(e.target.value)}
            placeholder="What's on your mind?" rows={3} aria-label="Post content"
            className="w-full bg-transparent text-sm resize-none focus:outline-none placeholder:text-muted-foreground" />
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-border/40">
            <button aria-label="Add image"
              className="text-muted-foreground hover:text-primary transition-colors p-1.5 rounded-lg hover:bg-primary/10">
              <Image size={18} />
            </button>
            <button onClick={submit} disabled={!content.trim() || isPending}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-primary text-black text-sm font-semibold disabled:opacity-50 hover:bg-primary/90 transition-colors">
              <Send size={14} /> Post
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function Home() {
  const { data: posts, isLoading } = useFeedPosts();

  return (
    <MotionWrapper>
      <div className="max-w-2xl mx-auto px-4 py-6">
        <h1 className="text-xl font-bold mb-5">Home</h1>
        <div className="flex flex-col gap-4">
          <CreatePost />
          {isLoading && Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="post-card p-4">
              <div className="flex gap-3 mb-3">
                <div className="skeleton w-9 h-9 rounded-full" />
                <div className="flex-1 space-y-2">
                  <div className="skeleton h-3 w-28" />
                  <div className="skeleton h-2 w-20" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="skeleton h-3 w-full" />
                <div className="skeleton h-3 w-3/4" />
              </div>
            </div>
          ))}
          {!isLoading && !posts?.length && (
            <p className="text-center text-muted-foreground py-16 text-sm">No posts yet. Be the first! 👋</p>
          )}
          {posts?.map(post => <PostCard key={post.id} post={post} />)}
        </div>
      </div>
    </MotionWrapper>
  );
}

