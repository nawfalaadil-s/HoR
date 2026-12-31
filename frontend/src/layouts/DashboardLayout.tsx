// Developer: Nawfal Aadil S (Co-Founder)
import { useState, useEffect, type ElementType, type ReactNode } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { usePersonalization } from "@/context/PersonalizationContext";
import { AnonymousAvatar } from "@/components/AnonymousAvatar";
import { BrandLogo } from "@/components/BrandLogo";
import type { TranslationKey } from "@/i18n/en";
import {
  Home,
  Compass,
  Bell,
  MessageCircle,
  User,
  Plus,
  Gamepad2,
  Settings,
  Crown,
  Sparkles,
  Heart,
  BookOpen,
  Globe,
  Trophy,
  LogOut,
  Menu,
  X,
  Search,
  Image,
  Flame,
  Music,
  Users,
  Palette,
} from "lucide-react";

interface NavEntry {
  to: string;
  icon: ElementType;
  key: TranslationKey;
}

const NAV_GROUPS: { title: string; items: NavEntry[] }[] = [
  {
    title: "Sanctuary",
    items: [
      { to: "/home", icon: Home, key: "sanctuary" },
      { to: "/kingdom", icon: Globe, key: "kingdom" },
      { to: "/journey", icon: User, key: "journey" },
      { to: "/cassie-guide", icon: Sparkles, key: "cassie" },
    ],
  },
  {
    title: "Community",
    items: [
      { to: "/feed", icon: Flame, key: "feed" },
      { to: "/creations", icon: BookOpen, key: "creations" },
      { to: "/relationships", icon: Heart, key: "relationships" },
      { to: "/explore", icon: Compass, key: "explore" },
      { to: "/messages", icon: MessageCircle, key: "messages" },
      { to: "/notifications", icon: Bell, key: "notifications" },
    ],
  },
  {
    title: "Play & System",
    items: [
      { to: "/games", icon: Gamepad2, key: "games" },
      { to: "/impact", icon: Trophy, key: "impact" },
      { to: "/settings", icon: Settings, key: "settings" },
    ],
  },
];

const NAV: NavEntry[] = NAV_GROUPS.flatMap((g) => g.items);

const EXTRA_MOBILE_LINKS = [
  { to: "/friends", label: "Friends", icon: Users },
  { to: "/albums", label: "Photo Albums", icon: Image },
  { to: "/music", label: "Cosmic Radio", icon: Music },
  { to: "/invite", label: "Invite Friends", icon: Users },
] as const;

