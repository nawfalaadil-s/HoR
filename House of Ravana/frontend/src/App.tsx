import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AccessibilityProvider } from "@/contexts/AccessibilityContext";
import { HappinessProvider } from "@/contexts/HappinessContext";
import { GuildProvider } from "@/contexts/GuildContext";
import { AdminRoute, ProtectedRoute } from "@/components/ProtectedRoute";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import RouteMetadata from "@/components/RouteMetadata";
import DashboardLayout from "@/components/DashboardLayout";
import PublicInfoPage from "@/pages/PublicInfoPage";
import AdminLogin from "@/pages/AdminLogin";
import CassieDigitalGuide from "@/components/CassieDigitalGuide";
import Login from "./pages/Login";
import { ForgotPassword } from "./pages/ForgotPassword";
import { ResetPassword } from "./pages/ResetPassword";
import NotFound from "./pages/NotFound";
import { isSupabaseConfigured } from "@/integrations/supabase/client";

// Lazy imports
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Admin = lazy(() => import("./pages/Admin"));
const Profile = lazy(() => import("./pages/Profile"));
const Index = lazy(() => import("./pages/Index"));
const Home = lazy(() => import("./pages/SanctuaryExperience"));
const Explore = lazy(() => import("./pages/Pathfinding"));
const ThemeSelector = lazy(() => import("./pages/ThemeSelector"));
const UserProfile = lazy(() => import("./pages/UserProfile"));
const UserFlowPage = lazy(() => import("./pages/UserFlowPage"));
const FriendRequests = lazy(() => import("./pages/FriendRequests"));
const Notifications = lazy(() => import("./pages/CouncilMessages"));
const SearchResults = lazy(() => import("./pages/SearchResults"));
const GamesPage = lazy(() => import("./pages/GamesPage"));
const FollowersPage = lazy(() => import("./pages/FollowersPage"));
const MessagesPage = lazy(() => import("./pages/MessagesPage"));
const CassiePage = lazy(() => import("./pages/CassiePage"));
const LivingJourney = lazy(() => import("./pages/LivingJourney"));
const Relationships = lazy(() => import("./pages/Relationships"));
const Creations = lazy(() => import("./pages/Creations"));
const CassieGuide = lazy(() => import("./pages/CassieGuide"));
const Kingdom = lazy(() => import("./pages/Kingdom"));
const Impact = lazy(() => import("./pages/Impact"));
const TimeWellSpent = lazy(() => import("./pages/TimeWellSpent"));
const CommunityCouncil = lazy(() => import("./pages/CommunityCouncil"));
const ContributionEconomy = lazy(() => import("./pages/ContributionEconomy"));
const GuildsPage = lazy(() => import("./pages/guilds/GuildsPage"));
const GuildDetailPage = lazy(() => import("./pages/guilds/GuildDetailPage"));
const SanctuaryGate = lazy(() => import("./pages/locations/SanctuaryGate"));
const GreatHall = lazy(() => import("./pages/locations/GreatHall"));
const GuildDistrict = lazy(() => import("./pages/locations/GuildDistrict"));
const CreationForge = lazy(() => import("./pages/locations/CreationForge"));
const JourneyGarden = lazy(() => import("./pages/locations/JourneyGarden"));
const CassiesLibrary = lazy(() => import("./pages/locations/CassiesLibrary"));
const QuestGrounds = lazy(() => import("./pages/locations/QuestGrounds"));
const CelebrationSquare = lazy(() => import("./pages/locations/CelebrationSquare"));
const ProfileSettings = lazy(() => import("./pages/ProfileSettings"));
const AccessibilitySettingsPage = lazy(() => import("./pages/AccessibilitySettings"));
const MusicPage = lazy(() => import("./pages/MusicPage"));
const PostDetailPage = lazy(() => import("./pages/PostDetailPage"));

const queryClient = new QueryClient();

const PageLoader = () => (
  <div className="min-h-screen cosmic-bg flex items-center justify-center">
    <div className="relative">
      <div className="w-16 h-16 rounded-2xl glass-morphism flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin" />
      </div>
      <p className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-muted-foreground text-xs font-sans tabular-nums whitespace-nowrap">
        Loading cosmos...
      </p>
    </div>
  </div>
);

