/**
 * Shared theme application, HEX/HSL token conversion, and WCAG contrast utilities.
 * @developer Nawfal Aadil S (Co-Founder)
 */
import type { CustomThemeColors } from "@/services/personalizationApi";

export type ThemeId =
  | "light"
  | "dark"
  | "cosmic"
  | "aurora"
  | "sakura"
  | "royal"
  | "midnight_galaxy"
  | "royal_nebula"
  | "emerald_enchantment"
  | "arctic_aurora"
  | "obsidian_luxe"
  | "crimson_eclipse"
  | "celestial_light"
  | "mystic_amethyst"
  | "custom";

export interface StudioVisualPreferences {
  // Typography
  fontFamily: "inter" | "space" | "serif" | "mono";
  fontSizeScale: "sm" | "md" | "lg";
  headingScale: "compact" | "balanced" | "grand";
  fontWeight: "normal" | "medium" | "semibold";
  textDensity: "relaxed" | "standard" | "dense";
  // Appearance
  borderRadius: "sharp" | "rounded" | "pill";
  cardElevation: "flat" | "subtle" | "elevated";
  surfaceOpacity: "solid" | "translucent" | "glass";
  shadowIntensity: "none" | "soft" | "deep";
  borderIntensity: "subtle" | "normal" | "crisp";
  // Effects
  ambientLighting: boolean;
  backgroundParticles: boolean;
  gradientIntensity: "off" | "subtle" | "rich";
  hoverAnimations: boolean;
  transitionSpeed: "fast" | "normal" | "relaxed";
  reducedMotion: boolean;
}

export const DEFAULT_STUDIO_PREFS: StudioVisualPreferences = {
  fontFamily: "inter",
  fontSizeScale: "md",
  headingScale: "balanced",
  fontWeight: "normal",
  textDensity: "standard",
  borderRadius: "rounded",
  cardElevation: "subtle",
  surfaceOpacity: "solid",
  shadowIntensity: "soft",
  borderIntensity: "normal",
  ambientLighting: true,
  backgroundParticles: false,
  gradientIntensity: "subtle",
  hoverAnimations: true,
  transitionSpeed: "normal",
  reducedMotion: false,
};

export const DEFAULT_CUSTOM_COLORS: CustomThemeColors = {
  primary: "#C6A15B",
  secondary: "#641E36",
  accent: "#C6A15B",
  background: "#251725",
  surface: "#302832",
  card: "#302832",
  text: "#F5F0E6",
  border: "#4A394C",
  button: "#641E36",
  sidebar: "#201321",
  navigation: "#2A1B2C",
  textSecondary: "#CAA4AE",
  activeNav: "#C6A15B",
  hover: "#3B2F3E",
  success: "#4E9F76",
  warning: "#D4A34E",
  error: "#D96678",
};

export const THEME_PRESETS: Record<
  Exclude<ThemeId, "custom">,
  { name: string; description: string; preview: [string, string, string]; colors: CustomThemeColors }
