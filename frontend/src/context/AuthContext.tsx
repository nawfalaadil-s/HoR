// Developer: Nawfal Aadil S (Co-Founder)
import { createContext, useContext, useEffect, useState, useCallback, useRef, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { Session, User } from "@supabase/supabase-js";
import { supabase, isSupabaseConfigured } from "@/services/supabaseClient";
import { SELF_PROFILE_COLUMNS } from "@/utils/profileSelect";
import { setInMemoryAccessToken } from "@/utils/apiAuth";
import { applyThemeToDOM } from "@/utils/theme";
import type { Profile } from "@/types";

// ─── Types ────────────────────────────────────────────────────────────────────
interface AuthContextType {
  user:           User | null;
  session:        Session | null;
  profile:        Profile | null;
  loading:        boolean;
  isBanned:       boolean;
  isOnline:       boolean;
  onlineUserIds:  string[];
  signOut:        () => Promise<void>;
  refreshProfile: () => Promise<void>;
  updateTheme:    (_theme: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null, session: null, profile: null, loading: true, isBanned: false, isOnline: false, onlineUserIds: [],
  signOut: async () => {}, refreshProfile: async () => {}, updateTheme: async () => {},
});

export const useAuth = () => useContext(AuthContext);

function syncDjangoApiToken(session: Session | null): void {
  setInMemoryAccessToken(session?.access_token ?? null);
}

// ─── Provider ─────────────────────────────────────────────────────────────────
export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user,    setUser]    = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [isOnline, setIsOnline] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState<string[]>([]);
  const presenceChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);
  const presenceCleanupRef = useRef<(() => void) | null>(null);
  const isInitialLoad = useRef(true);
  const queryClient = useQueryClient();

  // setupPresence is a dependency of the auth bootstrap effect below. Reading
  // these through refs keeps its identity stable, so the effect does not re-run
  // every time Supabase hands back a fresh `user` object.
  const presenceUserRef = useRef<User | null>(null);
  const presenceUsernameRef = useRef<string | undefined>(undefined);
  presenceUserRef.current = user;
  presenceUsernameRef.current = profile?.username;

  const fetchProfile = useCallback(async (userId: string): Promise<void> => {
    try {
      const rpcRes = typeof supabase.rpc === "function"
        ? await supabase.rpc("get_my_profile").maybeSingle()
        : { data: null, error: { message: "rpc unavailable" } };
      let data = rpcRes.data;
      let error = rpcRes.error;

      if (error || !data) {
        const fallback = await supabase
          .from("profiles")
          .select(SELF_PROFILE_COLUMNS)
          .eq("user_id", userId)
          .single();
        data = fallback.data;
        error = fallback.error;
      }

      if (!error && data) {
        const typedProfile = data as Profile;
        setProfile(typedProfile);
        if (typedProfile.theme) {
          applyTheme(typedProfile.theme);
        }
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
    await queryClient.clear();
    
    presenceCleanupRef.current?.();
    presenceCleanupRef.current = null;

    const current = presenceChannelRef.current;
    if (current) {
      current.untrack();
      supabase.removeChannel(current);
    }
    presenceChannelRef.current = null;
    
    await supabase.auth.signOut();
    syncDjangoApiToken(null);
    setUser(null); setSession(null); setProfile(null);
    setIsOnline(false);
    setOnlineUserIds([]);
  }, [queryClient]);

  // Apply theme to document via shared utility
  const applyTheme = useCallback((theme: string) => {
    applyThemeToDOM(theme);
  }, []);

  // Update theme in database
  const updateTheme = useCallback(async (theme: string) => {
    applyTheme(theme);
    if (!user) return;

    const { error } = await supabase
      .from('profiles')
      .update({ theme })
      .eq('user_id', user.id);

    if (error) {
      throw new Error(error.message || 'Failed to save theme preference');
    }
    setProfile(prev => prev ? { ...prev, theme } : null);
  }, [user, applyTheme]);

  // Setup online presence
  const setupPresence = useCallback(async (userId: string) => {
    presenceCleanupRef.current?.();
    presenceCleanupRef.current = null;

    const prev = presenceChannelRef.current;
    if (prev) {
      await prev.untrack();
      await supabase.removeChannel(prev);
    }

    const channel = supabase.channel('online-users', {
      config: {
        presence: {
          key: userId,
        },
      },
    });

    channel.on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      const keys = Object.keys(state);
      setOnlineUserIds(keys);
      setIsOnline(!!state[userId]);
    });

    await channel.subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({
          user_id: userId,
          online_at: new Date().toISOString(),
          username: presenceUsernameRef.current || 'user',
        });
        setIsOnline(true);
      }
    });

    // Heartbeat every 30 seconds
    const heartbeat = setInterval(async () => {
      if (channel && presenceUserRef.current) {
        await channel.track({
          user_id: userId,
          online_at: new Date().toISOString(),
          last_seen: new Date().toISOString(),
        });
      }
    }, 30000);

    presenceChannelRef.current = channel;

    const stopHeartbeat = () => {
      clearInterval(heartbeat);
    };
    presenceCleanupRef.current = stopHeartbeat;

    return stopHeartbeat;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    const SESSION_TIMEOUT_MS = 60 * 60 * 1000; // 1 hour
    const SESSION_WARNING_MS = 5 * 60 * 1000; // 5 minute warning before expiry
    let sessionCheckInterval: ReturnType<typeof setInterval> | null = null;

    // Helper to clear session state
    const clearSessionState = async () => {
      presenceCleanupRef.current?.();
      presenceCleanupRef.current = null;

      const current = presenceChannelRef.current;
      if (current) {
        current.untrack();
        supabase.removeChannel(current);
      }
      presenceChannelRef.current = null;
      syncDjangoApiToken(null);
      setUser(null);
      setSession(null);
      setProfile(null);
      setIsOnline(false);
      setLoading(false);
    };

    const loadSession = async () => {
      isInitialLoad.current = true;
      try {
        const { data: { session } } = await supabase.auth.getSession();
        
        // Check session age and clear if expired past timeout
        if (session?.user) {
          const expiresAt = session.expires_at ? session.expires_at * 1000 : Date.now() + SESSION_TIMEOUT_MS;
          const timeUntilExpiry = expiresAt - Date.now();
          
          if (Date.now() > expiresAt) {
            await supabase.auth.signOut();
            await clearSessionState();
            return;
          }
          
          // Log warning if session is about to expire
          if (timeUntilExpiry < SESSION_WARNING_MS) {
            console.warn(`Session expiring in ${Math.round(timeUntilExpiry / 1000)} seconds`);
          }
        }
        
        setSession(session);
        syncDjangoApiToken(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          await fetchProfile(session.user.id);
          await setupPresence(session.user.id);
          // Update login streak via RPC (fire-and-forget)
          // supabase.rpc() returns a PostgrestBuilder thenable, which implements
          // then() but not catch(); calling .catch() on it throws synchronously
          // and lands in the catch below, which tears down the session.
          void Promise.resolve(
            supabase.rpc("update_login_streak", { p_user_id: session.user.id })
          ).catch(() => {});
        } else {
          setProfile(null);
        }
      } catch (err) {
        console.error("Failed to load session:", err);
        setUser(null);
      setSession(null);
      syncDjangoApiToken(null);
      setProfile(null);
      } finally {
        setLoading(false);
        isInitialLoad.current = false;
      }
    };

    loadSession();

    // Periodically check session validity
    sessionCheckInterval = setInterval(async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        await clearSessionState();
      }
    }, 60000); // Check every minute

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      // Supabase awaits this callback while holding its internal auth storage
      // lock. Awaiting fetchProfile()/setupPresence() here re-enters that same
      // lock, which deadlocks it against the getSession() that raised the event
      // and never dispatches the request. Defer one task so the body runs once
      // the lock has been released.
      const wasInitialLoad = isInitialLoad.current;
      setTimeout(async () => {
        if (!wasInitialLoad) {
          setLoading(true);
        }
        setSession(session);
        syncDjangoApiToken(session);
        setUser(session?.user ?? null);
        if (session?.user) {
          await fetchProfile(session.user.id);
          await setupPresence(session.user.id);
        } else {
          setProfile(null);
          presenceCleanupRef.current?.();
          presenceCleanupRef.current = null;

          const current = presenceChannelRef.current;
          if (current) {
            await current.untrack();
            await supabase.removeChannel(current);
            presenceChannelRef.current = null;
          }
          setIsOnline(false);
        }
        setLoading(false);
      }, 0);
    });

    return () => {
      subscription.unsubscribe();
      if (sessionCheckInterval) clearInterval(sessionCheckInterval);
      presenceCleanupRef.current?.();
      presenceCleanupRef.current = null;

      const current = presenceChannelRef.current;
      if (current) {
        current.untrack();
        supabase.removeChannel(current);
      }
    };
  }, [fetchProfile, setupPresence]);

  const isBanned = profile?.is_banned ?? false;

  // Ban screen styling
  if (isBanned) {
    return (
      <div className="min-h-screen cosmic-bg flex flex-col items-center justify-center text-center px-6">
        <div className="cosmic-card p-8 max-w-md">
          <div className="text-6xl mb-4"></div>
          <h1 className="font-orbitron text-2xl font-bold text-cosmic-text mb-2">Account Suspended</h1>
          <p className="text-muted-foreground mb-4">
            Your account has been suspended for violating our community guidelines.
          </p>
          {profile?.ban_reason && (
            <div className="bg-cosmic-terracotta/20 rounded-lg p-3 mb-6">
              <p className="text-sm text-cosmic-terracotta">
                Reason: <span className="text-cosmic-text">{profile.ban_reason}</span>
              </p>
            </div>
          )}
          <p className="text-xs text-muted-foreground mb-6">
            If you believe this is a mistake, contact{" "}
            <a href="mailto:support@houseofravana.app" className="text-cosmic-gold hover:underline">
              support@houseofravana.app
            </a>
          </p>
          <button onClick={signOut}
            className="w-full px-5 py-2 rounded-full glass-morphism text-cosmic-text hover:border-border transition-all">
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ 
      user, session, profile, loading, isBanned, isOnline, onlineUserIds,
      signOut, refreshProfile, updateTheme 
    }}>
      {children}
    </AuthContext.Provider>
  );
};
