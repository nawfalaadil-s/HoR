// Developer: Nawfal Aadil S (Co-Founder)
import { createContext, useContext, useState, useEffect, useCallback } from "react";
import type { ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  createGuild as apiCreateGuild,
  getGuilds,
  joinGuild as apiJoinGuild,
  leaveGuild as apiLeaveGuild,
} from "@/services/kingdomApi";
import type { Guild, GuildMembership } from "@/services/kingdomApi";

interface CreateGuildInput {
  name: string;
  slug: string;
  guild_type: string;
  description: string;
  purpose: string;
  values?: string[];
}

interface GuildContextType {
  guilds: Guild[];
  isLoading: boolean;
  error: string | null;
  getGuildById: (id: string) => Guild | undefined;
  createGuild: (guild: CreateGuildInput) => Promise<Guild>;
  joinGuild: (guildId: string, userId?: number) => Promise<GuildMembership>;
  leaveGuild: (guildId: string) => Promise<void>;
  refetch: () => void;
}

const GuildContext = createContext<GuildContextType | null>(null);

export function GuildProvider({ children }: { children: ReactNode }) {
  const { user, session, loading: authLoading } = useAuth();
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGuilds = useCallback(async () => {
    if (authLoading) return;
    if (!user && !session?.access_token) {
      setIsLoading(false);
      return;
    }
    try {
      setIsLoading(true);
      setError(null);
      const data = await getGuilds();
      setGuilds(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load guilds");
    } finally {
      setIsLoading(false);
    }
  }, [authLoading, user, session?.access_token]);

  useEffect(() => {
    void fetchGuilds();
  }, [fetchGuilds]);

  const getGuildById = useCallback(
    (id: string) => guilds.find((g) => g.id === id),
    [guilds]
  );

  const createGuild = useCallback(
    async (payload: CreateGuildInput) => {
      const created = await apiCreateGuild(payload);
      await fetchGuilds();
      return created;
    },
    [fetchGuilds]
  );

  const joinGuild = useCallback(
    async (guildId: string, userId?: number) => {
      const membership = await apiJoinGuild(guildId, userId);
      await fetchGuilds();
      return membership;
    },
    [fetchGuilds]
  );

  const leaveGuild = useCallback(
    async (guildId: string) => {
      await apiLeaveGuild(guildId);
      await fetchGuilds();
    },
    [fetchGuilds]
  );

  return (
    <GuildContext.Provider
      value={{ guilds, isLoading, error, getGuildById, createGuild, joinGuild, leaveGuild, refetch: fetchGuilds }}
    >
      {children}
    </GuildContext.Provider>
  );
}

export function useGuild() {
  const ctx = useContext(GuildContext);
  if (!ctx) throw new Error("useGuild must be used within GuildProvider");
  return ctx;
}
