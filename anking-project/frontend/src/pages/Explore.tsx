import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { Compass, TrendingUp } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";
import type { Post, Profile } from "@/types";

export default function Explore() {
  const navigate = useNavigate();

  const { data: posts, isLoading } = useQuery({
    queryKey: ["explore", "posts"],
    staleTime: 60_000,
    queryFn: async (): Promise<Post[]> => {
      const { data, error } = await supabase
        .from("posts")
        .select("*, profiles(username, display_name, avatar_url)")
        .eq("is_draft", false).eq("is_archived", false)
        .order("likes_count", { ascending: false })
        .limit(30);
      if (error) throw error;
      return (data ?? []) as Post[];
    },
  });

  const { data: profiles } = useQuery({
    queryKey: ["explore", "profiles"],
    staleTime: 120_000,
    queryFn: async (): Promise<Profile[]> => {
      const { data, error } = await supabase
        .from("profiles").select("*")
        .order("followers_count", { ascending: false }).limit(10);
      if (error) throw error;
      return (data ?? []) as Profile[];
    },
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex items-center gap-2 mb-6">
        <Compass size={22} className="text-primary" />
        <h1 className="text-xl font-bold">Explore</h1>
      </div>

      {profiles && profiles.length > 0 && (
        <div className="mb-6">
          <h2 className="text-sm font-semibold text-muted-foreground mb-3 flex items-center gap-1.5">
            <TrendingUp size={14} /> Popular Users
          </h2>
          <div className="flex gap-3 overflow-x-auto pb-2">
            {profiles.map(p => (
              <button key={p.user_id} onClick={() => navigate(`/profile/${p.user_id}`)}
                className="flex flex-col items-center gap-1.5 min-w-[72px]">
                <div className="w-12 h-12 rounded-full bg-primary/20 overflow-hidden border border-border/50">
                  {p.avatar_url
                    ? <img src={p.avatar_url} className="w-full h-full object-cover" alt="" />
                    : <div className="w-full h-full flex items-center justify-center text-primary font-bold">{p.username[0].toUpperCase()}</div>}
                </div>
                <span className="text-xs truncate max-w-[72px] font-medium">{p.username}</span>
                <span className="text-[10px] text-muted-foreground">{p.followers_count} followers</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <h2 className="text-sm font-semibold text-muted-foreground mb-3">Trending Posts</h2>
      <div className="space-y-3">
        {isLoading && <div className="text-muted-foreground text-sm text-center py-8">Loading…</div>}
        {posts?.map(post => (
          <div key={post.id} className="post-card p-4 text-sm">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-6 h-6 rounded-full bg-primary/20 overflow-hidden shrink-0">
                {post.profiles?.avatar_url
                  ? <img src={post.profiles.avatar_url} className="w-full h-full object-cover" alt="" />
                  : <div className="w-full h-full flex items-center justify-center text-primary text-xs font-bold">{post.profiles?.username?.[0]?.toUpperCase()}</div>}
              </div>
              <button onClick={() => navigate(`/profile/${post.user_id}`)}
                className="text-xs font-medium hover:text-primary transition-colors">
                @{post.profiles?.username}
              </button>
              <span className="text-xs text-muted-foreground ml-auto">{formatRelativeTime(post.created_at)}</span>
            </div>
            <p className="leading-relaxed">{post.content.slice(0, 200)}{post.content.length > 200 ? "…" : ""}</p>
            <div className="flex items-center gap-3 mt-2 text-muted-foreground text-xs">
              <span>❤️ {post.likes_count}</span><span>💬 {post.comments_count}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
