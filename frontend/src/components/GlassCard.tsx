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
  return (
    <div
      className={`
        relative overflow-hidden rounded-2xl
        bg-gradient-to-b from-[hsl(var(--surface-2)/0.92)] via-card to-[hsl(var(--background)/0.96)]
        border border-[hsl(var(--primary)/0.22)]
        shadow-[0_4px_18px_rgba(8,4,12,0.45),inset_0_1px_0_rgba(212,175,99,0.16)]
        transition-all duration-200
        ${hover ? 'hover:border-[hsl(var(--primary)/0.45)] hover:shadow-[0_14px_34px_-10px_rgba(8,4,12,0.7),0_0_24px_-12px_rgba(198,161,91,0.3)] hover:-translate-y-0.5' : ''}
        ${glow ? 'border-[hsl(var(--primary)/0.45)] ring-1 ring-[hsl(var(--primary)/0.2)] shadow-[0_0_32px_-12px_rgba(198,161,91,0.28)]' : ''}
        ${cinematic ? 'shadow-[0_22px_50px_-14px_rgba(10,4,14,0.85),inset_0_1px_0_rgba(212,175,99,0.22)]' : ''}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
      onClick={onClick}
    >
      {/* Subtle engraved corner filigree */}
      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t border-l border-[hsl(var(--primary)/0.4)] rounded-tl-sm" />
      <span aria-hidden="true" className="pointer-events-none absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t border-r border-[hsl(var(--primary)/0.4)] rounded-tr-sm" />
      {children}
    </div>
  );
}
