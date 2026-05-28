import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

// ─── Types ────────────────────────────────────────────────────────────────────
interface Profile {
  user_id:         string;
  username:        string;
  display_name:    string | null;
  avatar_url:      string | null;
  bio:             string | null;
  is_admin:        boolean;
  is_banned:       boolean;
  ban_reason:      string | null;
  followers_count: number;
  following_count: number;
  posts_count:     number;
  language:        string;
  theme:           string;
}

interface AuthContextType {
  user:           User | null;
  session:        Session | null;
  profile:        Profile | null;
  loading:        boolean;
  isBanned:       boolean;
  signOut:        () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null, session: null, profile: null, loading: true, isBanned: false,
  signOut: async () => {}, refreshProfile: async () => {},
});

export const useAuth = () => useContext(AuthContext);

// ─── Provider ─────────────────────────────────────────────────────────────────
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user,    setUser]    = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (userId: string): Promise<void> => {
    try {
      const { data, error } = await supabase
        .from("profiles").select("*").eq("user_id", userId).single();
      if (!error && data) {
        setProfile(data as Profile);
        return;
      }
    } catch {
      // non-fatal
    }
    setProfile(null);
  }, []);

  const refreshProfile = useCallback(async (): Promise<void> => {
    if (user) await fetchProfile(user.id);
  }, [user, fetchProfile]);

  const signOut = useCallback(async (): Promise<void> => {
    await supabase.auth.signOut();
    setUser(null); setSession(null); setProfile(null);
  }, []);

  useEffect(() => {
    const loadSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        await fetchProfile(session.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    };

    loadSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setLoading(true);
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        await fetchProfile(session.user.id);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [fetchProfile]);

  const isBanned = profile?.is_banned ?? false;

  return (
    <AuthContext.Provider value={{ user, session, profile, loading, isBanned, signOut, refreshProfile }}>
      {/* Show ban notice if user is banned */}
      {isBanned ? (
        <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center px-6">
          <div className="text-5xl mb-4">🚫</div>
          <h1 className="text-2xl font-bold mb-2">Account Suspended</h1>
          <p className="text-muted-foreground mb-2 max-w-sm">
            Your account has been suspended for violating our community guidelines.
          </p>
          {profile?.ban_reason && (
            <p className="text-sm text-muted-foreground mb-6 max-w-sm">
              Reason: <span className="text-foreground">{profile.ban_reason}</span>
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            If you believe this is a mistake, contact{" "}
            <a href="mailto:support@anking.app" className="text-primary hover:underline">
              support@anking.app
            </a>
          </p>
          <button onClick={signOut}
            className="mt-6 px-5 py-2 rounded-full border border-border text-sm hover:bg-muted transition-colors">
            Sign Out
          </button>
        </div>
      ) : children}
    </AuthContext.Provider>
  );
};
