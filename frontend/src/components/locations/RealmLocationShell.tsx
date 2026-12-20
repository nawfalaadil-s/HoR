/**
 * Shared editorial shell for the 8 Living Kingdom district pages.
 * Enforces the RAVANA — The Living Realm design language, mobile-first spacing,
 * accessible keyboard navigation, and honest data/error states.
 */
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, AlertCircle, RefreshCw, type LucideIcon } from "lucide-react";

interface RealmLocationShellProps {
  badge: string;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  backTo?: string;
  backLabel?: string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  headerRight?: ReactNode;
  children: ReactNode;
}

export function RealmLocationShell({
  badge,
  title,
  subtitle,
  icon: Icon,
  backTo = "/kingdom",
  backLabel = "Back to Kingdom",
  loading = false,
  error = null,
  onRetry,
  headerRight,
  children,
}: RealmLocationShellProps) {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen cosmic-bg text-foreground">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate(backTo)}
            className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl border border-border bg-card/80 text-sm text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors cursor-pointer"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{backLabel}</span>
          </button>
          {headerRight}
        </div>

        {/* Editorial Crest Header */}
        <header className="rounded-2xl border border-border bg-card/90 p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-secondary/20 border border-primary/35 flex items-center justify-center text-primary shrink-0">
              <Icon size={30} aria-hidden="true" />
            </div>
            <div className="space-y-2 min-w-0">
              <span className="realm-crest-badge">
                {badge}
              </span>
              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-foreground">
                {title}
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground max-w-2xl leading-relaxed">
                {subtitle}
              </p>
            </div>
          </div>
        </header>

        {/* Honest connectivity/error alert when API fails */}
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/35 bg-destructive/10 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm text-foreground"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <AlertCircle size={18} className="text-destructive shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg border border-border bg-card text-xs font-medium hover:border-primary/40 transition-colors cursor-pointer"
              >
                <RefreshCw size={13} aria-hidden="true" /> Retry
              </button>
            )}
          </div>
        )}

        {/* Loading indicator */}
        {loading && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-busy="true" aria-label="Loading district data">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="h-28 rounded-2xl border border-border bg-card/60 animate-pulse" />
            ))}
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
