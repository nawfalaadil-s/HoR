/**
 * Renders procedural anonymous SVG avatars (or legacy uploaded avatars if explicitly set).
 * Zero external tracking or network requests required for procedural avatars.
 * @developer Nawfal Aadil S (Co-Founder)
 */
import {
  AVATAR_PALETTES,
  decodeAvatarUrl,
  hashSeed,
  type AvatarConfig,
  type AvatarStyle,
} from "@/utils/avatarGenerator";

interface AnonymousAvatarProps {
  username?: string | null;
  avatarUrl?: string | null;
  style?: AvatarStyle;
  seed?: string;
  config?: Partial<AvatarConfig>;
  size?: number;
  className?: string;
}

export function AnonymousAvatar({
  username,
  avatarUrl,
  style,
  seed,
  config,
  size = 44,
  className = "",
}: AnonymousAvatarProps) {
  const decoded = decodeAvatarUrl(avatarUrl);
  // If user has an explicit external/storage image URL (non-procedural), display it cleanly
  if (avatarUrl && !decoded && (avatarUrl.startsWith("http") || avatarUrl.startsWith("data:image"))) {
    return (
      <img
        src={avatarUrl}
        alt={username ? `${username} avatar` : "Member avatar"}
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className={`rounded-full object-cover border border-border/60 shrink-0 ${className}`}
      />
    );
  }

  const resolvedStyle: AvatarStyle = style || decoded?.style || "cosmic";
  const resolvedSeed = seed || decoded?.seed || username || "ravana-sanctuary";
  const h = hashSeed(resolvedSeed);

  const paletteId = config?.palette || decoded?.config.palette || "cosmic_gold";
  const pal = AVATAR_PALETTES[paletteId] || AVATAR_PALETTES.cosmic_gold;
  const frame = config?.frame || decoded?.config.frame || "ring";
  const emblem = config?.emblem || decoded?.config.emblem || "star";

  const angle = (h % 360);
  const cx = 50;
  const cy = 50;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={username ? `${username} anonymous avatar` : "Anonymous avatar"}
      className={`rounded-full shrink-0 ${className}`}
    >
      <defs>
        <radialGradient id={`bg-${h}`} cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor={pal.secondary} stopOpacity="0.35" />
          <stop offset="100%" stopColor={pal.bg} />
        </radialGradient>
      </defs>

      <rect width="100" height="100" rx="50" fill={pal.bg} />
      <rect width="100" height="100" rx="50" fill={`url(#bg-${h})`} />

      {/* Background procedural layer by style */}
      {resolvedStyle === "cosmic" && (
        <g opacity="0.75">
          <circle cx={cx} cy={cy} r="32" fill="none" stroke={pal.primary} strokeWidth="1" strokeDasharray="4 4" />
          <ellipse
            cx={cx}
            cy={cy}
            rx="38"
            ry="14"
            fill="none"
            stroke={pal.accent}
            strokeWidth="1.2"
            transform={`rotate(${angle % 60 - 30} 50 50)`}
          />
          <circle cx={24 + (h % 14)} cy={26 + ((h >> 3) % 12)} r="2.2" fill={pal.accent} />
          <circle cx={72 - (h % 12)} cy={70 - ((h >> 4) % 14)} r="1.8" fill={pal.primary} />
        </g>
      )}

      {resolvedStyle === "geometric" && (
        <g opacity="0.85">
          <polygon
            points="50,14 82,32 82,68 50,86 18,68 18,32"
            fill="none"
            stroke={pal.primary}
            strokeWidth="1.8"
          />
          <polygon
            points="50,24 73,64 27,64"
            fill={pal.secondary}
            fillOpacity="0.28"
            stroke={pal.accent}
            strokeWidth="1.4"
            transform={`rotate(${(h % 4) * 30} 50 50)`}
          />
        </g>
      )}

      {resolvedStyle === "symbolic" && (
        <g opacity="0.85">
          <circle cx={cx} cy={cy} r="34" fill="none" stroke={pal.secondary} strokeWidth="1.5" />
          <path
            d="M50 14 L50 86 M14 50 L86 50"
            stroke={pal.primary}
            strokeOpacity="0.35"
            strokeWidth="1.2"
          />
          <circle cx={cx} cy={cy} r="22" fill="none" stroke={pal.primary} strokeWidth="1.4" />
        </g>
      )}

      {resolvedStyle === "abstract" && (
        <g opacity="0.85">
          <path
            d={`M18 ${40 + (h % 20)} Q50 ${10 + ((h >> 2) % 25)} 82 ${45 + ((h >> 4) % 20)} T18 ${65}`}
            fill="none"
            stroke={pal.primary}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx={30 + (h % 25)} cy={35 + ((h >> 3) % 25)} r="16" fill={pal.secondary} fillOpacity="0.35" />
          <circle cx={65 - (h % 20)} cy={62 - ((h >> 2) % 20)} r="12" fill={pal.accent} fillOpacity="0.3" />
        </g>
      )}

      {resolvedStyle === "illustrated" && (
        <g opacity="0.9">
          <path d="M16 74 Q50 52 84 74 L84 95 L16 95 Z" fill={pal.secondary} fillOpacity="0.45" />
          <circle cx="50" cy="34" r="14" fill={pal.primary} fillOpacity="0.32" />
          <path d="M26 70 L50 38 L74 70 Z" fill="none" stroke={pal.accent} strokeWidth="1.8" />
        </g>
      )}

      {/* Central Emblem */}
      {emblem === "star" && (
        <polygon
          points="50,30 55,44 70,44 58,53 62,68 50,59 38,68 42,53 30,44 45,44"
          fill={pal.primary}
          stroke={pal.bg}
          strokeWidth="1"
        />
      )}
      {emblem === "crescent" && (
        <path
          d="M57 30 A19 19 0 1 0 57 70 A15 15 0 1 1 57 30 Z"
          fill={pal.primary}
        />
      )}
      {emblem === "crown" && (
        <path
          d="M30 62 L33 40 L43 50 L50 34 L57 50 L67 40 L70 62 Z"
          fill={pal.primary}
          stroke={pal.accent}
          strokeWidth="1.2"
        />
      )}
      {emblem === "lotus" && (
        <g fill={pal.primary}>
          <path d="M50 30 Q58 44 50 64 Q42 44 50 30 Z" />
          <path d="M36 42 Q46 50 48 64 Q36 58 36 42 Z" opacity="0.85" />
          <path d="M64 42 Q54 50 52 64 Q64 58 64 42 Z" opacity="0.85" />
        </g>
      )}
      {emblem === "orb" && (
        <g>
          <circle cx="50" cy="50" r="14" fill={pal.primary} />
          <circle cx="45" cy="45" r="4" fill={pal.accent} />
        </g>
      )}
      {emblem === "prism" && (
        <polygon points="50,28 70,64 30,64" fill={pal.primary} stroke={pal.accent} strokeWidth="1.5" />
      )}

      {/* Frame overlay */}
      {frame === "ring" && (
        <circle cx="50" cy="50" r="46" fill="none" stroke={pal.primary} strokeWidth="2.5" strokeOpacity="0.8" />
      )}
      {frame === "hex" && (
        <polygon
          points="50,4 90,27 90,73 50,96 10,73 10,27"
          fill="none"
          stroke={pal.primary}
          strokeWidth="2.2"
          strokeOpacity="0.85"
        />
      )}
      {frame === "crest" && (
        <path
          d="M16 20 L50 8 L84 20 L80 62 Q50 90 50 90 Q50 90 20 62 Z"
          fill="none"
          stroke={pal.primary}
          strokeWidth="2.2"
          strokeOpacity="0.85"
        />
      )}
    </svg>
  );
}
