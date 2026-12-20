/**
 * Guild District Location Page (/kingdom/guild-district)
 * Live overview of guilds, registered citizen counts, and your relationship network.
 */
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, Users, Network, MessageCircle, ChevronRight } from "lucide-react";
import { RealmLocationShell } from "@/components/locations/RealmLocationShell";
import { useAuth } from "@/context/AuthContext";
import { getGuilds, type Guild } from "@/services/kingdomApi";
import { supabase, isSupabaseConfigured } from "@/services/supabaseClient";

export default function GuildDistrict() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [guilds, setGuilds] = useState<Guild[]>([]);
  const [citizenCount, setCitizenCount] = useState<number | null>(null);
  const [friendCount, setFriendCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDistrict = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [guildsRes, profilesRes, friendsRes] = await Promise.allSettled([
      getGuilds(),
      isSupabaseConfigured
        ? supabase.from("profiles").select("user_id", { count: "exact", head: true })
        : Promise.resolve({ count: null, error: null }),
      user?.id && isSupabaseConfigured
        ? supabase
            .from("relationships")
            .select("id", { count: "exact", head: true })
            .or(`user_a.eq.${user.id},user_b.eq.${user.id}`)
            .eq("status", "accepted")
        : Promise.resolve({ count: 0, error: null }),
    ]);

    if (guildsRes.status === "fulfilled") setGuilds(guildsRes.value || []);
    if (profilesRes.status === "fulfilled") setCitizenCount(profilesRes.value.count ?? null);
    if (friendsRes.status === "fulfilled") setFriendCount(friendsRes.value.count ?? 0);

    if (guildsRes.status === "rejected" && profilesRes.status === "rejected") {
      setError("Unable to reach the Guild District directory right now.");
    }
    setLoading(false);
  }, [user?.id]);

  useEffect(() => {
    void loadDistrict();
  }, [loadDistrict]);

  return (
    <RealmLocationShell
      badge="Pavilion III · Fellowship"
      title="Guild District"
      subtitle="Where Houses, guilds, and trusted friendships take shape around shared craft and mutual stewardship."
      icon={Users}
      loading={loading}
      error={error}
      onRetry={() => void loadDistrict()}
    >
      {/* Live District Stats */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-label="District statistics">
        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">
            <Shield size={14} className="text-primary" aria-hidden="true" />
            <span>Active Guilds</span>
          </div>
          <p className="font-display text-3xl font-semibold tabular-nums text-foreground">
            {loading ? "—" : guilds.length.toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">
            <Network size={14} className="text-primary" aria-hidden="true" />
            <span>Kingdom Citizens</span>
          </div>
          <p className="font-display text-3xl font-semibold tabular-nums text-foreground">
            {loading ? "—" : citizenCount !== null ? citizenCount.toLocaleString() : "Unavailable"}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 space-y-1">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted-foreground">
            <Users size={14} className="text-primary" aria-hidden="true" />
            <span>Your Connections</span>
          </div>
          <p className="font-display text-3xl font-semibold tabular-nums text-foreground">
            {loading ? "—" : friendCount.toLocaleString()}
          </p>
        </div>
      </section>

      {/* District Actions */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: "Guild Halls",
            description: "Browse specialized guilds, request membership, or establish a new circle.",
            route: "/guilds",
            icon: Shield,
            meta: `${guilds.length} listed`,
          },
          {
            title: "Friend Network",
            description: "Manage accepted friends, followers, requests, and account blocks.",
            route: "/friends",
            icon: Network,
            meta: `${friendCount} accepted`,
          },
          {
            title: "Direct Conversations",
            description: "Private membership-checked messaging with your connections.",
            route: "/messages",
            icon: MessageCircle,
            meta: "Authenticated only",
          },
        ].map((card) => (
          <button
            key={card.route}
            type="button"
            onClick={() => navigate(card.route)}
            className="text-left rounded-2xl border border-border bg-card hover:border-primary/45 p-5 transition-colors cursor-pointer space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <card.icon size={20} className="text-primary" aria-hidden="true" />
              <span className="text-[11px] font-mono text-muted-foreground">{card.meta}</span>
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-foreground">{card.title}</h2>
              <p className="text-sm text-muted-foreground mt-1">{card.description}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-primary">
              Open <ChevronRight size={14} aria-hidden="true" />
            </span>
          </button>
        ))}
      </section>

      {/* Featured Guilds List */}
      <section className="rounded-2xl border border-border bg-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold text-foreground">Active Guild Directory</h2>
          <button
            type="button"
            onClick={() => navigate("/guilds")}
            className="text-xs font-medium text-primary hover:underline cursor-pointer"
          >
            View All Guilds →
          </button>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading guild directory…</p>
        ) : guilds.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No guilds created yet. Visit Guilds to found the first community hall.
          </p>
        ) : (
          <div className="divide-y divide-border">
            {guilds.slice(0, 6).map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => navigate(`/guilds/${g.id}`)}
                className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[hsl(var(--surface-2))] px-2 rounded-lg transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground truncate">{g.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {g.guild_type_display || g.guild_type} · {g.description}
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-muted-foreground shrink-0">
                  {g.member_count}/{g.max_members} members
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </RealmLocationShell>
  );
}
