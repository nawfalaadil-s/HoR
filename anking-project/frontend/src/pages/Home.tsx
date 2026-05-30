import { useState, useCallback } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useFeedPosts, useCreatePost, useLike, useBookmark } from "@/hooks";
import { formatRelativeTime } from "@/lib/utils";
import { Heart, MessageCircle, Bookmark, Image, Send, Flag, AlertTriangle, Sparkles, Star } from "lucide-react";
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
      <div className="cosmic-card p-5 flex items-center gap-3 opacity-60">
        <AlertTriangle size={16} className="text-cosmic-gold shrink-0" />
        <p className="text-sm text-cosmic-text/60 italic">
          This post was removed for violating community guidelines.
        </p>
      </div>
    );
  }

  return (
    <>
      <article className="cosmic-card p-5 animate-fade-in group transition-all duration-300 hover:transform hover:scale-[1.02] hover:border-cosmic-gold/30">
        {/* Author */}
        <div className="flex items-center gap-3 mb-4">
          <button 
            onClick={() => navigate(`/profile/${post.user_id}`)}
            className="w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 overflow-hidden shrink-0 ring-1 ring-cosmic-gold/20 transition-all duration-300 hover:ring-cosmic-gold/50"
            aria-label="View profile"
          >
            {post.profiles?.avatar_url
              ? <img src={post.profiles.avatar_url} className="w-full h-full object-cover" alt="" />
              : <div className="w-full h-full flex items-center justify-center text-cosmic-gold text-sm font-bold font-orbitron">
                {post.profiles?.username?.[0]?.toUpperCase()}
              </div>
            }
          </button>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-cosmic-text flex items-center gap-1">
              {post.profiles?.display_name || post.profiles?.username}
              {post.profiles?.is_verified && (
                <span className="inline-flex items-center">
                  <Star size={12} className="text-cosmic-gold fill-cosmic-gold" />
                </span>
              )}
            </p>
            <div className="flex items-center gap-2">
              <p className="text-xs text-cosmic-text/50 font-mono">
                @{post.profiles?.username}
              </p>
              <span className="w-1 h-1 rounded-full bg-cosmic-text/30" />
              <p className="text-xs text-cosmic-text/40">
                {formatRelativeTime(post.created_at)}
              </p>
            </div>
          </div>
          {/* Report button */}
          <button 
            onClick={() => setReporting(true)}
            aria-label="Report post"
            className="p-2 rounded-xl text-cosmic-text/40 hover:text-cosmic-terracotta hover:bg-cosmic-terracotta/10 transition-all duration-300 opacity-0 group-hover:opacity-100"
          >
            <Flag size={14} />
          </button>
        </div>

        {/* Content */}
        <p className="text-sm leading-relaxed mb-4 whitespace-pre-wrap text-cosmic-text/80">
          {post.content}
        </p>
        {post.image_url && (
          <div className="relative rounded-2xl overflow-hidden mb-4">
            <img 
              src={post.image_url} 
              alt="" 
              className="w-full rounded-2xl object-cover max-h-80 border border-cosmic-gold/10 transition-all duration-500 hover:scale-105" 
            />
            <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space/50 to-transparent pointer-events-none" />
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 -mx-1 pt-2 border-t border-cosmic-gold/10">
          <button 
            onClick={() => toggleLike()}
            aria-label={liked ? "Unlike" : "Like"}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-all duration-300
              ${liked ? "text-cosmic-terracotta bg-cosmic-terracotta/15" : "text-cosmic-text/40 hover:text-cosmic-terracotta hover:bg-cosmic-terracotta/10"}`}>
            <Heart size={16} className={liked ? "fill-current" : ""} />
            <span>{post.likes_count}</span>
          </button>
          <button 
            aria-label="Comments"
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-cosmic-text/40 hover:text-cosmic-gold hover:bg-cosmic-gold/10 transition-all duration-300">
            <MessageCircle size={16} />
            <span>{post.comments_count}</span>
          </button>
          <button 
            onClick={() => setReporting(true)}
            aria-label="Report post"
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-cosmic-text/40 hover:text-cosmic-terracotta hover:bg-cosmic-terracotta/10 transition-all duration-300">
            <Flag size={14} />
          </button>
          <button 
            onClick={() => toggleBookmark()}
            aria-label={bookmarked ? "Remove bookmark" : "Bookmark"}
            className={`ml-auto px-3 py-2 rounded-xl text-sm transition-all duration-300
              ${bookmarked ? "text-cosmic-gold bg-cosmic-gold/15" : "text-cosmic-text/40 hover:text-cosmic-gold hover:bg-cosmic-gold/10"}`}>
            <Bookmark size={16} className={bookmarked ? "fill-current" : ""} />
          </button>
        </div>

        {/* Planetary ring decoration */}
        <div className="absolute -top-2 -right-2 w-16 h-16 opacity-0 group-hover:opacity-20 transition-opacity duration-500">
          <div className="absolute inset-0 rounded-full border border-cosmic-gold/30 animate-spin-slow" />
          <div className="absolute inset-2 rounded-full border border-cosmic-terracotta/20 animate-spin-slower" />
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
    <div className="cosmic-card p-5 transition-all duration-300 hover:border-cosmic-gold/30">
      <div className="flex gap-3">
        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 shrink-0 overflow-hidden ring-1 ring-cosmic-gold/20">
          {profile?.avatar_url
            ? <img src={profile.avatar_url} className="w-full h-full object-cover" alt="" />
            : <div className="w-full h-full flex items-center justify-center text-cosmic-gold font-bold font-orbitron text-sm">
              {profile?.username?.[0]?.toUpperCase()}
            </div>
          }
        </div>
        <div className="flex-1">
          <textarea 
            value={content} 
            onChange={e => setContent(e.target.value)}
            placeholder="Share your cosmic thoughts..." 
            rows={3} 
            aria-label="Post content"
            className="w-full bg-transparent text-sm resize-none focus:outline-none placeholder:text-cosmic-text/30 text-cosmic-text/80 font-light" 
          />
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-cosmic-gold/10">
            <button 
              aria-label="Add image"
              className="text-cosmic-text/40 hover:text-cosmic-gold transition-all duration-300 p-2 rounded-xl hover:bg-cosmic-gold/10">
              <Image size={18} />
            </button>
            <button 
              onClick={submit} 
              disabled={!content.trim() || isPending}
              className="flex items-center gap-2 px-5 py-2 rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space text-sm font-semibold disabled:opacity-50 hover:shadow-lg hover:shadow-cosmic-gold/20 transition-all duration-300">
              <Send size={14} /> 
              <span className="font-orbitron text-xs tracking-wider">POST</span>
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
      <div className="min-h-screen cosmic-bg">
        {/* Animated stars background */}
        <div className="stars-container">
          <div className="star" />
          <div className="star" />
          <div className="star" />
          <div className="star" />
          <div className="star" />
          <div className="star" />
          <div className="star" />
          <div className="star" />
          <div className="star" />
          <div className="star" />
        </div>
        
        <div className="max-w-2xl mx-auto px-4 py-8 relative z-10">
          {/* Header with cosmic flair */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center animate-pulse-glow">
                  <Sparkles size={18} className="text-cosmic-space" />
                </div>
                <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-cosmic-gold animate-ping-slow" />
              </div>
              <h1 className="text-2xl font-bold font-orbitron tracking-wider bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent">
                COSMIC FEED
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-cosmic-text/40 font-mono tracking-wider">
                {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
            </div>
          </div>
          
          <div className="flex flex-col gap-5">
            <CreatePost />
            
            {isLoading && Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="cosmic-card p-5">
                <div className="flex gap-3 mb-4">
                  <div className="skeleton-glass w-10 h-10 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton-glass h-3 w-28" />
                    <div className="skeleton-glass h-2 w-20" />
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="skeleton-glass h-3 w-full" />
                  <div className="skeleton-glass h-3 w-3/4" />
                </div>
              </div>
            ))}
            
            {!isLoading && !posts?.length && (
              <div className="cosmic-card p-12 text-center">
                <div className="relative w-20 h-20 mx-auto mb-4">
                  <div className="absolute inset-0 rounded-full bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20 animate-pulse" />
                  <Sparkles size={32} className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-cosmic-gold" />
                </div>
                <p className="text-cosmic-text/60 text-sm font-light tracking-wide">
                  No posts yet. Be the first to share something cosmic! ✨
                </p>
              </div>
            )}
            
            {posts?.map(post => <PostCard key={post.id} post={post} />)}
          </div>
        </div>
      </div>
    </MotionWrapper>
  );
}