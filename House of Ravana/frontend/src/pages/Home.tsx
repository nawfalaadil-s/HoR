import { useState, useCallback, useRef, useEffect, memo } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useFeedCreationsInfinite, useCreateCreation, useLike, useBookmark, useFeedNewCreationsCount, useFeedRealtime, FEED_FILTER_LABELS } from "@/hooks";
import { useLivingDashboard, useDailyPurpose, useRecommendations } from "@/hooks/useLivingEngine";
import type { FeedFilter } from "@/hooks";
import { formatRelativeTime } from "@/lib/utils";
import { Heart, MessageCircle, Bookmark, Image, Send, Flag, AlertTriangle, Sparkles, Star, RefreshCw, Compass, Target, Lightbulb } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import ReportModal from "@/components/ReportModal";
import { MotionWrapper } from "@/components/MotionWrapper";
import type { Post } from "@/types";

// ─── Feed filter ─────────────────────────────────────────────────────────────
const FILTERS: FeedFilter[] = ["all", "trending", "latest", "following"];

// ─── Infinite scroll sentinel ─────────────────────────────────────────────────
function InfiniteScrollSentinel({ onVisible, disabled }: { onVisible: () => void; disabled: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (disabled || !ref.current) return;
    const el = ref.current;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onVisible();
      },
      { rootMargin: "400px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [disabled, onVisible]);

  return <div ref={ref} className="h-4" />;
}

// ─── New creations banner ────────────────────────────────────────────────────
function NewCreationsBanner({ count, onRefresh }: { count: number; onRefresh: () => void }) {
  if (count === 0) return null;

  return (
    <button
      onClick={onRefresh}
      className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-cosmic-terracotta/20 border border-border text-cosmic-gold text-sm font-medium hover:bg-cosmic-terracotta/30 transition-colors duration-300 group"
    >
      <Sparkles size={16} className="" />
      <span>{count} new {count === 1 ? "creation" : "creations"} — tap to view</span>
      <RefreshCw size={14} className="group-hover:rotate-180 transition-transform duration-500" />
    </button>
  );
}

// ─── Feed filter bar ─────────────────────────────────────────────────────────
function FeedFilterBar({ active, onChange }: { active: FeedFilter; onChange: (f: FeedFilter) => void }) {
  return (
    <div className="flex gap-1.5 p-1 rounded-2xl bg-card border border-border overflow-x-auto no-scrollbar" role="group" aria-label="Feed filter">
      {FILTERS.map((f) => {
        const isActive = f === active;
        return (
          <button
            key={f}
            onClick={() => onChange(f)}
            aria-pressed={isActive}
            className={`
 flex-1 whitespace-nowrap px-3 py-2 rounded-xl text-xs font-orbitron transition-all duration-300
              ${isActive
                ? "bg-cosmic-terracotta/30 text-cosmic-gold border border-border  "
                : "text-muted-foreground hover:text-cosmic-text/70 border border-transparent"
              }
            `}
          >
            {FEED_FILTER_LABELS[f]}
          </button>
        );
      })}
    </div>
  );
}

// ─── Better loading skeleton ──────────────────────────────────────────────────
function FeedSkeleton() {
  return (
    <div className="space-y-5">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="cosmic-card p-5 ">
          <div className="flex gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-cosmic-terracotta/10 skeleton-shimmer" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-28 rounded-full bg-cosmic-text/5 skeleton-shimmer" />
              <div className="h-2 w-20 rounded-full bg-cosmic-text/5 skeleton-shimmer" />
            </div>
          </div>
          <div className="space-y-2 mb-4">
            <div className="h-3 w-full rounded-full bg-cosmic-text/5 skeleton-shimmer" />
            <div className="h-3 w-3/4 rounded-full bg-cosmic-text/5 skeleton-shimmer" />
          </div>
          <div className="flex gap-4 pt-2 border-t border-border">
            <div className="h-3 w-12 rounded-full bg-cosmic-text/5 skeleton-shimmer" />
            <div className="h-3 w-12 rounded-full bg-cosmic-text/5 skeleton-shimmer" />
            <div className="h-3 w-12 rounded-full bg-cosmic-text/5 skeleton-shimmer ml-auto" />
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Better empty feed ────────────────────────────────────────────────────────
const FeedEmpty = memo(function FeedEmpty({ filter }: { filter: FeedFilter }) {
  const navigate = useNavigate();

  const config: Record<FeedFilter, { emoji: string; title: string; subtitle: string; cta: { label: string; action: () => void }[] }> = {
    all: {
      emoji: "🌌",
      title: "No creations yet",
      subtitle: "Be the first to create something cosmic!",
      cta: [
        { label: "Create your first idea", action: () => document.querySelector<HTMLTextAreaElement>("textarea")?.focus() },
        { label: "Explore trending", action: () => navigate("/explore") },
        { label: "Find people to follow", action: () => navigate("/explore") },
      ],
    },
    trending: {
      emoji: "🔥",
      title: "No trending creations",
      subtitle: "Creations with high engagement will appear here",
      cta: [
        { label: "View all creations", action: () => navigate("/home") },
        { label: "Create something", action: () => document.querySelector<HTMLTextAreaElement>("textarea")?.focus() },
      ],
    },
    latest: {
      emoji: "⏰",
      title: "No recent creations",
      subtitle: "Check back later or follow more people",
      cta: [
        { label: "View all creations", action: () => navigate("/home") },
        { label: "Explore trending", action: () => navigate("/explore") },
      ],
    },
    following: {
      emoji: "👥",
      title: "Your feed is quiet",
      subtitle: "Follow more people to see their creations here",
      cta: [
        { label: "Discover users", action: () => navigate("/explore") },
        { label: "View all creations", action: () => navigate("/home") },
      ],
    },
  };

  const c = config[filter];

  return (
    <div className="cosmic-card p-12 text-center">
      <div className="relative w-24 h-24 mx-auto mb-4">
        <div className="absolute inset-0 rounded-full bg-cosmic-terracotta/20 " />
        <span className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-3xl">
          {c.emoji}
        </span>
      </div>
      <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">{c.title}</h3>
      <p className="text-muted-foreground text-sm font-light tracking-wide mb-6">
        {c.subtitle}
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        {c.cta.map((btn, idx) => (
          <button
            key={idx}
            onClick={btn.action}
 className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-cosmic-terracotta text-cosmic-space text-xs font-semibold font-orbitron transition-all duration-300"
          >
            {btn.label}
          </button>
        ))}
      </div>
    </div>
  );
});

// ─── Creation card ────────────────────────────────────────────────────────────
const CreationCard = memo(function CreationCard({ post }: { post: Post }) {
  const navigate = useNavigate();
  const { liked, toggle: toggleLike } = useLike(post.id);
  const { bookmarked, toggle: toggleBookmark } = useBookmark(post.id);
  const [reporting, setReporting] = useState(false);

  // Removed creations show a tombstone
  if (post.is_removed) {
    return (
      <div className="cosmic-card p-5 flex items-center gap-3 opacity-60">
        <AlertTriangle size={16} className="text-cosmic-gold shrink-0" />
        <p className="text-sm text-muted-foreground italic">
          This creation was removed for violating community guidelines.
        </p>
      </div>
    );
  }

  return (
    <>
      <article id={`post-${post.id}`} className="cosmic-card p-5  group transition-all duration-300 hover:transform  hover:border-border">
        {/* Author */}
        <div className="flex items-center gap-3 mb-4">
          <button 
            onClick={() => navigate(`/profile/${post.user_id}`)}
            className="w-10 h-10 rounded-full bg-cosmic-terracotta/30 overflow-hidden shrink-0 ring-1 ring-cosmic-gold/20 transition-all duration-300 hover:ring-cosmic-gold/50"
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
              <p className="text-xs text-muted-foreground font-sans tabular-nums">
                @{post.profiles?.username}
              </p>
              <span className="w-1 h-1 rounded-full bg-cosmic-text/30" />
              <p className="text-xs text-muted-foreground">
                {formatRelativeTime(post.created_at)}
              </p>
            </div>
          </div>
          {/* Report button */}
          <button 
            onClick={() => setReporting(true)}
            aria-label="Report creation"
            className="p-2 rounded-xl text-muted-foreground hover:text-cosmic-terracotta hover:bg-cosmic-terracotta/10 transition-all duration-300 opacity-0 group-hover:opacity-100"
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
              className="w-full rounded-2xl object-cover max-h-80 border border-border transition-all duration-500 "
            />
            <div className="absolute inset-0 bg-cosmic-space/50 pointer-events-none" />
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 -mx-1 pt-2 border-t border-border">
          <button 
            onClick={() => toggleLike()}
            aria-label={liked ? "Unlike" : "Like"}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-all duration-300
              ${liked ? "text-cosmic-terracotta bg-cosmic-terracotta/15" : "text-muted-foreground hover:text-cosmic-terracotta hover:bg-cosmic-terracotta/10"}`}>
            <Heart size={16} className={liked ? "fill-current" : ""} />
            <span>{post.likes_count}</span>
          </button>
<button 
            aria-label="Comments"
            onClick={() => toast.info("Comments coming soon!")}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-muted-foreground hover:text-cosmic-gold hover:bg-cosmic-gold/10 transition-all duration-300">
            <MessageCircle size={16} />
            <span>{post.comments_count}</span>
          </button>
          <button 
            onClick={() => setReporting(true)}
            aria-label="Report creation"
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-muted-foreground hover:text-cosmic-terracotta hover:bg-cosmic-terracotta/10 transition-all duration-300">
            <Flag size={14} />
          </button>
          <button 
            onClick={() => toggleBookmark()}
            aria-label={bookmarked ? "Remove bookmark" : "Bookmark"}
            className={`ml-auto px-3 py-2 rounded-xl text-sm transition-all duration-300
              ${bookmarked ? "text-cosmic-gold bg-cosmic-gold/15" : "text-muted-foreground hover:text-cosmic-gold hover:bg-cosmic-gold/10"}`}>
            <Bookmark size={16} className={bookmarked ? "fill-current" : ""} />
          </button>
        </div>

        {/* Planetary ring decoration */}
        <div className="absolute -top-2 -right-2 w-16 h-16 opacity-0 group-hover:opacity-20 transition-opacity duration-500 pointer-events-none">
          <div className="absolute inset-0 rounded-full border border-border " />
          <div className="absolute inset-2 rounded-full border border-cosmic-terracotta/20 " />
        </div>
      </article>

      {reporting && (
        <ReportModal creationId={post.id} onClose={() => setReporting(false)} />
      )}
    </>
  );
});

// ─── Create creation ──────────────────────────────────────────────────────────
const CreateCreation = memo(function CreateCreation() {
  const { profile } = useAuth();
  const [content, setContent] = useState("");
  const { mutate, isPending } = useCreateCreation();

  const submit = useCallback(() => {
    if (!content.trim()) return;
    mutate({ content: content.trim() }, { onSuccess: () => setContent("") });
  }, [content, mutate]);

  return (
    <div className="cosmic-card p-5 transition-all duration-300 hover:border-border">
      <div className="flex gap-3">
        <div className="w-10 h-10 rounded-full bg-cosmic-terracotta/30 shrink-0 overflow-hidden ring-1 ring-cosmic-gold/20">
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
            placeholder="What would you like to create today?" 
            rows={3} 
            aria-label="Creation content"
            className="w-full bg-transparent text-sm resize-none focus:outline-none placeholder:text-muted-foreground text-cosmic-text/80 font-light"
          />
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-border">
            <button 
              aria-label="Add image"
              onClick={() => window.alert('Image upload coming soon!')}
              className="text-muted-foreground hover:text-cosmic-gold transition-all duration-300 p-2 rounded-xl hover:bg-cosmic-gold/10">
              <Image size={18} />
            </button>
            <button 
              onClick={submit} 
              disabled={!content.trim() || isPending}
              className="flex items-center gap-2 px-5 py-2 rounded-full bg-cosmic-terracotta text-cosmic-space text-sm font-semibold disabled:opacity-50   transition-all duration-300">
              <Send size={14} /> 
 <span className="font-orbitron text-xs ">CREATE</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
});

// ─── Daily Purpose Banner ──────────────────────────────────────────────────────
function DailyPurposeBanner() {
  const { user } = useAuth();
  const { data: dashboard } = useLivingDashboard();
  const dailyPurpose = useDailyPurpose(dashboard?.dashboard);

  if (!dailyPurpose || !user) return null;

  return (
    <div className="cosmic-card p-5 mb-4 bg-cosmic-terracotta/10 border-border">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-cosmic-terracotta flex items-center justify-center shrink-0">
          <Target size={18} className="text-cosmic-space" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-orbitron font-bold text-cosmic-gold mb-1">YOUR DAILY PURPOSE</h3>
          <p className="text-sm text-cosmic-text/80 leading-relaxed mb-2">
            {dailyPurpose.message}
          </p>
          <p className="text-xs text-muted-foreground italic">
            {dailyPurpose.suggested_action}
          </p>
        </div>
      </div>
    </div>
  );
}

// ─── Recommendations Bar ───────────────────────────────────────────────────────
function RecommendationsBar() {
  const { user } = useAuth();
  const { data: dashboard } = useLivingDashboard();
  const recommendations = useRecommendations(dashboard?.dashboard);

  if (!recommendations || recommendations.length === 0 || !user) return null;

  const highPriority = recommendations.filter(r => r.priority === "high").slice(0, 2);

  if (highPriority.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 mb-4">
      {highPriority.map((rec, idx) => (
        <button
          key={idx}
          className="flex items-center gap-2 px-4 py-2 rounded-full bg-cosmic-gold/10 border border-border text-xs text-cosmic-gold hover:bg-cosmic-gold/20 transition-all duration-300"
        >
          <Lightbulb size={14} />
          <span className="font-medium">{rec.title}</span>
        </button>
      ))}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function Home() {
  const location = useLocation();
  const [filter, setFilter] = useState<FeedFilter>("all");
  const { data, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } = useFeedCreationsInfinite(filter);
  const { count: newCreationsCount, reset: resetNewCreations } = useFeedNewCreationsCount();

  // Activate realtime for creations/likes/comments
  useFeedRealtime();

  // Living Experience Dashboard
  const { data: dashboard } = useLivingDashboard();

  const allPosts = data?.pages.flatMap((page) => page) ?? [];

  const handleRefresh = useCallback(() => {
    refetch();
    resetNewCreations();
  }, [refetch, resetNewCreations]);

  const handleFilterChange = useCallback((f: FeedFilter) => {
    setFilter(f);
  }, []);

  useEffect(() => {
    const postId = new URLSearchParams(location.search).get("post");
    if (!postId || isLoading) return;
    document.getElementById(`post-${postId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [location.search, isLoading, allPosts.length]);

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg">
        {/* Animated stars background */}
        <div className="stars-container">
          <div className="star" /><div className="star" /><div className="star" /><div className="star" /><div className="star" />
          <div className="star" /><div className="star" /><div className="star" /><div className="star" /><div className="star" />
        </div>
        
        <main className="max-w-2xl mx-auto px-4 py-8 relative z-10">
          {/* Header with cosmic flair */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-full bg-cosmic-terracotta flex items-center justify-center ">
                  <Sparkles size={18} className="text-cosmic-space" />
                </div>
                <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-cosmic-gold" />
              </div>
              <div>
 <h1 className="text-2xl font-bold font-orbitron text-cosmic-text ">
                  CREATIONS
                </h1>
                <p className="text-[11px] text-muted-foreground font-sans tabular-nums ">
                  {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </p>
              </div>
            </div>
            {allPosts.length > 0 && (
              <span className="text-xs text-muted-foreground font-sans tabular-nums">
                {allPosts.length} creations
              </span>
            )}
          </div>
          
          <div className="flex flex-col gap-4">
            {/* Filter bar */}
            <FeedFilterBar active={filter} onChange={handleFilterChange} />

            {/* Living Experience Elements */}
            <DailyPurposeBanner />
            <RecommendationsBar />

            <CreateCreation />
            
            {/* New creations banner */}
            <NewCreationsBanner count={newCreationsCount} onRefresh={handleRefresh} />
            
            {/* Loading state */}
            {isLoading && <FeedSkeleton />}
            
            {/* Error state */}
            {!isLoading && data && allPosts.length === 0 && <FeedEmpty filter={filter} />}
            
            {/* Creations list */}
            {allPosts.map((post) => (
              <CreationCard key={post.id} post={post} />
            ))}

            {/* Infinite scroll sentinel */}
            {hasNextPage && (
              <InfiniteScrollSentinel
                onVisible={fetchNextPage}
                disabled={isFetchingNextPage || !hasNextPage}
              />
            )}

            {/* Loading more */}
            {isFetchingNextPage && (
              <div className="flex items-center justify-center py-6">
                <div className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-cosmic-space/60 border border-border">
                  <div className="w-4 h-4 border-2 border-border border-t-transparent rounded-full animate-spin" />
                  <span className="text-xs text-muted-foreground font-sans tabular-nums">Loading more...</span>
                </div>
              </div>
            )}

            {/* End of feed */}
            {!hasNextPage && allPosts.length > 0 && (
              <div className="text-center py-8">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-cosmic-gold/5 border border-border">
                  <Compass size={14} className="text-cosmic-gold/40" />
                  <span className="text-xs text-muted-foreground font-sans tabular-nums">You've reached the edge of the cosmos</span>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </MotionWrapper>
  );
}