> = {
  cosmic: {
    name: "Living Realm (Ravana)",
    description: "Deep Aubergine & Charcoal Plum layered with Royal Burgundy and Antique Gold.",
    preview: ["#251725", "#641E36", "#C6A15B"],
    colors: { ...DEFAULT_CUSTOM_COLORS },
  },
  dark: {
    name: "Midnight Slate",
    description: "Refined obsidian surfaces with high-legibility silver-gold contrast.",
    preview: ["#0D1017", "#6B8AFD", "#E8DCC4"],
    colors: {
      primary: "#6B8AFD",
      secondary: "#1F2433",
      accent: "#E8DCC4",
      background: "#0D1017",
      surface: "#131722",
      card: "#181D2B",
      text: "#F4F6FA",
      border: "#283044",
      button: "#6B8AFD",
      sidebar: "#0F131C",
      navigation: "#131722",
    },
  },
  light: {
    name: "Warm Ivory Manuscript",
    description: "Warm Ivory parchment daylight palette with Royal Burgundy & Charcoal Plum ink.",
    preview: ["#F5F0E6", "#641E36", "#C6A15B"],
    colors: {
      primary: "#641E36",
      secondary: "#E7DFD3",
      accent: "#8F6A29",
      background: "#F5F0E6",
      surface: "#FCF9F3",
      card: "#FFFFFF",
      text: "#251725",
      border: "#DDD2C1",
      button: "#641E36",
      sidebar: "#EFE7D8",
      navigation: "#FAF6EE",
    },
  },
  aurora: {
    name: "Aurora",
    description: "Northern lights forest emerald paired with cool mint luminescence.",
    preview: ["#0A1A10", "#4EA87E", "#A8E6C0"],
    colors: {
      primary: "#6CE5B8",
      secondary: "#163327",
      accent: "#A8E6C0",
      background: "#0A1A10",
      surface: "#0F2418",
      card: "#142C1F",
      text: "#E0F0E4",
      border: "#224633",
      button: "#4EA87E",
      sidebar: "#0C1E14",
      navigation: "#0F2418",
    },
  },
  sakura: {
    name: "Sakura",
    description: "Twilight blossom rose tones with soft petal contrast.",
    preview: ["#1A0A12", "#D4748A", "#F4A8B8"],
    colors: {
      primary: "#F4A8B8",
      secondary: "#361826",
      accent: "#F8C7D2",
      background: "#1A0A12",
      surface: "#23101A",
      card: "#2B1420",
      text: "#FCE4EC",
      border: "#462334",
      button: "#D4748A",
      sidebar: "#1D0C15",
      navigation: "#23101A",
    },
  },
  royal: {
    name: "Royal",
    description: "Imperial amethyst velvet paired with sovereign gold highlights.",
    preview: ["#110B1C", "#D4AF37", "#F3D98B"],
    colors: {
      primary: "#D4AF37",
      secondary: "#2D1D47",
      accent: "#F3D98B",
      background: "#110B1C",
      surface: "#181028",
      card: "#201634",
      text: "#FAF5E8",
      border: "#362754",
      button: "#D4AF37",
      sidebar: "#130D20",
      navigation: "#181028",
    },
  },
  midnight_galaxy: {
    name: "Midnight Galaxy",
    description: "Deep astral navy with atmospheric sapphire and starlight highlights.",
    preview: ["#070B18", "#3B82F6", "#93C5FD"],
    colors: {
      primary: "#60A5FA",
      secondary: "#1E293B",
      accent: "#93C5FD",
      background: "#070B18",
      surface: "#0D1326",
      card: "#121A33",
      text: "#F1F5F9",
      border: "#233052",
      button: "#3B82F6",
      sidebar: "#090E1F",
      navigation: "#0D1326",
      textSecondary: "#94A3B8",
      activeNav: "#60A5FA",
      hover: "#1A2547",
      success: "#34D399",
      warning: "#FBBF24",
      error: "#F87171",
    },
  },
  royal_nebula: {
    name: "Royal Nebula",
    description: "Deep cosmic plum and violet with subtle luminous stardust accents.",
    preview: ["#10081D", "#A855F7", "#E9D5FF"],
    colors: {
      primary: "#C084FC",
      secondary: "#2B1847",
      accent: "#E9D5FF",
      background: "#10081D",
      surface: "#170D29",
      card: "#1F1236",
      text: "#FAF5FF",
      border: "#362159",
      button: "#9333EA",
      sidebar: "#130A22",
      navigation: "#170D29",
      textSecondary: "#C4B5FD",
      activeNav: "#E9D5FF",
      hover: "#291847",
      success: "#34D399",
      warning: "#FBBF24",
      error: "#FB7185",
    },
  },
  emerald_enchantment: {
    name: "Emerald Enchantment",
    description: "Enchanted forest emerald paired with refined jade luminescence.",
    preview: ["#06140E", "#10B981", "#A7F3D0"],
    colors: {
      primary: "#34D399",
      secondary: "#113024",
      accent: "#A7F3D0",
      background: "#06140E",
      surface: "#0B1F16",
      card: "#102A1E",
      text: "#ECFDF5",
      border: "#1C4532",
      button: "#10B981",
      sidebar: "#081811",
      navigation: "#0B1F16",
      textSecondary: "#A7F3D0",
      activeNav: "#6EE7B7",
      hover: "#163A29",
      success: "#34D399",
      warning: "#FBBF24",
      error: "#F87171",
    },
  },
  arctic_aurora: {
    name: "Arctic Aurora",
    description: "Glacial twilight slate with crisp cyan and frosted silver contrast.",
    preview: ["#07131A", "#22D3EE", "#E0F2FE"],
    colors: {
      primary: "#38BDF8",
      secondary: "#122B39",
      accent: "#BAE6FD",
      background: "#07131A",
      surface: "#0C1D27",
      card: "#112734",
      text: "#F0F9FF",
      border: "#1E4054",
      button: "#0EA5E9",
      sidebar: "#091720",
      navigation: "#0C1D27",
      textSecondary: "#93C5FD",
      activeNav: "#7DD3FC",
      hover: "#173445",
      success: "#2DD4BF",
      warning: "#FBBF24",
      error: "#FB7185",
    },
  },
  obsidian_luxe: {
    name: "Obsidian Luxe",
    description: "Volcanic charcoal obsidian with brushed metallic champagne gold.",
    preview: ["#09090B", "#D4AF37", "#F3E5AB"],
    colors: {
      primary: "#E5C158",
      secondary: "#1F1D1A",
      accent: "#F3E5AB",
      background: "#09090B",
      surface: "#121215",
      card: "#18181C",
      text: "#FAFAFA",
      border: "#2C2923",
      button: "#C9A23F",
      sidebar: "#0C0C0E",
      navigation: "#121215",
      textSecondary: "#B8B2A6",
      activeNav: "#F3E5AB",
      hover: "#232227",
      success: "#34D399",
      warning: "#F59E0B",
      error: "#EF4444",
    },
  },
  crimson_eclipse: {
    name: "Crimson Eclipse",
    description: "Deep nocturnal burgundy with warm ember crimson and rose-gold.",
    preview: ["#14070B", "#E11D48", "#FECDD3"],
    colors: {
      primary: "#FB7185",
      secondary: "#33121C",
      accent: "#FECDD3",
      background: "#14070B",
      surface: "#1D0B11",
      card: "#261017",
      text: "#FFF1F2",
      border: "#451D29",
      button: "#E11D48",
      sidebar: "#17080D",
      navigation: "#1D0B11",
      textSecondary: "#FDA4AF",
      activeNav: "#FECDD3",
      hover: "#361620",
      success: "#34D399",
      warning: "#FBBF24",
      error: "#F43F5E",
    },
  },
  celestial_light: {
    name: "Celestial Light",
    description: "Porcelain daylight canvas with soft sapphire and silver borders.",
    preview: ["#F5F8FC", "#2563EB", "#1E293B"],
    colors: {
      primary: "#2563EB",
      secondary: "#E2E8F0",
      accent: "#0284C7",
      background: "#F5F8FC",
      surface: "#FFFFFF",
      card: "#FFFFFF",
      text: "#0F172A",
      border: "#CBD5E1",
      button: "#2563EB",
      sidebar: "#EEF2F7",
      navigation: "#FFFFFF",
      textSecondary: "#475569",
      activeNav: "#1D4ED8",
      hover: "#E2E8F0",
      success: "#059669",
      warning: "#D97706",
      error: "#DC2626",
    },
  },
  mystic_amethyst: {
    name: "Mystic Amethyst",
    description: "Velvet twilight indigo with soft lavender and moonstone accents.",
    preview: ["#120E1E", "#8B5CF6", "#DDD6FE"],
    colors: {
      primary: "#A78BFA",
      secondary: "#261F3D",
      accent: "#DDD6FE",
      background: "#120E1E",
      surface: "#19142A",
      card: "#211B36",
      text: "#F5F3FF",
      border: "#362E54",
      button: "#7C3AED",
      sidebar: "#151023",
      navigation: "#19142A",
      textSecondary: "#C4B5FD",
      activeNav: "#DDD6FE",
      hover: "#2C2447",
      success: "#34D399",
      warning: "#FBBF24",
      error: "#FB7185",
    },
  },
};