// ─── Theme Sync Component (uses AuthContext profile.theme) ────────────────────
function ThemeSync() {
  const { profile } = useAuth();

  useEffect(() => {
    const theme = profile?.theme || localStorage.getItem('theme') || 'cosmic';
    applyThemeToDOM(theme);
  }, [profile?.theme]);

  return null;
}

// Shared theme application logic (also used inline in index.html for flicker prevention)
function applyThemeToDOM(theme: string) {
  const root = document.documentElement;
  root.classList.remove('light', 'dark', 'cosmic', 'aurora', 'sakura');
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
  } else if (theme === 'aurora') {
    root.style.setProperty('--background', '160 30% 6%');
    root.style.setProperty('--foreground', '150 20% 92%');
    root.style.setProperty('--cosmic-space', '#0A1A10');
    root.style.setProperty('--cosmic-terracotta', '#5B8C6A');
    root.style.setProperty('--cosmic-gold', '#A8E6C0');
    root.style.setProperty('--cosmic-text', '#E0F0E4');
  } else if (theme === 'sakura') {
    root.style.setProperty('--background', '330 25% 8%');
    root.style.setProperty('--foreground', '340 15% 92%');
    root.style.setProperty('--cosmic-space', '#1A0A12');
    root.style.setProperty('--cosmic-terracotta', '#D4748A');
    root.style.setProperty('--cosmic-gold', '#F4A8B8');
    root.style.setProperty('--cosmic-text', '#FCE4EC');
  }

  localStorage.setItem('theme', theme);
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
  | "my-creations"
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
              <ThemeSync />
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
                  <Route path="/" element={<LandingRoute />} />
                  <Route path="/landing" element={<Index />} />
                  <Route path="/auth" element={<Navigate to="/login" replace />} />
                  <Route path="/signup" element={<Navigate to="/login?mode=signup" replace />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route path="/admin/login" element={<AdminLogin />} />
                  <Route path="/admin" element={<AdminRoute><Admin /></AdminRoute>} />

                  <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                  <Route path="/home" element={<ProtectedLayoutPage><Home /></ProtectedLayoutPage>} />
                  <Route path="/post/:postId" element={<ProtectedLayoutPage><PostDetailPage /></ProtectedLayoutPage>} />
                  <Route path="/sanctuary" element={<ProtectedLayoutPage><Home /></ProtectedLayoutPage>} />
                  <Route path="/explore" element={<ProtectedLayoutPage><Explore /></ProtectedLayoutPage>} />
                  <Route path="/notifications" element={<ProtectedLayoutPage><Notifications /></ProtectedLayoutPage>} />
                  <Route path="/messages" element={<ProtectedLayoutPage><MessagesPage /></ProtectedLayoutPage>} />
                  <Route path="/followers/:userId" element={<ProtectedLayoutPage><FollowersPage /></ProtectedLayoutPage>} />
                  <Route path="/following/:userId" element={<ProtectedLayoutPage><FollowersPage /></ProtectedLayoutPage>} />
                  <Route path="/cassie" element={<ProtectedLayoutPage><CassiePage /></ProtectedLayoutPage>} />
                  <Route path="/cassie-guide" element={<ProtectedLayoutPage><CassieGuide /></ProtectedLayoutPage>} />
                  <Route path="/journey" element={<ProtectedLayoutPage><LivingJourney /></ProtectedLayoutPage>} />
                  <Route path="/relationships" element={<ProtectedLayoutPage><Relationships /></ProtectedLayoutPage>} />
                  <Route path="/creations" element={<ProtectedLayoutPage><Creations /></ProtectedLayoutPage>} />
<Route path="/kingdom" element={<ProtectedLayoutPage><Kingdom /></ProtectedLayoutPage>} />
                  <Route path="/guilds" element={<GuildProvider><ProtectedLayoutPage><GuildsPage /></ProtectedLayoutPage></GuildProvider>} />
                  <Route path="/guilds/:slug" element={<GuildProvider><ProtectedLayoutPage><GuildDetailPage /></ProtectedLayoutPage></GuildProvider>} />
                  <Route path="/kingdom/sanctuary-gate" element={<ProtectedLayoutPage><SanctuaryGate /></ProtectedLayoutPage>} />
                  <Route path="/kingdom/great-hall" element={<ProtectedLayoutPage><GreatHall /></ProtectedLayoutPage>} />
                  <Route path="/kingdom/guild-district" element={<ProtectedLayoutPage><GuildDistrict /></ProtectedLayoutPage>} />
                  <Route path="/kingdom/creation-forge" element={<ProtectedLayoutPage><CreationForge /></ProtectedLayoutPage>} />
                  <Route path="/kingdom/journey-garden" element={<ProtectedLayoutPage><JourneyGarden /></ProtectedLayoutPage>} />
                  <Route path="/kingdom/cassies-library" element={<ProtectedLayoutPage><CassiesLibrary /></ProtectedLayoutPage>} />
                  <Route path="/kingdom/quest-grounds" element={<ProtectedLayoutPage><QuestGrounds /></ProtectedLayoutPage>} />
                  <Route path="/kingdom/celebration-square" element={<ProtectedLayoutPage><CelebrationSquare /></ProtectedLayoutPage>} />
                  <Route path="/impact" element={<ProtectedLayoutPage><Impact /></ProtectedLayoutPage>} />
                  <Route path="/time-well-spent" element={<ProtectedLayoutPage><TimeWellSpent /></ProtectedLayoutPage>} />
                  <Route path="/community-council" element={<ProtectedLayoutPage><CommunityCouncil /></ProtectedLayoutPage>} />
                  <Route path="/contribution-economy" element={<ProtectedLayoutPage><ContributionEconomy /></ProtectedLayoutPage>} />
                  <Route path="/music" element={<ProtectedLayoutPage><MusicPage /></ProtectedLayoutPage>} />
                  <Route path="/create" element={<UserRoute section="create" />} />
                  <Route path="/profile" element={<ProtectedLayoutPage><Profile /></ProtectedLayoutPage>} />
                  <Route path="/profile/:userId" element={<ProtectedLayoutPage><UserProfile /></ProtectedLayoutPage>} />
                  <Route path="/friends" element={<UserRoute section="friends" />} />
                  <Route path="/friend-requests" element={<ProtectedLayoutPage><FriendRequests /></ProtectedLayoutPage>} />
                  <Route path="/groups" element={<UserRoute section="groups" />} />
                  <Route path="/events" element={<UserRoute section="events" />} />
                  <Route path="/invite" element={<UserRoute section="invite" />} />
                  <Route path="/my-posts" element={<UserRoute section="my-posts" />} />
                  <Route path="/my-creations" element={<UserRoute section="my-creations" />} />
                  <Route path="/drafts" element={<UserRoute section="drafts" />} />
                  <Route path="/saved" element={<UserRoute section="saved" />} />
                  <Route path="/liked" element={<UserRoute section="liked" />} />
                  <Route path="/bookmarks" element={<UserRoute section="bookmarks" />} />
                  <Route path="/albums" element={<UserRoute section="albums" />} />
                  <Route path="/games" element={<ProtectedLayoutPage><GamesPage /></ProtectedLayoutPage>} />
                  <Route path="/achievements" element={<UserRoute section="achievements" />} />
                  <Route path="/leaderboards" element={<UserRoute section="leaderboards" />} />
                  <Route path="/activity" element={<UserRoute section="activity" />} />
                  <Route path="/recent" element={<UserRoute section="recent" />} />
                  <Route path="/settings/profile" element={<ProtectedLayoutPage><ProfileSettings /></ProtectedLayoutPage>} />
                  <Route path="/settings" element={<UserRoute section="settings" />} />
                  <Route path="/language" element={<UserRoute section="language" />} />
                  <Route path="/privacy" element={<UserRoute section="privacy" />} />
                  <Route path="/security" element={<UserRoute section="security" />} />
                  <Route path="/accessibility" element={<ProtectedLayoutPage><AccessibilitySettingsPage /></ProtectedLayoutPage>} />
                  <Route path="/theme" element={<ProtectedLayoutPage><ThemeSelector /></ProtectedLayoutPage>} />
                  <Route path="/search" element={<ProtectedLayoutPage><SearchResults /></ProtectedLayoutPage>} />
                  <Route path="/help" element={<HybridInfoRoute section="help" />} />
                  <Route path="/report" element={<HybridInfoRoute section="report" />} />
                  <Route path="/terms" element={<HybridInfoRoute section="terms" />} />
                  <Route path="/privacy-policy" element={<HybridInfoRoute section="privacy-policy" />} />
                  <Route path="/about" element={<HybridInfoRoute section="about" />} />
                  <Route path="*" element={<NotFound />} />
                </Routes>
                </Suspense>
                <CassieDigitalGuide />
              </BrowserRouter>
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
