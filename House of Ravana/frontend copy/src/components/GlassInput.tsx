import { InputHTMLAttributes, forwardRef } from 'react';

interface GlassInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const GlassInput = forwardRef<HTMLInputElement, GlassInputProps>(
  ({ label, error, className = '', ...props }, ref) => {
    return (
      <div className="space-y-2">
        {label && (
          <label className="block font-mono text-[10px] tracking-wider text-cosmic-gold uppercase">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={`
            w-full px-4 py-3 rounded-xl
            bg-cosmic-space/30 backdrop-blur-sm
            border border-cosmic-gold/20
            text-cosmic-text placeholder:text-cosmic-text/20
            focus:outline-none focus:border-cosmic-gold/50 focus:ring-2 focus:ring-cosmic-gold/20
            transition-all duration-300
            ${error ? 'border-red-500/50 focus:border-red-500/70' : ''}
            ${className}
          `}
          {...props}
        />
        {error && <p className="text-xs text-cosmic-terracotta">{error}</p>}
      </div>
    );
  }
);