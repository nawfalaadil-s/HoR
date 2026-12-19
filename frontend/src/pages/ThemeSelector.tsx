/**
 * Customization Studio & Appearance Page
 * @route /theme
 * 3-panel live Customization Studio with 14 presets (6 core + 8 fantasy),
 * 17-token color controls, Layout Presets, Component controls, Typography,
 * Effects, Saved Themes (Save/Rename/Delete), Undo/Redo, and live preview.
 */

import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useReduceMotion } from "framer-motion";
import { useReduceMotion as useReduceMotionHook } from "@/hooks/useReduceMotion";
import {
  Check,
  Palette,
  Sparkles,
  Moon,
  Sun,
  Leaf,
  Flower2,
  Crown,
  Sliders,
  RotateCcw,
  Save,
  Trash2,
  Layout,
  AlertTriangle,
  CheckCircle2,
  Undo2,
  Redo2,
  Type,
  Wand2,
  Layers,
  Bookmark,
  Pencil,
  X,
  Eye,
  ArrowUp,
  ArrowDown,
  LogOut,
  Gem,
  Flame,
  Snowflake,
  Compass,
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { useAuth } from "@/context/AuthContext";
import { LAYOUT_PRESETS, usePersonalization } from "@/context/PersonalizationContext";
import type {
  CustomThemeColors,
  DashboardDensity,
  LayoutPresetId,
  NavLayout,
} from "@/services/personalizationApi";
import {
  DEFAULT_CUSTOM_COLORS,
  THEME_PRESETS,
  type StudioVisualPreferences,
  type ThemeId,
} from "@/utils/theme";
import { toast } from "sonner";

type StudioTab =
  | "themes"
  | "colors"
  | "layout"
  | "components"
  | "typography"
  | "effects"
  | "saved";

const STUDIO_TABS: { id: StudioTab; label: string; icon: typeof Palette }[] = [
  { id: "themes", label: "Themes", icon: Sparkles },
  { id: "colors", label: "Colors", icon: Palette },
  { id: "layout", label: "Layout", icon: Layout },
  { id: "components", label: "Components", icon: Layers },
  { id: "typography", label: "Typography", icon: Type },
  { id: "effects", label: "Effects", icon: Wand2 },
  { id: "saved", label: "Saved Presets", icon: Bookmark },
];

const PRESET_CARDS: Array<{
  id: Exclude<ThemeId, "custom">;
  icon: typeof Sparkles;
  group: "fantasy" | "core";
}> = [
  { id: "midnight_galaxy", icon: Compass, group: "fantasy" },
  { id: "royal_nebula", icon: Crown, group: "fantasy" },
  { id: "emerald_enchantment", icon: Leaf, group: "fantasy" },
  { id: "arctic_aurora", icon: Snowflake, group: "fantasy" },
  { id: "obsidian_luxe", icon: Gem, group: "fantasy" },
  { id: "crimson_eclipse", icon: Flame, group: "fantasy" },
  { id: "celestial_light", icon: Sun, group: "fantasy" },
  { id: "mystic_amethyst", icon: Sparkles, group: "fantasy" },
  { id: "cosmic", icon: Sparkles, group: "core" },
  { id: "dark", icon: Moon, group: "core" },
  { id: "light", icon: Sun, group: "core" },
  { id: "aurora", icon: Leaf, group: "core" },
  { id: "sakura", icon: Flower2, group: "core" },
  { id: "royal", icon: Crown, group: "core" },
];

const COLOR_FIELDS: Array<{ key: keyof CustomThemeColors; label: string }> = [
  { key: "primary", label: "Primary Color" },
  { key: "secondary", label: "Secondary Color" },
  { key: "accent", label: "Accent Color" },
  { key: "background", label: "Background Color" },
  { key: "sidebar", label: "Sidebar Background" },
  { key: "navigation", label: "Header Background" },
  { key: "card", label: "Card Background" },
  { key: "surface", label: "Surface Color" },
  { key: "text", label: "Primary Text" },
  { key: "textSecondary", label: "Secondary Text" },
  { key: "border", label: "Border Color" },
  { key: "button", label: "Button Color" },
  { key: "activeNav", label: "Active Nav Color" },
  { key: "hover", label: "Hover Color" },
  { key: "success", label: "Success Color" },
  { key: "warning", label: "Warning Color" },
  { key: "error", label: "Error Color" },
];

export default function ThemeSelector() {
  const navigate = useNavigate();
  const reduceMotion = useReduceMotionHook();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";
  const { updateTheme } = useAuth();
  const {
    personalization,
    studioPrefs,
    saving,
    canUndo,
    canRedo,
    selectTheme,
    updateCustomColors,
    saveNamedTheme,
    renameSavedTheme,
    deleteSavedTheme,
    updateLayout,
    applyLayoutPreset,
    updateStudioPrefs,
    resetStudioPrefs,
    undo,
    redo,
    resetPersonalization,
    contrastReport,
  } = usePersonalization();

  const [activeTab, setActiveTab] = useState<StudioTab>("themes");
  const [draftColors, setDraftColors] = useState<CustomThemeColors>({
    ...DEFAULT_CUSTOM_COLORS,
    ...personalization.custom_colors,
  });
  const [themeName, setThemeName] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [activeLayoutPreset, setActiveLayoutPreset] = useState<LayoutPresetId>("custom");
  const [showMobilePreview, setShowMobilePreview] = useState(false);

  useEffect(() => {
    setDraftColors({ ...DEFAULT_CUSTOM_COLORS, ...personalization.custom_colors });
  }, [personalization.custom_colors]);

  const handleSelectPreset = async (id: string) => {
    try {
      await selectTheme(id);
      if (id in THEME_PRESETS && id !== "royal") {
        await updateTheme(id).catch(() => {});
      }
      toast.success("Theme applied!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to switch theme");
    }
  };

  const handleColorChange = (key: keyof CustomThemeColors, val: string) => {
    const next = { ...draftColors, [key]: val };
    setDraftColors(next);
    if (/^#[0-9a-fA-F]{6}$/.test(val)) {
      void updateCustomColors({ [key]: val.toUpperCase() }, false);
    }
  };

  const handleApplyCustomColors = async () => {
    const invalid = COLOR_FIELDS.find(
      (f) => draftColors[f.key] && !/^#[0-9a-fA-F]{6}$/.test(String(draftColors[f.key])),
    );
    if (invalid) {
      toast.error(`Invalid HEX color for ${invalid.label}. Use #RRGGBB format.`);
      return;
    }
    try {
      await updateCustomColors(draftColors, true);
      toast.success("Custom color palette saved!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Invalid color value");
    }
  };

  const handleSaveNamedTheme = async () => {
    if (!themeName.trim()) {
      toast.error("Enter a name for your saved theme.");
      return;
    }
    try {
      await saveNamedTheme(themeName.trim(), draftColors);
      setThemeName("");
      toast.success("Saved custom theme!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Unable to save theme");
    }
  };

  const handleRenameSubmit = async (id: string) => {
    if (!renameValue.trim()) return;
    await renameSavedTheme(id, renameValue.trim());
    setRenamingId(null);
    setRenameValue("");
    toast.success("Theme renamed!");
  };

  const handleApplyLayoutPreset = async (presetId: Exclude<LayoutPresetId, "custom">) => {
    setActiveLayoutPreset(presetId);
    await applyLayoutPreset(presetId);
    toast.success(`${LAYOUT_PRESETS[presetId].name} applied!`);
  };

  const widgets = [...personalization.dashboard_layout.widgets].sort((a, b) => a.order - b.order);

  const moveWidget = (id: string, delta: -1 | 1) => {
    const idx = widgets.findIndex((w) => w.id === id);
    const target = idx + delta;
    if (idx === -1 || target < 0 || target >= widgets.length) return;
    const copy = [...widgets];
    const [item] = copy.splice(idx, 1);
    copy.splice(target, 0, item);
    setActiveLayoutPreset("custom");
    void updateLayout({ widgets: copy.map((w, i) => ({ ...w, order: i })) });
  };

  const toggleWidget = (id: string) => {
    setActiveLayoutPreset("custom");
    void updateLayout({
      widgets: widgets.map((w) => (w.id === id ? { ...w, visible: !w.visible } : w)),
    });
  };

  const cycleWidgetSize = (id: string) => {
    const sizes = ["compact", "standard", "wide"] as const;
    setActiveLayoutPreset("custom");
    void updateLayout({
      widgets: widgets.map((w) =>
        w.id === id ? { ...w, size: sizes[(sizes.indexOf(w.size) + 1) % sizes.length] } : w,
      ),
    });
  };

  const renderLivePreview = () => {
    const c = draftColors;
    const radius =
      studioPrefs.borderRadius === "sharp"
        ? "6px"
        : studioPrefs.borderRadius === "pill"
          ? "20px"
          : "12px";

    return (
      <div
        className="rounded-2xl border overflow-hidden transition-all"
        style={{
          backgroundColor: c.background,
          borderColor: c.border,
          color: c.text,
        }}
      >
        {/* Preview Header */}
        <div
          className="flex items-center justify-between px-4 py-2.5 border-b text-xs"
          style={{ backgroundColor: c.navigation, borderColor: c.border }}
        >
          <div className="flex items-center gap-2 font-semibold">
            <span
              className="w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold"
              style={{ backgroundColor: c.primary, color: c.background }}
            >
              H
            </span>
            <span>Sanctuary Preview</span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="px-2 py-0.5 rounded-full text-[10px] font-medium"
              style={{ backgroundColor: c.success || "cosmic-gold", color: "#0B0C10" }}
            >
              Live
            </span>
            <span
              className="px-2.5 py-1 text-[10px] font-semibold"
              style={{
                backgroundColor: c.button,
                color: c.background,
                borderRadius: radius,
              }}
            >
              Save
            </span>
          </div>
        </div>

        {/* Preview Body */}
        <div className="flex min-h-[260px]">
          {personalization.dashboard_layout.sidebarVisible &&
            personalization.dashboard_layout.navLayout === "sidebar" && (
              <div
                className={`${
                  personalization.dashboard_layout.sidebarCollapsed ? "w-12" : "w-32"
                } border-r p-2.5 space-y-1.5 shrink-0`}
                style={{ backgroundColor: c.sidebar, borderColor: c.border }}
              >
                {["Sanctuary", "Kingdom", "Creations", "Studio"].map((item, idx) => (
                  <div
                    key={item}
                    className="px-2 py-1.5 text-[11px] truncate"
                    style={{
                      borderRadius: radius,
                      backgroundColor: idx === 0 ? c.hover || c.surface : "transparent",
                      color: idx === 0 ? c.activeNav || c.primary : c.textSecondary || c.text,
                      borderLeft: idx === 0 ? `2px solid ${c.activeNav || c.primary}` : "none",
                    }}
                  >
                    {personalization.dashboard_layout.sidebarCollapsed ? item[0] : item}
                  </div>
                ))}
              </div>
            )}

          <div className="flex-1 p-3.5 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              {widgets
                .filter((w) => w.visible)
                .slice(0, 4)
                .map((w) => (
                  <div
                    key={w.id}
                    className={`p-3 border ${w.size === "wide" ? "col-span-2" : "col-span-1"}`}
                    style={{
                      backgroundColor: c.card,
                      borderColor: c.border,
                      borderRadius: radius,
                    }}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1">
                      <span className="text-[11px] font-semibold truncate">{w.title}</span>
                      <span
                        className="text-[9px] px-1.5 py-0.5 rounded"
                        style={{ backgroundColor: c.surface, color: c.accent }}
                      >
                        {w.size}
                      </span>
                    </div>
                    <p
                      className="text-[10px] truncate"
                      style={{ color: c.textSecondary || c.text }}
                    >
                      Live token &amp; layout preview
                    </p>
                  </div>
                ))}
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              <span
                className="text-[10px] px-2 py-0.5 rounded-full"
                style={{ backgroundColor: `${c.success || "cosmic-gold"}22`, color: c.success || "cosmic-gold" }}
              >
                Success
              </span>
              <span
                className="text-[10px] px-2 py-0.5 rounded-full"
                style={{ backgroundColor: `${c.warning || "cosmic-terracotta"}22`, color: c.warning || "cosmic-terracotta" }}
              >
                Warning
              </span>
              <span
                className="text-[10px] px-2 py-0.5 rounded-full"
                style={{ backgroundColor: `${c.error || "cosmic-terracotta"}22`, color: c.error || "cosmic-terracotta" }}
              >
                Error
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen relative overflow-x-hidden py-5 md:py-7">
      <div className="relative z-10 max-w-7xl mx-auto space-y-6">
        {/* Studio Toolbar */}
        <GlassCard className="p-4 sm:p-5" hover={false}>
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/15 border border-primary/30 text-primary flex items-center justify-center shrink-0">
                <Palette size={20} />
              </div>
              <div>
                <h1 className="font-display text-xl sm:text-2xl font-bold text-foreground">
                  Customization Studio
                </h1>
                <p className="text-xs text-muted-foreground">
                  Themes, colors &amp; layout sync with your account · Typography &amp; visual effects save locally in this browser.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void undo()}
                disabled={!canUndo || saving}
                aria-label="Undo"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-foreground hover:bg-[hsl(var(--surface-2))] disabled:opacity-40"
              >
                <Undo2 size={14} /> Undo
              </button>
              <button
                type="button"
                onClick={() => void redo()}
                disabled={!canRedo || saving}
                aria-label="Redo"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-foreground hover:bg-[hsl(var(--surface-2))] disabled:opacity-40"
              >
                <Redo2 size={14} /> Redo
              </button>
              <button
                type="button"
                onClick={() => setShowMobilePreview((v) => !v)}
                className="lg:hidden inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-foreground"
              >
                <Eye size={14} /> {showMobilePreview ? "Hide Preview" : "Preview"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  void resetPersonalization("all");
                  resetStudioPrefs();
                  setActiveLayoutPreset("default");
                  toast.success("All appearance & layout settings restored to default.");
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <RotateCcw size={14} /> Reset
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleApplyCustomColors()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
              >
                <Save size={14} /> {saving ? "Saving..." : "Save"}
              </button>
              <button
                type="button"
                onClick={() => navigate("/home")}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                <LogOut size={14} /> Exit Studio
              </button>
            </div>
          </div>
        </GlassCard>

        {/* Mobile Category Bar */}
        <div className="flex lg:hidden gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {STUDIO_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                activeTab === id
                  ? "bg-primary text-primary-foreground"
                  : "bg-card border border-border text-muted-foreground"
              }`}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>

        {showMobilePreview && <div className="lg:hidden">{renderLivePreview()}</div>}

        {/* 3-Panel Desktop Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT PANEL: Categories & Quick Presets */}
          <aside className="hidden lg:flex lg:col-span-3 flex-col gap-4">
            <GlassCard className="p-3 space-y-1" hover={false}>
              <p className="px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                Studio Categories
              </p>
              {STUDIO_TABS.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors text-left ${
                    activeTab === id
                      ? "bg-primary/15 text-foreground border border-primary/30"
                      : "text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--surface-2))]"
                  }`}
                >
                  <Icon size={15} className={activeTab === id ? "text-primary" : ""} />
                  <span>{label}</span>
                </button>
              ))}
            </GlassCard>

            <GlassCard className="p-4 space-y-3" hover={false}>
              <p className="text-xs font-semibold text-foreground">Quick Layout Presets</p>
              <div className="space-y-1.5">
                {(Object.keys(LAYOUT_PRESETS) as Array<Exclude<LayoutPresetId, "custom">>).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => void handleApplyLayoutPreset(key)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs border transition-colors ${
                      activeLayoutPreset === key
                        ? "border-primary bg-primary/12 text-foreground font-medium"
                        : "border-border/70 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {LAYOUT_PRESETS[key].name}
                  </button>
                ))}
              </div>
            </GlassCard>
          </aside>

          {/* CENTER PANEL: Live Application Preview */}
          <section className="hidden lg:block lg:col-span-5 space-y-4 sticky top-20">
            <GlassCard className="p-4 space-y-3" hover={false}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <Eye size={14} className="text-primary" /> Live Preview
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                    contrastReport.wcagAaOk ? "text-cosmic-gold" : "text-cosmic-terracotta"
                  }`}
                >
                  {contrastReport.wcagAaOk ? <CheckCircle2 size={12} /> : <AlertTriangle size={12} />}
                  Contrast {contrastReport.textOnBackground}:1
                </span>
              </div>
              {renderLivePreview()}
            </GlassCard>
          </section>

          {/* RIGHT PANEL: Active Inspector */}
          <section className="lg:col-span-4 space-y-4">
            {activeTab === "themes" && (
              <GlassCard className="p-4 sm:p-5 space-y-4" hover={false}>
                <div>
                  <h2 className="font-display text-base font-semibold text-foreground">
                    Theme Presets
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Choose a fantasy-inspired or classic sanctuary theme, then customize any token.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5 max-h-[600px] overflow-y-auto custom-scroll pr-1">
                  {PRESET_CARDS.map(({ id, icon: Icon }) => {
                    const preset = THEME_PRESETS[id];
                    const active = personalization.active_theme_id === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => void handleSelectPreset(id)}
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          active
                            ? "border-primary bg-primary/10"
                            : "border-border bg-background/40 hover:border-[hsl(var(--line-strong))]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2">
                            <Icon size={15} className="text-primary shrink-0" />
                            <span className="text-xs font-semibold text-foreground">{preset.name}</span>
                          </div>
                          {active && <Check size={14} className="text-primary" />}
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-relaxed mb-2">
                          {preset.description}
                        </p>
                        <div className="flex items-center gap-1.5">
                          {preset.preview.map((hex, i) => (
                            <span
                              key={`${id}-${i}`}
                              className="w-5 h-5 rounded-md border border-white/15"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </GlassCard>
            )}

            {activeTab === "colors" && (
              <GlassCard className="p-4 sm:p-5 space-y-4" hover={false}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-semibold text-foreground flex items-center gap-2">
                      <Sliders size={15} className="text-primary" /> Color Tokens (17)
                    </h2>
                    <p className="text-xs text-muted-foreground">Live preview updates as you pick.</p>
                  </div>
                </div>

                <div className="space-y-2.5 max-h-[480px] overflow-y-auto custom-scroll pr-1">
                  {COLOR_FIELDS.map(({ key, label }) => {
                    const value = draftColors[key] || DEFAULT_CUSTOM_COLORS[key] || "#000000";
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/40 p-2.5"
                      >
                        <span className="text-xs font-medium text-foreground truncate">{label}</span>
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            type="color"
                            aria-label={`${label} picker`}
                            value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : "#0B0C10"}
                            onChange={(e) => handleColorChange(key, e.target.value)}
                            className="w-8 h-8 rounded border border-border bg-transparent cursor-pointer"
                          />
                          <input
                            type="text"
                            aria-label={`${label} hex`}
                            value={value}
                            onChange={(e) => handleColorChange(key, e.target.value)}
                            maxLength={7}
                            className="w-24 rounded-lg border border-border bg-muted px-2 py-1 text-xs font-mono text-foreground"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleApplyCustomColors()}
                    className="flex-1 rounded-xl bg-primary py-2.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                  >
                    Apply &amp; Save Colors
                  </button>
                  <button
                    type="button"
                    onClick={() => void resetPersonalization("theme")}
                    className="rounded-xl border border-border px-3 py-2.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    Reset
                  </button>
                </div>
              </GlassCard>
            )}

            {activeTab === "layout" && (
              <GlassCard className="p-4 sm:p-5 space-y-4" hover={false}>
                <div>
                  <h2 className="font-display text-base font-semibold text-foreground">
                    Layout &amp; Navigation
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Switch layout presets or customize navigation &amp; spacing density.
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-foreground">Layout Presets</p>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(LAYOUT_PRESETS) as Array<Exclude<LayoutPresetId, "custom">>).map(
                      (key) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => void handleApplyLayoutPreset(key)}
                          className={`p-2.5 rounded-xl border text-left transition-colors ${
                            activeLayoutPreset === key
                              ? "border-primary bg-primary/12 text-foreground"
                              : "border-border text-muted-foreground hover:text-foreground"
                          }`}
                        >
                          <p className="text-xs font-semibold">{LAYOUT_PRESETS[key].name}</p>
                          <p className="text-[10px] opacity-80 line-clamp-2 mt-0.5">
                            {LAYOUT_PRESETS[key].description}
                          </p>
                        </button>
                      ),
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-foreground">Navigation Mode</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["sidebar", "top"] as NavLayout[]).map((nav) => (
                      <button
                        key={nav}
                        type="button"
                        onClick={() => void updateLayout({ navLayout: nav })}
                        className={`rounded-xl border py-2 text-xs font-medium capitalize ${
                          personalization.dashboard_layout.navLayout === nav
                            ? "border-primary bg-primary/15 text-primary"
                            : "border-border text-muted-foreground"
                        }`}
                      >
                        {nav === "sidebar" ? "Left Sidebar" : "Top Navigation"}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-foreground">Content Density</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["compact", "comfortable", "spacious"] as DashboardDensity[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => void updateLayout({ density: d })}
                        className={`rounded-xl border py-2 text-xs font-medium capitalize ${
                          personalization.dashboard_layout.density === d
                            ? "border-primary bg-primary/15 text-primary"
                            : "border-border text-muted-foreground"
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between rounded-xl border border-border p-3 cursor-pointer">
                  <span className="text-xs font-medium text-foreground">Collapse Sidebar on Desktop</span>
                  <input
                    type="checkbox"
                    checked={personalization.dashboard_layout.sidebarCollapsed}
                    onChange={(e) => void updateLayout({ sidebarCollapsed: e.target.checked })}
                    className="accent-primary w-4 h-4"
                  />
                </label>
              </GlassCard>
            )}

            {activeTab === "components" && (
              <GlassCard className="p-4 sm:p-5 space-y-4" hover={false}>
                <div>
                  <h2 className="font-display text-base font-semibold text-foreground">
                    Components &amp; Card Style
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Reorder, resize, or toggle widgets and adjust card geometry.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(["sharp", "rounded", "pill"] as StudioVisualPreferences["borderRadius"][]).map(
                    (rad) => (
                      <button
                        key={rad}
                        type="button"
                        onClick={() => updateStudioPrefs({ borderRadius: rad })}
                        className={`rounded-xl border py-2 text-xs font-medium capitalize ${
                          studioPrefs.borderRadius === rad
                            ? "border-primary bg-primary/15 text-primary"
                            : "border-border text-muted-foreground"
                        }`}
                      >
                        {rad}
                      </button>
                    ),
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(["solid", "translucent", "glass"] as StudioVisualPreferences["surfaceOpacity"][]).map(
                    (op) => (
                      <button
                        key={op}
                        type="button"
                        onClick={() => updateStudioPrefs({ surfaceOpacity: op })}
                        className={`rounded-xl border py-2 text-xs font-medium capitalize ${
                          studioPrefs.surfaceOpacity === op
                            ? "border-primary bg-primary/15 text-primary"
                            : "border-border text-muted-foreground"
                        }`}
                      >
                        {op}
                      </button>
                    ),
                  )}
                </div>

                <div className="space-y-2 max-h-[380px] overflow-y-auto custom-scroll pr-1">
                  {widgets.map((w, idx) => (
                    <div
                      key={w.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/40 px-3 py-2"
                    >
                      <span className="text-xs font-medium text-foreground truncate">{w.title}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveWidget(w.id, -1)}
                          aria-label={`Move ${w.title} up`}
                          className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
                        >
                          <ArrowUp size={12} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === widgets.length - 1}
                          onClick={() => moveWidget(w.id, 1)}
                          aria-label={`Move ${w.title} down`}
                          className="p-1 text-muted-foreground hover:text-foreground disabled:opacity-30"
                        >
                          <ArrowDown size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => cycleWidgetSize(w.id)}
                          className="px-1.5 py-0.5 rounded border border-border text-[10px] text-muted-foreground"
                        >
                          {w.size}
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleWidget(w.id)}
                          className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                            w.visible
                              ? "bg-primary/15 text-primary"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {w.visible ? "Shown" : "Hidden"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </GlassCard>
            )}

            {activeTab === "typography" && (
              <GlassCard className="p-4 sm:p-5 space-y-4" hover={false}>
                <div>
                  <h2 className="font-display text-base font-semibold text-foreground">Typography</h2>
                  <p className="text-xs text-muted-foreground">Saved locally in this browser.</p>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-foreground">Font Family</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: "inter", label: "Inter Sans" },
                        { id: "space", label: "Space Grotesk" },
                        { id: "serif", label: "Editorial Serif" },
                        { id: "mono", label: "JetBrains Mono" },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => updateStudioPrefs({ fontFamily: f.id })}
                        className={`rounded-xl border py-2 px-3 text-xs font-medium text-left ${
                          studioPrefs.fontFamily === f.id
                            ? "border-primary bg-primary/15 text-primary"
                            : "border-border text-muted-foreground"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-foreground">Base Text Size</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["sm", "md", "lg"] as StudioVisualPreferences["fontSizeScale"][]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => updateStudioPrefs({ fontSizeScale: sz })}
                        className={`rounded-xl border py-2 text-xs font-medium uppercase ${
                          studioPrefs.fontSizeScale === sz
                            ? "border-primary bg-primary/15 text-primary"
                            : "border-border text-muted-foreground"
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-foreground">Heading Scale</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["compact", "balanced", "grand"] as StudioVisualPreferences["headingScale"][]).map(
                      (hs) => (
                        <button
                          key={hs}
                          type="button"
                          onClick={() => updateStudioPrefs({ headingScale: hs })}
                          className={`rounded-xl border py-2 text-xs font-medium capitalize ${
                            studioPrefs.headingScale === hs
                              ? "border-primary bg-primary/15 text-primary"
                              : "border-border text-muted-foreground"
                          }`}
                        >
                          {hs}
                        </button>
                      ),
                    )}
                  </div>
                </div>
              </GlassCard>
            )}

            {activeTab === "effects" && (
              <GlassCard className="p-4 sm:p-5 space-y-4" hover={false}>
                <div>
                  <h2 className="font-display text-base font-semibold text-foreground">
                    Atmosphere &amp; Effects
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Fine-tune ambient lighting, shadows, and motion.
                  </p>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-foreground">Shadow Intensity</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["none", "soft", "deep"] as StudioVisualPreferences["shadowIntensity"][]).map(
                      (sh) => (
                        <button
                          key={sh}
                          type="button"
                          onClick={() => updateStudioPrefs({ shadowIntensity: sh })}
                          className={`rounded-xl border py-2 text-xs font-medium capitalize ${
                            studioPrefs.shadowIntensity === sh
                              ? "border-primary bg-primary/15 text-primary"
                              : "border-border text-muted-foreground"
                          }`}
                        >
                          {sh}
                        </button>
                      ),
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-foreground">Gradient Intensity</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["off", "subtle", "rich"] as StudioVisualPreferences["gradientIntensity"][]).map(
                      (g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => updateStudioPrefs({ gradientIntensity: g })}
                          className={`rounded-xl border py-2 text-xs font-medium capitalize ${
                            studioPrefs.gradientIntensity === g
                              ? "border-primary bg-primary/15 text-primary"
                              : "border-border text-muted-foreground"
                          }`}
                        >
                          {g}
                        </button>
                      ),
                    )}
                  </div>
                </div>

                {(
                  [
                    { key: "ambientLighting", label: "Ambient Atmospheric Lighting" },
                    { key: "hoverAnimations", label: "Interactive Hover Motion" },
                    { key: "reducedMotion", label: "Reduced Motion Mode" },
                  ] as const
                ).map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between rounded-xl border border-border p-3 cursor-pointer"
                  >
                    <span className="text-xs font-medium text-foreground">{item.label}</span>
                    <input
                      type="checkbox"
                      checked={studioPrefs[item.key]}
                      onChange={(e) => updateStudioPrefs({ [item.key]: e.target.checked })}
                      className="accent-primary w-4 h-4"
                    />
                  </label>
                ))}
              </GlassCard>
            )}

            {activeTab === "saved" && (
              <GlassCard className="p-4 sm:p-5 space-y-4" hover={false}>
                <div>
                  <h2 className="font-display text-base font-semibold text-foreground">
                    Saved Custom Themes
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Save your current palette, rename, apply, or delete presets.
                  </p>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={themeName}
                    onChange={(e) => setThemeName(e.target.value)}
                    placeholder="e.g. Astral Obsidian"
                    maxLength={40}
                    className="input-field flex-1"
                  />
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveNamedTheme()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 shrink-0"
                  >
                    <Save size={13} /> Save
                  </button>
                </div>

                {personalization.saved_themes.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4 text-center">
                    No saved themes yet. Customize colors and save your first preset.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {personalization.saved_themes.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/40 p-2.5"
                      >
                        {renamingId === item.id ? (
                          <div className="flex items-center gap-1.5 flex-1">
                            <input
                              type="text"
                              value={renameValue}
                              onChange={(e) => setRenameValue(e.target.value)}
                              className="input-field py-1 min-h-[32px] text-xs flex-1"
                            />
                            <button
                              type="button"
                              onClick={() => void handleRenameSubmit(item.id)}
                              aria-label="Confirm rename"
                              className="p-1.5 text-primary"
                            >
                              <Check size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setRenamingId(null)}
                              aria-label="Cancel rename"
                              className="p-1.5 text-muted-foreground"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleSelectPreset(item.id)}
                              className="flex-1 text-left text-xs font-medium text-foreground truncate"
                            >
                              {item.name}
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setRenamingId(item.id);
                                  setRenameValue(item.name);
                                }}
                                aria-label={`Rename ${item.name}`}
                                className="p-1.5 text-muted-foreground hover:text-foreground"
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => void deleteSavedTheme(item.id)}
                                aria-label={`Delete ${item.name}`}
                                className="p-1.5 text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </GlassCard>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
