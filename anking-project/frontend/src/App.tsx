import { lazy, Suspense, useEffect } from "react";
import type { ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AdminRoute, ProtectedRoute } from "@/components/ProtectedRoute";
import RouteMetadata from "@/components/RouteMetadata";
import DashboardLayout from "@/components/DashboardLayout";
import PublicInfoPage from "@/pages/PublicInfoPage";
import AdminLogin from "@/pages/AdminLogin";
import CassieBubble from "@/components/CassieBubble";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import { isSupabaseConfigured, supabase } from "@/integrations/supabase/client";

// Lazy imports
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Admin = lazy(() => import("./pages/Admin"));
const Profile = lazy(() => import("./pages/Profile"));
const Index = lazy(() => import("./pages/Index"));
const Home = lazy(() => import("./pages/Home"));
const Explore = lazy(() => import("./pages/Explore"));
const ThemeSelector = lazy(() => import("./pages/ThemeSelector"));
const UserProfile = lazy(() => import("./pages/UserProfile"));
const UserFlowPage = lazy(() => import("./pages/UserFlowPage"));
const FriendRequests = lazy(() => import("./pages/FriendRequests"));
const Notifications = lazy(() => import("./pages/Notifications"));
const SearchResults = lazy(() => import("./pages/SearchResults"));
const GamesPage = lazy(() => import("./pages/GamesPage"));
const FollowersPage = lazy(() => import("./pages/FollowersPage"));
const MessagesPage = lazy(() => import("./pages/MessagesPage"));
const CassiePage = lazy(() => import("./pages/CassiePage"));
const ProfileSettings = lazy(() => import("./pages/ProfileSettings"));

const queryClient = new QueryClient();

const PageLoader = () => (
  <div className="min-h-screen cosmic-bg flex items-center justify-center">
    <div className="relative">
      <div className="w-16 h-16 rounded-2xl glass-morphism flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-cosmic-gold border-t-transparent rounded-full animate-spin" />
      </div>
      <p className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-cosmic-text/40 text-xs font-mono whitespace-nowrap">
        Loading cosmos...
      </p>
    </div>
  </div>
);

// ─── Theme Sync Component (uses AuthContext profile.theme) ────────────────────
function ThemeSync() {
  const { profile } = useAuth();

  useEffect(() => {
    // Get theme from profile or localStorage fallback
    let theme = profile?.theme || localStorage.getItem('theme') || 'cosmic';
    
    // Apply theme to document root
    const root = document.documentElement;
    
    // Remove existing theme classes
    root.classList.remove('light', 'dark', 'cosmic');
    root.classList.add(theme);
    
    if (theme === 'light') {
      root.style.setProperty('--background', '0 0% 100%');
      root.style.setProperty('--foreground', '222 20% 6%');
      root.style.setProperty('--cosmic-space', '#F7F4EF');
      root.style.setProperty('--cosmic-text', '#0B0C10');
      root.style.setProperty('--cosmic-terracotta', '#C97A63');
      root.style.setProperty('--cosmic-gold', '#E8DCC4');
    } else if (theme === 'dark') {
      root.style.setProperty('--background', '222 20% 6%');
      root.style.setProperty('--foreground', '210 40% 96%');
      root.style.setProperty('--cosmic-space', '#0B0C10');
      root.style.setProperty('--cosmic-text', '#F7F4EF');
      root.style.setProperty('--cosmic-terracotta', '#C97A63');
      root.style.setProperty('--cosmic-gold', '#E8DCC4');
    } else if (theme === 'cosmic') {
      root.classList.add('dark');
      root.style.setProperty('--background', '222 20% 6%');
      root.style.setProperty('--foreground', '210 40% 96%');
      root.style.setProperty('--cosmic-space', '#0B0C10');
      root.style.setProperty('--cosmic-terracotta', '#C97A63');
      root.style.setProperty('--cosmic-gold', '#E8DCC4');
      root.style.setProperty('--cosmic-text', '#F7F4EF');
    }

    // Save theme preference
    localStorage.setItem('theme', theme);
  }, [profile?.theme]);

  return null;
}

