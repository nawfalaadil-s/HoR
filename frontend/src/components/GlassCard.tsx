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
        bg-card border border-border
        shadow-[0_2px_8px_rgba(15,8,18,0.28),inset_0_1px_0_rgba(198,161,91,0.1)]
        transition-all duration-200
        ${hover ? 'hover:bg-[hsl(var(--surface-2))] hover:border-[hsl(var(--line-strong))] hover:shadow-[0_12px_28px_-10px_rgba(12,6,16,0.5)]' : ''}
        ${glow ? 'border-primary/40 ring-1 ring-primary/15' : ''}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
