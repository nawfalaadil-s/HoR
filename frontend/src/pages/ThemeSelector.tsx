/**
 * Appearance & Personalization Page
 * @route /theme
 * Complete theme presets (Cosmic Dark/Light, Aurora, Sakura, Royal, Custom),
 * 11-token color customization with HEX/contrast checks, saved themes, and layout controls.
 */

import { useState, useEffect } from "react";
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
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { useAuth } from "@/context/AuthContext";
import { usePersonalization } from "@/context/PersonalizationContext";
import type { CustomThemeColors, DashboardDensity, NavLayout } from "@/services/personalizationApi";
import { DEFAULT_CUSTOM_COLORS, THEME_PRESETS, type ThemeId } from "@/utils/theme";
import { toast } from "sonner";

const PRESET_CARDS: Array<{
  id: Exclude<ThemeId, "custom">;
  icon: typeof Sparkles;
}> = [
  { id: "cosmic", icon: Sparkles },
  { id: "dark", icon: Moon },
  { id: "light", icon: Sun },
  { id: "aurora", icon: Leaf },
  { id: "sakura", icon: Flower2 },
  { id: "royal", icon: Crown },
];

const COLOR_FIELDS: Array<{ key: keyof CustomThemeColors; label: string }> = [
  { key: "primary", label: "Primary Color" },
  { key: "secondary", label: "Secondary Color" },
  { key: "accent", label: "Accent Color" },
  { key: "background", label: "Background Color" },
  { key: "surface", label: "Surface Color" },
  { key: "card", label: "Card Color" },
  { key: "text", label: "Text Color" },
  { key: "border", label: "Border Color" },
  { key: "button", label: "Button Color" },
  { key: "sidebar", label: "Sidebar Color" },
  { key: "navigation", label: "Navigation Color" },
];

