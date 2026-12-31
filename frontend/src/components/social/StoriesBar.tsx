// Developer: Nawfal Aadil S (Co-Founder)
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";
import { ImagePlus, Loader2, Plus, X } from "lucide-react";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";
import { createStory, uploadStoryMedia, type StoryAuthorGroup } from "@/services/feedApi";

const STORY_BG_OPTIONS = [
  { id: "royal-burgundy", label: "Royal Burgundy", css: "from-[#641E36] to-[#251725]" },
  { id: "antique-gold", label: "Antique Gold", css: "from-[#8F6B2D] to-[#2A1C11]" },
  { id: "astral-obsidian", label: "Obsidian Night", css: "from-[#1B2234] to-[#0B0C10]" },
  { id: "emerald-jade", label: "Forest Jade", css: "from-[#1A4338] to-[#0F1715]" },
] as const;

export function getStoryBackgroundClass(styleId: string): string {
  return STORY_BG_OPTIONS.find((s) => s.id === styleId)?.css ?? "from-[#641E36] to-[#251725]";
}

interface StoriesBarProps {
  groups: StoryAuthorGroup[];
  onSelectGroup: (index: number) => void;
  onStoryCreated: () => Promise<void> | void;
}

export default function StoriesBar({ groups, onSelectGroup, onStoryCreated }: StoriesBarProps) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [textOverlay, setTextOverlay] = useState("");
  const [bgStyle, setBgStyle] = useState("royal-burgundy");
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"text" | "image" | "video">("text");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadStoryMedia(file);
      setMediaUrl(res.media_url);
      setMediaType(res.media_type === "video" ? "video" : "image");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Story upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!textOverlay.trim() && !mediaUrl) {
      toast.error("Add text or media for your 24-hour story.");
      return;
    }
    setSubmitting(true);
    try {
      await createStory({
        media_url: mediaUrl,
        media_type: mediaUrl ? mediaType : "text",
        text_overlay: textOverlay.trim(),
        background_style: bgStyle,
      });
      toast.success("Story shared for 24 hours!");
      setComposerOpen(false);
      setTextOverlay("");
      setMediaUrl(null);
      setMediaType("text");
      await onStoryCreated();
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Could not publish story");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="flex items-center gap-4 overflow-x-auto pb-2 px-1" aria-label="Stories bar">
        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          className="flex flex-col items-center gap-1.5 shrink-0 group"
        >
          <div className="w-16 h-16 rounded-full border-2 border-dashed border-cosmic-gold/60 bg-card flex items-center justify-center group-hover:border-cosmic-gold transition-colors">
            <Plus size={22} className="text-cosmic-gold" />
          </div>
          <span className="text-[11px] font-medium text-muted-foreground">Add Story</span>
        </button>

        {groups.map((grp, idx) => {
          const name = grp.is_self ? "Your Story" : grp.author?.display_name || grp.author?.username || "Member";
          return (
            <button
              key={grp.author_id}
              type="button"
              onClick={() => onSelectGroup(idx)}
              className="flex flex-col items-center gap-1.5 shrink-0"
            >
              <div
                className={`p-[2.5px] rounded-full ${
                  grp.has_unviewed
                    ? "bg-gradient-to-tr from-[#C6A15B] via-[#A81830] to-[#E8DCC4]"
                    : "bg-border"
                }`}
              >
                <div className="p-0.5 rounded-full bg-background">
                  <AnonymousAvatar username={grp.author?.username} avatarUrl={grp.author?.avatar_url} size={56} />
                </div>
              </div>
              <span className="text-[11px] font-medium max-w-[70px] truncate text-foreground">{name}</span>
            </button>
          );
        })}
      </div>

      {composerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4" role="dialog" aria-label="Create 24-hour story">
          <form onSubmit={handleSubmit} className="w-full max-w-md rounded-2xl border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-orbitron font-bold text-base">Share 24h Story</h2>
              <button type="button" onClick={() => setComposerOpen(false)} aria-label="Close story composer">
                <X size={18} />
              </button>
            </div>

            <div className={`rounded-xl p-6 min-h-[190px] flex flex-col items-center justify-center text-center bg-gradient-to-br ${getStoryBackgroundClass(bgStyle)} border border-white/10 relative overflow-hidden`}>
              {mediaUrl && mediaType === "image" && (
                <img src={mediaUrl} alt="Story preview" className="max-h-40 rounded-lg object-contain mb-2" />
              )}
              {mediaUrl && mediaType === "video" && (
                <video src={mediaUrl} controls className="max-h-40 rounded-lg mb-2" />
              )}
              <textarea
                value={textOverlay}
                onChange={(e) => setTextOverlay(e.target.value)}
                placeholder="Write an update or caption..."
                maxLength={500}
                rows={3}
                className="w-full bg-black/25 text-white placeholder:text-white/60 rounded-lg p-3 text-sm text-center resize-none border border-white/15"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex gap-1.5">
                {STORY_BG_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setBgStyle(opt.id)}
                    aria-label={opt.label}
                    className={`w-7 h-7 rounded-full bg-gradient-to-br ${opt.css} border-2 ${bgStyle === opt.id ? "border-cosmic-gold scale-110" : "border-white/20"}`}
                  />
                ))}
              </div>

              <input
                ref={fileRef}
                type="file"
                accept="image/*,video/mp4,video/webm"
                onChange={handleFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                disabled={uploading}
                className="px-3 py-1.5 rounded-lg border border-border text-xs font-medium inline-flex items-center gap-1.5"
              >
                {uploading ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />}
                Upload Media
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting || (!textOverlay.trim() && !mediaUrl)}
              className="w-full py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
            >
              {submitting ? "Publishing..." : "Publish Story"}
            </button>
          </form>
        </div>
      )}
    </>
  );
}
