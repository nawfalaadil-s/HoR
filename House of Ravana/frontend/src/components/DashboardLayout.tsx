import { type ElementType, type ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import type { TranslationKey } from "@/i18n/en";
import {
  Home, Compass, Bell, MessageCircle, User, Plus,
  Gamepad2, Settings, Crown, Sparkles,
  Heart, BookOpen, Globe, Trophy, LogOut,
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

function NavItem({ to, icon: Icon, label }: { to: string; icon: ElementType; label: string }) {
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
      <span className="text-sm font-medium hidden lg:block">{label}</span>
    </NavLink>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { profile, signOut } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex overflow-x-hidden">
      {/* ── Desktop Sidebar ── */}
      <aside aria-label="Main sidebar" className="hidden md:flex flex-col w-16 lg:w-60 min-h-screen border-r border-border/50 px-2 py-4 gap-1 sticky top-0 h-screen overflow-y-auto shrink-0">
        {/* Wordmark */}
        <div className="flex items-center gap-2 px-3 py-2 mb-4">
          <div className="w-8 h-8 rounded-lg border border-primary/40 text-primary flex items-center justify-center font-orbitron font-bold text-sm">
            H
          </div>
          <span className="font-bold text-lg hidden lg:block text-foreground">
            House of Ravana
          </span>
        </div>

        {/* Nav items */}
        <nav aria-label="Primary navigation" className="flex flex-col gap-0.5 flex-1">
          {NAV.map((item) => (
            <NavItem key={item.to} to={item.to} icon={item.icon} label={t(item.key)} />
          ))}
          {profile?.is_admin && (
            <NavItem to="/admin" icon={Crown} label={t("admin")} />
          )}
        </nav>

        {/* One filled action */}
        <button
          onClick={() => navigate("/create")}
          aria-label={t("create")}
          className="flex items-center justify-center gap-2 mx-1 py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 transition-colors mb-2"
        >
          <Plus size={18} />
          <span className="hidden lg:block">{t("create")}</span>
        </button>

        {/* User mini-profile */}
        <div
          role="button"
          tabIndex={0}
          aria-label="Profile settings"
          className="flex items-center gap-2 px-2 py-2 rounded-xl hover:bg-[hsl(var(--surface-2))] cursor-pointer"
          onClick={() => navigate("/settings/profile")}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              navigate("/settings/profile");
            }
          }}
        >
          <div className="w-8 h-8 rounded-full bg-[hsl(var(--surface-2))] flex items-center justify-center overflow-hidden shrink-0">
            {profile?.avatar_url
              ? <img src={profile.avatar_url} className="w-full h-full object-cover" alt="" />
              : <User size={16} className="text-muted-foreground" />
            }
          </div>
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
        </div>
      </aside>

      {/* ── Main content ── */}
      <main className="flex-1 min-w-0 pb-20 md:pb-0 px-4 md:px-6 lg:px-12 xl:px-16">
        {children}
      </main>

      {/* ── Mobile Bottom Nav ── */}
      <nav aria-label="Mobile navigation" className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-background border-t border-border/50 safe-area-pb">
        <div className="flex items-center justify-around px-1 py-1.5 max-w-lg mx-auto">
          {[
            { to: "/home",          icon: Home,         label: "Home" },
            { to: "/explore",       icon: Compass,      label: "Explore" },
            { to: "/create",        icon: Plus,         label: "Create", special: true },
            { to: "/notifications", icon: Bell,         label: "Alerts" },
            { to: "/profile",       icon: User,         label: "Profile" },
          ].map(({ to, icon: Icon, label, special }) => (
            <NavLink key={to} to={to} className={({ isActive }) =>
              `relative flex flex-col items-center justify-center gap-0.5 w-14 h-14 rounded-xl transition-colors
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
