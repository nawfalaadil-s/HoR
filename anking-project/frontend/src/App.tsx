import { lazy, Suspense, type ReactNode } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AdminRoute, ProtectedRoute } from "@/components/ProtectedRoute";
import RouteMetadata from "@/components/RouteMetadata";
import DashboardLayout from "@/components/DashboardLayout";
import PublicInfoPage from "@/pages/PublicInfoPage";
import AdminLogin from "@/pages/AdminLogin";
import CassieBubble from "@/components/CassieBubble";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Admin = lazy(() => import("./pages/Admin"));
const Profile = lazy(() => import("./pages/Profile"));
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
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="font-mono text-muted-foreground animate-pulse">Loading...</div>
  </div>
);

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

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <AuthProvider>
        <LanguageProvider>
          <ThemeProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
              <RouteMetadata />
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route
                    path="/"
                    element={
                      <ProtectedLayoutPage>
                        <Home />
                      </ProtectedLayoutPage>
                    }
                  />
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
          </ThemeProvider>
        </LanguageProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

