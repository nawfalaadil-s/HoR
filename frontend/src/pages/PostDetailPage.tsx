/**
 * Post Detail Page
 * @route /post/:postId
 * Displays full creation details, comments, likes, and bookmark actions.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useRef, type FormEvent } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowLeft,
  Bookmark,
  Check,
  Edit3,
  Flag,
  Heart,
  MessageCircle,
  Reply,
  Send,
  Share2,
  Shield,
  Trash2,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import {
  parseCreationContent,
  useBookmark,
  useComments,
  useCreateComment,
  useDeleteComment,
  useDeleteCreation,
  useEditCreation,
  useLike,
  usePostDetail,
} from "@/hooks";
import { formatRelativeTime } from "@/utils/utils";
import { GlassCard } from "@/components/GlassCard";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import ReportModal from "@/components/ReportModal";

export default function PostDetailPage() {
  const { postId } = useParams<{ postId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: post, isLoading, error } = usePostDetail(postId);
  const { data: comments = [], isLoading: commentsLoading } = useComments(postId);
  const { liked, toggle: toggleLike } = useLike(postId || "");
  const { bookmarked, toggle: toggleBookmark } = useBookmark(postId || "");
  const editCreation = useEditCreation();
  const deleteCreation = useDeleteCreation();
  const createComment = useCreateComment();
  const deleteComment = useDeleteComment();

  const [commentText, setCommentText] = useState("");
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reportingCommentId, setReportingCommentId] = useState<string | null>(null);
  const commentInputRef = useRef<HTMLInputElement>(null);

  const isOwner = Boolean(user?.id && post?.user_id && user.id === post.user_id);

  const handleShare = async () => {
    if (!post) return;
    const url = `${window.location.origin}/post/${post.id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: "House of Ravana",
          text: post.content.slice(0, 120),
          url,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        toast.success("Post link copied to clipboard");
      }
    } catch {
      toast.error("Could not share post link");
    }
  };

  const startEditing = () => {
    if (!post) return;
    setEditContent(post.content);
    setEditing(true);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!post || !editContent.trim()) return;
    try {
      await editCreation.mutateAsync({ creationId: post.id, content: editContent });
      setEditing(false);
    } catch {
      toast.error("Unable to save changes.");
    }
  };

  const handlePublishDraft = async (contentOverride?: string) => {
    if (!post) return;
    const text = (contentOverride ?? post.content).trim();
    if (!text) return;
    try {
      await editCreation.mutateAsync({
        creationId: post.id,
        content: text,
        is_draft: false,
      });
      setEditing(false);
      toast.success("Draft published to the sanctuary!");
    } catch {
      toast.error("Unable to publish draft.");
    }
  };

  const handleDeletePost = async () => {
    if (!post) return;
    try {
      await deleteCreation.mutateAsync(post.id);
      toast.success("Post deleted");
      navigate("/creations");
    } catch {
      toast.error("Unable to delete post.");
    }
  };

  const handleAddComment = async (e: FormEvent) => {
    e.preventDefault();
    if (!postId || !commentText.trim()) return;
    try {
      await createComment.mutateAsync({ postId, content: commentText });
      setCommentText("");
    } catch {
      toast.error("Unable to post comment.");
    }
  };

  const handleReply = (username?: string) => {
    if (username) {
      setCommentText((prev) => (prev.startsWith(`@${username} `) ? prev : `@${username} ${prev}`));
    }
    commentInputRef.current?.focus();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center px-4">
        <GlassCard className="p-8 text-center max-w-md">
          <h1 className="font-orbitron text-lg font-bold text-cosmic-text mb-2">Post Unavailable</h1>
          <p className="text-sm text-muted-foreground mb-5">
            This post may have been deleted or belongs to a private account you do not follow.
          </p>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="px-4 py-2 rounded-xl bg-card border border-border text-xs hover:text-cosmic-gold"
          >
            Go Back
          </button>
        </GlassCard>
      </div>
    );
  }

  const parsed = parseCreationContent(post.content);

  return (
    <div className="min-h-screen cosmic-bg relative overflow-hidden">
      <BackgroundStars />
      <FloatingOrbs />

      {reporting && (
        <ReportModal creationId={post.id} onClose={() => setReporting(false)} />
      )}
      {reportingCommentId && (
        <ReportModal commentId={reportingCommentId} onClose={() => setReportingCommentId(null)} />
      )}

      <main className="relative z-10 max-w-2xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-5">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 min-h-[44px] px-2 -ml-2 text-xs text-muted-foreground hover:text-cosmic-gold transition-colors"
        >
          <ArrowLeft size={14} /> Back
        </button>

        <GlassCard className="p-4 sm:p-6 space-y-4" glow>
          {/* Author header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate(`/profile/${post.user_id}`)}
              className="flex items-center gap-3 text-left group"
            >
              <div className="w-10 h-10 rounded-full overflow-hidden border border-border bg-cosmic-terracotta/25 flex items-center justify-center shrink-0">
                {post.profiles?.avatar_url ? (
                  <img
                    src={post.profiles.avatar_url}
                    alt={post.profiles.display_name || post.profiles.username || "Author"}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-orbitron text-sm font-bold text-cosmic-gold">
                    {post.profiles?.username?.[0]?.toUpperCase() || "?"}
                  </span>
                )}
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-sm text-cosmic-text group-hover:text-cosmic-gold transition-colors">
                    {post.profiles?.display_name || post.profiles?.username || "Citizen"}
                  </span>
                  {post.profiles?.is_verified && (
                    <Shield size={12} className="text-cosmic-gold" aria-label="Verified" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  @{post.profiles?.username || "user"} · {formatRelativeTime(post.created_at)}
                  {post.updated_at !== post.created_at ? " (edited)" : ""}
                  {post.is_draft && (
                    <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-cosmic-gold/15 text-cosmic-gold border border-cosmic-gold/30">
                      Draft
                    </span>
                  )}
                </p>
              </div>
            </button>

            <div className="flex items-center gap-1.5">
              {isOwner && !editing && (
                <>
                  {post.is_draft && (
                    <button
                      type="button"
                      onClick={() => void handlePublishDraft()}
                      disabled={editCreation.isPending}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cosmic-gold text-cosmic-space text-xs font-semibold hover:opacity-90 disabled:opacity-50"
                    >
                      <Send size={12} /> Publish
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={startEditing}
                    aria-label="Edit post"
                    className="p-2 rounded-lg bg-card border border-border text-muted-foreground hover:text-cosmic-gold"
                  >
                    <Edit3 size={14} />
                  </button>
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      aria-label="Delete post"
                      className="p-2 rounded-lg bg-card border border-border text-muted-foreground hover:text-red-400"
                    >
                      <Trash2 size={14} />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleDeletePost()}
                      disabled={deleteCreation.isPending}
                      className="px-2.5 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold"
                    >
                      Confirm Delete
                    </button>
                  )}
                </>
              )}
              {!isOwner && user && (
                <button
                  type="button"
                  onClick={() => setReporting(true)}
                  aria-label="Report post"
                  className="p-2 rounded-lg bg-card border border-border text-muted-foreground hover:text-cosmic-terracotta"
                >
                  <Flag size={14} />
                </button>
              )}
            </div>
          </div>

          {/* Post body or inline edit form */}
          {post.is_removed ? (
            <p className="text-sm italic text-muted-foreground">
              This post was removed by moderation{post.removed_reason ? `: ${post.removed_reason}` : "."}
            </p>
          ) : editing ? (
            <form onSubmit={(e) => void handleSaveEdit(e)} className="space-y-3">
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                rows={5}
                aria-label="Edit post content"
                className="w-full p-3 rounded-xl bg-card border border-border text-sm text-cosmic-text focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={editCreation.isPending || !editContent.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cosmic-terracotta text-cosmic-space text-xs font-semibold disabled:opacity-50"
                >
                  <Check size={14} /> Save
                </button>
                {post.is_draft && (
                  <button
                    type="button"
                    onClick={() => void handlePublishDraft(editContent)}
                    disabled={editCreation.isPending || !editContent.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cosmic-gold text-cosmic-space text-xs font-semibold disabled:opacity-50"
                  >
                    <Send size={14} /> Save & Publish
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="px-4 py-2 rounded-xl border border-border text-xs"
                >
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              {parsed.title && (
                <h1 className="font-orbitron text-lg font-bold text-cosmic-text">{parsed.title}</h1>
              )}
              <p className="text-sm leading-relaxed text-cosmic-text/90 whitespace-pre-wrap">
                {parsed.content}
              </p>
              {post.image_url && (
                <img
                  src={post.image_url}
                  alt={parsed.title || "Post media"}
                  loading="lazy"
                  className="w-full rounded-xl object-cover max-h-96 border border-border"
                />
              )}
            </div>
          )}

          {/* Engagement bar */}
          <div className="flex items-center justify-between pt-3 border-t border-border text-xs text-muted-foreground">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={toggleLike}
                aria-label={liked ? "Unlike post" : "Like post"}
                className={`inline-flex items-center gap-1.5 transition-colors ${
                  liked ? "text-cosmic-terracotta" : "hover:text-cosmic-terracotta"
                }`}
              >
                <Heart size={15} className={liked ? "fill-current" : ""} />
                <span>{post.likes_count}</span>
              </button>
              <span className="inline-flex items-center gap-1.5">
                <MessageCircle size={15} />
                <span>{comments.length || post.comments_count}</span>
              </span>
              <button
                type="button"
                onClick={() => void handleShare()}
                aria-label="Share post"
                className="inline-flex items-center gap-1.5 hover:text-cosmic-gold transition-colors"
              >
                <Share2 size={15} />
                <span>Share</span>
              </button>
            </div>

            <button
              type="button"
              onClick={toggleBookmark}
              aria-label={bookmarked ? "Remove bookmark" : "Bookmark post"}
              className={`inline-flex items-center gap-1.5 transition-colors ${
                bookmarked ? "text-cosmic-gold" : "hover:text-cosmic-gold"
              }`}
            >
              <Bookmark size={15} className={bookmarked ? "fill-current" : ""} />
              <span>{bookmarked ? "Saved" : "Save"}</span>
            </button>
          </div>
        </GlassCard>

        {/* Comments & Replies */}
        <GlassCard className="p-5 space-y-4">
          <h2 className="font-orbitron text-sm font-bold text-cosmic-text">
            Comments ({comments.length})
          </h2>

          {user && (
            <form onSubmit={(e) => void handleAddComment(e)} className="flex items-center gap-2">
              <input
                ref={commentInputRef}
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment or reply..."
                aria-label="Write a comment"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-card border border-border text-sm text-cosmic-text placeholder:text-muted-foreground focus:outline-none"
              />
              <button
                type="submit"
                disabled={!commentText.trim() || createComment.isPending}
                aria-label="Submit comment"
                className="p-2.5 rounded-xl bg-cosmic-terracotta text-cosmic-space disabled:opacity-50"
              >
                <Send size={15} />
              </button>
            </form>
          )}

          {commentsLoading ? (
            <p className="text-xs text-muted-foreground py-4 text-center">Loading comments…</p>
          ) : comments.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">
              No comments yet. Start the conversation.
            </p>
          ) : (
            <div className="space-y-3">
              {comments.map((c) => {
                const isOwnComment = user?.id === c.user_id;
                const username = c.profiles?.username;
                return (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl bg-card/60 border border-border/60 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/profile/${c.user_id}`)}
                        className="text-xs font-semibold text-cosmic-text hover:text-cosmic-gold"
                      >
                        {c.profiles?.display_name || username || "Citizen"}{" "}
                        {username ? <span className="text-muted-foreground font-normal">@{username}</span> : null}
                      </button>
                      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                        <span>{formatRelativeTime(c.created_at)}</span>
                        {user && (
                          <button
                            type="button"
                            onClick={() => handleReply(username)}
                            aria-label={`Reply to ${username || "comment"}`}
                            className="inline-flex items-center gap-1 hover:text-cosmic-gold"
                          >
                            <Reply size={12} /> Reply
                          </button>
                        )}
                        {user && !isOwnComment && (
                          <button
                            type="button"
                            onClick={() => setReportingCommentId(c.id)}
                            aria-label="Report comment"
                            className="hover:text-cosmic-terracotta"
                          >
                            <Flag size={12} />
                          </button>
                        )}
                        {isOwnComment && (
                          <button
                            type="button"
                            onClick={() => void deleteComment.mutateAsync({ commentId: c.id, postId: post.id })}
                            aria-label="Delete comment"
                            className="hover:text-red-400"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-cosmic-text/85 whitespace-pre-wrap">{c.content}</p>
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>
      </main>
    </div>
  );
}
