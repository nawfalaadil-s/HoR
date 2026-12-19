// Developer: Nawfal Aadil S (Co-Founder)
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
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
  type LayoutPresetId,
  type PersonalizationState,
  type SavedThemeEntry,
} from "@/services/personalizationApi";
import {
  applyStudioVisualPrefsToDOM,
  applyThemeToDOM,
  computeContrastRatio,
  DEFAULT_CUSTOM_COLORS,
  DEFAULT_STUDIO_PREFS,
  THEME_PRESETS,
  type StudioVisualPreferences,
} from "@/utils/theme";

const STORAGE_KEY = "hor_personalization_v1";
const STUDIO_PREFS_PREFIX = "hor_studio_prefs_v1";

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

export const LAYOUT_PRESETS: Record<
  Exclude<LayoutPresetId, "custom">,
  { name: string; description: string; build: (current: DashboardLayoutConfig) => DashboardLayoutConfig }
> = {
  default: {
    name: "Default Layout",
    description: "Balanced sanctuary workspace with sidebar and all core widgets.",
    build: () => ({ ...DEFAULT_LAYOUT, widgets: DEFAULT_LAYOUT.widgets.map((w) => ({ ...w })) }),
  },
  compact: {
    name: "Compact Layout",
    description: "High-density grid with collapsed sidebar and compact widget cards.",
    build: (current) => ({
      ...current,
      sidebarVisible: true,
      sidebarCollapsed: true,
      navLayout: "sidebar",
      density: "compact",
      widgets: current.widgets.map((w) => ({ ...w, visible: true, size: "compact" })),
    }),
  },
  expanded: {
    name: "Expanded Layout",
    description: "Spacious wide-format cards with top navigation for deep focus.",
    build: (current) => ({
      ...current,
      sidebarVisible: true,
      sidebarCollapsed: false,
      navLayout: "top",
      density: "spacious",
      widgets: current.widgets.map((w, idx) => ({
        ...w,
        visible: true,
        size: idx % 3 === 0 ? "wide" : "standard",
      })),
    }),
  },
  minimal: {
    name: "Minimal Layout",
    description: "Focused essentials only — Legacy, AI Companion, Daily Reflection, and Alerts.",
    build: (current) => {
      const keep = new Set(["personal_legacy", "ai_companion", "daily_reflection", "notifications"]);
      return {
        ...current,
        sidebarVisible: true,
        sidebarCollapsed: false,
        navLayout: "sidebar",
        density: "spacious",
        widgets: current.widgets.map((w) => ({ ...w, visible: keep.has(w.id), size: "standard" })),
      };
    },
  },
  analytics: {
    name: "Analytics Layout",
    description: "Prioritizes Kingdom Progress, Achievements, Legacy, and Activity Timeline.",
    build: (current) => {
      const priority = ["kingdom_progress", "personal_legacy", "achievements", "activity_timeline"];
      const sorted = [...current.widgets].sort((a, b) => {
        const ai = priority.indexOf(a.id);
        const bi = priority.indexOf(b.id);
        if (ai !== -1 && bi !== -1) return ai - bi;
        if (ai !== -1) return -1;
        if (bi !== -1) return 1;
        return a.order - b.order;
      });
      return {
        ...current,
        sidebarVisible: true,
        sidebarCollapsed: false,
        navLayout: "sidebar",
        density: "compact",
        widgets: sorted.map((w, idx) => ({
          ...w,
          visible: true,
          order: idx,
          size: priority.includes(w.id) ? "wide" : "compact",
        })),
      };
    },
  },
};

const DEFAULT_STATE: PersonalizationState = {
  active_theme_id: "cosmic",
  custom_colors: { ...DEFAULT_CUSTOM_COLORS },
  saved_themes: [],
  dashboard_layout: DEFAULT_LAYOUT,
};

interface PersonalizationContextValue {
  personalization: PersonalizationState;
  studioPrefs: StudioVisualPreferences;
  loading: boolean;
  saving: boolean;
  canUndo: boolean;
  canRedo: boolean;
  selectTheme: (themeId: string) => Promise<void>;
  updateCustomColors: (colors: Partial<CustomThemeColors>, persist?: boolean) => Promise<void>;
  saveNamedTheme: (name: string, colors: CustomThemeColors) => Promise<void>;
  renameSavedTheme: (id: string, newName: string) => Promise<void>;
  deleteSavedTheme: (id: string) => Promise<void>;
  updateLayout: (layout: Partial<DashboardLayoutConfig>) => Promise<void>;
  applyLayoutPreset: (presetId: Exclude<LayoutPresetId, "custom">) => Promise<void>;
  updateStudioPrefs: (patch: Partial<StudioVisualPreferences>) => void;
  resetStudioPrefs: () => void;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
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

function loadStudioPrefs(userId?: string): StudioVisualPreferences {
  try {
    const key = `${STUDIO_PREFS_PREFIX}:${userId || "guest"}`;
    const raw = localStorage.getItem(key);
    if (!raw) return DEFAULT_STUDIO_PREFS;
    return { ...DEFAULT_STUDIO_PREFS, ...(JSON.parse(raw) as Partial<StudioVisualPreferences>) };
  } catch {
    return DEFAULT_STUDIO_PREFS;
  }
}

export function PersonalizationProvider({ children }: { children: ReactNode }) {
  const { user, profile } = useAuth();
  const [state, setState] = useState<PersonalizationState>(loadLocalPersonalization);
  const [studioPrefs, setStudioPrefs] = useState<StudioVisualPreferences>(() => loadStudioPrefs(user?.id));
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [past, setPast] = useState<PersonalizationState[]>([]);
  const [future, setFuture] = useState<PersonalizationState[]>([]);
  const stateRef = useRef(state);
  stateRef.current = state;

  const persistLocal = useCallback((next: PersonalizationState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      localStorage.setItem("theme", next.active_theme_id);
    } catch {
      // Non-fatal
    }
  }, []);

