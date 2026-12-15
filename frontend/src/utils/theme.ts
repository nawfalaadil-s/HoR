/**
 * Shared theme application, HEX/HSL token conversion, and WCAG contrast utilities.
 */
import type { CustomThemeColors } from "@/services/personalizationApi";

export type ThemeId = "light" | "dark" | "cosmic" | "aurora" | "sakura" | "royal" | "custom";

export const DEFAULT_CUSTOM_COLORS: CustomThemeColors = {
  primary: "#C97A63",
  secondary: "#232738",
  accent: "#E8DCC4",
  background: "#0B0C10",
  surface: "#121520",
  card: "#171B28",
  text: "#F7F4EF",
  border: "#2A3042",
  button: "#C97A63",
  sidebar: "#0F121A",
  navigation: "#11141E",
};

export const THEME_PRESETS: Record<
  Exclude<ThemeId, "custom">,
  { name: string; description: string; preview: [string, string, string]; colors: CustomThemeColors }
> = {
  cosmic: {
    name: "Cosmic Dark",
    description: "Deep obsidian night sky with warm terracotta and gold accents.",
    preview: ["#0B0C10", "#C97A63", "#E8DCC4"],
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
    name: "Cosmic Light",
    description: "Warm parchment daylight palette with crisp editorial contrast.",
    preview: ["#F7F4EF", "#B85D43", "#1C1917"],
    colors: {
      primary: "#B85D43",
      secondary: "#E7DFD3",
      accent: "#7C4D3A",
      background: "#F7F4EF",
      surface: "#FFFFFF",
      card: "#FFFFFF",
      text: "#18161A",
      border: "#DDD4C6",
      button: "#B85D43",
      sidebar: "#F2ECE2",
      navigation: "#FAF7F2",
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
];

export function applyCustomColorsToDOM(colors: CustomThemeColors): void {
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
  root.style.setProperty("--cosmic-space", colors.background);
  root.style.setProperty("--cosmic-terracotta", colors.button || colors.primary);
  root.style.setProperty("--cosmic-gold", colors.accent);
  root.style.setProperty("--cosmic-text", colors.text);
  root.style.setProperty("--hor-sidebar-bg", colors.sidebar);
  root.style.setProperty("--hor-nav-bg", colors.navigation);
  root.style.setProperty("--hor-button-bg", colors.button);

  try {
    localStorage.setItem("hor_custom_colors", JSON.stringify(colors));
  } catch {
    // Non-fatal if storage restricted
  }
}

export function applyThemeToDOM(theme: string, customColors?: CustomThemeColors | null): void {
  const root = document.documentElement;
  root.classList.remove("light", "dark", "cosmic", "aurora", "sakura", "royal", "custom");

  // Clear stale inline overrides before applying a preset class
  for (const key of CUSTOM_VAR_KEYS) {
    root.style.removeProperty(key);
  }

  if (theme in THEME_PRESETS) {
    const presetKey = theme as Exclude<ThemeId, "custom">;
    root.classList.add(presetKey);
    if (presetKey !== "light") {
      root.classList.add("dark");
    }
    const c = THEME_PRESETS[presetKey].colors;
    root.style.setProperty("--cosmic-space", c.background);
    root.style.setProperty("--cosmic-terracotta", c.button);
    root.style.setProperty("--cosmic-gold", c.accent);
    root.style.setProperty("--cosmic-text", c.text);
    root.style.setProperty("--hor-sidebar-bg", c.sidebar);
    root.style.setProperty("--hor-nav-bg", c.navigation);
    root.style.setProperty("--hor-button-bg", c.button);
  } else {
    root.classList.add("custom");
    if (customColors) {
      applyCustomColorsToDOM(customColors);
    } else {
      try {
        const cached = localStorage.getItem("hor_custom_colors");
        if (cached) {
          applyCustomColorsToDOM(JSON.parse(cached) as CustomThemeColors);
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
