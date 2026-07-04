import { createContext, useContext, useState, useEffect, useCallback } from "react";
import type { ReactNode } from "react";
import { getGuilds, getGuild, joinGuild as apiJoinGuild } from "@/services/kingdomApi";
import type { Guild, GuildMembership } from "@/services/kingdomApi";

interface GuildContextType {
  guilds: Guild[];
  isLoading: boolean;
  error: string | null;
  getGuildById: (id: string) => Guild | undefined;
  joinGuild: (guildId: string, userId: number) => Promise<GuildMembership>;
  refetch: () => void;
}

const GuildContext = createContext<GuildContextType | null>(null);

export function GuildProvider({ children }: { children: ReactNode }) {
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGuilds = useCallback(async () => {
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
  }, []);

  useEffect(() => {
    fetchGuilds();
  }, [fetchGuilds]);

  const getGuildById = useCallback(
    (id: string) => guilds.find((g) => g.id === id),
    [guilds]
  );

  const joinGuild = useCallback(
    (guildId: string, userId: number) => apiJoinGuild(guildId, userId),
    []
  );

  return (
    <GuildContext.Provider
      value={{ guilds, isLoading, error, getGuildById, joinGuild, refetch: fetchGuilds }}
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
