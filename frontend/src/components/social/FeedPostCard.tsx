// Developer: Nawfal Aadil S (Co-Founder)
import { useRef, useState, type FormEvent, type TouchEvent } from "react";
import { toast } from "sonner";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Flag,
  Globe,
  Heart,
  Lock,
  MessageCircle,
  Send,
  Share2,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";
import {
  addPostComment,
  deleteFeedPost,
  deletePostComment,
  listPostComments,
  reportFeedPost,
  togglePostBookmark,
  togglePostLike,
  type FeedCommentItem,
  type FeedPostItem,
} from "@/services/feedApi";
import { formatRelativeTime } from "@/utils/utils";

interface FeedPostCardProps {
  post: FeedPostItem;
  currentBackendUserId: number | null;
  onUpdated: () => Promise<void> | void;
}

export default function FeedPostCard({ post, currentBackendUserId, onUpdated }: FeedPostCardProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const [liked, setLiked] = useState(post.liked_by_me);
  const [likesCount, setLikesCount] = useState(post.likes_count);
  const [bookmarked, setBookmarked] = useState(post.bookmarked_by_me);
  const [showHeartBurst, setShowHeartBurst] = useState(false);

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<FeedCommentItem[]>(post.recent_comments);
  const [commentsCount, setCommentsCount] = useState(post.comments_count);
  const [commentDraft, setCommentDraft] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);
  const [reportingOpen, setReportingOpen] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const isOwner = currentBackendUserId !== null && post.author_id === currentBackendUserId;
  const authorName = post.author?.display_name || post.author?.username || "Sanctuary Member";

  const handleLikeToggle = async () => {
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikesCount((c) => Math.max(0, c + (nextLiked ? 1 : -1)));
    try {
      const res = await togglePostLike(post.id);
      setLiked(res.liked);
      setLikesCount(res.likes_count);
    } catch {
      setLiked(!nextLiked);
      setLikesCount(post.likes_count);
    }
  };

  const handleDoubleTapLike = async () => {
    setShowHeartBurst(true);
    window.setTimeout(() => setShowHeartBurst(false), 650);
    if (!liked) await handleLikeToggle();
  };

  const handleBookmark = async () => {
    const prev = bookmarked;
    setBookmarked(!prev);
    try {
      const res = await togglePostBookmark(post.id);
      setBookmarked(res.bookmarked);
    } catch {
      setBookmarked(prev);
    }
  };

  const openCommentsDrawer = async () => {
    const nextOpen = !commentsOpen;
    setCommentsOpen(nextOpen);
    if (nextOpen) {
      try {
        const loaded = await listPostComments(post.id);
        setComments(loaded);
      } catch {
        // Keep recent comments preview
      }
    }
  };

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!commentDraft.trim() || submittingComment) return;
    setSubmittingComment(true);
    try {
      const res = await addPostComment(post.id, commentDraft.trim());
      setComments((prev) => [...prev, res.comment]);
      setCommentsCount(res.comments_count);
      setCommentDraft("");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not post comment");
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleDeleteComment = async (cid: string) => {
    try {
      await deletePostComment(cid);
      setComments((prev) => prev.filter((c) => c.id !== cid));
      setCommentsCount((c) => Math.max(0, c - 1));
    } catch {
      toast.error("Could not delete comment");
    }
  };

  const handleDeletePost = async () => {
    try {
      await deleteFeedPost(post.id);
      toast.success("Post deleted");
      await onUpdated();
    } catch {
      toast.error("Could not delete post");
    }
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/feed?post=${post.id}`;
    try {
      await navigator.clipboard?.writeText(shareUrl);
      toast.success("Post link copied!");
    } catch {
      toast.info(shareUrl);
    }
  };

  const handleReportPost = async (reason: string) => {
    try {
      await reportFeedPost(post.id, reason);
      toast.success("Post reported to sanctuary moderators");
      setReportingOpen(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not submit report");
    }
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || post.media_urls.length <= 1) return;
    const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
    touchStartX.current = null;
    if (dx < -40) setSlideIdx((i) => Math.min(post.media_urls.length - 1, i + 1));
    else if (dx > 40) setSlideIdx((i) => Math.max(0, i - 1));
  };

  const VisibilityIcon = post.visibility === "private" ? Lock : post.visibility === "guild" ? Users : Globe;

  return (
    <article className="feed-card-auto rounded-2xl border border-border bg-card overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <AnonymousAvatar username={post.author?.username} avatarUrl={post.author?.avatar_url} size={38} />
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{authorName}</p>
            <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <span>{formatRelativeTime(post.created_at)}</span>
              <span>·</span>
              <VisibilityIcon size={11} aria-hidden="true" />
              <span className="capitalize">{post.visibility}</span>
            </p>
          </div>
        </div>
        {isOwner ? (
          <button
            type="button"
            onClick={() => void handleDeletePost()}
            aria-label="Delete post"
            className="min-h-10 min-w-10 p-2 rounded-lg text-muted-foreground hover:text-destructive inline-flex items-center justify-center"
          >
            <Trash2 size={16} />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setReportingOpen((v) => !v)}
            aria-label="Report post"
            className="min-h-10 min-w-10 p-2 rounded-lg text-muted-foreground hover:text-amber-400 inline-flex items-center justify-center"
          >
            <Flag size={15} />
          </button>
        )}
      </div>

      {reportingOpen && !isOwner && (
        <div className="px-4 py-2.5 bg-muted/40 border-y border-border flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-muted-foreground font-medium">Report post:</span>
          <div className="flex flex-wrap gap-1.5">
            {["Spam or scam", "Harassment", "Unsafe content"].map((reason) => (
              <button
                key={reason}
                type="button"
                onClick={() => void handleReportPost(reason)}
                className="min-h-9 px-2.5 py-1 rounded-lg border border-border bg-background hover:border-amber-400/50 text-xs"
              >
                {reason}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Media Carousel */}
      {post.media_urls.length > 0 && (
        <div
          className="relative bg-black/90 aspect-[4/3] flex items-center justify-center select-none overflow-hidden touch-pan-y"
          onDoubleClick={() => void handleDoubleTapLike()}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <img
            src={post.media_urls[slideIdx]}
            alt={post.caption || "Feed post image"}
            className="w-full h-full object-contain"
          />
          {showHeartBurst && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <Heart size={64} className="text-rose-500 fill-rose-500 animate-ping" />
            </div>
          )}
          {post.media_urls.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
                disabled={slideIdx === 0}
                aria-label="Previous image"
                className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 text-white disabled:opacity-30"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => setSlideIdx((i) => Math.min(post.media_urls.length - 1, i + 1))}
                disabled={slideIdx === post.media_urls.length - 1}
                aria-label="Next image"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 text-white disabled:opacity-30"
              >
                <ChevronRight size={18} />
              </button>
              <div className="absolute bottom-2 inset-x-0 flex justify-center gap-1.5">
                {post.media_urls.map((_, i) => (
                  <span
                    key={i}
                    className={`w-1.5 h-1.5 rounded-full ${i === slideIdx ? "bg-cosmic-gold" : "bg-white/40"}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Actions & Caption */}
      <div className="p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => void handleLikeToggle()}
              aria-label={liked ? "Unlike post" : "Like post"}
              className={`inline-flex items-center gap-1.5 text-xs font-medium ${liked ? "text-rose-400" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Heart size={18} className={liked ? "fill-rose-400" : ""} />
              <span>{likesCount}</span>
            </button>
            <button
              type="button"
              onClick={() => void openCommentsDrawer()}
              aria-label="Toggle comments"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <MessageCircle size={18} />
              <span>{commentsCount}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleShare()}
              aria-label="Share post"
              className="text-muted-foreground hover:text-foreground"
            >
              <Share2 size={17} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => void handleBookmark()}
            aria-label={bookmarked ? "Remove bookmark" : "Bookmark post"}
            className={bookmarked ? "text-cosmic-gold" : "text-muted-foreground hover:text-foreground"}
          >
            <Bookmark size={18} className={bookmarked ? "fill-cosmic-gold" : ""} />
          </button>
        </div>

        {post.caption && (
          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
            <span className="font-semibold mr-1.5">@{post.author?.username || "member"}</span>
            {post.caption}
          </p>
        )}

        {commentsOpen && (
          <div className="pt-3 border-t border-border space-y-2.5 max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-50 max-sm:bg-card max-sm:p-4 max-sm:rounded-t-2xl max-sm:max-h-[75dvh] max-sm:overflow-y-auto max-sm:shadow-2xl max-sm:safe-area-pb">
            <div className="flex items-center justify-between sm:hidden pb-2 border-b border-border/60">
              <span className="text-xs font-semibold">Comments ({commentsCount})</span>
              <button
                type="button"
                onClick={() => setCommentsOpen(false)}
                aria-label="Close comments drawer"
                className="min-h-10 min-w-10 p-1.5 rounded-lg inline-flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>
            {comments.length === 0 ? (
              <p className="text-xs text-muted-foreground">No comments yet.</p>
            ) : (
              comments.map((c) => (
                <div key={c.id} className="flex items-start justify-between gap-2 text-xs">
                  <p>
                    <span className="font-semibold mr-1.5">@{c.author?.username || "member"}</span>
                    <span>{c.content}</span>
                  </p>
                  {(c.user_id === currentBackendUserId || isOwner) && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteComment(c.id)}
                      aria-label="Delete comment"
                      className="text-muted-foreground hover:text-destructive shrink-0"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              ))
            )}

            <form onSubmit={handleAddComment} className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={commentDraft}
                onChange={(e) => setCommentDraft(e.target.value)}
                placeholder="Add a comment..."
                className="flex-1 px-3 py-1.5 rounded-lg border border-border bg-background text-xs"
              />
              <button
                type="submit"
                disabled={submittingComment || !commentDraft.trim()}
                aria-label="Submit comment"
                className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
              >
                <Send size={13} />
              </button>
            </form>
          </div>
        )}
      </div>
    </article>
  );
}
