import { ReactNode } from 'react';

interface GlassButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'gradient';
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
}

/**
 * Flat button primitive.
 *
 * One filled primary; secondary is a surface with a structural line.
 * `gradient` is kept as an alias of `primary` so call sites do not break.
 * Padding and text size are unchanged.
 */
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
      'bg-primary text-primary-foreground border border-primary hover:bg-primary/90 hover:border-primary/90',
    secondary:
      'bg-card text-foreground border border-border hover:bg-[hsl(var(--surface-2))] hover:border-[hsl(var(--line-strong))]',
    gradient:
      'bg-primary text-primary-foreground border border-primary hover:bg-primary/90 hover:border-primary/90',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`
        relative px-6 py-2.5 rounded-lg font-medium text-sm
        transition-colors duration-150
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background
        disabled:opacity-50 disabled:cursor-not-allowed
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
