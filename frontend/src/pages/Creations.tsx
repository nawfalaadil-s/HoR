/**
 * Creations Page
 * @route /creations
 * Browse, create, bookmark, and engage with community posts and creative works.
 * Phase 2 Increment 4: Infinite scroll pagination + full browsing experience.
 */

import { useState, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useBookmark, useLike } from "@/hooks";
import { toast } from "sonner";
import { MotionWrapper } from "@/components/MotionWrapper";
import { GlassCard } from "@/components/GlassCard";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { Plus, Heart, MessageCircle, Users, Search, Bookmark, Share2 } from "lucide-react";

import { CREATION_TYPE_CONFIG } from "./Creations";
import type { Creation, CreationType } from "@/types";

/** Reduce-motion hook for prefers-reduced-motion support */
const reduceMotion = useReduceMotion();
const durationClass = reduceMotion ? "duration-0" : "duration-300";

  /** Infinite-scroll feed hook */
  const {
    data: infiniteData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isError,
    error,
    isLoading,
  } = useFeedCreationsInfinite("latest");

  /** Local state for filtering and create modal */
  const [activeFilter, setActiveFilter] = useState<CreationType | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);

  /** Transform infinite query data into flat creation array */
  const feedCreations: Creation[] = useRef<Creation[]>([]);
  const { pages = [], pageParams = [] } = infiniteData ?? {};

  /** Build flat creation list from all pages */
  useCallback(() => {
    const all: Creation[] = [];
    for (const page of pages) {
      for (const post of page ?? []) {
        const parsed = CREATION_TYPE_CONFIG
          ? { ...post, type: post.type || "idea" }
          : post;
        all.push({
          id: post.id,
          user_id: post.user_id,
          type: parsed.type || "idea",
          title: parsed.title,
          content: parsed.content,
          image_url: post.image_url,
          status: post.is_draft ? "draft" : "published",
          is_public: !post.is_draft,
          likes_count: post.likes_count,
          comments_count: post.comments_count,
          collaborations_count: post.collaborations_count ?? 0,
          created_at: post.created_at,
          updated_at: post.updated_at,
          profiles: post.profiles,
        } as Creation);
      }
    }
    feedCreations.current = all;
  }, [infiniteData?.pages]);

  /** Apply client-side filtering to the flat creation list */
  const filteredCreations = (feedCreations.current ?? []).filter((creation) => {
    const matchesType = activeFilter === "all" || creation.type === activeFilter;
    const matchesSearch =
      !searchQuery ||
      creation.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (creation.title?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false);
    return matchesType && matchesSearch;
  });

  /** Like hook per creation - useRef to avoid re-creation */
  const likeRefs = useRef<Map<string, ReturnType<typeof useLike>>>(new Map());

  /** Get or create like hook for a creation */
  const getLikeHook = useCallback(
    (creationId: string) => {
      if (likeRefs.current.has(creationId)) return likeRefs.current.get(creationId)!;

      const hook = useLike(creationId);
      likeRefs.current.set(creationId, hook);
      return hook;
    },
    [],
  );

  /** Bookmark hook per creation - useRef to avoid re-creation */
  const bookmarkRefs = useRef<Map<string, ReturnType<typeof useBookmark>>>(new Map());

  /** Get or create bookmark hook for a creation */
  const getBookmarkHook = useCallback(
    (creationId: string) => {
      if (bookmarkRefs.current.has(creationId)) return bookmarkRefs.current.get(creationId)!;

      const hook = useBookmark(creationId);
      bookmarkRefs.current.set(creationId, hook);
      return hook;
    },
    [],
  );

  /** Handle create creation submission */
  const handleCreateCreation = async (data: { type: CreationType; title: string; content: string }) => {
    const content = data.content.trim();
    if (!content) return;

    try {
      await qc.mutateAsync(["createCreation"], {
        content,
        type: data.type,
        title: data.title,
      });
      setShowCreateModal(false);
      toast.success("Creation shared!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to publish creation.");
    }
  };

  /** Render "Load more" button */
  const renderLoadMore = () => {
    if (!hasNextPage || isFetchingNextPage) return null;

    return (
      <GlassCard
        key="load-more"
        className="p-8 text-center border border-border border-t-transparent"
        style={{ borderColor: "rgba(232, 220, 196, 0.1)" }}
      >
        <p className="text-sm text-cosmic-text/70">
          {isFetchingNextPage ? "Loading more creations…" : "Load more creations"}
        </p>
        {isFetchingNextPage && (
          <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin mx-auto mt-2" />
        )}
      </GlassCard>
    );
  };

  /** Render end-of-feed state */
  const renderEndOfFeed = () => {
    if (hasNextPage) return null;

    return (
      <GlassCard className="p-12 text-center" style={{ borderColor: "rgba(232, 220, 196, 0.1)" }}>
        <Sparkles size={48} className="text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
          End of feed
        </h3>
        <p className="text-sm text-muted-foreground mb-6">
          No more creations to load. Check back later for new dispatches.
        </p>
      </GlassCard>
    );
  };

  /** Render creation card with interactions */
  const renderCreationCard = (creation: Creation, index: number) => {
    const creationId = creation.id;
    const likeHook = getLikeHook(creationId);
    const bookmarkHook = getBookmarkHook(creationId);

    const config = CREATION_TYPE_CONFIG[creation.type as CreationType] || CREATION_TYPE_CONFIG.idea;
    const Icon = config.icon;

    return (
      <GlassCard
        key={creation.id}
        className={`p-5 cursor-pointer hover:border-cosmic-gold/40 transition-colors ${durationClass} group`}
        onClick={() => navigate(`/post/${creation.id}`)}
      >
        <div className="flex items-start gap-4">
          <div
            className={`w-12 h-12 rounded-full ${config.bgColor} flex items-center justify-center shrink-0`}
          >
            <Icon size={20} className={config.color} />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[11px] font-sans ${config.color}`}>
                    {config.label}
                  </span>
                </div>
                {creation.title && (
                  <h3
                    className={`text-sm font-semibold text-cosmic-text mb-1 transition-colors ${durationClass}`}
                  >
                    {creation.title}
                  </h3>
                )}
              </div>
            </div>

            <p
              className={`text-xs text-cosmic-text/70 mb-3 line-clamp-3 transition-colors ${durationClass}`}
            >
              {creation.content}
            </p>

            {creation.image_url && (
              <div
                className="relative rounded-xl overflow-hidden mb-3 group-hover:bg-cosmic-gold/10"
              >
                <img
                  src={creation.image_url}
                  alt={creation.title || "Creation media"}
                  loading="lazy"
                  className="w-full rounded-xl object-cover max-h-48 border border-border transition-colors duration-200"
                />
              </div>
            )}

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    likeHook.toggle();
                  }}
                  aria-label={likeHook.liked ? "Unlike creation" : "Like creation"}
                  className={`flex items-center gap-1 hover:text-cosmic-terracotta transition-colors ${likeHook.liked ? "text-cosmic-terracotta" : ""}`}
                >
                  <Heart size={12} className={likeHook.liked ? "fill-current" : ""} />
                  {creation.likes_count}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/post/${creation.id}`);
                  }}
                  aria-label="Open comments"
                  className="flex items-center gap-1 hover:text-cosmic-gold transition-colors"
                >
                  <MessageCircle size={12} />
                  {creation.comments_count}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    bookmarkHook.toggle();
                  }}
                  aria-label={bookmarkHook.bookmarked ? "Remove bookmark" : "Bookmark creation"}
                  className={`flex items-center gap-1 hover-text-cosmic-gold transition-colors ${bookmarkHook.bookmarked ? "text-cosmic-gold" : ""}`}
                >
                  <Bookmark size={12} className={bookmarkHook.bookmarked ? "fill-current" : ""} />
                </button>
                <button
                  type="button"
                  onClick={(e) => void handleShareCreation(creation)}
                  aria-label="Share creation"
                  className="flex items-center gap-1 hover-text-cosmic-gold transition-colors"
                >
                  <Share2 size={12} />
                </button>
                {creation.collaborations_count > 0 && (
                  <span className="flex items-center gap-1">
                    <Users size={12} />
                    {creation.collaborations_count}
                  </span>
                )}
              </div>

              <span
                className={`text-[11px] text-muted-foreground font-sans tabular-nums transition-colors ${durationClass}`}
              >
                {new Date(creation.created_at).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </span>
            </div>

            {creation.profiles && (
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
                <div
                  className="w-6 h-6 rounded-full bg-cosmic-terracotta/30 flex items-center justify-center"
                >
                  {creation.profiles.avatar_url ? (
                    <img
                      src={creation.profiles.avatar_url}
                      className="w-full h-full rounded-full object-cover"
                      alt=""
                    />
                  ) : (
                    <span className="text-cosmic-gold font-bold font-sans text-[11px]">
                      {creation.profiles.username[0].toUpperCase()}
                    </span>
                  )}
                </div>
                <span className="text-xs text-muted-foreground">
                  {creation.profiles.display_name || creation.profiles.username}
                </span>
              </div>
            )}
          </div>
        </div>
      </GlassCard>
    );
  };

  /** Handle share creation */
  const handleShareCreation = useCallback(
    async (creation: Creation) => {
      const url = `${window.location.origin}/post/${creation.id}`;
      try {
        if (navigator.share) {
          await navigator.share({
            title: creation.title || "House of Ravana dispatch",
            text: creation.content?.slice(0, 120) || "",
            url,
          });
        } else if (navigator.clipboard) {
          await navigator.clipboard.writeText(url);
          toast.success("Link copied");
        } else {
          toast.info(url);
        }
      } catch {
        toast.error("Unable to share right now.");
      }
    },
    [],
  );

  /** Share button inside card uses handleShareCreation directly */

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg">
        {/* Animated stars background */}
        <div className="stars-container">
          <div className="star" /><div className="star" /><div className="star" /><div className="star" /><div className="star" />
          <div className="star" /><div className="star" /><div className="star" /><div className="star" /><div className="star" />
        </div>

        <main className="max-w-5xl mx-auto py-5 md:py-7 relative z-10 space-y-6">
          {/* Header */}
          <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-border/60 pb-5">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">Community Studio</p>
              <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-foreground">
                Creations
              </h1>
              <p className="text-sm text-muted-foreground max-w-2xl">
                Share ideas, stories, art, music, lessons, projects, and collaboration requests.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className={`inline-flex items-center justify-center gap-2 px-5 min-h-[42px] rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 transition-colors shrink-0 shadow-sm`}
            >
              <Plus size={16} />
              New Creation
            </button>
          </header>

          {/* Search and Filter */}
          <div className="space-y-3">
            <div className="relative">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search creations..."
                className="input-field pl-10"
              />
            </div>

            <div className="overflow-x-auto no-scrollbar">
              <div className="flex gap-2 pb-1">
                <button
                  type="button"
                  onClick={() => setActiveFilter("all")}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                    activeFilter === "all"
                      ? "bg-primary text-primary-foreground"
                      : "bg-card/10 border border-border text-muted-foreground hover:text-foreground hover:border-border"
                  }`}
                >
                  All
                </button>
                {Object.entries(CREATION_TYPE_CONFIG).map(([type, config]) => {
                  const count = (filteredCreations ?? []).filter(
                    (c) => c.type === type,
                  ).length;
                  if (count === 0) return null;
                  return (
                    <button
                      key={type}
                      onClick={() => setActiveFilter(type as CreationType)}
                      className={`px-4 py-2 rounded-xl text-xs font-orbitron whitespace-nowrap transition-all ${durationClass} ${
                        activeFilter === type
                          ? `${config.bgColor} border ${config.color}`
                          : "bg-card border border-border text-muted-foreground hover:border-border"
                      }`}
                    >
                      {config.label} ({count})
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Loading skeleton */}
          {isLoading && (
            <GlassCard className="p-8 text-center">
              <p className="text-sm text-cosmic-text/70">Loading creations…</p>
            </GlassCard>
          )}

          {/* Error state */}
          {isError && (
            <GlassCard className="p-4 mb-4 border-cosmic-terracotta/30">
              <p className="text-sm text-cosmic-text/70">Unable to load creations right now.</p>
              <button
                type="button"
                onClick={() => qc.invalidateQueries({ queryKey: ["creations", "feed", "infinite", "latest"] })}
                className="mt-2 text-xs text-cosmic-gold transition-colors hover-underline"
              >
                Retry
              </button>
            </GlassCard>
          )}

          {/* Creations Grid */}
          {!isLoading && filteredCreations.length === 0 ? (
            <GlassCard className="p-12 text-center">
              <Sparkles size={48} className="text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
                No creations yet
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                Start creating something meaningful. Every idea, art, story, or project matters.
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                disabled={isFetchingNextPage}
                className={`inline-flex items-center gap-2 px-6 py-3 rounded-full bg-cosmic-terracotta text-cosmic-space text-sm font-orbitron transition-all ${durationClass} disabled:opacity-50`}
              >
                <Plus size={16} />
                Create Your First
              </button>
            </GlassCard>
          ) : (
            <>
              {/* Creation cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredCreations.map((creation, idx) => (
                  <renderCreationCard creation={creation} idx={idx} key={creation.id} />
                ))}
              </div>

              {/* Load more / end-of-feed */}
              {renderLoadMore()}
              {renderEndOfFeed()}
            </>
          )}

          {/* Create Creation Modal */}
          {showCreateModal && (
            <CreateCreationModal
              onClose={() => setShowCreateModal(false)}
              onSubmit={handleCreateCreation}
            />
          )}
        </main>
      </div>
    </MotionWrapper>
  );
}

/** Modal component for creating a new creation */
function CreateCreationModal({ onClose, onSubmit }: { onClose: () => void; onSubmit: (data: { type: CreationType; title: string; content: string }) => void }) {
  const [selectedType, setSelectedType] = useState<CreationType | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const handleSubmit = () => {
    if (!selectedType || !content.trim()) return;
    onSubmit({ type: selectedType, title: title.trim(), content: content.trim() });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-cosmic-space/80 z-50 flex items-center justify-center p-4">
      <GlassCard className="p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
          Create New Creation
        </h3>
        <p className="text-xs text-muted-foreground mb-6">
          Choose a type that best describes what you want to share or create.
        </p>

        {!selectedType ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
            {Object.entries(CREATION_TYPE_CONFIG).map(([type, config]) => {
              const Icon = config.icon;
              return (
                <button
                  key={type}
                  onClick={() => setSelectedType(type as CreationType)}
                  className={`p-4 rounded-xl ${config.bgColor} border border-border hover:border-border transition-all ${durationClass} text-left`}
                >
                  <div className={`w-10 h-10 rounded-full bg-card flex items-center justify-center mb-2`}>
                    <Icon size={18} className={config.color} />
                  </div>
                  <h4 className={`text-sm font-semibold ${config.color} mb-1`}>
                    {config.label}
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    {config.description}
                  </p>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 p-3 rounded-xl bg-card border border-border">
              {(() => {
                const config = CREATION_TYPE_CONFIG[selectedType];
                const Icon = config.icon;
                return (
                  <>
                    <Icon size={18} className={config.color} />
                    <span className={`text-sm font-semibold ${config.color}`}>
                      {config.label}
                    </span>
                  </>
                );
              })()}
              <button
                onClick={() => setSelectedType(null)}
                className="ml-auto text-xs text-muted-foreground hover:text-cosmic-text"
              >
                Change
              </button>
            </div>

            <div>
              <label className="text-xs text-muted-foreground mb-2 block">
                Title (optional)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Give your creation a name..."
                className="w-full px-4 py-3 rounded-xl bg-card border border-border text-cosmic-text text-sm placeholder:text-muted-foreground focus:outline-none focus:border-border"
              />
            </div>

            <div>
              <label className="text-xs text-muted-foreground mb-2 block">
                Content *
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Share your thoughts, ideas, or creations..."
                rows={8}
                className="w-full px-4 py-3 rounded-xl bg-card border border-border text-cosmic-text text-sm placeholder:text-muted-foreground focus:outline-none focus:border-border resize-none"
              />
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setSelectedType(null)}
                className={`flex-1 py-2.5 rounded-xl bg-card border border-border text-muted-foreground text-xs font-orbitron hover:border-border transition-all ${durationClass}`}
              >
                Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={!content.trim()}
                className={`flex-1 py-2.5 rounded-xl bg-cosmic-terracotta text-cosmic-space text-xs font-orbitron transition-all ${durationClass} disabled:opacity-50`}
              >
                Create
              </button>
            </div>
          </div>
        )}

        <button
          onClick={onClose}
          className={`w-full mt-4 py-2.5 rounded-xl bg-card border border-border text-muted-foreground text-xs font-orbitron hover:border-border hover:text-cosmic-text transition-all ${durationClass}`}
        >
          Cancel
        </button>
      </GlassCard>
    </div>
  );
}