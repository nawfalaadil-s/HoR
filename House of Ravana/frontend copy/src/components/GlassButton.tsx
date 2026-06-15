import { ReactNode } from 'react';

interface GlassButtonProps {
  children: ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'gradient';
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
  type = 'button'
}: GlassButtonProps) {
  const variants = {
    primary: 'bg-white/5 backdrop-blur-sm border border-cosmic-gold/20 hover:border-cosmic-gold/40 hover:bg-white/10',
    secondary: 'bg-cosmic-terracotta/20 backdrop-blur-sm border border-cosmic-terracotta/30 hover:bg-cosmic-terracotta/30',
    gradient: 'bg-gradient-to-r from-cosmic-terracotta/30 to-cosmic-gold/30 backdrop-blur-sm border border-cosmic-gold/30 hover:from-cosmic-terracotta/40 hover:to-cosmic-gold/40',
  };

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`
        relative overflow-hidden group px-6 py-2.5 rounded-full font-medium text-sm
        transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]
        disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100
        ${variants[variant]}
        ${className}
      `}
    >
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
      <span className="relative z-10 flex items-center justify-center gap-2">
        {children}
      </span>
    </button>
  );
}