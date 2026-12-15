import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AccessibilityProvider } from "@/context/AccessibilityContext";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { HappinessProvider } from "@/context/HappinessContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { MobileChromeProvider } from "@/context/MobileChromeContext";
import { NativeBridgeManager } from "@/components/NativeBridgeManager";
import { OfflineBanner } from "@/components/OfflineBanner";
import { AppRouter } from "@/routes/AppRouter";
import { isSupabaseConfigured } from "@/services/supabaseClient";
import { applyThemeToDOM } from "@/utils/theme";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 10 * 60_000,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      retry: (failureCount, error: unknown) => {
        const status = (error as { status?: number } | null)?.status;
        if (status && [400, 401, 403, 404, 422, 429].includes(status)) {
          return false;
        }
        return failureCount < 2;
      },
    },
    mutations: {
      retry: 0,
    },
  },
});

function ThemeSync() {
  const { profile } = useAuth();

  useEffect(() => {
    const theme = profile?.theme || localStorage.getItem("theme") || "cosmic";
    applyThemeToDOM(theme);
  }, [profile?.theme]);

  return null;
}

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
  if (!isSupabaseConfigured) return <SupabaseConfigError />;

  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <AuthProvider>
            <AccessibilityProvider>
              <LanguageProvider>
                <HappinessProvider>
                  <MobileChromeProvider>
                    <ThemeSync />
                    <Sonner />
                    <BrowserRouter
                      future={{
                        v7_startTransition: true,
                        v7_relativeSplatPath: true,
                      }}
                    >
                      <NativeBridgeManager />
                      <OfflineBanner />
                      <AppRouter />
                    </BrowserRouter>
                  </MobileChromeProvider>
                </HappinessProvider>
              </LanguageProvider>
            </AccessibilityProvider>
          </AuthProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
};

export default App;
