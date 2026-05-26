import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { useAuth } from "./AuthContext";
import { supabase } from "@/integrations/supabase/client";

// ─── Types ────────────────────────────────────────────────────────────────────
type Theme = "dark" | "light" | "midnight" | "aurora" | "sakura";

interface ThemeContextType {
  theme: Theme;
  setTheme: (t: Theme) => void;
}

// ─── Module-level theme variables (never recreated) ───────────────────────────
const THEME_VARS: Record<Theme, Record<string, string>> = {
  dark:     { "--background": "222 20% 6%",  "--foreground": "210 40% 96%", "--primary": "174 100% 48%", "--neon-glow": "174 100% 48%", "--neon-secondary": "270 80% 65%" },
  light:    { "--background": "0 0% 98%",    "--foreground": "222 20% 6%",  "--primary": "174 80% 35%",  "--neon-glow": "174 80% 35%",  "--neon-secondary": "270 60% 55%" },
  midnight: { "--background": "240 30% 5%",  "--foreground": "240 20% 95%", "--primary": "240 80% 65%",  "--neon-glow": "240 80% 65%",  "--neon-secondary": "280 80% 65%" },
  aurora:   { "--background": "200 30% 5%",  "--foreground": "200 20% 95%", "--primary": "160 80% 50%",  "--neon-glow": "160 80% 50%",  "--neon-secondary": "200 80% 60%" },
  sakura:   { "--background": "340 20% 8%",  "--foreground": "340 20% 96%", "--primary": "340 80% 65%",  "--neon-glow": "340 80% 65%",  "--neon-secondary": "300 60% 65%" },
};

// ─── Pure helper — defined outside component so useEffect deps are stable ─────
function applyTheme(t: Theme): void {
  const vars = THEME_VARS[t] ?? THEME_VARS.dark;
  const root = document.documentElement;
  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  root.classList.toggle("dark", t !== "light");
}

// ─── Context ──────────────────────────────────────────────────────────────────
const ThemeContext = createContext<ThemeContextType>({ theme: "dark", setTheme: () => {} });
export const useTheme = () => useContext(ThemeContext);

// ─── Provider ─────────────────────────────────────────────────────────────────
export const ThemeProvider = ({ children }: { children: ReactNode }) => {
  const { user, profile } = useAuth();
  const [theme, setThemeState] = useState<Theme>(
    (localStorage.getItem("theme") as Theme) || "dark"
  );

  // Apply theme on mount
  useEffect(() => { applyTheme(theme); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync from Supabase profile once it loads
  useEffect(() => {
    if (!profile?.theme) return;
    const t = profile.theme as Theme;
    if (t !== theme) {
      setThemeState(t);
      applyTheme(t);
    }
  }, [profile?.theme]); // eslint-disable-line react-hooks/exhaustive-deps

  const setTheme = useCallback(async (t: Theme): Promise<void> => {
    setThemeState(t);
    localStorage.setItem("theme", t);
    applyTheme(t);
    if (user?.id) {
      await supabase.from("profiles").update({ theme: t }).eq("user_id", user.id);
    }
  }, [user?.id]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};
