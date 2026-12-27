// Developer: Nawfal Aadil S (Co-Founder)
import { ReactNode } from 'react';

interface GlassButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'gradient';
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
}

export function GlassButton({
  children,
  onClick,
  variant = 'primary',
  className = '',
  disabled = false,
  type = 'button',
}: GlassButtonProps) {
  const variants = {
    primary:
      'bg-gradient-to-b from-[#DFBD73] via-[#C6A15B] to-[#A9823C] text-[#1A0E1B] border border-[#F2DAA0]/60 shadow-[0_4px_16px_-4px_rgba(198,161,91,0.45),inset_0_1px_0_rgba(255,248,225,0.45)] hover:brightness-105 active:scale-[0.98]',
    secondary:
      'bg-[hsl(var(--surface-2)/0.95)] text-foreground border border-[hsl(var(--primary)/0.28)] shadow-[inset_0_1px_0_rgba(198,161,91,0.12)] hover:bg-[hsl(var(--surface-3))] hover:border-[hsl(var(--primary)/0.55)] active:scale-[0.98]',
    outline:
      'bg-transparent text-foreground border border-[hsl(var(--primary)/0.35)] hover:bg-[hsl(var(--primary)/0.1)] hover:border-[hsl(var(--primary)/0.65)]',
    ghost:
      'bg-transparent text-muted-foreground border border-transparent hover:bg-[hsl(var(--surface-2))] hover:text-foreground',
    destructive:
      'bg-destructive/15 text-destructive border border-destructive/40 hover:bg-destructive hover:text-destructive-foreground',
    gradient:
      'bg-gradient-to-r from-[#5A1831] via-[#7A2342] to-[#5A1831] text-[#F7F1E5] border border-[#C6A15B]/55 shadow-[0_6px_22px_-6px_rgba(100,30,54,0.65),inset_0_1px_0_rgba(212,175,99,0.3)] hover:border-[#E8C97E]/80 hover:brightness-110 active:scale-[0.98]',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`
        relative inline-flex items-center justify-center min-h-[40px] px-5 py-2 rounded-xl font-medium text-sm
        transition-all duration-150 cursor-pointer
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background
        disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none
        ${variants[variant]}
        ${className}
      `}
    >
      <span className="relative z-10 flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}
