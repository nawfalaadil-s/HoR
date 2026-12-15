import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useAuth } from "@/context/AuthContext";
import {
  fetchMyPersonalization,
  resetMyPersonalization,
  saveMyPersonalization,
  type CustomThemeColors,
  type DashboardLayoutConfig,
  type PersonalizationState,
  type SavedThemeEntry,
} from "@/services/personalizationApi";
import {
  applyThemeToDOM,
  computeContrastRatio,
  DEFAULT_CUSTOM_COLORS,
  THEME_PRESETS,
} from "@/utils/theme";

const STORAGE_KEY = "hor_personalization_v1";

export const DEFAULT_LAYOUT: DashboardLayoutConfig = {
  widgets: [
    { id: "personal_legacy", title: "Personal Legacy", visible: true, order: 0, size: "wide" },
    { id: "kingdom_progress", title: "Kingdom Progress", visible: true, order: 1, size: "standard" },
    { id: "community_feed", title: "Community Feed", visible: true, order: 2, size: "wide" },
    { id: "ai_companion", title: "AI Companion", visible: true, order: 3, size: "standard" },
    { id: "achievements", title: "Achievements", visible: true, order: 4, size: "standard" },
    { id: "activity_timeline", title: "Activity Timeline", visible: true, order: 5, size: "standard" },
    { id: "emotional_wellbeing", title: "Emotional Wellbeing", visible: true, order: 6, size: "standard" },
    { id: "personal_collections", title: "Personal Collections", visible: true, order: 7, size: "standard" },
    { id: "notifications", title: "Notifications", visible: true, order: 8, size: "compact" },
    { id: "daily_reflection", title: "Daily Reflection", visible: true, order: 9, size: "standard" },
  ],
  sidebarVisible: true,
  sidebarCollapsed: false,
  navLayout: "sidebar",
  density: "comfortable",
};

const DEFAULT_STATE: PersonalizationState = {
  active_theme_id: "cosmic",
  custom_colors: { ...DEFAULT_CUSTOM_COLORS },
  saved_themes: [],
  dashboard_layout: DEFAULT_LAYOUT,
};

interface PersonalizationContextValue {
  personalization: PersonalizationState;
  loading: boolean;
  saving: boolean;
  selectTheme: (themeId: string) => Promise<void>;
  updateCustomColors: (colors: Partial<CustomThemeColors>, persist?: boolean) => Promise<void>;
  saveNamedTheme: (name: string, colors: CustomThemeColors) => Promise<void>;
  deleteSavedTheme: (id: string) => Promise<void>;
  updateLayout: (layout: Partial<DashboardLayoutConfig>) => Promise<void>;
  resetPersonalization: (scope: "all" | "theme" | "layout") => Promise<void>;
  contrastReport: {
    textOnBackground: number;
    textOnCard: number;
    wcagAaOk: boolean;
  };
}

const PersonalizationContext = createContext<PersonalizationContextValue | null>(null);

