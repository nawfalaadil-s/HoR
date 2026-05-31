import { ReactNode } from 'react';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  glow?: boolean;
  onClick?: () => void;
}

export function GlassCard({ children, className = '', hover = true, glow = false, onClick }: GlassCardProps) {
  return (
    <div
      className={`
        relative overflow-hidden rounded-2xl
        bg-white/5 backdrop-blur-xl
        border border-cosmic-gold/10
        transition-all duration-500
        ${hover ? 'hover:-translate-y-1 hover:border-cosmic-gold/30 hover:shadow-xl hover:shadow-cosmic-gold/10' : ''}
        ${glow ? 'shadow-[0_0_30px_rgba(232,220,196,0.1)]' : ''}
        ${className}
      `}
      onClick={onClick}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-cosmic-terracotta/5 to-cosmic-gold/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      {children}
    </div>
  );
}