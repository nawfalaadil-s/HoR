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
  void glow;
  void cinematic;

  return (
    <div
      className={`
        relative overflow-hidden rounded-2xl
        bg-card border border-border
        transition-colors duration-150
        ${hover ? 'hover:bg-[hsl(var(--surface-2))] hover:border-[hsl(var(--line-strong))]' : ''}
        ${className}
      `}
      onClick={onClick}
    >
      {children}
    </div>
  );
}