function loadLocalPersonalization(): PersonalizationState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const legacyTheme = localStorage.getItem("theme") || "cosmic";
      return { ...DEFAULT_STATE, active_theme_id: legacyTheme };
    }
    const parsed = JSON.parse(raw) as Partial<PersonalizationState>;
    return {
      active_theme_id: parsed.active_theme_id || localStorage.getItem("theme") || "cosmic",
      custom_colors: { ...DEFAULT_CUSTOM_COLORS, ...(parsed.custom_colors || {}) },
      saved_themes: Array.isArray(parsed.saved_themes) ? parsed.saved_themes : [],
      dashboard_layout: {
        ...DEFAULT_LAYOUT,
        ...(parsed.dashboard_layout || {}),
        widgets:
          Array.isArray(parsed.dashboard_layout?.widgets) && parsed.dashboard_layout.widgets.length > 0
            ? parsed.dashboard_layout.widgets
            : DEFAULT_LAYOUT.widgets,
      },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function PersonalizationProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth();
  const [state, setState] = useState<PersonalizationState>(loadLocalPersonalization);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const persistLocal = useCallback((next: PersonalizationState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      localStorage.setItem("theme", next.active_theme_id);
    } catch {
      // Non-fatal
    }
  }, []);

  // Apply theme & custom colors dynamically on every change
  useEffect(() => {
    const tid = state.active_theme_id;
    const savedMatch = state.saved_themes.find((t) => t.id === tid);
    if (savedMatch) {
      applyThemeToDOM("custom", savedMatch.colors);
    } else if (tid === "custom") {
      applyThemeToDOM("custom", state.custom_colors);
    } else {
      applyThemeToDOM(tid);
    }
  }, [state.active_theme_id, state.custom_colors, state.saved_themes]);

  // Hydrate from backend when authenticated
  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    setLoading(true);
    fetchMyPersonalization()
      .then((remote) => {
        if (!active) return;
        setState(remote);
        persistLocal(remote);
      })
      .catch(() => {
        // Fallback smoothly to Supabase profile theme or local cache
        if (!active) return;
        if (profile?.theme && profile.theme in THEME_PRESETS) {
          setState((prev) => ({ ...prev, active_theme_id: profile.theme || prev.active_theme_id }));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id, profile?.theme, persistLocal]);

  const commitRemote = useCallback(
    async (
      next: PersonalizationState,
      patch: Parameters<typeof saveMyPersonalization>[0],
    ) => {
      setState(next);
      persistLocal(next);
      if (!user?.id) return;
      setSaving(true);
      try {
        const confirmed = await saveMyPersonalization(patch);
        setState(confirmed);
        persistLocal(confirmed);
      } finally {
        setSaving(false);
      }
    },
    [user?.id, persistLocal],
  );

  const selectTheme = useCallback(
    async (themeId: string) => {
      const savedMatch = state.saved_themes.find((t) => t.id === themeId);
      const nextColors =
        savedMatch?.colors ||
        (themeId in THEME_PRESETS
          ? THEME_PRESETS[themeId as keyof typeof THEME_PRESETS].colors
          : state.custom_colors);
      const next: PersonalizationState = {
        ...state,
        active_theme_id: themeId,
        custom_colors: nextColors,
      };
      await commitRemote(next, {
        active_theme_id: themeId,
        custom_colors: nextColors,
      });
    },
    [state, commitRemote],
  );

  const updateCustomColors = useCallback(
    async (colors: Partial<CustomThemeColors>, persist = true) => {
      const merged: CustomThemeColors = { ...state.custom_colors, ...colors };
      const next: PersonalizationState = {
        ...state,
        active_theme_id: "custom",
        custom_colors: merged,
      };
      setState(next);
      persistLocal(next);
      if (persist && user?.id) {
        setSaving(true);
        try {
          const confirmed = await saveMyPersonalization({
            active_theme_id: "custom",
            custom_colors: merged,
          });
          setState(confirmed);
          persistLocal(confirmed);
        } finally {
          setSaving(false);
        }
      }
    },
    [state, user?.id, persistLocal],
  );

  const saveNamedTheme = useCallback(
    async (name: string, colors: CustomThemeColors) => {
      const entry: SavedThemeEntry = {
        id: `saved_${Date.now().toString(36)}`,
        name: name.trim().slice(0, 40) || "Custom Theme",
        colors,
        created_at: new Date().toISOString(),
      };
      const updatedSaved = [entry, ...state.saved_themes].slice(0, 20);
      const next: PersonalizationState = {
        ...state,
        active_theme_id: entry.id,
        custom_colors: colors,
        saved_themes: updatedSaved,
      };
      await commitRemote(next, {
        active_theme_id: entry.id,
        custom_colors: colors,
        saved_themes: updatedSaved,
      });
    },
    [state, commitRemote],
  );

  const deleteSavedTheme = useCallback(
    async (id: string) => {
      const updatedSaved = state.saved_themes.filter((t) => t.id !== id);
      const nextThemeId = state.active_theme_id === id ? "cosmic" : state.active_theme_id;
      const next: PersonalizationState = {
        ...state,
        active_theme_id: nextThemeId,
        saved_themes: updatedSaved,
      };
      await commitRemote(next, {
        active_theme_id: nextThemeId,
        saved_themes: updatedSaved,
      });
    },
    [state, commitRemote],
  );

  const updateLayout = useCallback(
    async (layoutPatch: Partial<DashboardLayoutConfig>) => {
      const nextLayout: DashboardLayoutConfig = {
        ...state.dashboard_layout,
        ...layoutPatch,
      };
      const next: PersonalizationState = {
        ...state,
        dashboard_layout: nextLayout,
      };
      await commitRemote(next, { dashboard_layout: nextLayout });
    },
    [state, commitRemote],
  );

  const resetPersonalization = useCallback(
    async (scope: "all" | "theme" | "layout") => {
      const next: PersonalizationState = {
        ...state,
        ...(scope !== "layout"
          ? { active_theme_id: "cosmic", custom_colors: { ...DEFAULT_CUSTOM_COLORS } }
          : {}),
        ...(scope !== "theme" ? { dashboard_layout: DEFAULT_LAYOUT } : {}),
      };
      setState(next);
      persistLocal(next);
      if (user?.id) {
        setSaving(true);
        try {
          const confirmed = await resetMyPersonalization(scope);
          setState(confirmed);
          persistLocal(confirmed);
        } finally {
          setSaving(false);
        }
      }
    },
    [state, user?.id, persistLocal],
  );

  const contrastReport = useMemo(() => {
    const textOnBackground = computeContrastRatio(
      state.custom_colors.text,
      state.custom_colors.background,
    );
    const textOnCard = computeContrastRatio(state.custom_colors.text, state.custom_colors.card);
    return {
      textOnBackground,
      textOnCard,
      wcagAaOk: textOnBackground >= 4.5 && textOnCard >= 4.5,
    };
  }, [state.custom_colors]);

  return (
    <PersonalizationContext.Provider
      value={{
        personalization: state,
        loading,
        saving,
        selectTheme,
        updateCustomColors,
        saveNamedTheme,
        deleteSavedTheme,
        updateLayout,
        resetPersonalization,
        contrastReport,
      }}
    >
      {children}
    </PersonalizationContext.Provider>
  );
}

export function usePersonalization(): PersonalizationContextValue {
  const ctx = useContext(PersonalizationContext);
  if (!ctx) {
    return {
      personalization: DEFAULT_STATE,
      loading: false,
      saving: false,
      selectTheme: async () => {},
      updateCustomColors: async () => {},
      saveNamedTheme: async () => {},
      deleteSavedTheme: async () => {},
      updateLayout: async () => {},
      resetPersonalization: async () => {},
      contrastReport: { textOnBackground: 15.6, textOnCard: 13.8, wcagAaOk: true },
    };
  }
  return ctx;
}