  // Re-load per-user browser-local studio visual preferences when user changes
  useEffect(() => {
    setStudioPrefs(loadStudioPrefs(user?.id));
  }, [user?.id]);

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

  // Apply studio visual preferences dynamically
  useEffect(() => {
    applyStudioVisualPrefsToDOM(studioPrefs);
    try {
      localStorage.setItem(`${STUDIO_PREFS_PREFIX}:${user?.id || "guest"}`, JSON.stringify(studioPrefs));
    } catch {
      // Non-fatal
    }
  }, [studioPrefs, user?.id]);

  // Hydrate account-synced preferences from backend when authenticated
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

  const pushHistory = useCallback((prev: PersonalizationState) => {
    setPast((p) => [...p.slice(-19), prev]);
    setFuture([]);
  }, []);

  const commitRemote = useCallback(
    async (
      next: PersonalizationState,
      patch: Parameters<typeof saveMyPersonalization>[0],
      recordHistory = true,
    ) => {
      if (recordHistory) pushHistory(stateRef.current);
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
    [user?.id, persistLocal, pushHistory],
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
      if (persist) pushHistory(stateRef.current);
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
    [state, user?.id, persistLocal, pushHistory],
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

  const renameSavedTheme = useCallback(
    async (id: string, newName: string) => {
      const cleanName = newName.trim().slice(0, 40);
      if (!cleanName) return;
      const updatedSaved = state.saved_themes.map((t) =>
        t.id === id ? { ...t, name: cleanName } : t,
      );
      const next: PersonalizationState = { ...state, saved_themes: updatedSaved };
      await commitRemote(next, { saved_themes: updatedSaved });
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

  const applyLayoutPreset = useCallback(
    async (presetId: Exclude<LayoutPresetId, "custom">) => {
      const nextLayout = LAYOUT_PRESETS[presetId].build(state.dashboard_layout);
      await updateLayout(nextLayout);
    },
    [state.dashboard_layout, updateLayout],
  );

  const updateStudioPrefs = useCallback((patch: Partial<StudioVisualPreferences>) => {
    setStudioPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetStudioPrefs = useCallback(() => {
    setStudioPrefs(DEFAULT_STUDIO_PREFS);
  }, []);

  const undo = useCallback(async () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast((p) => p.slice(0, -1));
    setFuture((f) => [stateRef.current, ...f.slice(0, 19)]);
    await commitRemote(
      previous,
      {
        active_theme_id: previous.active_theme_id,
        custom_colors: previous.custom_colors,
        saved_themes: previous.saved_themes,
        dashboard_layout: previous.dashboard_layout,
      },
      false,
    );
  }, [past, commitRemote]);

  const redo = useCallback(async () => {
    if (future.length === 0) return;
    const nextState = future[0];
    setFuture((f) => f.slice(1));
    setPast((p) => [...p.slice(-19), stateRef.current]);
    await commitRemote(
      nextState,
      {
        active_theme_id: nextState.active_theme_id,
        custom_colors: nextState.custom_colors,
        saved_themes: nextState.saved_themes,
        dashboard_layout: nextState.dashboard_layout,
      },
      false,
    );
  }, [future, commitRemote]);

  const resetPersonalization = useCallback(
    async (scope: "all" | "theme" | "layout") => {
      pushHistory(stateRef.current);
      const next: PersonalizationState = {
        ...state,
        ...(scope !== "layout"
          ? { active_theme_id: "cosmic", custom_colors: { ...DEFAULT_CUSTOM_COLORS } }
          : {}),
        ...(scope !== "theme" ? { dashboard_layout: DEFAULT_LAYOUT } : {}),
      };
      setState(next);
      persistLocal(next);
      if (scope !== "layout") {
        setStudioPrefs(DEFAULT_STUDIO_PREFS);
      }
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
    [state, user?.id, persistLocal, pushHistory],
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
        studioPrefs,
        loading,
        saving,
        canUndo: past.length > 0,
        canRedo: future.length > 0,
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
      studioPrefs: DEFAULT_STUDIO_PREFS,
      loading: false,
      saving: false,
      canUndo: false,
      canRedo: false,
      selectTheme: async () => {},
      updateCustomColors: async () => {},
      saveNamedTheme: async () => {},
      renameSavedTheme: async () => {},
      deleteSavedTheme: async () => {},
      updateLayout: async () => {},
      applyLayoutPreset: async () => {},
      updateStudioPrefs: () => {},
      resetStudioPrefs: () => {},
      undo: async () => {},
      redo: async () => {},
      resetPersonalization: async () => {},
      contrastReport: { textOnBackground: 15.6, textOnCard: 13.8, wcagAaOk: true },
    };
  }
  return ctx;
}
