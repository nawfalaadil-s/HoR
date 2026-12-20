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
      'bg-primary text-primary-foreground border border-primary/90 shadow-sm hover:bg-primary/90 active:scale-[0.99]',
    secondary:
      'bg-[hsl(var(--surface-2))] text-foreground border border-border hover:bg-[hsl(var(--surface-3))] hover:border-[hsl(var(--line-strong))] active:scale-[0.99]',
    outline:
      'bg-transparent text-foreground border border-border hover:bg-[hsl(var(--surface-2))] hover:border-[hsl(var(--line-strong))]',
    ghost:
      'bg-transparent text-muted-foreground border border-transparent hover:bg-[hsl(var(--surface-2))] hover:text-foreground',
    destructive:
      'bg-destructive/15 text-destructive border border-destructive/30 hover:bg-destructive hover:text-destructive-foreground',
    gradient:
      'bg-gradient-to-r from-[#641E36] via-[#7A2743] to-[#641E36] text-[#F5F0E6] border border-[#C6A15B]/45 shadow-sm hover:border-[#C6A15B]/80 hover:brightness-110 active:scale-[0.99]',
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
