// Developer: Nawfal Aadil S (Co-Founder)
import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { getAccessibilityPreferences } from "@/services/memoryApi";

export interface A11yDomPrefs {
  high_contrast: boolean;
  large_text: boolean;
  reduced_motion: boolean;
  simplified_interface: boolean;
  focus_indicators: boolean;
  screen_reader_optimized: boolean;
  keyboard_navigation: boolean;
  voice_control: boolean;
  reading_guide: boolean;
  content_warnings: boolean;
  text_size: "small" | "medium" | "large" | "extra_large";
}

const DEFAULT_A11Y: A11yDomPrefs = {
  high_contrast: false,
  large_text: false,
  reduced_motion: false,
  simplified_interface: false,
  focus_indicators: true,
  screen_reader_optimized: false,
  keyboard_navigation: true,
  voice_control: false,
  reading_guide: false,
  content_warnings: true,
  text_size: "medium",
};

const STORAGE_KEY = "hor_a11y_prefs";

function readStoredPrefs(): A11yDomPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_A11Y;
    return { ...DEFAULT_A11Y, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_A11Y;
  }
}

function applyDomClasses(prefs: A11yDomPrefs) {
  const root = document.documentElement;
  root.classList.toggle("a11y-high-contrast", Boolean(prefs.high_contrast));
  root.classList.toggle("a11y-large-text", Boolean(prefs.large_text));
  root.classList.toggle("a11y-reduced-motion", Boolean(prefs.reduced_motion));
  root.classList.toggle("a11y-simplified", Boolean(prefs.simplified_interface));
  root.classList.toggle("a11y-focus-indicators", Boolean(prefs.focus_indicators));
  root.classList.toggle("a11y-keyboard-nav", Boolean(prefs.keyboard_navigation));
  root.classList.toggle("a11y-screen-reader", Boolean(prefs.screen_reader_optimized));
  root.classList.toggle("a11y-reading-guide", Boolean(prefs.reading_guide));
  root.dataset.textSize = prefs.text_size || "medium";
  root.dataset.contentWarnings = prefs.content_warnings ? "on" : "off";
  root.dataset.voiceControl = prefs.voice_control ? "on" : "off";
}

interface AccessibilityContextValue {
  prefs: A11yDomPrefs;
  applyPreferences: (next: Partial<A11yDomPrefs>) => void;
}

const AccessibilityContext = createContext<AccessibilityContextValue>({
  prefs: DEFAULT_A11Y,
  applyPreferences: () => {},
});

export function useAccessibility() {
  return useContext(AccessibilityContext);
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<A11yDomPrefs>(() => {
    const initial = readStoredPrefs();
    if (typeof document !== "undefined") applyDomClasses(initial);
    return initial;
  });
  const [guideY, setGuideY] = useState<number>(220);

  const applyPreferences = useCallback((next: Partial<A11yDomPrefs>) => {
    setPrefs((prev) => {
      const merged = { ...prev, ...next };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      } catch {
        // ignore storage quota errors
      }
      applyDomClasses(merged);
      return merged;
    });
  }, []);

  useEffect(() => {
    applyDomClasses(prefs);
  }, [prefs]);

  useEffect(() => {
    if (!prefs.reading_guide) return;
    const onMove = (e: MouseEvent) => setGuideY(e.clientY);
    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [prefs.reading_guide]);

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    getAccessibilityPreferences(user.id)
      .then((res) => {
        if (!active || !res?.accessibility_preferences) return;
        const p = res.accessibility_preferences;
        applyPreferences({
          high_contrast: Boolean(p.high_contrast),
          large_text: Boolean(p.large_text),
          reduced_motion: Boolean(p.reduced_motion),
          simplified_interface: Boolean(p.simplified_interface),
          focus_indicators: Boolean(p.focus_indicators),
          screen_reader_optimized: Boolean(p.screen_reader_optimized),
          keyboard_navigation: Boolean(p.keyboard_navigation),
          voice_control: Boolean(p.voice_control),
          reading_guide: Boolean(p.reading_guide),
          content_warnings: Boolean(p.content_warnings),
          text_size: (p.text_size as A11yDomPrefs["text_size"]) || "medium",
        });
      })
      .catch(() => {
        // fallback cleanly to stored defaults
      });
    return () => {
      active = false;
    };
  }, [user?.id, applyPreferences]);

  return (
    <AccessibilityContext.Provider value={{ prefs, applyPreferences }}>
      <MotionConfig reducedMotion={prefs.reduced_motion ? "always" : "user"}>
        {children}
        {prefs.reading_guide && (
          <div
            aria-hidden="true"
            style={{ top: Math.max(0, guideY - 18) }}
            className="pointer-events-none fixed inset-x-0 z-[90] h-9 border-y border-cosmic-gold/30 bg-cosmic-gold/5 transition-[top] duration-75"
          />
        )}
      </MotionConfig>
    </AccessibilityContext.Provider>
  );
}
