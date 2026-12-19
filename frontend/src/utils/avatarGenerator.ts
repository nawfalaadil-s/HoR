/**
 * Deterministic procedural SVG avatar generator.
 * Renders geometric, cosmic, symbolic, abstract, and illustrated avatars
 * completely client-side with zero external trackers or personal photo requirements.
 * @developer Nawfal Aadil S (Co-Founder)
 */

export type AvatarStyle = "cosmic" | "geometric" | "symbolic" | "abstract" | "illustrated";
export type AvatarPaletteId =
  | "cosmic_gold"
  | "terracotta_ember"
  | "aurora_teal"
  | "sakura_rose"
  | "royal_amethyst"
  | "obsidian_silver";
export type AvatarFrame = "ring" | "hex" | "crest" | "none";
export type AvatarEmblem = "star" | "crescent" | "crown" | "lotus" | "orb" | "prism";

export interface AvatarConfig {
  palette: AvatarPaletteId;
  frame: AvatarFrame;
  emblem: AvatarEmblem;
  complexity?: number;
}

export const AVATAR_STYLES: { id: AvatarStyle; label: string }[] = [
  { id: "cosmic", label: "Cosmic" },
  { id: "geometric", label: "Geometric" },
  { id: "symbolic", label: "Symbolic" },
  { id: "abstract", label: "Abstract" },
  { id: "illustrated", label: "Illustrated" },
];

export const AVATAR_PALETTES: Record<
  AvatarPaletteId,
  { label: string; bg: string; primary: string; secondary: string; accent: string }
> = {
  cosmic_gold: {
    label: "Cosmic Gold",
    bg: "#0B0C10",
    primary: "#E8DCC4",
    secondary: "#C97A63",
    accent: "#8EA4D2",
  },
  terracotta_ember: {
    label: "Terracotta Ember",
    bg: "#160D0B",
    primary: "#C97A63",
    secondary: "#E8DCC4",
    accent: "#E09F5A",
  },
  aurora_teal: {
    label: "Aurora Teal",
    bg: "#071713",
    primary: "#6CE5B8",
    secondary: "#3A9D8F",
    accent: "#D9F7EA",
  },
  sakura_rose: {
    label: "Sakura Rose",
    bg: "#1A0B14",
    primary: "#F4A8B8",
    secondary: "#C96A88",
    accent: "#FCE4EC",
  },
  royal_amethyst: {
    label: "Royal Amethyst",
    bg: "#120B1F",
    primary: "#D4AF37",
    secondary: "#8E63C9",
    accent: "#F1E5FF",
  },
  obsidian_silver: {
    label: "Obsidian Silver",
    bg: "#101216",
    primary: "#DCE2EE",
    secondary: "#7B879E",
    accent: "#A4B8D8",
  },
};

export const AVATAR_FRAMES: AvatarFrame[] = ["ring", "hex", "crest", "none"];
export const AVATAR_EMBLEMS: AvatarEmblem[] = ["star", "crescent", "crown", "lotus", "orb", "prism"];

export function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function randomAvatarSeed(): string {
  const bytes = new Uint8Array(8);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function randomAvatarSetup(): {
  style: AvatarStyle;
  seed: string;
  config: AvatarConfig;
} {
  const seed = randomAvatarSeed();
  const h = hashSeed(seed) >>> 0;
  const style = AVATAR_STYLES[h % AVATAR_STYLES.length].id;
  const palettes = Object.keys(AVATAR_PALETTES) as AvatarPaletteId[];
  const palette = palettes[(h >>> 3) % palettes.length];
  const frame = AVATAR_FRAMES[(h >>> 6) % AVATAR_FRAMES.length];
  const emblem = AVATAR_EMBLEMS[(h >>> 9) % AVATAR_EMBLEMS.length];
  return {
    style,
    seed,
    config: { palette, frame, emblem, complexity: 3 + ((h >>> 12) % 5) },
  };
}

export function encodeAvatarUrl(style: AvatarStyle, seed: string, config: AvatarConfig): string {
  const params = new URLSearchParams({
    style,
    seed,
    palette: config.palette,
    frame: config.frame,
    emblem: config.emblem,
  });
  return `hor-avatar://v1?${params.toString()}`;
}

export function decodeAvatarUrl(avatarUrl?: string | null): {
  style: AvatarStyle;
  seed: string;
  config: AvatarConfig;
} | null {
  if (!avatarUrl || !avatarUrl.startsWith("hor-avatar://")) return null;
  try {
    const query = avatarUrl.split("?")[1] || "";
    const p = new URLSearchParams(query);
    const style = (p.get("style") as AvatarStyle) || "cosmic";
    const seed = p.get("seed") || "ravana";
    const palette = (p.get("palette") as AvatarPaletteId) || "cosmic_gold";
    const frame = (p.get("frame") as AvatarFrame) || "ring";
    const emblem = (p.get("emblem") as AvatarEmblem) || "star";
    return {
      style: AVATAR_STYLES.some((s) => s.id === style) ? style : "cosmic",
      seed,
      config: {
        palette: palette in AVATAR_PALETTES ? palette : "cosmic_gold",
        frame: AVATAR_FRAMES.includes(frame) ? frame : "ring",
        emblem: AVATAR_EMBLEMS.includes(emblem) ? emblem : "star",
      },
    };
  } catch {
    return null;
  }
}
