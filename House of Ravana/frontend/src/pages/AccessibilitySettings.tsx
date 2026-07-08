import { useState, useEffect } from "react";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { getAccessibilityPreferences, updateAccessibilityPreferences, getLanguagePreferences } from "@/lib/memoryApi";
import type { AccessibilityPreferences, LanguagePreference } from "@/types";
import { useAuth } from "@/contexts/AuthContext";

export default function AccessibilitySettings() {
  const { user } = useAuth();
  const [preferences, setPreferences] = useState<AccessibilityPreferences | null>(null);
  // Language preferences loaded for future use in the language settings page.
  // Kept to avoid changing APIs/DB schema; unused local state removed.

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (user?.id) {
      loadData();
    }
  }, [user?.id]);

  const loadData = async () => {
    if (!user?.id) return;
    try {
      const [prefsRes, langsRes] = await Promise.all([
        getAccessibilityPreferences(user.id),
        getLanguagePreferences(user.id),
      ]);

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
    setMessage(null);
    try {
      await updateAccessibilityPreferences({
        user_id: user.id,
        ...preferences,
      });
      setMessage({ type: "success", text: "Accessibility preferences saved successfully!" });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error("Failed to save preferences:", error);
      setMessage({ type: "error", text: "Failed to save preferences. Please try again." });
    } finally {
      setSaving(false);
    }
  };

  const updatePreference = <K extends keyof AccessibilityPreferences>(
    key: K,
    value: AccessibilityPreferences[K]
  ) => {
    if (preferences) {
      setPreferences({ ...preferences, [key]: value });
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
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="text-cosmic-text">Failed to load preferences</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen cosmic-bg p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-cosmic-text mb-2">Accessibility Settings</h1>
          <p className="text-cosmic-text/70">
            Customize your experience for optimal comfort and accessibility
          </p>
        </div>

        {message && (
          <div
            className={`mb-6 p-4 rounded-lg ${
              message.type === "success"
                ? "bg-green-500/20 text-green-300 border border-green-500/40"
                : "bg-red-500/20 text-red-300 border border-red-500/40"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Visual Settings */}
        <GlassCard className="mb-6">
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
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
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
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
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
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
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
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
              </label>
            </div>

            <div>
              <div className="text-cosmic-text font-medium mb-2">Text Size</div>
              <select
    value={preferences.text_size}

                onChange={(e) => updatePreference("text_size", e.target.value as AccessibilityPreferences["text_size"])}
                className="w-full px-4 py-2 rounded-lg bg-white/10 border border-cosmic-gold/20 text-cosmic-text"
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
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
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
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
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
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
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
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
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
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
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
                <div className="w-11 h-6 bg-white/10 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cosmic-gold/30 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cosmic-gold"></div>
              </label>
            </div>
          </div>
        </GlassCard>

        {/* Language Settings */}
        <GlassCard className="mb-6">
          <h2 className="text-2xl font-semibold text-cosmic-text mb-4">Language</h2>
          <div>
            <label className="block text-cosmic-text font-medium mb-2">Primary Language</label>
            <select
              value={preferences.language}
              onChange={(e) => updatePreference("language", e.target.value)}
              className="w-full px-4 py-2 rounded-lg bg-white/10 border border-cosmic-gold/20 text-cosmic-text"
            >
              <option value="en">English</option>
              <option value="es">Spanish</option>
              <option value="hi">Hindi</option>
              <option value="fr">French</option>
              <option value="de">German</option>
              <option value="zh">Chinese</option>
              <option value="ja">Japanese</option>
              <option value="ko">Korean</option>
              <option value="pt">Portuguese</option>
              <option value="ar">Arabic</option>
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