// ─── Online Presence Tracker Component ───────────────────────────────────────
function OnlinePresenceTracker() {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    let channel: any = null;
    let heartbeatInterval: ReturnType<typeof setInterval> | null = null;

    const setupPresence = async () => {
      // Create a unique channel for online users
      channel = supabase.channel('online-users', {
        config: {
          presence: {
            key: user.id,
          },
        },
      });

      // Handle presence sync
      channel.on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState();
        console.log('Online users:', Object.keys(state).length);
      });

      // Subscribe to the channel
      await channel.subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          // Track the current user as online
          await channel.track({
            user_id: user.id,
            online_at: new Date().toISOString(),
            username: user.email?.split('@')[0] || 'user',
          });
        }
      });

      // Heartbeat: Update presence every 30 seconds
      heartbeatInterval = setInterval(async () => {
        if (channel && user) {
          await channel.track({
            user_id: user.id,
            online_at: new Date().toISOString(),
            last_seen: new Date().toISOString(),
          });
        }
      }, 30000);
    };

    setupPresence();

    // Cleanup on unmount
    return () => {
      if (heartbeatInterval) clearInterval(heartbeatInterval);
      if (channel) {
        channel.untrack();
        supabase.removeChannel(channel);
      }
    };
  }, [user]);

  return null;
}

const ProtectedLayoutPage = ({ children }: { children: ReactNode }) => (
  <ProtectedRoute>
    <DashboardLayout>{children}</DashboardLayout>
  </ProtectedRoute>
);

type UserSection =
  | "messages"
  | "create"
  | "friends"
  | "groups"
  | "events"
  | "invite"
  | "my-posts"
  | "drafts"
  | "saved"
  | "liked"
  | "bookmarks"
  | "albums"
  | "games"
  | "achievements"
  | "leaderboards"
  | "activity"
  | "recent"
  | "settings"
  | "language"
  | "privacy"
  | "security"
  | "accessibility"
  | "help"
  | "report"
  | "terms"
  | "privacy-policy"
  | "about";

const UserRoute = ({ section }: { section: UserSection }) => (
  <ProtectedLayoutPage>
    <Suspense fallback={<PageLoader />}>
      <UserFlowPage section={section} />
    </Suspense>
  </ProtectedLayoutPage>
);

const HybridInfoRoute = ({
  section,
}: {
  section: Extract<UserSection, "help" | "report" | "terms" | "privacy-policy" | "about">;
}) => {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (user) return <UserRoute section={section} />;
  return <PublicInfoPage section={section} />;
};

const LandingRoute = () => {
  const { user, loading } = useAuth();
  if (loading) return <PageLoader />;
  if (user) {
    return (
      <ProtectedLayoutPage>
        <Home />
      </ProtectedLayoutPage>
    );
  }
  return <Index />;
};

// ─── Main App Component ───────────────────────────────────────────────────────
const SupabaseConfigError = () => (
  <div className="min-h-screen cosmic-bg flex items-center justify-center p-6">
    <div className="cosmic-card p-8 max-w-xl text-center">
      <h1 className="text-3xl font-bold text-cosmic-text mb-4">Missing Supabase configuration</h1>
      <p className="text-cosmic-text/70 mb-6">
        Your frontend needs Supabase environment variables in <code className="rounded bg-black/20 px-2 py-1">anking-project/frontend/.env</code>.
      </p>
      <pre className="whitespace-pre-wrap rounded-xl border border-cosmic-gold/20 bg-black/20 p-4 text-left text-sm text-cosmic-text/80">
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key_here
      </pre>
      <p className="text-cosmic-text/60 mt-4">
        Copy <code className="rounded bg-black/20 px-2 py-1">.env.example</code> to <code className="rounded bg-black/20 px-2 py-1">.env</code>, fill in your Supabase project values, then restart the dev server.
      </p>
    </div>
  </div>
);

