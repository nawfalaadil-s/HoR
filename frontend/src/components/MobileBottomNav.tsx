import { NavLink, useLocation } from "react-router-dom";
import { Home, Compass, Swords, Sparkles, User, type LucideIcon } from "lucide-react";
import { useMobileChrome } from "@/context/MobileChromeContext";
import { triggerTapHaptic } from "@/services/haptics";

interface NavDestination {
  to: string;
  label: string;
  icon: LucideIcon;
  match: (pathname: string) => boolean;
  isAccent?: boolean;
}

const DESTINATIONS: NavDestination[] = [
  {
    to: "/home",
    label: "Home",
    icon: Home,
    match: (p) => p === "/" || p === "/home" || p === "/sanctuary" || p === "/dashboard",
  },
  {
    to: "/explore",
    label: "Explore",
    icon: Compass,
    match: (p) =>
      p.startsWith("/explore") ||
      p.startsWith("/search") ||
      p.startsWith("/guilds") ||
      (p.startsWith("/kingdom") && !p.startsWith("/kingdom/quest-grounds")),
  },
  {
    to: "/kingdom/quest-grounds",
    label: "Quests",
    icon: Swords,
    match: (p) =>
      p.startsWith("/kingdom/quest-grounds") ||
      p.startsWith("/games") ||
      p.startsWith("/achievements") ||
      p.startsWith("/leaderboards"),
  },
  {
    to: "/cassie-guide",
    label: "Cassie",
    icon: Sparkles,
    match: (p) => p === "/cassie-guide" || p === "/cassie",
    isAccent: true,
  },
  {
    to: "/profile",
    label: "Profile",
    icon: User,
    match: (p) =>
      p.startsWith("/profile") ||
      p.startsWith("/settings") ||
      p === "/privacy" ||
      p === "/security" ||
      p === "/accessibility" ||
      p === "/theme" ||
      p === "/language",
  },
];

export function MobileBottomNav() {
  const { pathname } = useLocation();
  const { hideBottomNav, isKeyboardOpen } = useMobileChrome();

  if (hideBottomNav || isKeyboardOpen) {
    return null;
  }

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B0C10]/95 backdrop-blur-md border-t border-border/70 safe-area-pb"
    >
      <div className="flex items-center justify-around px-1.5 py-1.5 max-w-lg mx-auto">
        {DESTINATIONS.map(({ to, label, icon: Icon, match, isAccent }) => {
          const active = match(pathname);
          return (
            <NavLink
              key={to}
              to={to}
              onClick={() => void triggerTapHaptic()}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              className={`relative flex flex-col items-center justify-center gap-1 min-w-[56px] min-h-[48px] px-2.5 py-1 rounded-xl transition-colors duration-150 touch-manipulation ${
                active
                  ? "text-cosmic-gold"
                  : "text-muted-foreground hover:text-foreground active:text-cosmic-gold"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0.5 h-0.5 w-6 rounded-full bg-gradient-to-r from-[#9D7FEA] to-[#E8DCC4]"
                />
              )}
              {isAccent ? (
                <span
                  className={`flex items-center justify-center w-8 h-8 rounded-xl border transition-colors ${
                    active
                      ? "bg-[#9D7FEA]/20 border-[#9D7FEA]/50 text-[#E8DCC4]"
                      : "bg-[hsl(var(--surface-2))] border-border text-muted-foreground"
                  }`}
                >
                  <Icon size={17} aria-hidden="true" />
                </span>
              ) : (
                <Icon
                  size={20}
                  aria-hidden="true"
                  className={active ? "text-cosmic-gold" : undefined}
                />
              )}
              <span className="text-[11px] font-medium leading-none tracking-tight">{label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
