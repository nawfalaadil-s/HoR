/**
 * Instagram-Style Stories & Posts Feed
 * @route /feed
 * Hosts 24-hour active stories bar, story viewer with direct DM replies,
 * multi-image post composer, and interactive feed cards.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";
import { ImagePlus, Loader2, Sparkles, X } from "lucide-react";
import { useCall } from "@/context/CallContext";
import FeedPostCard from "@/components/social/FeedPostCard";
import StoriesBar from "@/components/social/StoriesBar";
import StoryViewer from "@/components/social/StoryViewer";
import {
  createFeedPost,
  listActiveStories,
  listFeedPosts,
  uploadFeedMedia,
  type FeedPostItem,
  type StoryAuthorGroup,
} from "@/services/feedApi";

export default function Feed() {
  const { backendUserId } = useCall();
  const [storyGroups, setStoryGroups] = useState<StoryAuthorGroup[]>([]);
  const [viewerGroupIdx, setViewerGroupIdx] = useState<number | null>(null);

  const [posts, setPosts] = useState<FeedPostItem[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [filter, setFilter] = useState<"all" | "public" | "guild" | "bookmarked">("all");

  // Composer state
  const [caption, setCaption] = useState("");
  const [visibility, setVisibility] = useState<"public" | "guild" | "private">("public");
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const loadAll = useCallback(async () => {
    setLoadingPosts(true);
    try {
      const [storiesRes, feedRes] = await Promise.all([
        listActiveStories().catch(() => []),
        listFeedPosts({ visibility: filter, limit: 25, offset: 0 }),
      ]);
      setStoryGroups(storiesRes);
      setPosts(feedRes.posts ?? []);
    } catch {
      setPosts([]);
    } finally {
      setLoadingPosts(false);
    }
  }, [filter]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleUploadMedia = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 6 - mediaUrls.length);
    if (files.length === 0) return;
    setUploadingMedia(true);
    try {
      for (const f of files) {
        const res = await uploadFeedMedia(f);
        setMediaUrls((prev) => [...prev, res.media_url]);
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploadingMedia(false);
      e.target.value = "";
    }
  };

  const handleCreatePost = async (e: FormEvent) => {
    e.preventDefault();
    if (!caption.trim() && mediaUrls.length === 0) {
      toast.error("Write a caption or attach media first.");
      return;
    }
    setPublishing(true);
    try {
      await createFeedPost({ caption: caption.trim(), media_urls: mediaUrls, visibility });
      toast.success("Post published to your feed!");
      setCaption("");
      setMediaUrls([]);
      await loadAll();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not publish post");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="font-orbitron text-2xl font-bold flex items-center gap-2">
            <Sparkles className="text-cosmic-gold" size={22} /> Realm Feed
          </h1>
          <p className="text-xs text-muted-foreground">24-hour ephemeral stories &amp; multi-image community posts</p>
        </div>
      </header>

      {/* Stories Bar */}
      <section className="rounded-2xl border border-border bg-card p-3.5">
        <StoriesBar
          groups={storyGroups}
          onSelectGroup={(idx) => setViewerGroupIdx(idx)}
          onStoryCreated={loadAll}
        />
      </section>

      {/* Post Composer */}
      <form onSubmit={handleCreatePost} className="rounded-2xl border border-border bg-card p-4 space-y-3">
        <textarea
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Share a moment, artwork, or reflection with House of Ravana..."
          rows={3}
          maxLength={2500}
          className="w-full rounded-xl border border-border bg-background p-3 text-sm resize-none"
        />

        {mediaUrls.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {mediaUrls.map((url, idx) => (
              <div key={idx} className="relative w-20 h-20 rounded-xl overflow-hidden border border-border">
                <img src={url} alt={`Attachment ${idx + 1}`} className="w-full h-full object-cover" />
                <button
                  type="button"
                  onClick={() => setMediaUrls((prev) => prev.filter((_, i) => i !== idx))}
                  aria-label="Remove attachment"
                  className="absolute top-1 right-1 p-0.5 rounded-full bg-black/75 text-white"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              multiple
              accept="image/*"
              onChange={handleUploadMedia}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploadingMedia || mediaUrls.length >= 6}
              className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium inline-flex items-center gap-1.5"
            >
              {uploadingMedia ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
              Add Photos
            </button>

            <select
              aria-label="Post visibility"
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as "public" | "guild" | "private")}
              className="px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs"
            >
              <option value="public">Public</option>
              <option value="private">Private (Only me)</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={publishing || (!caption.trim() && mediaUrls.length === 0)}
            className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
          >
            {publishing ? "Posting..." : "Share Post"}
          </button>
        </div>
      </form>

      {/* Filter Pills */}
      <div className="flex gap-2">
        {(
          [
            { id: "all", label: "All Feed" },
            { id: "public", label: "Public" },
            { id: "bookmarked", label: "Saved" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border ${
              filter === tab.id ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Posts Stream */}
      {loadingPosts ? (
        <div className="py-12 flex justify-center">
          <Loader2 className="animate-spin text-primary" size={24} />
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No posts yet for this filter. Publish your first post above!
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <FeedPostCard
              key={post.id}
              post={post}
              currentBackendUserId={backendUserId}
              onUpdated={loadAll}
            />
          ))}
        </div>
      )}

      {viewerGroupIdx !== null && storyGroups[viewerGroupIdx] && (
        <StoryViewer
          groups={storyGroups}
          initialGroupIndex={viewerGroupIdx}
          onClose={() => setViewerGroupIdx(null)}
          onMutated={loadAll}
        />
      )}
    </div>
  );
}
