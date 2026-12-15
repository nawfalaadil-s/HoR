import { useState, useEffect, type ElementType, type ReactNode } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { usePersonalization } from "@/context/PersonalizationContext";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";
import type { TranslationKey } from "@/i18n/en";
import {
  Home, Compass, Bell, MessageCircle, User, Plus,
  Gamepad2, Settings, Crown, Sparkles,
  Heart, BookOpen, Globe, Trophy, LogOut,
  Menu, X, Search, Image, Music, Users,
} from "lucide-react";

const NAV: { to: string; icon: ElementType; key: TranslationKey }[] = [
  { to: "/kingdom",       icon: Globe,         key: "kingdom" },
  { to: "/home",          icon: Home,          key: "sanctuary" },
  { to: "/journey",       icon: User,          key: "journey" },
  { to: "/relationships", icon: Heart,         key: "relationships" },
  { to: "/creations",     icon: BookOpen,      key: "creations" },
  { to: "/cassie-guide",  icon: Sparkles,      key: "cassie" },
  { to: "/impact",        icon: Trophy,        key: "impact" },
  { to: "/explore",       icon: Compass,       key: "explore" },
  { to: "/notifications", icon: Bell,          key: "notifications" },
  { to: "/messages",      icon: MessageCircle, key: "messages" },
  { to: "/games",         icon: Gamepad2,      key: "games" },
  { to: "/settings",      icon: Settings,      key: "settings" },
];

const EXTRA_MOBILE_LINKS = [
  { to: "/friends", label: "Friends", icon: Users },
  { to: "/albums", label: "Photo Albums", icon: Image },
  { to: "/music", label: "Cosmic Radio", icon: Music },
  { to: "/invite", label: "Invite Friends", icon: Users },
] as const;

