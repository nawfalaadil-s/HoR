// Developer: Nawfal Aadil S (Co-Founder)
import { useCallback, useEffect, useRef, useState, type FormEvent, type TouchEvent } from "react";
import { toast } from "sonner";
import { Eye, Pause, Send, Trash2, X } from "lucide-react";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";
import { getStoryBackgroundClass } from "@/components/social/StoriesBar";
import { deleteStory, markStoryViewed, replyToStory, type StoryAuthorGroup } from "@/services/feedApi";
import { formatRelativeTime } from "@/utils/utils";

interface StoryViewerProps {
  groups: StoryAuthorGroup[];
  initialGroupIndex: number;
  onClose: () => void;
  onMutated: () => Promise<void> | void;
}

const STORY_DURATION_MS = 5000;

export default function StoryViewer({ groups, initialGroupIndex, onClose, onMutated }: StoryViewerProps) {
  const [groupIdx, setGroupIdx] = useState(initialGroupIndex);
  const [storyIdx, setStoryIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [showViewers, setShowViewers] = useState(false);
  const touchXRef = useRef<number | null>(null);

  const currentGroup = groups[groupIdx];
  const currentStory = currentGroup?.stories[storyIdx];

  const goNext = useCallback(() => {
    if (!currentGroup) return onClose();
    if (storyIdx < currentGroup.stories.length - 1) {
      setStoryIdx((s) => s + 1);
      setProgress(0);
      return;
    }
    if (groupIdx < groups.length - 1) {
      setGroupIdx((g) => g + 1);
      setStoryIdx(0);
      setProgress(0);
      return;
    }
    onClose();
  }, [currentGroup, storyIdx, groupIdx, groups.length, onClose]);

  const goPrev = useCallback(() => {
    if (storyIdx > 0) {
      setStoryIdx((s) => s - 1);
      setProgress(0);
      return;
    }
    if (groupIdx > 0) {
      const prevGroup = groups[groupIdx - 1];
      setGroupIdx((g) => g - 1);
      setStoryIdx(Math.max(0, prevGroup.stories.length - 1));
      setProgress(0);
    }
  }, [storyIdx, groupIdx, groups]);

  // Mark story viewed when shown
  useEffect(() => {
    if (!currentStory) return;
    void markStoryViewed(currentStory.id).catch(() => {});
  }, [currentStory]);

  // Auto-advancing timer (pauses cleanly on hold or input focus)
  useEffect(() => {
    if (!currentStory || paused || showViewers) return;
    const intervalMs = 80;
    const step = (intervalMs / STORY_DURATION_MS) * 100;
    const id = window.setInterval(() => {
      setProgress((prev) => {
        if (prev + step >= 100) {
          window.setTimeout(() => goNext(), 0);
          return 100;
        }
        return prev + step;
      });
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [currentStory, paused, showViewers, goNext]);

  if (!currentGroup || !currentStory) return null;

  const authorName = currentGroup.author?.display_name || currentGroup.author?.username || "Member";

  const handleReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || sendingReply) return;
    setSendingReply(true);
    try {
      await replyToStory(currentStory.id, replyText.trim());
      toast.success(`Reply sent to ${authorName}'s direct messages`);
      setReplyText("");
      setPaused(false);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not send story reply");
    } finally {
      setSendingReply(false);
    }
  };

  const handleDelete = async () => {
    try {
      await deleteStory(currentStory.id);
      toast.success("Story deleted");
      await onMutated();
      onClose();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not delete story");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-label={`Story by ${authorName}`}
    >
      <div
        className={`relative w-full max-w-md h-[86dvh] max-h-[760px] rounded-2xl overflow-hidden flex flex-col justify-between bg-gradient-to-br ${getStoryBackgroundClass(
          currentStory.background_style,
        )} border border-white/15`}
        onPointerDown={() => setPaused(true)}
        onPointerUp={() => setPaused(false)}
        onPointerCancel={() => setPaused(false)}
        onTouchStart={(e: TouchEvent<HTMLDivElement>) => {
          touchXRef.current = e.touches[0]?.clientX ?? null;
        }}
        onTouchEnd={(e: TouchEvent<HTMLDivElement>) => {
          if (touchXRef.current === null) return;
          const dx = (e.changedTouches[0]?.clientX ?? touchXRef.current) - touchXRef.current;
          touchXRef.current = null;
          if (dx < -45) goNext();
          else if (dx > 45) goPrev();
        }}
      >
        {/* Top Progress Bars + Author Header */}
        <div className="relative z-20 p-3.5 bg-gradient-to-b from-black/75 to-transparent space-y-2.5">
          <div className="flex gap-1">
            {currentGroup.stories.map((st, idx) => (
              <div key={st.id} className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden">
                <div
                  className="h-full bg-white transition-all duration-75"
                  style={{
                    width: idx < storyIdx ? "100%" : idx === storyIdx ? `${progress}%` : "0%",
                  }}
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between text-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <AnonymousAvatar username={currentGroup.author?.username} avatarUrl={currentGroup.author?.avatar_url} size={34} />
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{authorName}</p>
                <p className="text-[10px] text-white/70">{formatRelativeTime(currentStory.created_at)}</p>
              </div>
              {paused && <Pause size={12} className="text-cosmic-gold" />}
            </div>

            <div className="flex items-center gap-2">
              {currentGroup.is_self && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    void handleDelete();
                  }}
                  aria-label="Delete story"
                  className="p-1.5 rounded-lg hover:bg-white/15 text-white/80"
                >
                  <Trash2 size={15} />
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                aria-label="Close story viewer"
                className="p-1.5 rounded-lg hover:bg-white/15"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Tap Left / Right Navigation Zones */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goPrev();
          }}
          aria-label="Previous story"
          className="absolute inset-y-16 left-0 w-1/3 z-10 bg-transparent"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            goNext();
          }}
          aria-label="Next story"
          className="absolute inset-y-16 right-0 w-1/3 z-10 bg-transparent"
        />

        {/* Story Media & Text Overlay */}
        <div className="flex-1 flex flex-col items-center justify-center px-6 text-center z-0">
          {currentStory.media_url && currentStory.media_type === "image" && (
            <img src={currentStory.media_url} alt="Story content" className="max-h-[54vh] rounded-xl object-contain mb-3" />
          )}
          {currentStory.media_url && currentStory.media_type === "video" && (
            <video src={currentStory.media_url} autoPlay playsInline controls className="max-h-[54vh] rounded-xl mb-3" />
          )}
          {currentStory.text_overlay && (
            <p className="text-white font-medium text-lg leading-snug drop-shadow">{currentStory.text_overlay}</p>
          )}
        </div>

        {/* Bottom Controls: Owner Views Counter OR Direct DM Reply */}
        <div className="relative z-20 p-3.5 bg-gradient-to-t from-black/80 to-transparent">
          {currentGroup.is_self ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowViewers((v) => !v);
              }}
              className="flex items-center gap-2 text-xs text-white/90 hover:text-cosmic-gold"
            >
              <Eye size={15} /> {currentStory.views_count ?? 0} views
            </button>
          ) : (
            <form
              onSubmit={handleReply}
              onPointerDown={(e) => e.stopPropagation()}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={replyText}
                onFocus={() => setPaused(true)}
                onBlur={() => setPaused(false)}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={`Reply to ${authorName}...`}
                className="flex-1 px-3.5 py-2 rounded-full bg-black/50 border border-white/25 text-white placeholder:text-white/60 text-xs"
              />
              <button
                type="submit"
                disabled={sendingReply || !replyText.trim()}
                aria-label="Send story reply"
                className="p-2.5 rounded-full bg-cosmic-gold text-[#180d1b] disabled:opacity-50"
              >
                <Send size={14} />
              </button>
            </form>
          )}
        </div>

        {showViewers && currentGroup.is_self && (
          <div
            className="absolute inset-x-0 bottom-0 z-30 max-h-[45%] bg-card border-t border-border p-4 overflow-y-auto space-y-2"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>Viewed by ({currentStory.viewers?.length ?? 0})</span>
              <button type="button" onClick={() => setShowViewers(false)}>Close</button>
            </div>
            {(currentStory.viewers ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">No views yet.</p>
            ) : (
              (currentStory.viewers ?? []).map((v) => (
                <div key={v.id} className="flex items-center gap-2 text-xs">
                  <AnonymousAvatar username={v.username} avatarUrl={v.avatar_url} size={26} />
                  <span>{v.display_name || v.username}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
