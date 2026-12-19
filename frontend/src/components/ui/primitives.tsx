// Developer: Nawfal Aadil S (Co-Founder)
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ArrowLeft, ChevronRight, RefreshCw, Search, X } from "lucide-react";

export function PageContainer({
  children,
  className = "",
  size = "default",
}: {
  children: ReactNode;
  className?: string;
  size?: "narrow" | "default" | "wide";
}) {
  const widths = {
    narrow: "max-w-3xl",
    default: "max-w-6xl",
    wide: "max-w-7xl",
  };
  return (
    <div className={`${widths[size]} mx-auto py-5 md:py-7 space-y-6 ${className}`}>
      {children}
    </div>
  );
}

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  breadcrumbs,
  backTo,
  actions,
  className = "",
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  breadcrumbs?: BreadcrumbItem[];
  backTo?: { label: string; to: string };
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <header className={`flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-border/60 pb-5 ${className}`}>
      <div className="space-y-1.5 min-w-0">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-muted-foreground flex-wrap">
            {breadcrumbs.map((item, idx) => (
              <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
                {idx > 0 && <ChevronRight size={12} aria-hidden="true" className="opacity-60" />}
                {item.to ? (
                  <Link to={item.to} className="hover:text-foreground transition-colors">
                    {item.label}
                  </Link>
                ) : (
                  <span className="text-foreground font-medium">{item.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        {backTo && (
          <Link
            to={backTo.to}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            <span>{backTo.label}</span>
          </Link>
        )}
        {eyebrow && (
          <p className="text-xs font-medium text-secondary tracking-wide">{eyebrow}</p>
        )}
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
          {title}
        </h1>
        {subtitle && (
          <p className="text-sm text-muted-foreground max-w-2xl leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {actions}
        </div>
      )}
    </header>
  );
}

export function SectionHeader({
  title,
  description,
  action,
  className = "",
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-2 ${className}`}>
      <div>
        <h2 className="font-display text-base sm:text-lg font-semibold text-foreground">{title}</h2>
        {description && <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
  className = "",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon?: ReactNode;
  tone?: "default" | "gold" | "terracotta" | "positive";
  className?: string;
}) {
  const toneClasses = {
    default: "text-foreground",
    gold: "text-primary",
    terracotta: "text-secondary",
    positive: "text-[hsl(var(--positive))]",
  };

  return (
    <div
      className={`rounded-2xl bg-card border border-border/80 p-4 sm:p-5 flex items-start justify-between gap-3 transition-colors hover:border-[hsl(var(--line-strong))] ${className}`}
    >
      <div className="min-w-0 space-y-1">
        <p className="text-xs font-medium text-muted-foreground truncate">{label}</p>
        <p className={`font-display text-2xl font-bold tabular-nums tracking-tight ${toneClasses[tone]}`}>
          {value}
        </p>
        {hint && <p className="text-xs text-muted-foreground truncate">{hint}</p>}
      </div>
      {icon && (
        <div className="w-10 h-10 rounded-xl bg-[hsl(var(--surface-2))] border border-border/60 flex items-center justify-center text-primary shrink-0">
          {icon}
        </div>
      )}
    </div>
  );
}

export function Badge({
  children,
  variant = "default",
  className = "",
}: {
  children: ReactNode;
  variant?: "default" | "gold" | "terracotta" | "success" | "warning" | "danger" | "outline";
  className?: string;
}) {
  const styles = {
    default: "bg-[hsl(var(--surface-2))] text-foreground border-border/80",
    gold: "bg-primary/15 text-primary border-primary/30",
    terracotta: "bg-secondary/15 text-secondary border-secondary/30",
    success: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    warning: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    danger: "bg-destructive/15 text-destructive border-destructive/30",
    outline: "bg-transparent text-muted-foreground border-border",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = "",
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-dashed border-border bg-card/50 px-6 py-10 text-center flex flex-col items-center justify-center gap-3 ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl bg-[hsl(var(--surface-2))] border border-border/70 flex items-center justify-center text-muted-foreground">
        {icon}
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="font-display text-base font-semibold text-foreground">{title}</h3>
        {description && <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

export function LoadingState({
  rows = 3,
  className = "",
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <div className={`space-y-3 ${className}`} role="status" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="rounded-2xl border border-border/60 bg-card/70 p-4 space-y-2.5 animate-pulse"
        >
          <div className="h-4 w-1/3 rounded bg-[hsl(var(--surface-2))]" />
          <div className="h-3 w-4/5 rounded bg-[hsl(var(--surface-2))]" />
          <div className="h-3 w-2/3 rounded bg-[hsl(var(--surface-2))]" />
        </div>
      ))}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load this section",
  message,
  onRetry,
  className = "",
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={`rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-8 text-center flex flex-col items-center gap-3 ${className}`}
    >
      <div className="w-11 h-11 rounded-xl bg-destructive/15 text-destructive flex items-center justify-center">
        <AlertTriangle size={20} />
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="font-display text-base font-semibold text-foreground">{title}</h3>
        {message && <p className="text-sm text-muted-foreground">{message}</p>}
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium text-foreground hover:bg-[hsl(var(--surface-2))] transition-colors"
        >
          <RefreshCw size={14} />
          Retry
        </button>
      )}
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search...",
  ariaLabel = "Search",
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Search
        size={16}
        aria-hidden="true"
        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
      />
      <input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="w-full min-h-[42px] rounded-xl border border-border bg-[hsl(var(--surface-1))] pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent transition-shadow"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-muted-foreground hover:text-foreground"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}
