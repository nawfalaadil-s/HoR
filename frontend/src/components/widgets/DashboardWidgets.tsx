/**
 * Customizable Drag-and-Drop Dashboard Widget System & Widget Library.
 * Supports real HTML5 drag-and-drop reordering, keyboard/button movement,
 * visibility toggles, widget resizing (compact/standard/wide), and backend persistence.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect, type DragEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
  GripVertical,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Maximize2,
  RotateCcw,
  SlidersHorizontal,
  Trophy,
  Globe,
  MessageSquare,
  Sparkles,
  Award,
  Clock,
  Heart,
  FolderHeart,
  Bell,
  BookOpen,
  Send,
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { useAuth } from "@/context/AuthContext";
import { useHappiness } from "@/context/HappinessContext";
import { LAYOUT_PRESETS, usePersonalization } from "@/context/PersonalizationContext";
import { useFeedCreations, useNotifications } from "@/hooks";
import { fetchPersonalLegacyOverview, type LegacyOverviewResponse } from "@/services/legacyOverviewApi";
import { createDailyReflection } from "@/services/memoryApi";
import type { DashboardWidgetConfig, LayoutPresetId, WidgetSize } from "@/services/personalizationApi";
import type { KingdomDashboard } from "@/types";
import { toast } from "sonner";

interface DashboardWidgetsProps {
  kingdomDashboard?: KingdomDashboard | null;
}

const SIZE_CLASSES: Record<WidgetSize, string> = {
  compact: "md:col-span-1",
  standard: "md:col-span-1",
  wide: "md:col-span-2",
};

const WIDGET_ICONS: Record<string, typeof Trophy> = {
  personal_legacy: Trophy,
  kingdom_progress: Globe,
  community_feed: MessageSquare,
  ai_companion: Sparkles,
  achievements: Award,
  activity_timeline: Clock,
  emotional_wellbeing: Heart,
  personal_collections: FolderHeart,
  notifications: Bell,
  daily_reflection: BookOpen,
};

export function DashboardWidgets({ kingdomDashboard }: DashboardWidgetsProps) {
  const { user, profile } = useAuth();
  const { moodState } = useHappiness();
  const {
    personalization,
    updateLayout,
    applyLayoutPreset,
    resetPersonalization,
    undo,
    redo,
    canUndo,
    canRedo,
    saving,
  } = usePersonalization();
  const navigate = useNavigate();

  const [customizing, setCustomizing] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [legacy, setLegacy] = useState<LegacyOverviewResponse | null>(null);
  const [reflectionText, setReflectionText] = useState("");
  const [reflectionBusy, setReflectionBusy] = useState(false);

  const { data: feedPosts } = useFeedCreations();
  const { notifications = [], unreadCount = 0 } = useNotifications();
  const safeFeedPosts = Array.isArray(feedPosts) ? feedPosts : [];
  const safeNotifications = Array.isArray(notifications) ? notifications : [];

  useEffect(() => {
    if (!user?.id) return;
    fetchPersonalLegacyOverview()
      .then(setLegacy)
      .catch(() => null);
  }, [user?.id]);

  const widgets = [...personalization.dashboard_layout.widgets].sort((a, b) => a.order - b.order);
  const visibleWidgets = widgets.filter((w) => w.visible);
  const density = personalization.dashboard_layout.density;

  const gridGap =
    density === "compact" ? "gap-2.5" : density === "spacious" ? "gap-6" : "gap-4";
  const cardPad =
    density === "compact" ? "p-3.5" : density === "spacious" ? "p-6" : "p-4";

  const persistWidgets = async (nextWidgets: DashboardWidgetConfig[]) => {
    const normalized = nextWidgets.map((w, idx) => ({ ...w, order: idx }));
    try {
      await updateLayout({ widgets: normalized });
    } catch {
      toast.error("Unable to save widget layout.");
    }
  };

  const handleDragStart = (e: DragEvent<HTMLDivElement>, id: string) => {
    setDraggedId(id);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", id);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, targetId: string) => {
    e.preventDefault();
    const sourceId = draggedId || e.dataTransfer.getData("text/plain");
    setDraggedId(null);
    if (!sourceId || sourceId === targetId) return;

    const fromIndex = widgets.findIndex((w) => w.id === sourceId);
    const toIndex = widgets.findIndex((w) => w.id === targetId);
    if (fromIndex === -1 || toIndex === -1) return;

    const reordered = [...widgets];
    const [moved] = reordered.splice(fromIndex, 1);
    reordered.splice(toIndex, 0, moved);
    void persistWidgets(reordered);
  };

  const moveWidget = (id: string, delta: -1 | 1) => {
    const idx = widgets.findIndex((w) => w.id === id);
    const targetIdx = idx + delta;
    if (idx === -1 || targetIdx < 0 || targetIdx >= widgets.length) return;
    const reordered = [...widgets];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(targetIdx, 0, moved);
    void persistWidgets(reordered);
  };

  const toggleVisibility = (id: string) => {
    const next = widgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w));
    void persistWidgets(next);
  };

  const cycleSize = (id: string) => {
    const order: WidgetSize[] = ["compact", "standard", "wide"];
    const next = widgets.map((w) => {
      if (w.id !== id) return w;
      const nextSize = order[(order.indexOf(w.size) + 1) % order.length];
      return { ...w, size: nextSize };
    });
    void persistWidgets(next);
  };

  const handleSaveReflection = async () => {
    if (!user?.id || !reflectionText.trim()) return;
    setReflectionBusy(true);
    try {
      await createDailyReflection(user.id, {
        mood: moodState.currentMood || "calm",
        gratitude: reflectionText.trim(),
        highlights: [],
        challenges: [],
      });
      setReflectionText("");
      toast.success("Daily reflection saved!");
    } catch {
      toast.error("Unable to save reflection right now.");
    } finally {
      setReflectionBusy(false);
    }
  };

  const renderWidgetBody = (w: DashboardWidgetConfig) => {
    switch (w.id) {
      case "personal_legacy":
        return (
          <div className="space-y-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-wider text-[#B58B49]">Active Chapter</p>
              <p className="font-editorial text-xl font-medium text-[#F3EEE2] mt-0.5">
                {legacy?.progression.current_tier.title || "Beginning of the Journey"}
              </p>
              <p className="font-mono text-xs text-[#D8CEC0] tabular-nums mt-1">
                {legacy?.progression.legacy_points ?? profile?.xp ?? 0} contributions · {legacy?.progression.progress_percent ?? 15}% chapter progress
              </p>
            </div>
            <div className="h-[2px] rounded-full bg-[#1D111B] overflow-hidden">
              <div
                className="h-full bg-[#B58B49] transition-all"
                style={{ width: `${legacy?.progression.progress_percent ?? 15}%` }}
              />
            </div>
            <button
              type="button"
              onClick={() => navigate("/journey")}
              className="text-xs font-medium text-[#B58B49] hover:underline"
            >
              Open Personal Legacy →
            </button>
          </div>
        );

      case "kingdom_progress":
        return (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-cosmic-text">
              {kingdomDashboard?.current_season?.title || "Active Sanctuary Season"}
            </p>
            <p className="text-xs text-muted-foreground">
              {kingdomDashboard?.kingdom
                ? `${kingdomDashboard.kingdom.total_members} citizens · ${kingdomDashboard.kingdom.total_quests_completed} quests completed`
                : "Connect with guilds and seasonal world events."}
            </p>
            <button
              type="button"
              onClick={() => navigate("/kingdom")}
              className="text-xs text-cosmic-gold hover:underline"
            >
              Explore Living Kingdom →
            </button>
          </div>
        );

      case "community_feed":
        return (
          <div className="space-y-2">
            {safeFeedPosts.length > 0 ? (
              safeFeedPosts.slice(0, 3).map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => navigate(`/post/${post.id}`)}
                  className="w-full text-left rounded-lg border border-border/50 bg-background/40 px-3 py-2 hover:border-cosmic-gold/40 transition-colors"
                >
                  <p className="text-xs font-medium text-[#F5F0E6] truncate">{post.content}</p>
                  <p className="text-xs font-mono text-[#D8CEC0] mt-0.5">
                    @{post.author?.username || "anonymous"}
                  </p>
                </button>
              ))
            ) : (
              <p className="text-xs text-muted-foreground">No recent posts in your feed yet.</p>
            )}
            <button
              type="button"
              onClick={() => navigate("/creations")}
              className="text-xs text-cosmic-gold hover:underline"
            >
              Browse All Creations →
            </button>
          </div>
        );

      case "ai_companion":
        return (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Cassie is available privately whenever you want to reflect, explore paths, or organize ideas.
            </p>
            <button
              type="button"
              onClick={() => navigate("/cassie-guide")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#641E36] border border-[#E58B7B]/35 px-3 py-1.5 text-xs font-medium text-[#F5F0E6] hover:bg-[#7A2643] transition-colors"
            >
              <Sparkles size={12} /> Chat with Cassie
            </button>
          </div>
        );

      case "achievements": {
        const unlockedCount = legacy?.achievements.filter((a) => a.unlocked).length ?? 0;
        const totalCount = legacy?.achievements.length ?? 6;
        return (
          <div className="space-y-2.5">
            <p className="font-editorial text-xl font-medium tabular-nums text-[#F3EEE2]">
              {unlockedCount} of {totalCount} milestones reached
            </p>
            <p className="text-xs text-[#D8CEC0] leading-relaxed">
              Recorded naturally through creations, reflections, and guild participation.
            </p>
            <button
              type="button"
              onClick={() => navigate("/achievements")}
              className="text-xs font-medium text-[#B58B49] hover:underline"
            >
              View Milestones →
            </button>
          </div>
        );
      }

      case "activity_timeline":
        return (
          <div className="space-y-2">
            {Array.isArray(legacy?.timeline) && legacy.timeline.length > 0 ? (
              legacy.timeline.slice(0, 3).map((ev) => (
                <div key={ev.id} className="text-xs border-l-2 border-cosmic-gold/40 pl-2.5">
                  <p className="font-medium text-[#F5F0E6] truncate">{ev.title}</p>
                  <p className="text-xs text-[#D8CEC0] truncate">{ev.description}</p>
                </div>
              ))
            ) : (
              <p className="text-xs text-muted-foreground">Your recent sanctuary milestones appear here.</p>
            )}
          </div>
        );

      case "emotional_wellbeing":
        return (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              Current mood check-in:{" "}
              <strong className="text-cosmic-gold capitalize">{moodState.currentMood || "Not checked in"}</strong>
            </p>
            <button
              type="button"
              onClick={() => navigate("/time-well-spent")}
              className="text-xs text-cosmic-gold hover:underline"
            >
              Open Wellbeing & Time Well Spent →
            </button>
          </div>
        );

      case "personal_collections":
        return (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              {legacy?.metrics.legacy_books_count ?? 0} Legacy Books · Saved & Bookmarked Works
            </p>
            <div className="flex gap-3 text-xs">
              <button type="button" onClick={() => navigate("/albums")} className="text-cosmic-gold hover:underline">
                Albums
              </button>
              <button type="button" onClick={() => navigate("/bookmarks")} className="text-cosmic-gold hover:underline">
                Bookmarks
              </button>
            </div>
          </div>
        );

      case "notifications":
        return (
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              <strong className="text-cosmic-text">{unreadCount}</strong> unread briefing notifications
            </p>
            {safeNotifications.slice(0, 2).map((n) => (
              <p key={n.id} className="text-xs text-cosmic-text/80 truncate">
                • {n.message || n.type}
              </p>
            ))}
            <button
              type="button"
              onClick={() => navigate("/notifications")}
              className="text-xs text-cosmic-gold hover:underline"
            >
              Open Daily Briefing →
            </button>
          </div>
        );

      case "daily_reflection":
        return (
          <div className="space-y-2">
            <textarea
              value={reflectionText}
              onChange={(e) => setReflectionText(e.target.value)}
              rows={2}
              placeholder="Write a brief private gratitude or reflection..."
              className="w-full rounded-lg border border-border bg-muted px-3 py-2 text-xs text-foreground resize-none"
            />
            <button
              type="button"
              disabled={reflectionBusy || !reflectionText.trim()}
              onClick={() => void handleSaveReflection()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#B68A48] px-3 py-1.5 text-xs font-semibold text-[#181719] hover:bg-[#C69956] disabled:opacity-45"
            >
              <Send size={12} /> {reflectionBusy ? "Saving..." : "Save Reflection"}
            </button>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <section aria-label="Customizable sanctuary widgets" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-[#F5F0E6]">Personal Workspace Widgets</h2>
          <p className="text-xs text-[#D8CEC0]">
            Drag and drop widgets to reorder, resize, or toggle visibility.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={customizing ? "Done Customizing" : "Customize Widgets"}
            onClick={() => setCustomizing((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
              customizing
                ? "border-primary bg-primary/15 text-primary"
                : "border-border bg-card text-foreground hover:border-[hsl(var(--line-strong))]"
            }`}
          >
            <SlidersHorizontal size={13} /> {customizing ? "Done Customizing" : "Customize Layout"}
          </button>
          <button
            type="button"
            onClick={() => navigate("/theme")}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <Sparkles size={13} /> Theme Studio
          </button>
          {customizing && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void resetPersonalization("layout")}
              className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:text-cosmic-gold"
            >
              <RotateCcw size={12} /> Restore Default
            </button>
          )}
        </div>
      </div>

      {/* Widget Library Toggle Panel */}
      {customizing && (
        <GlassCard className="p-4 border border-primary/35 space-y-3" hover={false}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-primary">
              Widget Library (Show / Hide, Resize &amp; Reorder)
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              {(Object.keys(LAYOUT_PRESETS) as Array<Exclude<LayoutPresetId, "custom">>).map((presetKey) => (
                <button
                  key={presetKey}
                  type="button"
                  onClick={() => void applyLayoutPreset(presetKey)}
                  className="px-2.5 py-1 rounded-lg border border-border bg-background/60 text-xs font-medium text-[#D8CEC0] hover:text-[#F5F0E6] hover:border-primary/40 transition-colors"
                >
                  {LAYOUT_PRESETS[presetKey].name.replace(" Layout", "")}
                </button>
              ))}
              <button
                type="button"
                disabled={!canUndo || saving}
                onClick={() => void undo()}
                className="px-2 py-1 rounded-lg border border-border text-xs text-[#D8CEC0] hover:text-[#F5F0E6] disabled:opacity-40"
              >
                Undo
              </button>
              <button
                type="button"
                disabled={!canRedo || saving}
                onClick={() => void redo()}
                className="px-2 py-1 rounded-lg border border-border text-xs text-[#D8CEC0] hover:text-[#F5F0E6] disabled:opacity-40"
              >
                Redo
              </button>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {widgets.map((w, index) => (
              <div
                key={w.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background/50 px-3 py-2"
              >
                <span className="text-xs font-medium text-cosmic-text truncate">{w.title}</span>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Move ${w.title} up`}
                    disabled={index === 0}
                    onClick={() => moveWidget(w.id, -1)}
                    className="p-1 text-muted-foreground hover:text-cosmic-gold disabled:opacity-30"
                  >
                    <ArrowUp size={12} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${w.title} down`}
                    disabled={index === widgets.length - 1}
                    onClick={() => moveWidget(w.id, 1)}
                    className="p-1 text-muted-foreground hover:text-cosmic-gold disabled:opacity-30"
                  >
                    <ArrowDown size={12} />
                  </button>
                    <button
                      type="button"
                      aria-label={`Resize ${w.title}`}
                      onClick={() => cycleSize(w.id)}
                      className="px-1.5 py-0.5 rounded border border-border text-xs font-mono text-[#D8CEC0] hover:text-[#B68A48]"
                    >
                      {w.size}
                    </button>
                  <button
                    type="button"
                    aria-label={w.visible ? `Hide ${w.title}` : `Show ${w.title}`}
                    onClick={() => toggleVisibility(w.id)}
                    className={`p-1 rounded ${w.visible ? "text-cosmic-gold" : "text-muted-foreground"}`}
                  >
                    {w.visible ? <Eye size={13} /> : <EyeOff size={13} />}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      )}

      {/* Draggable Widget Grid */}
      <div className={`grid grid-cols-1 md:grid-cols-2 ${gridGap}`}>
        {visibleWidgets.map((w) => {
          const Icon = WIDGET_ICONS[w.id] || Sparkles;
          return (
            <div
              key={w.id}
              draggable
              onDragStart={(e) => handleDragStart(e, w.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => handleDrop(e, w.id)}
              onDragEnd={() => setDraggedId(null)}
              className={`${SIZE_CLASSES[w.size]} transition-opacity ${
                draggedId === w.id ? "opacity-50" : "opacity-100"
              }`}
            >
              <GlassCard
                className={`${cardPad} h-full flex flex-col justify-between gap-3 ${
                  customizing ? "border-dashed border-primary/50" : "border-border/80"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="cursor-grab active:cursor-grabbing text-muted-foreground hover:text-cosmic-gold"
                      title="Drag to reorder"
                      aria-label={`Drag handle for ${w.title}`}
                    >
                      <GripVertical size={15} />
                    </span>
                    <Icon size={15} className="text-cosmic-gold shrink-0" />
                    <h3 className="text-sm font-display font-semibold text-[#F5F0E6] truncate">{w.title}</h3>
                  </div>

                  {customizing && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => cycleSize(w.id)}
                        aria-label={`Cycle size of ${w.title}`}
                        className="p-1 text-muted-foreground hover:text-cosmic-gold"
                        title={`Size: ${w.size}`}
                      >
                        <Maximize2 size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleVisibility(w.id)}
                        aria-label={`Hide ${w.title} widget`}
                        className="p-1 text-muted-foreground hover:text-cosmic-terracotta"
                      >
                        <EyeOff size={12} />
                      </button>
                    </div>
                  )}
                </div>

                <div>{renderWidgetBody(w)}</div>
              </GlassCard>
            </div>
          );
        })}
      </div>
    </section>
  );
}
