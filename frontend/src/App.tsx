// Developer: Nawfal Aadil S (Co-Founder)
import { lazy, Suspense, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AccessibilityProvider } from "@/context/AccessibilityContext";
import { AuthProvider } from "@/context/AuthContext";
import { HappinessProvider } from "@/context/HappinessContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { PersonalizationProvider } from "@/context/PersonalizationContext";
import { getLaunchTargetMs, isLaunchOpen } from "@/config/launchGate";
import { AppRouter, PageLoader } from "@/routes/AppRouter";
import { isSupabaseConfigured } from "@/services/supabaseClient";

const LaunchCountdown = lazy(() => import("@/components/LaunchCountdown"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

const SupabaseConfigError = () => (
  <div className="min-h-screen cosmic-bg flex items-center justify-center p-6">
    <div className="cosmic-card p-8 max-w-xl text-center">
      <h1 className="text-3xl font-bold text-cosmic-text mb-4">Missing Supabase configuration</h1>
      <p className="text-cosmic-text/70 mb-6">
        Your frontend needs Supabase environment variables in <code className="rounded bg-black/20 px-2 py-1">frontend/.env</code>.
      </p>
      <pre className="whitespace-pre-wrap rounded-xl border border-border bg-black/20 p-4 text-left text-sm text-cosmic-text/80">
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key_here
      </pre>
      <p className="text-muted-foreground mt-4">
        Copy <code className="rounded bg-black/20 px-2 py-1">.env.example</code> to <code className="rounded bg-black/20 px-2 py-1">.env</code>, fill in your Supabase project values, then restart the dev server.
      </p>
    </div>
  </div>
);

const App = () => {
  const [launchOpen, setLaunchOpen] = useState<boolean>(() => isLaunchOpen(Date.now(), getLaunchTargetMs()));

  if (!isSupabaseConfigured) return <SupabaseConfigError />;

  if (!launchOpen) {
    return (
      <ErrorBoundary>
        <Suspense fallback={<PageLoader />}>
          <LaunchCountdown onUnlocked={() => setLaunchOpen(true)} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthProvider>
            <PersonalizationProvider>
              <AccessibilityProvider>
                <LanguageProvider>
                  <HappinessProvider>
                    <Sonner />
                    <BrowserRouter
                      future={{
                        v7_startTransition: true,
                        v7_relativeSplatPath: true,
                      }}
                    >
                      <AppRouter />
                    </BrowserRouter>
                  </HappinessProvider>
                </LanguageProvider>
              </AccessibilityProvider>
            </PersonalizationProvider>
          </AuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
