// Developer: Nawfal Aadil S (Co-Founder)
import { ReactNode } from 'react';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  glow?: boolean;
  cinematic?: boolean;
  onClick?: () => void;
}

/**
 * Flat panel primitive.
 *
 * The public API is unchanged for call-site compatibility. `glow` and
 * `cinematic` are accepted but no longer add halos, blur or motion: depth is
 * a flat tone step plus a 1px structural line.
 */
export function GlassCard({
  children,
  className = '',
  hover = true,
  glow = false,
  cinematic = false,
  onClick,
}: GlassCardProps) {
  void cinematic;

  return (
    <div
      className={`
        relative overflow-hidden rounded-2xl
        bg-card/95 border border-border/80
        shadow-[0_1px_2px_rgba(0,0,0,0.22),inset_0_1px_0_rgba(255,255,255,0.03)]
        transition-all duration-200
        ${hover ? 'hover:bg-[hsl(var(--surface-2))] hover:border-[hsl(var(--line-strong))] hover:shadow-[0_8px_24px_-8px_rgba(0,0,0,0.35)]' : ''}
        ${glow ? 'border-primary/30' : ''}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