export function hexToHslTuple(hex: string): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return "240 5% 4%";
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      default:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }
  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export function relativeLuminance(hex: string): number {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return 0;
  const channels = [0, 2, 4].map((idx) => {
    const c = parseInt(clean.slice(idx, idx + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

export function computeContrastRatio(fgHex: string, bgHex: string): number {
  const l1 = relativeLuminance(fgHex);
  const l2 = relativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return Number(((lighter + 0.05) / (darker + 0.05)).toFixed(2));
}

const LEGACY_CSS_THEMES = new Set(["light", "dark", "cosmic", "aurora", "sakura", "royal"]);

const CUSTOM_VAR_KEYS = [
  "--background",
  "--foreground",
  "--card",
  "--card-foreground",
  "--popover",
  "--popover-foreground",
  "--primary",
  "--primary-foreground",
  "--secondary",
  "--secondary-foreground",
  "--accent",
  "--accent-foreground",
  "--border",
  "--ring",
  "--surface-1",
  "--surface-2",
  "--cosmic-space",
  "--cosmic-terracotta",
  "--cosmic-gold",
  "--cosmic-text",
  "--hor-sidebar-bg",
  "--hor-nav-bg",
  "--hor-button-bg",
  "--hor-active-nav",
  "--hor-hover-bg",
  "--color-primary",
  "--color-secondary",
  "--color-accent",
  "--color-background",
  "--color-surface",
  "--color-sidebar",
  "--color-header",
  "--color-text-primary",
  "--color-text-secondary",
  "--color-border",
  "--color-success",
  "--color-warning",
  "--color-danger",
];

function applyTokenAliases(colors: CustomThemeColors): void {
  const root = document.documentElement;
  root.style.setProperty("--color-primary", colors.primary);
  root.style.setProperty("--color-secondary", colors.secondary);
  root.style.setProperty("--color-accent", colors.accent);
  root.style.setProperty("--color-background", colors.background);
  root.style.setProperty("--color-surface", colors.surface);
  root.style.setProperty("--color-sidebar", colors.sidebar);
  root.style.setProperty("--color-header", colors.navigation);
  root.style.setProperty("--color-text-primary", colors.text);
  root.style.setProperty("--color-text-secondary", colors.textSecondary || "#94A3B8");
  root.style.setProperty("--color-border", colors.border);
  root.style.setProperty("--color-success", colors.success || "#34D399");
  root.style.setProperty("--color-warning", colors.warning || "#F59E0B");
  root.style.setProperty("--color-danger", colors.error || "#EF4444");
  root.style.setProperty("--hor-active-nav", colors.activeNav || colors.primary);
  root.style.setProperty("--hor-hover-bg", colors.hover || colors.surface);
}

export function applyCustomColorsToDOM(colors: CustomThemeColors, persistCache = true): void {
  const root = document.documentElement;
  const bgLum = relativeLuminance(colors.background);
  const isLight = bgLum > 0.45;
  root.classList.toggle("light", isLight);
  root.classList.toggle("dark", !isLight);

  root.style.setProperty("--background", hexToHslTuple(colors.background));
  root.style.setProperty("--foreground", hexToHslTuple(colors.text));
  root.style.setProperty("--card", hexToHslTuple(colors.card));
  root.style.setProperty("--card-foreground", hexToHslTuple(colors.text));
  root.style.setProperty("--popover", hexToHslTuple(colors.surface));
  root.style.setProperty("--popover-foreground", hexToHslTuple(colors.text));
  root.style.setProperty("--primary", hexToHslTuple(colors.primary));
  root.style.setProperty("--primary-foreground", hexToHslTuple(isLight ? "#FFFFFF" : "#0B0C10"));
  root.style.setProperty("--secondary", hexToHslTuple(colors.secondary));
  root.style.setProperty("--secondary-foreground", hexToHslTuple(colors.text));
  root.style.setProperty("--accent", hexToHslTuple(colors.accent));
  root.style.setProperty("--accent-foreground", hexToHslTuple(isLight ? "#141418" : "#0B0C10"));
  root.style.setProperty("--border", hexToHslTuple(colors.border));
  root.style.setProperty("--ring", hexToHslTuple(colors.primary));
  root.style.setProperty("--surface-1", hexToHslTuple(colors.card));
  root.style.setProperty("--surface-2", hexToHslTuple(colors.surface));
  if (colors.textSecondary) {
    root.style.setProperty("--muted-foreground", hexToHslTuple(colors.textSecondary));
  }
  root.style.setProperty("--cosmic-space", colors.background);
  root.style.setProperty("--cosmic-terracotta", colors.button || colors.primary);
  root.style.setProperty("--cosmic-gold", colors.accent);
  root.style.setProperty("--cosmic-text", colors.text);
  root.style.setProperty("--hor-sidebar-bg", colors.sidebar);
  root.style.setProperty("--hor-nav-bg", colors.navigation);
  root.style.setProperty("--hor-button-bg", colors.button);
  applyTokenAliases(colors);

  if (persistCache) {
    try {
      localStorage.setItem("hor_custom_colors", JSON.stringify(colors));
    } catch {
      // Non-fatal if storage restricted
    }
  }
}

export function applyThemeToDOM(theme: string, customColors?: CustomThemeColors | null): void {
  const root = document.documentElement;
  root.classList.remove(...Object.keys(THEME_PRESETS), "custom", "dark", "light");

  // Clear stale inline overrides before applying a preset class
  for (const key of CUSTOM_VAR_KEYS) {
    root.style.removeProperty(key);
  }

  if (theme in THEME_PRESETS) {
    const presetKey = theme as Exclude<ThemeId, "custom">;
    const c = THEME_PRESETS[presetKey].colors;
    if (LEGACY_CSS_THEMES.has(presetKey)) {
      root.classList.add(presetKey);
      if (presetKey !== "light") {
        root.classList.add("dark");
      }
      root.style.setProperty("--cosmic-space", c.background);
      root.style.setProperty("--cosmic-terracotta", c.button);
      root.style.setProperty("--cosmic-gold", c.accent);
      root.style.setProperty("--cosmic-text", c.text);
      root.style.setProperty("--hor-sidebar-bg", c.sidebar);
      root.style.setProperty("--hor-nav-bg", c.navigation);
      root.style.setProperty("--hor-button-bg", c.button);
      applyTokenAliases(c);
    } else {
      root.classList.add(presetKey);
      applyCustomColorsToDOM(c, false);
    }
  } else {
    root.classList.add("custom");
    if (customColors) {
      applyCustomColorsToDOM(customColors, true);
    } else {
      try {
        const cached = localStorage.getItem("hor_custom_colors");
        if (cached) {
          applyCustomColorsToDOM(JSON.parse(cached) as CustomThemeColors, false);
        } else {
          root.classList.add("cosmic", "dark");
        }
      } catch {
        root.classList.add("cosmic", "dark");
      }
    }
  }

  try {
    localStorage.setItem("theme", theme);
  } catch {
    // Non-fatal
  }
}

export function applyStudioVisualPrefsToDOM(prefs: StudioVisualPreferences): void {
  const root = document.documentElement;
  const radiusMap = { sharp: "0.375rem", rounded: "0.875rem", pill: "1.375rem" };
  const speedMap = { fast: "100ms", normal: "180ms", relaxed: "320ms" };
  const fontMap = {
    inter: "'Inter', system-ui, sans-serif",
    space: "'Space Grotesk', 'Inter', system-ui, sans-serif",
    serif: "Georgia, Cambria, 'Times New Roman', serif",
    mono: "'JetBrains Mono', ui-monospace, monospace",
  };
  const sizeMap = { sm: "14px", md: "16px", lg: "18px" };

  root.style.setProperty("--radius", radiusMap[prefs.borderRadius]);
  root.style.setProperty("--hor-transition-ms", speedMap[prefs.transitionSpeed]);
  root.style.setProperty("--hor-font-family", fontMap[prefs.fontFamily]);
  if (!root.hasAttribute("data-text-size")) {
    root.style.fontSize = sizeMap[prefs.fontSizeScale];
  }

  root.setAttribute("data-font-family", prefs.fontFamily);
  root.setAttribute("data-heading-scale", prefs.headingScale);
  root.setAttribute("data-font-weight", prefs.fontWeight);
  root.setAttribute("data-text-density", prefs.textDensity);
  root.setAttribute("data-card-elevation", prefs.cardElevation);
  root.setAttribute("data-surface-opacity", prefs.surfaceOpacity);
  root.setAttribute("data-shadow-intensity", prefs.shadowIntensity);
  root.setAttribute("data-border-intensity", prefs.borderIntensity);
  root.setAttribute("data-ambient-lighting", String(prefs.ambientLighting));
  root.setAttribute("data-particles", String(prefs.backgroundParticles));
  root.setAttribute("data-gradient-intensity", prefs.gradientIntensity);
  root.setAttribute("data-hover-animations", String(prefs.hoverAnimations));
  root.classList.toggle("a11y-reduced-motion", prefs.reducedMotion);
}