const App = () => {
  if (!isSupabaseConfigured) return <SupabaseConfigError />;

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <LanguageProvider>
          {/* Theme Sync - applies theme from AuthContext profile */}
          <ThemeSync />
          {/* Online Presence Tracker */}
          <OnlinePresenceTracker />
          <Toaster />
          <Sonner />
          <BrowserRouter
            future={{
              v7_startTransition: true,
              v7_relativeSplatPath: true,
            }}
          >
            <RouteMetadata />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route
                  path="/"
                  element={<LandingRoute />}
                />
                <Route path="/landing" element={<Index />} />
                <Route path="/login" element={<Login />} />
                <Route path="/admin/login" element={<AdminLogin />} />
                <Route
                  path="/admin"
                  element={
                    <AdminRoute>
                      <Admin />
                    </AdminRoute>
                  }
                />

                <Route
                  path="/dashboard"
                  element={
                    <ProtectedLayoutPage>
                      <Dashboard />
                    </ProtectedLayoutPage>
                  }
                />
                <Route
                  path="/home"
                  element={
                    <ProtectedLayoutPage>
                      <Home />
                    </ProtectedLayoutPage>
                  }
                />
                <Route
                  path="/explore"
                  element={
                    <ProtectedLayoutPage>
                      <Explore />
                    </ProtectedLayoutPage>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <ProtectedLayoutPage>
                      <Notifications />
                    </ProtectedLayoutPage>
                  }
                />
                <Route path="/messages" element={
                  <ProtectedLayoutPage><MessagesPage /></ProtectedLayoutPage>
                } />
                <Route path="/followers/:userId" element={
                  <ProtectedLayoutPage><FollowersPage /></ProtectedLayoutPage>
                } />
                <Route path="/cassie" element={
                  <ProtectedLayoutPage><CassiePage /></ProtectedLayoutPage>
                } />

                <Route path="/create" element={<UserRoute section="create" />} />
                <Route
                  path="/profile"
                  element={
                    <ProtectedLayoutPage>
                      <Profile />
                    </ProtectedLayoutPage>
                  }
                />
                <Route
                  path="/profile/:userId"
                  element={
                    <ProtectedLayoutPage>
                      <UserProfile />
                    </ProtectedLayoutPage>
                  }
                />
                <Route path="/friends" element={<UserRoute section="friends" />} />
                <Route
                  path="/friend-requests"
                  element={
                    <ProtectedLayoutPage>
                      <FriendRequests />
                    </ProtectedLayoutPage>
                  }
                />
                <Route path="/groups" element={<UserRoute section="groups" />} />
                <Route path="/events" element={<UserRoute section="events" />} />
                <Route path="/invite" element={<UserRoute section="invite" />} />

                <Route path="/my-posts" element={<UserRoute section="my-posts" />} />
                <Route path="/drafts" element={<UserRoute section="drafts" />} />
                <Route path="/saved" element={<UserRoute section="saved" />} />
                <Route path="/liked" element={<UserRoute section="liked" />} />
                <Route path="/bookmarks" element={<UserRoute section="bookmarks" />} />
                <Route path="/albums" element={<UserRoute section="albums" />} />

                <Route
                  path="/games"
                  element={
                    <ProtectedLayoutPage>
                      <GamesPage />
                    </ProtectedLayoutPage>
                  }
                />
                <Route path="/achievements" element={<UserRoute section="achievements" />} />
                <Route path="/leaderboards" element={<UserRoute section="leaderboards" />} />
                <Route path="/activity" element={<UserRoute section="activity" />} />
                <Route path="/recent" element={<UserRoute section="recent" />} />

                <Route
                  path="/settings/profile"
                  element={
                    <ProtectedLayoutPage>
                      <ProfileSettings />
                    </ProtectedLayoutPage>
                  }
                />
                <Route path="/settings" element={<UserRoute section="settings" />} />
                <Route path="/language" element={<UserRoute section="language" />} />
                <Route path="/privacy" element={<UserRoute section="privacy" />} />
                <Route path="/security" element={<UserRoute section="security" />} />
                <Route path="/accessibility" element={<UserRoute section="accessibility" />} />
                <Route
                  path="/theme"
                  element={
                    <ProtectedLayoutPage>
                      <ThemeSelector />
                    </ProtectedLayoutPage>
                  }
                />

                <Route
                  path="/search"
                  element={
                    <ProtectedLayoutPage>
                      <SearchResults />
                    </ProtectedLayoutPage>
                  }
                />

                <Route path="/help" element={<HybridInfoRoute section="help" />} />
                <Route path="/report" element={<HybridInfoRoute section="report" />} />
                <Route path="/terms" element={<HybridInfoRoute section="terms" />} />
                <Route path="/privacy-policy" element={<HybridInfoRoute section="privacy-policy" />} />
                <Route path="/about" element={<HybridInfoRoute section="about" />} />

                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
            <CassieBubble />
          </BrowserRouter>
          </LanguageProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
  );
};

export default App;