export default function ThemeSelector() {
  const { updateTheme } = useAuth();
  const {
    personalization,
    saving,
    selectTheme,
    updateCustomColors,
    saveNamedTheme,
    deleteSavedTheme,
    updateLayout,
    resetPersonalization,
    contrastReport,
  } = usePersonalization();

  const [draftColors, setDraftColors] = useState<CustomThemeColors>(personalization.custom_colors);
  const [themeName, setThemeName] = useState("");

  useEffect(() => {
    setDraftColors(personalization.custom_colors);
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
      toast.success("Saved custom theme to your account!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Unable to save theme");
    }
  };

  const handleReset = async (scope: "all" | "theme" | "layout") => {
    try {
      await resetPersonalization(scope);
      toast.success(scope === "layout" ? "Layout restored to default." : "Theme reset to Cosmic Dark.");
    } catch {
      toast.error("Failed to reset preferences.");
    }
  };

  const layout = personalization.dashboard_layout;

  return (
    <div className="min-h-screen cosmic-bg overflow-hidden">
      <BackgroundStars />
      <FloatingOrbs />
      <div className="relative z-10 max-w-6xl mx-auto px-4 py-8 space-y-10">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Palette size={26} className="text-cosmic-gold" />
            <div>
              <h1 className="font-orbitron text-2xl font-bold text-cosmic-text">
                Appearance & Personalization
              </h1>
              <p className="text-muted-foreground text-sm">
                Customize themes, colors, layout density, and saved palettes — synced to your account.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleReset("all")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-xs text-muted-foreground hover:text-cosmic-gold"
          >
            <RotateCcw size={13} /> Reset All to Defaults
          </button>
        </div>

        {/* 1. Theme Presets */}
        <section className="space-y-4">
          <h2 className="font-orbitron text-base font-semibold text-cosmic-gold">Theme Presets</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {PRESET_CARDS.map(({ id, icon: Icon }) => {
              const preset = THEME_PRESETS[id];
              const isActive = personalization.active_theme_id === id;
              return (
                <GlassCard
                  key={id}
                  className={`p-5 cursor-pointer transition-all ${
                    isActive ? "ring-2 ring-cosmic-gold/60 border-cosmic-gold/40" : ""
                  }`}
                  onClick={() => void handleSelectPreset(id)}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center border border-border"
                      style={{ backgroundColor: preset.preview[0], color: preset.preview[2] }}
                    >
                      <Icon size={20} />
                    </div>
                    {isActive && (
                      <span className="w-6 h-6 rounded-full bg-cosmic-gold/20 flex items-center justify-center">
                        <Check size={14} className="text-cosmic-gold" />
                      </span>
                    )}
                  </div>
                  <h3 className="font-orbitron text-base font-bold text-cosmic-text">{preset.name}</h3>
                  <p className="text-muted-foreground text-xs mt-1 mb-3">{preset.description}</p>
                  <div className="flex gap-2">
                    {preset.preview.map((hex) => (
                      <span
                        key={hex}
                        className="w-5 h-5 rounded-full border border-border"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </section>

        {/* 2. Full 11-Token Color Customizer + Live Preview */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <GlassCard className="p-6 lg:col-span-2 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sliders size={18} className="text-cosmic-gold" />
                <h2 className="font-orbitron text-base font-bold text-cosmic-text">Custom Color Studio</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDraftColors(DEFAULT_CUSTOM_COLORS);
                  void updateCustomColors(DEFAULT_CUSTOM_COLORS, true);
                }}
                className="text-xs text-muted-foreground hover:text-cosmic-gold inline-flex items-center gap-1"
              >
                <RotateCcw size={12} /> Reset Colors
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {COLOR_FIELDS.map(({ key, label }) => (
                <div key={key} className="flex items-center justify-between gap-2 rounded-lg border border-border bg-background/40 p-2.5">
                  <label htmlFor={`color-${key}`} className="text-xs font-medium text-cosmic-text">
                    {label}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id={`color-${key}`}
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(draftColors[key]) ? draftColors[key] : "#0B0C10"}
                      onChange={(e) => handleColorChange(key, e.target.value)}
                      className="h-7 w-8 cursor-pointer rounded border border-border bg-transparent"
                    />
                    <input
                      type="text"
                      aria-label={`${label} HEX`}
                      value={draftColors[key]}
                      onChange={(e) => handleColorChange(key, e.target.value)}
                      maxLength={7}
                      className="w-20 rounded border border-border bg-muted px-2 py-1 font-mono text-xs text-foreground"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Contrast Indicator + Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/50">
              <div className="flex items-center gap-2 text-xs">
                {contrastReport.wcagAaOk ? (
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <CheckCircle2 size={14} /> WCAG AA Contrast OK ({contrastReport.textOnBackground}:1)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-amber-400">
                    <AlertTriangle size={14} /> Low text contrast ({contrastReport.textOnBackground}:1 — aim for ≥ 4.5:1)
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleApplyCustomColors()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-cosmic-terracotta px-4 py-2 text-xs font-semibold text-cosmic-space hover:opacity-90"
              >
                <Save size={13} /> Apply Custom Colors
              </button>
            </div>
          </GlassCard>

          {/* Live Preview + Save Multiple Themes */}
          <div className="space-y-5">
            <GlassCard className="p-5 space-y-4">
              <h3 className="font-orbitron text-sm font-bold text-cosmic-text">Live Preview</h3>
              <div
                className="rounded-xl p-4 border space-y-3"
                style={{
                  backgroundColor: draftColors.background,
                  borderColor: draftColors.border,
                  color: draftColors.text,
                }}
              >
                <div
                  className="rounded-lg p-3 border"
                  style={{ backgroundColor: draftColors.card, borderColor: draftColors.border }}
                >
                  <p className="text-xs font-semibold" style={{ color: draftColors.accent }}>
                    Sanctuary Card Preview
                  </p>
                  <p className="text-xs mt-1 opacity-85">
                    Balanced hierarchy with readable contrast across surfaces.
                  </p>
                  <div className="mt-3 flex gap-2">
                    <span
                      className="rounded-md px-2.5 py-1 text-[11px] font-semibold"
                      style={{ backgroundColor: draftColors.button, color: draftColors.background }}
                    >
                      Primary Action
                    </span>
                    <span
                      className="rounded-md px-2.5 py-1 text-[11px] border"
                      style={{
                        backgroundColor: draftColors.surface,
                        borderColor: draftColors.border,
                        color: draftColors.text,
                      }}
                    >
                      Secondary
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-border/50">
                <label className="text-xs font-medium text-muted-foreground" htmlFor="save-theme-name">
                  Save as Named Theme
                </label>
                <div className="flex gap-2">
                  <input
                    id="save-theme-name"
                    type="text"
                    value={themeName}
                    onChange={(e) => setThemeName(e.target.value)}
                    placeholder="e.g. Obsidian Gold"
                    maxLength={40}
                    className="flex-1 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs text-foreground"
                  />
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveNamedTheme()}
                    className="rounded-lg border border-cosmic-gold/40 bg-cosmic-gold/15 px-3 py-1.5 text-xs font-medium text-cosmic-gold hover:bg-cosmic-gold/25"
                  >
                    Save
                  </button>
                </div>
              </div>
            </GlassCard>

            {/* Saved Themes List */}
            {personalization.saved_themes.length > 0 && (
              <GlassCard className="p-5 space-y-3">
                <h3 className="font-orbitron text-sm font-bold text-cosmic-text">Saved Custom Themes</h3>
                <div className="space-y-2">
                  {personalization.saved_themes.map((saved) => {
                    const active = personalization.active_theme_id === saved.id;
                    return (
                      <div
                        key={saved.id}
                        className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 ${
                          active ? "border-cosmic-gold/60 bg-cosmic-gold/10" : "border-border"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => void handleSelectPreset(saved.id)}
                          className="flex items-center gap-2 text-left flex-1 min-w-0"
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-border shrink-0"
                            style={{ backgroundColor: saved.colors.primary }}
                          />
                          <span className="text-xs font-medium text-cosmic-text truncate">{saved.name}</span>
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${saved.name}`}
                          onClick={() => void deleteSavedTheme(saved.id)}
                          className="text-muted-foreground hover:text-cosmic-terracotta p-1"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </GlassCard>
            )}
          </div>
        </section>

        {/* 3. Layout & Density Customization */}
        <section>
          <GlassCard className="p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Layout size={18} className="text-cosmic-gold" />
                <h2 className="font-orbitron text-base font-bold text-cosmic-text">
                  Dashboard Layout & Navigation Preferences
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void handleReset("layout")}
                className="text-xs text-muted-foreground hover:text-cosmic-gold inline-flex items-center gap-1"
              >
                <RotateCcw size={12} /> Restore Default Layout
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Navigation Style</label>
                <div className="flex gap-2">
                  {(["sidebar", "top"] as NavLayout[]).map((navOpt) => (
                    <button
                      key={navOpt}
                      type="button"
                      onClick={() => void updateLayout({ navLayout: navOpt })}
                      className={`flex-1 rounded-lg border px-3 py-2 text-xs capitalize ${
                        layout.navLayout === navOpt
                          ? "border-cosmic-gold bg-cosmic-gold/15 text-cosmic-gold"
                          : "border-border text-muted-foreground"
                      }`}
                    >
                      {navOpt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Dashboard Density</label>
                <div className="flex gap-2">
                  {(["compact", "comfortable", "spacious"] as DashboardDensity[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => void updateLayout({ density: d })}
                      className={`flex-1 rounded-lg border px-2 py-2 text-xs capitalize ${
                        layout.density === d
                          ? "border-cosmic-gold bg-cosmic-gold/15 text-cosmic-gold"
                          : "border-border text-muted-foreground"
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">Sidebar Controls</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void updateLayout({ sidebarVisible: !layout.sidebarVisible })}
                    className={`flex-1 rounded-lg border px-3 py-2 text-xs ${
                      layout.sidebarVisible
                        ? "border-cosmic-gold bg-cosmic-gold/15 text-cosmic-gold"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {layout.sidebarVisible ? "Sidebar Visible" : "Sidebar Hidden"}
                  </button>
                  <button
                    type="button"
                    onClick={() => void updateLayout({ sidebarCollapsed: !layout.sidebarCollapsed })}
                    className={`flex-1 rounded-lg border px-3 py-2 text-xs ${
                      layout.sidebarCollapsed
                        ? "border-cosmic-gold bg-cosmic-gold/15 text-cosmic-gold"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    {layout.sidebarCollapsed ? "Collapsed" : "Expanded"}
                  </button>
                </div>
              </div>
            </div>
          </GlassCard>
        </section>
      </div>
    </div>
  );
}
