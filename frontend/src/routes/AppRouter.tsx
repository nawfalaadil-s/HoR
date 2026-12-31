// Developer: Nawfal Aadil S (Co-Founder)
import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";

import CassieDigitalGuide from "@/components/CassieDigitalGuide";
import CallOverlay from "@/components/CallOverlay";
import { CallProvider } from "@/context/CallContext";
import { useAuth } from "@/context/AuthContext";
import { GuildProvider } from "@/context/GuildContext";
import DashboardLayout from "@/layouts/DashboardLayout";
import { AdminRoute, ProtectedRoute } from "@/routes/ProtectedRoute";
import RouteMetadata from "@/routes/RouteMetadata";

// Lazy imports
const AdminLogin = lazy(() => import("@/pages/AdminLogin"));
const ForgotPassword = lazy(() => import("@/pages/ForgotPassword").then((m) => ({ default: m.ForgotPassword })));
const Login = lazy(() => import("@/pages/Login"));
const NotFound = lazy(() => import("@/pages/NotFound"));
const PublicInfoPage = lazy(() => import("@/pages/PublicInfoPage"));
const ResetPassword = lazy(() => import("@/pages/ResetPassword").then((m) => ({ default: m.ResetPassword })));
const Dashboard = lazy(() => import("@/pages/Dashboard"));
const Admin = lazy(() => import("@/pages/Admin"));
const Profile = lazy(() => import("@/pages/Profile"));
const Index = lazy(() => import("@/pages/Index"));
const Home = lazy(() => import("@/pages/SanctuaryExperience"));
const Explore = lazy(() => import("@/pages/Pathfinding"));
const ThemeSelector = lazy(() => import("@/pages/ThemeSelector"));
const UserProfile = lazy(() => import("@/pages/UserProfile"));
const UserFlowPage = lazy(() => import("@/pages/UserFlowPage"));
const FriendRequests = lazy(() => import("@/pages/FriendRequests"));
const Notifications = lazy(() => import("@/pages/CouncilMessages"));
const SearchResults = lazy(() => import("@/pages/SearchResults"));
const GamesPage = lazy(() => import("@/pages/GamesHub"));
const FollowersPage = lazy(() => import("@/pages/FollowersPage"));
const MessagesPage = lazy(() => import("@/pages/Messages"));
const FeedPage = lazy(() => import("@/pages/Feed"));
const CassiePage = lazy(() => import("@/pages/CassiePage"));
const LivingJourney = lazy(() => import("@/pages/LivingJourney"));
const Relationships = lazy(() => import("@/pages/Relationships"));
const Creations = lazy(() => import("@/pages/Creations"));
const CassieGuide = lazy(() => import("@/pages/CassieGuide"));
const Kingdom = lazy(() => import("@/pages/Kingdom"));
const Impact = lazy(() => import("@/pages/Impact"));
const TimeWellSpent = lazy(() => import("@/pages/TimeWellSpent"));
const CommunityCouncil = lazy(() => import("@/pages/CommunityCouncil"));
const ContributionEconomy = lazy(() => import("@/pages/ContributionEconomy"));
const GuildsPage = lazy(() => import("@/pages/guilds/GuildsPage"));
const GuildDetailPage = lazy(() => import("@/pages/guilds/GuildDetailPage"));
const SanctuaryGate = lazy(() => import("@/pages/locations/SanctuaryGate"));
const GreatHall = lazy(() => import("@/pages/locations/GreatHall"));
const GuildDistrict = lazy(() => import("@/pages/locations/GuildDistrict"));
const CreationForge = lazy(() => import("@/pages/locations/CreationForge"));
const JourneyGarden = lazy(() => import("@/pages/locations/JourneyGarden"));
const CassiesLibrary = lazy(() => import("@/pages/locations/CassiesLibrary"));
const QuestGrounds = lazy(() => import("@/pages/locations/QuestGrounds"));
const CelebrationSquare = lazy(() => import("@/pages/locations/CelebrationSquare"));
const ProfileSettings = lazy(() => import("@/pages/ProfileSettings"));
const AccessibilitySettingsPage = lazy(() => import("@/pages/AccessibilitySettings"));
const MusicPage = lazy(() => import("@/pages/MusicPage"));
const PostDetailPage = lazy(() => import("@/pages/PostDetailPage"));

export const PageLoader = () => (
  <div className="min-h-screen cosmic-bg flex items-center justify-center px-4" role="status" aria-label="Loading">
    <div className="flex flex-col items-center gap-4">
      <div className="w-12 h-12 rounded-2xl bg-card border border-border flex items-center justify-center shadow-sm">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
      <p className="text-muted-foreground text-xs font-medium tracking-wide">
        Loading sanctuary...
      </p>
    </div>
  </div>
);

const ProtectedLayoutPage = ({ children }: { children: ReactNode }) => (
  <ProtectedRoute>
    <CallProvider>
      <DashboardLayout>{children}</DashboardLayout>
      <CallOverlay />
    </CallProvider>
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
  const location = useLocation();
  if (loading) return <PageLoader />;
  if (user) {
    return (
      <ProtectedLayoutPage>
        <Home />
      </ProtectedLayoutPage>
    );
  }
  const hasOAuthError =
    /[?&]error(_description|_code)?=/.test(location.search) ||
    /[#&]error(_description|_code)?=/.test(location.hash);
  if (hasOAuthError) {
    return <Navigate to={`/login${location.search}${location.hash}`} replace />;
  }
  return <Index />;
};

export function AppRouter() {
  return (
    <>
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
          <Route path="/legacy" element={<ProtectedLayoutPage><LivingJourney /></ProtectedLayoutPage>} />
          <Route path="/relationships" element={<ProtectedLayoutPage><Relationships /></ProtectedLayoutPage>} />
          <Route path="/creations" element={<ProtectedLayoutPage><Creations /></ProtectedLayoutPage>} />
          <Route path="/feed" element={<ProtectedLayoutPage><FeedPage /></ProtectedLayoutPage>} />
          <Route path="/kingdom" element={<ProtectedLayoutPage><Kingdom /></ProtectedLayoutPage>} />
          <Route path="/living-kingdom" element={<Navigate to="/kingdom" replace />} />
          <Route path="/wellbeing" element={<Navigate to="/time-well-spent" replace />} />
          <Route path="/council" element={<Navigate to="/community-council" replace />} />
          <Route path="/guilds" element={<ProtectedLayoutPage><GuildProvider><GuildsPage /></GuildProvider></ProtectedLayoutPage>} />
          <Route path="/guilds/:slug" element={<ProtectedLayoutPage><GuildProvider><GuildDetailPage /></GuildProvider></ProtectedLayoutPage>} />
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
    </>
  );
}