function NavItem({ to, icon: Icon, label, collapsed = false }: { to: string; icon: ElementType; label: string; collapsed?: boolean }) {
  return (
    <NavLink
      to={to}
      aria-label={label}
      className={({ isActive }) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors duration-150 group
         ${isActive
           ? "bg-[hsl(var(--surface-2))] text-foreground"
           : "text-muted-foreground hover:bg-[hsl(var(--surface-2))] hover:text-foreground"
         }`
      }
    >
      <Icon size={20} className="flex-shrink-0" aria-hidden="true" />
      {!collapsed && <span className="text-sm font-medium hidden lg:block">{label}</span>}
    </NavLink>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth();
  const { t } = useLanguage();
  const { personalization } = usePersonalization();
  const navigate = useNavigate();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const layoutPrefs = personalization.dashboard_layout;
  const showDesktopSidebar = layoutPrefs.sidebarVisible && layoutPrefs.navLayout !== "top";
  const sidebarCollapsed = layoutPrefs.sidebarCollapsed;
  const densityPadding =
    layoutPrefs.density === "compact"
      ? "px-2 sm:px-4 lg:px-6"
      : layoutPrefs.density === "spacious"
        ? "px-4 sm:px-8 lg:px-16 xl:px-20"
        : "px-3 sm:px-6 lg:px-10 xl:px-14";

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  return (
    <div className={`min-h-screen bg-background flex flex-col ${layoutPrefs.navLayout === "top" ? "md:flex-col" : "md:flex-row"} overflow-x-hidden`}>
      {/* ── Mobile Sticky Top Bar (mobile-first) ── */}
      <header className="md:hidden sticky top-0 z-40 w-full bg-background/95 backdrop-blur border-b border-border/60 safe-area-pt">
        <div className="flex items-center justify-between h-14 px-3">
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            aria-label={drawerOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={drawerOpen}
            className="flex items-center justify-center w-11 h-11 rounded-xl text-foreground hover:bg-[hsl(var(--surface-2))]"
          >
            {drawerOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <button
            type="button"
            onClick={() => navigate("/home")}
            className="flex items-center gap-2 min-h-[44px] px-2"
          >
            <div className="w-7 h-7 rounded-lg border border-primary/40 text-primary flex items-center justify-center font-orbitron font-bold text-xs">
              H
            </div>
            <span className="font-orbitron font-bold text-sm text-foreground truncate">
              House of Ravana
            </span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => navigate("/search")}
              aria-label="Search"
              className="flex items-center justify-center w-11 h-11 rounded-xl text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--surface-2))]"
            >
              <Search size={18} />
            </button>
            <button
              type="button"
              onClick={() => navigate("/messages")}
              aria-label="Messages"
              className="flex items-center justify-center w-11 h-11 rounded-xl text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--surface-2))]"
            >
              <MessageCircle size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* ── Mobile Slide-Out Navigation Drawer ── */}
      {drawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label="Dismiss menu overlay"
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 bg-black/60"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation drawer"
            className="relative z-10 w-72 max-w-[85vw] h-full bg-background border-r border-border flex flex-col p-4 overflow-y-auto safe-area-pt safe-area-pb"
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-border/60">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg border border-primary/40 text-primary flex items-center justify-center font-orbitron font-bold text-sm shrink-0">
                  H
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{profile?.display_name || profile?.username || "Sanctuary"}</p>
                  {profile?.username && <p className="text-xs text-muted-foreground truncate">@{profile.username}</p>}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close drawer"
                className="flex items-center justify-center w-11 h-11 rounded-xl text-muted-foreground hover:text-foreground"
              >
                <X size={18} />
              </button>
            </div>

            <nav aria-label="Mobile drawer navigation" className="flex flex-col gap-1 flex-1">
              {NAV.map(({ to, icon: Icon, key }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 min-h-[44px] rounded-xl text-sm font-medium transition-colors ${
                      isActive ? "bg-[hsl(var(--surface-2))] text-foreground" : "text-muted-foreground hover:text-foreground"
                    }`
                  }
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{t(key)}</span>
                </NavLink>
              ))}
              {EXTRA_MOBILE_LINKS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 min-h-[44px] rounded-xl text-sm font-medium transition-colors ${
                      isActive ? "bg-[hsl(var(--surface-2))] text-foreground" : "text-muted-foreground hover:text-foreground"
                    }`
                  }
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{label}</span>
                </NavLink>
              ))}
              {(profile?.is_admin || profile?.is_moderator) && (
                <NavLink
                  to="/admin"
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 min-h-[44px] rounded-xl text-sm font-medium transition-colors ${
                      isActive ? "bg-[hsl(var(--surface-2))] text-foreground" : "text-muted-foreground hover:text-foreground"
                    }`
                  }
                >
                  <Crown size={18} aria-hidden="true" />
                  <span>{t("admin")}</span>
                </NavLink>
              )}
            </nav>

            <div className="pt-3 mt-3 border-t border-border/60 space-y-2">
              <button
                type="button"
                onClick={() => navigate("/settings/profile")}
                className="w-full flex items-center gap-3 px-3 min-h-[44px] rounded-xl text-sm text-muted-foreground hover:bg-[hsl(var(--surface-2))] hover:text-foreground"
              >
                <User size={18} aria-hidden="true" />
                <span>{t("editProfile")}</span>
              </button>
              <button
                type="button"
                onClick={() => void signOut()}
                className="w-full flex items-center gap-3 px-3 min-h-[44px] rounded-xl text-sm text-red-400 hover:bg-red-500/10"
              >
                <LogOut size={18} aria-hidden="true" />
                <span>{t("signOut")}</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* ── Optional Top Navigation Layout (Desktop) ── */}
      {layoutPrefs.navLayout === "top" && (
        <header
          aria-label="Top navigation"
          style={{ backgroundColor: "var(--hor-nav-bg, hsl(var(--background)))" }}
          className="hidden md:flex items-center justify-between gap-4 border-b border-border/50 px-6 h-14 sticky top-0 z-40 w-full"
        >
          <button
            type="button"
            onClick={() => navigate("/home")}
            className="flex items-center gap-2 font-orbitron font-bold text-sm text-foreground shrink-0"
          >
            <div className="w-7 h-7 rounded-lg border border-primary/40 text-primary flex items-center justify-center text-xs">
              H
            </div>
            <span>House of Ravana</span>
          </button>
          <nav className="flex items-center gap-1 overflow-x-auto">
            {NAV.slice(0, 8).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                    isActive ? "bg-[hsl(var(--surface-2))] text-foreground" : "text-muted-foreground hover:text-foreground"
                  }`
                }
              >
                {t(item.key)}
              </NavLink>
            ))}
            {(profile?.is_admin || profile?.is_moderator) && (
              <NavLink
                to="/admin"
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-cosmic-gold whitespace-nowrap"
              >
                {t("admin")}
              </NavLink>
            )}
          </nav>
          <button
            type="button"
            onClick={() => navigate("/settings/profile")}
            className="flex items-center gap-2 shrink-0"
          >
            <AnonymousAvatar username={profile?.username} avatarUrl={profile?.avatar_url} size={30} />
          </button>
        </header>
      )}

      {/* ── Desktop & Tablet Sidebar ── */}
      {showDesktopSidebar && (
        <aside
          aria-label="Main sidebar"
          style={{ backgroundColor: "var(--hor-sidebar-bg, hsl(var(--background)))" }}
          className={`hidden md:flex flex-col ${
            sidebarCollapsed ? "w-16" : "w-16 lg:w-60"
          } min-h-screen border-r border-border/50 px-2 py-4 gap-1 sticky top-0 h-screen overflow-y-auto shrink-0`}
        >
          <div className="flex items-center gap-2 px-3 py-2 mb-4">
            <div className="w-8 h-8 rounded-lg border border-primary/40 text-primary flex items-center justify-center font-orbitron font-bold text-sm shrink-0">
              H
            </div>
            {!sidebarCollapsed && (
              <span className="font-bold text-lg hidden lg:block text-foreground truncate">
                House of Ravana
              </span>
            )}
          </div>

          <nav aria-label="Primary navigation" className="flex flex-col gap-0.5 flex-1">
            {NAV.map((item) => (
              <NavItem key={item.to} to={item.to} icon={item.icon} label={t(item.key)} collapsed={sidebarCollapsed} />
            ))}
            {(profile?.is_admin || profile?.is_moderator) && (
              <NavItem to="/admin" icon={Crown} label={t("admin")} collapsed={sidebarCollapsed} />
            )}
          </nav>

          <button
            onClick={() => navigate("/create")}
            aria-label={t("create")}
            className="flex items-center justify-center gap-2 mx-1 py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors mb-2"
          >
            <Plus size={18} />
            {!sidebarCollapsed && <span className="hidden lg:block">{t("create")}</span>}
          </button>

          <div
            role="button"
            tabIndex={0}
            aria-label="Profile settings"
            className="flex items-center gap-2 px-2 py-2 rounded-xl hover:bg-[hsl(var(--surface-2))] cursor-pointer"
            onClick={() => navigate("/settings/profile")}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                navigate("/settings/profile");
              }
            }}
          >
            <AnonymousAvatar username={profile?.username} avatarUrl={profile?.avatar_url} size={32} />
            {!sidebarCollapsed && (
              <>
                <div className="hidden lg:block overflow-hidden">
                  <p className="text-xs font-semibold truncate">{profile?.display_name || profile?.username}</p>
                  <p className="text-xs text-muted-foreground truncate">@{profile?.username}</p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); signOut(); }}
                  className="ml-auto hidden lg:flex p-1 rounded hover:bg-[hsl(var(--surface-2))] text-muted-foreground hover:text-foreground"
                  aria-label="Sign out"
                >
                  <LogOut size={14} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </aside>
      )}

      {/* ── Main content ── */}
      <main className={`flex-1 min-w-0 pb-24 md:pb-6 ${densityPadding}`}>
        {children}
      </main>

      {/* ── Mobile Bottom Nav (< md only, prevents tablet overlap) ── */}
      <nav aria-label="Mobile navigation" className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background/95 backdrop-blur border-t border-border/50 safe-area-pb">
        <div className="flex items-center justify-around px-1 py-1.5 max-w-lg mx-auto">
          {[
            { to: "/home",          icon: Home,         label: "Home" },
            { to: "/explore",       icon: Compass,      label: "Explore" },
            { to: "/create",        icon: Plus,         label: "Create", special: true },
            { to: "/notifications", icon: Bell,         label: "Alerts" },
            { to: "/profile",       icon: User,         label: "Profile" },
          ].map(({ to, icon: Icon, label, special }) => (
            <NavLink key={to} to={to} className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-0.5 min-w-[52px] min-h-[48px] px-2 rounded-xl transition-colors
               ${!special && isActive ? "text-foreground" : !special ? "text-muted-foreground" : ""}`
            }>
              {special ? (
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
                  <Icon size={20} className="text-primary-foreground" />
                </div>
              ) : (
                <Icon size={20} />
              )}
              <span className="text-[11px] font-medium leading-none">{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
