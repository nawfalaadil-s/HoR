import { InputHTMLAttributes, forwardRef } from 'react';

interface GlassInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

/**
 * Flat input primitive.
 *
 * Spacing is unchanged. The label is sentence case at a readable size instead
 * of a tiny tracked monospace cap; the field uses an opaque well and a 2px
 * focus ring.
 */
export const GlassInput = forwardRef<HTMLInputElement, GlassInputProps>(
  ({ label, error, className = '', ...props }, ref) => {
    return (
      <div className="space-y-2">
        {label && (
          <label className="block text-xs font-medium text-foreground">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={`
            w-full px-4 py-3 rounded-[10px]
            bg-[hsl(var(--surface-3))]
            border border-border
            text-foreground placeholder:text-muted-foreground
            focus:outline-none focus:border-ring focus:ring-2 focus:ring-ring/30
            transition-colors duration-150
            ${error ? 'border-destructive focus:border-destructive focus:ring-destructive/30' : ''}
            ${className}
          `}
          {...props}
        />
        {error && <p className="text-xs text-destructive">{error}</p>}
      </div>
    );
  }
);

GlassInput.displayName = 'GlassInput';
