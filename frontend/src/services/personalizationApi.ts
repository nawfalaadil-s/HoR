import { apiRequest } from "@/services/apiClient";

export type ThemePresetId = "cosmic" | "dark" | "light" | "aurora" | "sakura" | "royal" | "custom";
export type DashboardDensity = "compact" | "comfortable" | "spacious";
export type NavLayout = "sidebar" | "top";
export type WidgetSize = "compact" | "standard" | "wide";

export interface CustomThemeColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  surface: string;
  card: string;
  text: string;
  border: string;
  button: string;
  sidebar: string;
  navigation: string;
}

export interface SavedThemeEntry {
  id: string;
  name: string;
  colors: CustomThemeColors;
  created_at: string;
}

export interface DashboardWidgetConfig {
  id: string;
  title: string;
  visible: boolean;
  order: number;
  size: WidgetSize;
}

export interface DashboardLayoutConfig {
  widgets: DashboardWidgetConfig[];
  sidebarVisible: boolean;
  sidebarCollapsed: boolean;
  navLayout: NavLayout;
  density: DashboardDensity;
}

export interface PersonalizationState {
  active_theme_id: string;
  custom_colors: CustomThemeColors;
  saved_themes: SavedThemeEntry[];
  dashboard_layout: DashboardLayoutConfig;
  contrast?: {
    text_on_background: number;
    text_on_card: number;
    wcag_aa_ok: boolean;
  };
  updated_at?: string | null;
}

export async function fetchMyPersonalization(): Promise<PersonalizationState> {
  const data = await apiRequest<{ personalization: PersonalizationState }>("/personalization/me");
  return data.personalization;
}

export async function saveMyPersonalization(
  patch: Partial<{
    active_theme_id: string;
    custom_colors: Partial<CustomThemeColors>;
    saved_themes: SavedThemeEntry[];
    dashboard_layout: Partial<DashboardLayoutConfig>;
  }>,
): Promise<PersonalizationState> {
  const data = await apiRequest<{ personalization: PersonalizationState }>("/personalization/me", {
    method: "PUT",
    body: JSON.stringify(patch),
  });
  return data.personalization;
}

export async function resetMyPersonalization(scope: "all" | "theme" | "layout" = "all"): Promise<PersonalizationState> {
  const data = await apiRequest<{ personalization: PersonalizationState }>("/personalization/reset", {
    method: "POST",
    body: JSON.stringify({ scope }),
  });
  return data.personalization;
}
