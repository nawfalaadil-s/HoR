/**
 * Accessibility Settings Page
 * @route /accessibility
 * Allows users to configure display, motion, contrast, and assistive preferences.
 */

import { useState, useEffect } from "react";
import { useReduceMotion } from "framer-motion";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { getAccessibilityPreferences, updateAccessibilityPreferences } from "@/services/memoryApi";
import type { AccessibilityPreferences } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { useAccessibility } from "@/context/AccessibilityContext";
import { useLanguage } from "@/context/LanguageContext";
import { toast } from "sonner";

export default function AccessibilitySettings() {
  const { user } = useAuth();
  const reduceMotion = useReduceMotion();
  const durationClass = reduceMotion ? "duration-0" : "duration-300";
  const { applyPreferences } = useAccessibility();
  const { setLang } = useLanguage();
  const [preferences, setPreferences] = useState<AccessibilityPreferences | null>(null);
  // Language preferences loaded for future use in the language settings page.
  // Kept to avoid changing APIs/DB schema; unused local state removed.

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.id) {
      void loadData();
    } else {
      setLoading(false);
    }
  }, [user?.id]);

  const loadData = async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const prefsRes = await getAccessibilityPreferences(user.id);
      setPreferences(prefsRes.accessibility_preferences);
    } catch (error) {
      console.error("Failed to load accessibility data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!user?.id || !preferences) return;

    setSaving(true);
    try {
      await updateAccessibilityPreferences({
        user_id: user.id,
        ...preferences,
      });
      applyPreferences({
        high_contrast: preferences.high_contrast,
        large_text: preferences.large_text,
        reduced_motion: preferences.reduced_motion,
        simplified_interface: preferences.simplified_interface,
        focus_indicators: preferences.focus_indicators,
        screen_reader_optimized: preferences.screen_reader_optimized,
        keyboard_navigation: preferences.keyboard_navigation,
        voice_control: preferences.voice_control,
        reading_guide: preferences.reading_guide,
        content_warnings: preferences.content_warnings,
        text_size: preferences.text_size,
      });
      if (preferences.language === "en" || preferences.language === "hi") {
        setLang(preferences.language);
      }
      toast.success("Accessibility preferences saved successfully!");
    } catch (error) {
      console.error("Failed to save preferences:", error);
      toast.error("Failed to save preferences. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const updatePreference = <K extends keyof AccessibilityPreferences>(
    key: K,
    value: AccessibilityPreferences[K]
  ) => {
    if (!preferences) return;
    const updated = { ...preferences, [key]: value };
    setPreferences(updated);
    if (
      key === "high_contrast" ||
      key === "large_text" ||
      key === "reduced_motion" ||
      key === "simplified_interface" ||
      key === "focus_indicators" ||
      key === "screen_reader_optimized" ||
      key === "keyboard_navigation" ||
      key === "voice_control" ||
      key === "reading_guide" ||
      key === "content_warnings" ||
      key === "text_size"
    ) {
      applyPreferences({ [key]: value } as Partial<AccessibilityPreferences>);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="text-cosmic-text">Loading...</div>
      </div>
    );
  }

  if (!preferences) {
    return (
      <div className="min-h-screen cosmic-bg flex flex-col items-center justify-center gap-3 p-6">
        <div className="text-cosmic-text">Failed to load preferences</div>
        <button
          type="button"
          onClick={() => void loadData()}
          className="px-4 py-2 rounded-lg bg-cosmic-terracotta text-cosmic-space text-xs font-medium"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen py-5 md:py-7">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <header className="border-b border-border/60 pb-5 space-y-1">
          <p className="text-xs font-medium text-secondary">Preferences</p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Accessibility Settings</h1>
          <p className="text-sm text-muted-foreground">
            Customize your experience for optimal comfort and accessibility.
          </p>
        </header>

        {/* Visual Settings */}
        <GlassCard className="p-5 sm:p-6" hover={false}>
          <h2 className="text-2xl font-semibold text-cosmic-text mb-4">Visual</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-cosmic-text font-medium">High Contrast</div>
                <div className="text-sm text-cosmic-text/70">Increase contrast for better visibility</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.high_contrast}
                  onChange={(e) => updatePreference("high_contrast", e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-card peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-cosmic-text font-medium">Large Text</div>
                <div className="text-sm text-cosmic-text/70">Increase text size throughout the app</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.large_text}
                  onChange={(e) => updatePreference("large_text", e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-card peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-cosmic-text font-medium">Reduced Motion</div>
                <div className="text-sm text-cosmic-text/70">Minimize animations and transitions</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.reduced_motion}
                  onChange={(e) => updatePreference("reduced_motion", e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-card peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-cosmic-text font-medium">Screen Reader Optimized</div>
                <div className="text-sm text-cosmic-text/70">Enhanced support for screen readers</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.screen_reader_optimized}
                  onChange={(e) => updatePreference("screen_reader_optimized", e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-card peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
              </label>
            </div>

            <div>
              <div className="text-cosmic-text font-medium mb-2">Text Size</div>
              <select
    value={preferences.text_size}

                onChange={(e) => updatePreference("text_size", e.target.value as AccessibilityPreferences["text_size"])}
                className="w-full px-4 py-2 rounded-lg bg-card border border-border text-cosmic-text"
              >
                <option value="small">Small</option>
                <option value="medium">Medium</option>
                <option value="large">Large</option>
                <option value="extra_large">Extra Large</option>
              </select>
            </div>
          </div>
        </GlassCard>

        {/* Interaction Settings */}
        <GlassCard className="mb-6">
          <h2 className="text-2xl font-semibold text-cosmic-text mb-4">Interaction</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-cosmic-text font-medium">Keyboard Navigation</div>
                <div className="text-sm text-cosmic-text/70">Navigate using keyboard shortcuts</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.keyboard_navigation}
                  onChange={(e) => updatePreference("keyboard_navigation", e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-card peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-cosmic-text font-medium">Voice Control</div>
                <div className="text-sm text-cosmic-text/70">Enable voice commands</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.voice_control}
                  onChange={(e) => updatePreference("voice_control", e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-card peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-cosmic-text font-medium">Simplified Interface</div>
                <div className="text-sm text-cosmic-text/70">Reduce visual complexity</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.simplified_interface}
                  onChange={(e) => updatePreference("simplified_interface", e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-card peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-cosmic-text font-medium">Focus Indicators</div>
                <div className="text-sm text-cosmic-text/70">Show clear focus outlines</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.focus_indicators}
                  onChange={(e) => updatePreference("focus_indicators", e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-card peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
              </label>
            </div>
          </div>
        </GlassCard>

        {/* Cognitive Settings */}
        <GlassCard className="mb-6">
          <h2 className="text-2xl font-semibold text-cosmic-text mb-4">Cognitive Support</h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-cosmic-text font-medium">Reading Guide</div>
                <div className="text-sm text-cosmic-text/70">Highlight current line while reading</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.reading_guide}
                  onChange={(e) => updatePreference("reading_guide", e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-card peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-cosmic-text font-medium">Content Warnings</div>
                <div className="text-sm text-cosmic-text/70">Show warnings for sensitive content</div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.content_warnings}
                  onChange={(e) => updatePreference("content_warnings", e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-card peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
              </label>
            </div>
          </div>
        </GlassCard>

        {/* Language Settings */}
        <GlassCard className="mb-6">
          <h2 className="text-2xl font-semibold text-cosmic-text mb-4">Language</h2>
          <div>
            <label htmlFor="a11y-primary-language" className="block text-cosmic-text font-medium mb-2">
              Primary UI Language
            </label>
            <select
              id="a11y-primary-language"
              value={preferences.language === "hi" ? "hi" : "en"}
              onChange={(e) => updatePreference("language", e.target.value)}
              className="w-full px-4 py-2 rounded-lg bg-card border border-border text-cosmic-text"
            >
              <option value="en">English (full UI support)</option>
              <option value="hi">हिन्दी · Hindi (UI translation)</option>
            </select>
          </div>
        </GlassCard>

        {/* Save Button */}
        <div className="flex justify-end">
          <GlassButton onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Preferences"}
          </GlassButton>
        </div>
      </div>
    </div>
  );
}