import horPrimary from "@/assets/brand/hor-primary-420.jpg";
import horSecondary from "@/assets/brand/hor-secondary-220.jpg";

interface BrandLogoProps {
  variant?: "primary" | "secondary";
  surface?: "dark" | "light";
  alt?: string;
  className?: string;
}

/**
 * Official House of Ravana brand logo lockup.
 * Preserves 100% of the original metallic artwork, lettering, proportions, and crimson smoke.
 * On dark surfaces (#251725 / #251622 / #1D111B), applies a soft radial edge feather so the
 * dark outer margin blends smoothly without a visible rectangular box.
 * On light surfaces (#F3EEE2 Warm Ivory), uses a clean dark obsidian pill without harsh borders.
 */
export function BrandLogo({
  variant = "secondary",
  surface = "dark",
  alt = variant === "primary" ? "House of Ravana primary emblem and wordmark" : "House of Ravana HOR emblem",
  className = "",
}: BrandLogoProps) {
  const featherStyle =
    surface === "dark"
      ? variant === "primary"
        ? {
            WebkitMaskImage:
              "radial-gradient(closest-side, #000 54%, rgba(0,0,0,0.68) 76%, rgba(0,0,0,0.2) 91%, transparent 100%)",
            maskImage:
              "radial-gradient(closest-side, #000 54%, rgba(0,0,0,0.68) 76%, rgba(0,0,0,0.2) 91%, transparent 100%)",
            mixBlendMode: "lighten" as const,
          }
        : {
            WebkitMaskImage:
              "radial-gradient(closest-side, #000 68%, rgba(0,0,0,0.75) 86%, transparent 100%)",
            maskImage:
              "radial-gradient(closest-side, #000 68%, rgba(0,0,0,0.75) 86%, transparent 100%)",
          }
      : undefined;

  if (variant === "primary") {
    return (
      <span
        className={`inline-flex items-center justify-center overflow-hidden ${
          surface === "light" ? "rounded-xl bg-[#140B13] p-2" : ""
        } ${className}`}
      >
        <img
          src={horPrimary}
          alt={alt}
          width={420}
          height={302}
          decoding="async"
          style={featherStyle}
          className="h-auto w-full object-contain"
        />
      </span>
    );
  }

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden ${
        surface === "light" ? "rounded-md bg-[#140B13] px-1.5 py-0.5" : ""
      } ${className}`}
    >
      <img
        src={horSecondary}
        alt={alt}
        width={220}
        height={120}
        decoding="async"
        style={featherStyle}
        className="h-full w-auto object-contain"
      />
    </span>
  );
}
