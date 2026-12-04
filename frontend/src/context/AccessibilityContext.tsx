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
  text_size: "small" | "medium" | "large" | "extra_large";
}

const DEFAULT_A11Y: A11yDomPrefs = {
  high_contrast: false,
  large_text: false,
  reduced_motion: false,
  simplified_interface: false,
  focus_indicators: true,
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
  root.dataset.textSize = prefs.text_size || "medium";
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
      </MotionConfig>
    </AccessibilityContext.Provider>
  );
}
