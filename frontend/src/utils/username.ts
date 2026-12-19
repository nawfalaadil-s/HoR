// Developer: Nawfal Aadil S (Co-Founder)
// ─── Fusion Username Generator ─────────────────────────────────────────────
// Generates unique, creative usernames by fusing two words with a style prefix

const STYLES = [
  "cosmic", "nova", "star", "luna", "solar", "astro", "neon", "void",
  "quantum", "echo", "flux", "drift", "pulse", "shift", "glow", "frost",
  "ember", "phantom", "shadow", "cipher", "vertex", "axiom", "oracle",
];

const NOUNS = [
  "raven", "phoenix", "dragon", "wolf", "tiger", "falcon", "viper",
  "knight", "wizard", "sage", "ranger", "cipher", "sentinel", "oracle",
  "voyager", "pioneer", "nomad", "merchant", "scholar", "seeker",
  "builder", "creator", "dreamer", "thinker", "weaver", "forger",
  "runner", "jumper", "flyer", "driver", "sailor", "climber",
  "coder", "maker", "minter", "miner", "farmer", "hunter",
];

const ADJECTIVES = [
  "swift", "bright", "bold", "calm", "deep", "pure", "rare",
  "keen", "wise", "kind", "real", "true", "light", "dark",
  "silver", "golden", "crystal", "shadow", "silent", "ancient",
  "eternal", "infinite", "stellar", "cosmic", "radiant", "mystic",
];

const RESERVED_NAMES = new Set([
  "admin", "administrator", "moderator", "mod", "staff", "support",
  "system", "official", "cassie", "houseofravana", "ravana",
  "root", "superuser", "test", "null", "undefined", "api", "help",
  "security", "privacy", "terms", "about", "login", "signup", "settings",
  "home", "explore", "messages", "notifications", "profile", "dashboard",
  "games", "leaderboard", "achievements", "follow", "following",
]);

const PROFANITY_BLOCKLIST = [
  "fuck", "shit", "ass", "bitch", "damn", "crap", "dick", "bastard",
  "piss", "slut", "whore", "cock", "cunt", "douche", "nigger", "fag",
  "kike", "spic", "chink", "gook", "retard", "moron", "idiot",
  "kill", "murder", "death", "hate", "terror", "bomb", "weapon",
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function randomPick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ─── Core Generator ──────────────────────────────────────────────────────────

export type UsernameStyle = "fusion" | "adjective-noun" | "prefix-noun" | "noun-number";

export interface UsernameOptions {
  style?: UsernameStyle;
  seed?: string; // e.g. user's email or name to personalize
}

/**
 * Generate a single creative username
 */
export function generateUsername(options: UsernameOptions = {}): string {
  const { style } = options;

  switch (style || randomPick<UsernameStyle>(["fusion", "adjective-noun", "prefix-noun", "noun-number"])) {
    case "adjective-noun": {
      const adj = randomPick(ADJECTIVES);
      const noun = randomPick(NOUNS);
      return `${capitalize(adj)}${capitalize(noun)}`;
    }
    case "prefix-noun": {
      const prefix = randomPick(STYLES);
      const noun = randomPick(NOUNS);
      return `${capitalize(prefix)}${capitalize(noun)}`;
    }
    case "noun-number": {
      const noun = randomPick(NOUNS);
      const num = randomInt(10, 9999);
      return `${capitalize(noun)}${num}`;
    }
    case "fusion":
    default: {
      const noun1 = randomPick(NOUNS);
      const noun2 = randomPick(NOUNS.filter(n => n !== noun1));
      // Take first 3-5 chars of each
      const split1 = randomInt(3, Math.min(5, noun1.length));
      const split2 = randomInt(3, Math.min(5, noun2.length));
      return `${capitalize(noun1.slice(0, split1))}${capitalize(noun2.slice(0, split2))}`;
    }
  }
}

/**
 * Generate a list of unique usernames
 */
export function generateUsernames(count: number, options: UsernameOptions = {}): string[] {
  const names = new Set<string>();
  let attempts = 0;
  while (names.size < count && attempts < count * 10) {
    names.add(generateUsername(options));
    attempts++;
  }
  return Array.from(names);
}

/**
 * Check if a username is valid (length, characters)
 */
export function isValidUsername(username: string): { valid: boolean; reason?: string } {
  if (typeof username !== "string") {
    return { valid: false, reason: "Username is required" };
  }
  const normalized = username.normalize("NFKC").trim();
  if (normalized !== username) {
    return { valid: false, reason: "Remove leading/trailing spaces and special Unicode formatting" };
  }
  if (!normalized || normalized.length < 3) {
    return { valid: false, reason: "Username must be at least 3 characters" };
  }
  if (normalized.length > 30) {
    return { valid: false, reason: "Username must be at most 30 characters" };
  }
  if (!/^[a-zA-Z0-9_]+$/.test(normalized)) {
    return { valid: false, reason: "Use only ASCII letters, numbers, and underscores" };
  }
  if (/^[0-9_]/.test(normalized)) {
    return { valid: false, reason: "Username must start with a letter" };
  }
  if (/_$/.test(normalized)) {
    return { valid: false, reason: "Username cannot end with underscore" };
  }
  return { valid: true };
}

/**
 * Check if a username is reserved
 */
export function isReserved(username: string): boolean {
  return RESERVED_NAMES.has(username.normalize("NFKC").trim().toLowerCase());
}

/**
 * Check if a username contains profanity
 */
export function containsProfanity(username: string): boolean {
  const lower = username.normalize("NFKC").trim().toLowerCase();
  return PROFANITY_BLOCKLIST.some(word => lower.includes(word));
}

/**
 * Full validation pipeline
 */
export function validateUsername(username: string): { valid: boolean; reason?: string } {
  const validation = isValidUsername(username);
  if (!validation.valid) return validation;

  if (isReserved(username)) {
    return { valid: false, reason: "This username is reserved" };
  }

  if (containsProfanity(username)) {
    return { valid: false, reason: "This username contains inappropriate language" };
  }

  return { valid: true };
}