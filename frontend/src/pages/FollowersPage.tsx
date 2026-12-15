/**
 * Followers & Following Page
 * @route /followers/:userId, /following/:userId
 * Lists a member's followers and followed connections.
 */

import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/services/supabaseClient";
import type { Follow } from "@/types";

type Tab = "followers" | "following";

export default function FollowersPage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate   = useNavigate();
  const location   = useLocation();
  const routeTab: Tab = location.pathname.startsWith("/following") ? "following" : "followers";
  const [tab, setTab] = useState<Tab>(routeTab);

  useEffect(() => {
    setTab(routeTab);
  }, [routeTab]);

  const { data, isLoading } = useQuery({
    queryKey: ["followers", userId, tab],
    staleTime: 60_000,
    queryFn: async () => {
      if (tab === "followers") {
        const { data, error } = await supabase
          .from("follows")
          .select("follower:profiles!follower_id(user_id, username, display_name, avatar_url, followers_count)")
          .eq("following_id", userId!);
        if (error) throw error;
        return (data ?? []) as Follow[];
      } else {
        const { data, error } = await supabase
          .from("follows")
          .select("following:profiles!following_id(user_id, username, display_name, avatar_url, followers_count)")
          .eq("follower_id", userId!);
        if (error) throw error;
        return (data ?? []) as Follow[];
      }
    },
    enabled: !!userId,
  });

  const profiles = tab === "followers"
    ? data?.map(d => d.follower).filter(Boolean)
    : data?.map(d => d.following).filter(Boolean);

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-4">Connections</h1>
      <div className="flex gap-1 p-1 bg-muted rounded-xl mb-5 w-fit">
        {(["followers", "following"] as Tab[]).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors capitalize ${tab === t ? "bg-card text-foreground " : "text-muted-foreground hover:text-foreground"}`}>
            {t}
          </button>
        ))}
      </div>
      {isLoading && <div className="text-muted-foreground text-sm text-center py-8">Loading…</div>}
      <div className="space-y-2">
        {!isLoading && !profiles?.length && (
          <p className="text-center py-12 text-muted-foreground text-sm">No {tab} yet.</p>
        )}
        {profiles?.map(p => p && (
          <button key={p.user_id} onClick={() => navigate(`/profile/${p.user_id}`)}
            className="w-full flex items-center gap-3 post-card p-3 hover:border-primary/30 transition-colors">
            <div className="w-10 h-10 rounded-full bg-primary/20 overflow-hidden shrink-0">
              {p.avatar_url
                ? <img src={p.avatar_url} className="w-full h-full object-cover" alt="" />
                : <div className="w-full h-full flex items-center justify-center text-primary font-bold">{p.username?.[0]?.toUpperCase()}</div>}
            </div>
            <div className="flex-1 text-left">
              <p className="text-sm font-semibold">{p.display_name || p.username}</p>
              <p className="text-xs text-muted-foreground">@{p.username} · {p.followers_count} followers</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