function NavItem({
  to,
  icon: Icon,
  label,
  collapsed = false,
}: {
  to: string;
  icon: ElementType;
  label: string;
  collapsed?: boolean;
}) {
  return (
    <NavLink
      to={to}
      aria-label={label}
      className={({ isActive }) =>
        `relative flex items-center gap-3 px-3 py-2 rounded-xl transition-all duration-150 group
         ${
           isActive
             ? "bg-gradient-to-r from-[hsl(var(--secondary)/0.75)] to-[hsl(var(--primary)/0.14)] text-foreground font-semibold border border-[hsl(var(--primary)/0.45)] shadow-[0_2px_12px_-4px_rgba(212,175,99,0.35)]"
             : "text-muted-foreground border border-transparent hover:bg-[hsl(var(--surface-2))] hover:border-[hsl(var(--primary)/0.2)] hover:text-foreground"
         }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            size={18}
            className={`flex-shrink-0 transition-colors ${
              isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
            }`}
            aria-hidden="true"
          />
          {!collapsed && <span className="text-[13px] hidden lg:block truncate">{label}</span>}
        </>
      )}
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
      ? "px-3 sm:px-5 lg:px-6"
      : layoutPrefs.density === "spacious"
        ? "px-4 sm:px-8 lg:px-14 xl:px-20"
        : "px-4 sm:px-6 lg:px-10 xl:px-12";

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
    <div
      className={`min-h-screen cosmic-bg flex flex-col ${
        layoutPrefs.navLayout === "top" ? "md:flex-col" : "md:flex-row"
      } overflow-x-hidden`}
    >
      {/* ── Mobile Sticky Top Bar ── */}
      <header className="md:hidden sticky top-0 z-40 w-full bg-background/90 backdrop-blur-md border-b border-border/70 safe-area-pt">
        <div className="flex items-center justify-between h-14 px-3">
          <button
            type="button"
            onClick={() => setDrawerOpen((v) => !v)}
            aria-label={drawerOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={drawerOpen}
            className="flex items-center justify-center w-11 h-11 rounded-xl text-foreground hover:bg-[hsl(var(--surface-2))] transition-colors"
          >
            {drawerOpen ? <X size={20} /> : <Menu size={20} />}
          </button>

          <button
            type="button"
            onClick={() => navigate("/home")}
            className="flex items-center gap-2 min-h-[44px] px-2"
          >
            <BrandLogo variant="secondary" surface="dark" className="h-8" alt="" />
            <span className="font-display font-bold text-sm tracking-tight text-foreground truncate">
              House of Ravana
            </span>
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => navigate("/search")}
              aria-label="Search"
              className="flex items-center justify-center w-11 h-11 rounded-xl text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--surface-2))] transition-colors"
            >
              <Search size={18} />
            </button>
            <button
              type="button"
              onClick={() => navigate("/messages")}
              aria-label="Messages"
              className="flex items-center justify-center w-11 h-11 rounded-xl text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--surface-2))] transition-colors"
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
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation drawer"
            className="relative z-10 w-72 max-w-[85vw] h-full bg-background border-r border-border flex flex-col p-4 overflow-y-auto safe-area-pt safe-area-pb shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-border/70">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-primary/15 border border-primary/35 text-primary flex items-center justify-center font-display font-bold text-sm shrink-0">
                  H
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {profile?.display_name || profile?.username || "Sanctuary"}
                  </p>
                  {profile?.username && (
                    <p className="text-xs text-muted-foreground truncate">@{profile.username}</p>
                  )}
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
                      isActive
                        ? "bg-primary/12 text-foreground border border-primary/25"
                        : "text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--surface-2))]"
                    }`
                  }
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{t(key)}</span>
                </NavLink>
              ))}
              <div className="my-2 border-t border-border/60" />
              {EXTRA_MOBILE_LINKS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 min-h-[44px] rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-primary/12 text-foreground border border-primary/25"
                        : "text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--surface-2))]"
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
                      isActive
                        ? "bg-primary/12 text-foreground border border-primary/25"
                        : "text-muted-foreground hover:text-foreground"
                    }`
                  }
                >
                  <Crown size={18} aria-hidden="true" />
                  <span>{t("admin")}</span>
                </NavLink>
              )}
            </nav>

            <div className="pt-3 mt-3 border-t border-border/70 space-y-1.5">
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
                className="w-full flex items-center gap-3 px-3 min-h-[44px] rounded-xl text-sm text-destructive hover:bg-destructive/10"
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
          className="hidden md:flex items-center justify-between gap-4 border-b border-border/70 px-6 h-14 sticky top-0 z-40 w-full backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => navigate("/home")}
            className="flex items-center gap-2.5 font-display font-bold text-sm text-foreground shrink-0"
          >
            <BrandLogo variant="secondary" surface="dark" className="h-8" alt="" />
            <span>House of Ravana</span>
          </button>
          <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {NAV.slice(0, 8).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    isActive
                      ? "bg-primary/12 text-foreground border border-primary/25"
                      : "text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--surface-2))]"
                  }`
                }
              >
                {t(item.key)}
              </NavLink>
            ))}
            {(profile?.is_admin || profile?.is_moderator) && (
              <NavLink
                to="/admin"
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-primary whitespace-nowrap"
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
          style={{ backgroundColor: "var(--hor-sidebar-bg, hsl(var(--surface-1)))" }}
          className={`hidden md:flex flex-col ${
            sidebarCollapsed ? "w-[68px]" : "w-[68px] lg:w-64"
          } min-h-screen border-r border-[hsl(var(--primary)/0.22)] bg-gradient-to-b from-[hsl(var(--surface-1))] via-[hsl(var(--background))] to-[hsl(var(--surface-1))] px-2.5 py-4 gap-3 sticky top-0 h-screen overflow-y-auto custom-scroll shrink-0 shadow-[4px_0_24px_-12px_rgba(0,0,0,0.6)]`}
        >
          <button
            type="button"
            onClick={() => navigate("/home")}
            className={`flex items-center gap-2.5 rounded-xl hover:bg-[hsl(var(--surface-2))] transition-colors text-left ${
              sidebarCollapsed ? "justify-center px-1 py-2" : "px-2.5 py-1.5"
            }`}
          >
            <BrandLogo variant="secondary" surface="dark" className={sidebarCollapsed ? "w-11 h-auto" : "h-8"} alt="" />
            {!sidebarCollapsed && (
              <div className="hidden lg:block min-w-0">
                <p className="font-display font-bold text-sm tracking-wide text-foreground truncate">
                  House of Ravana
                </p>
                <p className="text-[11px] text-primary/85 tracking-wider uppercase truncate">✦ Digital Sanctuary</p>
              </div>
            )}
          </button>

          <button
            onClick={() => navigate("/create")}
            aria-label={t("create")}
            className="flex items-center justify-center gap-2 mx-0.5 py-2.5 px-3 rounded-xl bg-gradient-to-b from-[#DFBD73] via-[#C6A15B] to-[#A9823C] text-[#1A0E1B] border border-[#F2DAA0]/60 font-display font-bold text-sm hover:brightness-105 active:scale-[0.99] transition-all shadow-[0_4px_16px_-4px_rgba(198,161,91,0.45)]"
          >
            <Plus size={17} />
            {!sidebarCollapsed && <span className="hidden lg:block">{t("create")}</span>}
          </button>

          <nav aria-label="Primary navigation" className="flex flex-col gap-4 flex-1">
            {NAV_GROUPS.map((group) => (
              <div key={group.title} className="space-y-0.5">
                {!sidebarCollapsed && (
                  <p className="hidden lg:block px-3 pb-1 text-[10px] font-display uppercase tracking-[0.14em] text-primary/75">
                    ◆ {group.title}
                  </p>
                )}
                {group.items.map((item) => (
                  <NavItem
                    key={item.to}
                    to={item.to}
                    icon={item.icon}
                    label={t(item.key)}
                    collapsed={sidebarCollapsed}
                  />
                ))}
              </div>
            ))}
            {(profile?.is_admin || profile?.is_moderator) && (
              <div className="space-y-0.5 pt-2 border-t border-border/60">
                <NavItem to="/admin" icon={Crown} label={t("admin")} collapsed={sidebarCollapsed} />
              </div>
            )}
          </nav>

          <div
            role="button"
            tabIndex={0}
            aria-label="Profile settings"
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl border border-border/60 bg-background/40 hover:bg-[hsl(var(--surface-2))] cursor-pointer transition-colors"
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
                <div className="hidden lg:block overflow-hidden min-w-0">
                  <p className="text-xs font-semibold truncate text-foreground">
                    {profile?.display_name || profile?.username}
                  </p>
                  <p className="text-[11px] text-muted-foreground truncate">@{profile?.username}</p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    signOut();
                  }}
                  className="ml-auto hidden lg:flex p-1.5 rounded-lg hover:bg-[hsl(var(--surface-3))] text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="Sign out"
                >
                  <LogOut size={14} aria-hidden="true" />
                </button>
              </>
            )}
          </div>
        </aside>
      )}

      {/* ── Main Content Area with Subtle Desktop Utility Bar ── */}
      <div className="flex-1 min-w-0 flex flex-col">
        {layoutPrefs.navLayout !== "top" && (
          <div className="hidden md:flex items-center justify-between h-13 py-2.5 px-6 lg:px-10 border-b border-border/50 bg-background/70 backdrop-blur-sm sticky top-0 z-30">
            <button
              type="button"
              onClick={() => navigate("/search")}
              className="inline-flex items-center gap-2.5 rounded-xl border border-border/70 bg-card/80 px-3.5 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:border-[hsl(var(--line-strong))] transition-colors w-64 lg:w-80"
            >
              <Search size={14} aria-hidden="true" />
              <span>Search people, creations, guilds...</span>
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => navigate("/theme")}
                aria-label="Theme Studio"
                title="Theme Studio"
                className="flex items-center justify-center w-9 h-9 rounded-xl text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--surface-2))] transition-colors"
              >
                <Palette size={16} />
              </button>
              <button
                type="button"
                onClick={() => navigate("/notifications")}
                aria-label="Notifications"
                title="Notifications"
                className="flex items-center justify-center w-9 h-9 rounded-xl text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--surface-2))] transition-colors"
              >
                <Bell size={16} />
              </button>
              <button
                type="button"
                onClick={() => navigate("/messages")}
                aria-label="Messages"
                title="Messages"
                className="flex items-center justify-center w-9 h-9 rounded-xl text-muted-foreground hover:text-foreground hover:bg-[hsl(var(--surface-2))] transition-colors"
              >
                <MessageCircle size={16} />
              </button>
              <button
                type="button"
                onClick={() => navigate("/profile")}
                aria-label="Your profile"
                className="ml-1 flex items-center gap-2 rounded-xl border border-border/60 bg-card px-2.5 py-1 hover:border-[hsl(var(--line-strong))] transition-colors"
              >
                <AnonymousAvatar username={profile?.username} avatarUrl={profile?.avatar_url} size={24} />
                <span className="text-xs font-medium text-foreground hidden lg:inline max-w-[110px] truncate">
                  {profile?.display_name || profile?.username || "Profile"}
                </span>
              </button>
            </div>
          </div>
        )}

        <main className={`flex-1 min-w-0 pb-24 md:pb-8 ${densityPadding}`}>{children}</main>
      </div>

      {/* ── Mobile Bottom Nav (< md only) ── */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background/92 backdrop-blur-md border-t border-border/70 safe-area-pb"
      >
        <div className="flex items-center justify-around px-1 py-1.5 max-w-lg mx-auto">
          {[
            { to: "/home", icon: Home, label: "Home" },
            { to: "/explore", icon: Compass, label: "Explore" },
            { to: "/create", icon: Plus, label: "Create", special: true },
            { to: "/notifications", icon: Bell, label: "Alerts" },
            { to: "/profile", icon: User, label: "Profile" },
          ].map(({ to, icon: Icon, label, special }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center gap-0.5 min-w-[52px] min-h-[48px] px-2 rounded-xl transition-colors
                 ${!special && isActive ? "text-primary" : !special ? "text-muted-foreground" : ""}`
              }
            >
              {special ? (
                <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center shadow-sm">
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
