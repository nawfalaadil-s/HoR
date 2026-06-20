import { useState, useEffect, useCallback, useRef } from "react";
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { Achievement, Post, Profile, Notification, SearchResult } from "@/types";

// ─── FEED FILTER TYPES ───────────────────────────────────────────────────────
export type FeedFilter = "all" | "trending" | "latest" | "following";

export const FEED_FILTER_LABELS: Record<FeedFilter, string> = {
  all:       "✨ All",
  trending:  "🔥 Trending",
  latest:    "⏰ Latest",
  following: "👥 Following",
};

// ─── Stale-time constants ────────────────────────────────────────────────────
const STALE = {
  SHORT:   30_000,   // 30 s  – notifications, messages
  DEFAULT: 60_000,   // 1 min – feed, profiles
  LONG:    120_000,  // 2 min – search
  STATIC:  3_600_000, // 1 hr  – achievements, leaderboard
} as const;

const PAGE_SIZE = 10;

// ─── PROFILE ─────────────────────────────────────────────────────────────────
export function useProfile(userId?: string) {
  return useQuery({
    queryKey: ["profile", userId],
    staleTime: STALE.DEFAULT,
    queryFn: async (): Promise<Profile | null> => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", userId)
        .single();
      if (error) throw error;
      return data as Profile;
    },
    enabled: !!userId,
  });
}

export function useUserXp(userId?: string) {
  return useQuery({
    queryKey: ["user-xp", userId],
    staleTime: STALE.SHORT,
    queryFn: async (): Promise<{ xp: number; level: number } | null> => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("xp, level")
        .eq("user_id", userId)
        .single();
      if (error) throw error;
      return data as { xp: number; level: number };
    },
    enabled: !!userId,
  });
}

// ─── POSTS ───────────────────────────────────────────────────────────────────
export function useFeedPosts() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["posts", "feed"],
    staleTime: STALE.DEFAULT,
    queryFn: async (): Promise<Post[]> => {
      const { data, error } = await supabase
        .from("posts")
        .select("*, profiles(username, display_name, avatar_url, is_verified)")
        .eq("is_draft", false)
        .eq("is_archived", false)
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return (data ?? []) as Post[];
    },
    enabled: !!user,
  });
}

/** Infinite-scroll feed hook with filter support. Preserves useFeedPosts(). */
export function useFeedPostsInfinite(filter: FeedFilter = "all") {
  const { user } = useAuth();
  const qc = useQueryClient();

  const buildQuery = useCallback(
    (cursor?: string) => {
      let q = supabase
        .from("posts")
        .select("*, profiles(username, display_name, avatar_url, is_verified)")
        .eq("is_draft", false)
        .eq("is_archived", false)
        .limit(PAGE_SIZE);

      if (filter === "trending") {
        // Order by engagement (likes + comments) descending, then by created_at as tiebreaker
        q = q
          .order("likes_count", { ascending: false })
          .order("comments_count", { ascending: false })
          .order("created_at", { ascending: false });
        if (cursor) {
          q = q.lt("created_at", cursor);
        }
      } else if (filter === "following" && user?.id) {
        // Only posts from users the current user follows
        q = q.not("user_id", "eq", user.id);
        // Use an OR-like approach: we fetch followed user IDs separately
        void user.id; // used below
      } else {
        // "all" or "latest" — simple chronological
        q = q.order("created_at", { ascending: false });
        if (cursor) {
          q = q.lt("created_at", cursor);
        }
      }

      return q;
    },
    [filter, user?.id],
  );

  const fetchFollowingIds = useCallback(async (): Promise<string[]> => {
    if (!user?.id || filter !== "following") return [];
    const { data } = await supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", user.id);
    return (data ?? []).map((r) => r.following_id);
  }, [user?.id, filter]);

  return useInfiniteQuery({
    queryKey: ["posts", "feed", "infinite", filter, user?.id],
    staleTime: STALE.DEFAULT,
    queryFn: async ({ pageParam }: { pageParam: string | undefined }): Promise<Post[]> => {
      // For "following" filter, we need to fetch followed user IDs and then posts from them
      if (filter === "following") {
        const followingIds = await fetchFollowingIds();
        if (followingIds.length === 0) return [];

        let q = supabase
          .from("posts")
          .select("*, profiles(username, display_name, avatar_url, is_verified)")
          .eq("is_draft", false)
          .eq("is_archived", false)
          .in("user_id", followingIds)
          .order("created_at", { ascending: false })
          .limit(PAGE_SIZE);

        if (pageParam) {
          q = q.lt("created_at", pageParam);
        }

        const { data, error } = await q;
        if (error) throw error;
        return (data ?? []) as Post[];
      }

      const q = buildQuery(pageParam);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as Post[];
    },
    getNextPageParam: (lastPage: Post[]) => {
      if (lastPage.length < PAGE_SIZE) return undefined;
      return lastPage[lastPage.length - 1]?.created_at;
    },
    initialPageParam: undefined as string | undefined,
    enabled: !!user,
  });
}

/** Realtime subscription for new-post indicator */
export function useFeedNewPostsCount() {
  const { user } = useAuth();
  const [count, setCount] = useState(0);
  const latestRef = useRef<string>(new Date().toISOString());

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel("feed-new-posts")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "posts" },
        (payload) => {
          // Ignore own posts and drafts
          if (payload.new && (payload.new as any).user_id !== user.id && !(payload.new as any).is_draft) {
            setCount((c) => c + 1);
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const reset = useCallback(() => {
    setCount(0);
    latestRef.current = new Date().toISOString();
  }, []);

  return { count, reset };
}

export function useFeedRealtime() {
  const qc = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel("feed-posts")
      .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, () => {
        qc.invalidateQueries({ queryKey: ["posts", "feed"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "likes" }, () => {
        qc.invalidateQueries({ queryKey: ["posts"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "comments" }, () => {
        qc.invalidateQueries({ queryKey: ["posts"] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);
}

export function useUserPosts(userId?: string, includeDrafts = false, limit = 50) {
  const upperLimit = Math.min(limit, 100);
  return useQuery({
    queryKey: ["posts", "user", userId, includeDrafts, upperLimit],
    staleTime: STALE.DEFAULT,
    queryFn: async (): Promise<Post[]> => {
      let q = supabase
        .from("posts")
        .select("*, profiles(username, display_name, avatar_url)")
        .eq("user_id", userId!);
      if (!includeDrafts) q = q.eq("is_draft", false);
      const { data, error } = await q.order("created_at", { ascending: false }).limit(upperLimit);
      if (error) throw error;
      return (data ?? []) as Post[];
    },
    enabled: !!userId,
  });
}

const percentDelta = (current: number, previous: number) => {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
};

const formatSignedPercent = (value: number) => `${value >= 0 ? "+" : ""}${value}%`;

export function useDashboardActivityStats(userId?: string) {
  return useQuery({
    queryKey: ["dashboard-activity", userId],
    staleTime: STALE.SHORT,
    queryFn: async () => {
      if (!userId) return [];
      const now = new Date();
      const currentStart = new Date(now);
      currentStart.setDate(currentStart.getDate() - 7);
      const previousStart = new Date(now);
      previousStart.setDate(previousStart.getDate() - 14);

      const { data: userPosts, error: postsError } = await supabase
        .from("posts")
        .select("id, likes_count, comments_count, created_at")
        .eq("user_id", userId)
        .eq("is_draft", false)
        .order("created_at", { ascending: false })
        .limit(200);
      if (postsError) throw postsError;

      const postIds = (userPosts ?? []).map((post) => post.id);
      const [followers, bookmarks] = await Promise.all([
        supabase
          .from("follows")
          .select("created_at")
          .eq("following_id", userId)
          .gte("created_at", previousStart.toISOString()),
        postIds.length
          ? supabase
              .from("bookmarks")
              .select("created_at, post_id")
              .in("post_id", postIds)
              .gte("created_at", previousStart.toISOString())
          : Promise.resolve({ data: [], error: null } as { data: { created_at: string }[]; error: null }),
      ]);
      if (followers.error) throw followers.error;
      if (bookmarks.error) throw bookmarks.error;

      const inCurrent = (date: string) => new Date(date) >= currentStart;
      const inPrevious = (date: string) => {
        const parsed = new Date(date);
        return parsed >= previousStart && parsed < currentStart;
      };

      const currentPosts = (userPosts ?? []).filter((post) => inCurrent(post.created_at));
      const previousPosts = (userPosts ?? []).filter((post) => inPrevious(post.created_at));
      const currentEngagement = currentPosts.reduce((sum, post) => sum + (post.likes_count ?? 0) + (post.comments_count ?? 0), 0);
      const previousEngagement = previousPosts.reduce((sum, post) => sum + (post.likes_count ?? 0) + (post.comments_count ?? 0), 0);
      const currentComments = currentPosts.reduce((sum, post) => sum + (post.comments_count ?? 0), 0);
      const previousComments = previousPosts.reduce((sum, post) => sum + (post.comments_count ?? 0), 0);
      const currentFollowers = (followers.data ?? []).filter((row) => inCurrent(row.created_at)).length;
      const previousFollowers = (followers.data ?? []).filter((row) => inPrevious(row.created_at)).length;
      const currentSaves = (bookmarks.data ?? []).filter((row) => inCurrent(row.created_at)).length;
      const previousSaves = (bookmarks.data ?? []).filter((row) => inPrevious(row.created_at)).length;

      return [
        { label: "Engagement", value: currentEngagement.toLocaleString(), change: formatSignedPercent(percentDelta(currentEngagement, previousEngagement)) },
        { label: "New Followers", value: currentFollowers.toLocaleString(), change: formatSignedPercent(percentDelta(currentFollowers, previousFollowers)) },
        { label: "Comments", value: currentComments.toLocaleString(), change: formatSignedPercent(percentDelta(currentComments, previousComments)) },
        { label: "Saves", value: currentSaves.toLocaleString(), change: formatSignedPercent(percentDelta(currentSaves, previousSaves)) },
      ];
    },
    enabled: !!userId,
  });
}

export function useTrendingTopics() {
  return useQuery({
    queryKey: ["trending-topics"],
    staleTime: STALE.SHORT,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("posts")
        .select("content, created_at")
        .eq("is_draft", false)
        .eq("is_archived", false)
        .eq("is_removed", false)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;

      const counts = new Map<string, { current: number; previous: number }>();
      const currentStart = new Date();
      currentStart.setDate(currentStart.getDate() - 7);
      const previousStart = new Date();
      previousStart.setDate(previousStart.getDate() - 14);

      for (const post of data ?? []) {
        const tags = post.content.match(/#[\p{L}\p{N}_-]+/gu) ?? [];
        const bucket = new Date(post.created_at) >= currentStart ? "current" : new Date(post.created_at) >= previousStart ? "previous" : null;
        if (!bucket) continue;
        tags.forEach((tag) => {
          const topic = tag.slice(1);
          const existing = counts.get(topic) ?? { current: 0, previous: 0 };
          existing[bucket] += 1;
          counts.set(topic, existing);
        });
      }

      return [...counts.entries()]
        .sort((a, b) => b[1].current - a[1].current)
        .slice(0, 4)
        .map(([topic, count]) => ({
          topic,
          posts: count.current.toLocaleString(),
          trend: formatSignedPercent(percentDelta(count.current, count.previous)),
        }));
    },
  });
}

export function useCreatePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      content,
      image_url,
      is_draft,
    }: {
      content: string;
      image_url?: string;
      is_draft?: boolean;
    }): Promise<Post> => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      const { data, error } = await supabase
        .from("posts")
        .insert({ user_id: user.id, content, image_url, is_draft: is_draft ?? false })
        .select()
        .single();
      if (error) throw error;
      return data as Post;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["posts"] }),
  });
}

export function useDeletePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (postId: string): Promise<void> => {
      const { error } = await supabase.from("posts").delete().eq("id", postId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["posts"] }),
  });
}

// ─── LIKES ───────────────────────────────────────────────────────────────────
export function useLike(postId: string) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: liked } = useQuery({
    queryKey: ["like", postId, user?.id],
    staleTime: STALE.DEFAULT,
    queryFn: async (): Promise<boolean> => {
      if (!user) return false;
      const { data } = await supabase
        .from("likes")
        .select("post_id")
        .eq("post_id", postId)
        .eq("user_id", user.id)
        .maybeSingle();
      return !!data;
    },
    enabled: !!user,
  });

  const toggle = useMutation({
    mutationFn: async (): Promise<void> => {
      if (!user) throw new Error("Not authenticated");
      if (liked) {
        await supabase.from("likes").delete().eq("post_id", postId).eq("user_id", user.id);
      } else {
        await supabase.from("likes").insert({ post_id: postId, user_id: user.id });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["like", postId] });
      qc.invalidateQueries({ queryKey: ["posts"] });
    },
  });

  return { liked: !!liked, toggle: toggle.mutate };
}

// ─── FOLLOW ──────────────────────────────────────────────────────────────────
export function useFollow(targetUserId?: string) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: isFollowing } = useQuery({
    queryKey: ["follow", user?.id, targetUserId],
    staleTime: STALE.DEFAULT,
    queryFn: async (): Promise<boolean> => {
      if (!user || !targetUserId) return false;
      const { data } = await supabase
        .from("follows")
        .select("follower_id")
        .eq("follower_id", user.id)
        .eq("following_id", targetUserId)
        .maybeSingle();
      return !!data;
    },
    enabled: !!user && !!targetUserId && user.id !== targetUserId,
  });

  const toggle = useMutation({
    mutationFn: async (): Promise<void> => {
      if (!user || !targetUserId) throw new Error("Missing params");
      if (isFollowing) {
        await supabase.from("follows").delete()
          .eq("follower_id", user.id).eq("following_id", targetUserId);
      } else {
        await supabase.from("follows").insert({ follower_id: user.id, following_id: targetUserId });
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["follow"] });
      qc.invalidateQueries({ queryKey: ["profile", targetUserId] });
    },
  });

  return { isFollowing: !!isFollowing, toggle: toggle.mutate, busy: toggle.isPending };
}

// ─── NOTIFICATIONS ───────────────────────────────────────────────────────────
export function useNotifications() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["notifications", user?.id],
    staleTime: STALE.SHORT,
    queryFn: async (): Promise<Notification[]> => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("notifications")
        .select("*, actor:profiles!actor_id(username, display_name, avatar_url)")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as Notification[];
    },
    enabled: !!user,
  });

  const markAllRead = useCallback(async (): Promise<void> => {
    if (!user?.id) return;
    await supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", user.id)
      .eq("read", false);
    qc.invalidateQueries({ queryKey: ["notifications"] });
  }, [user?.id, qc]);

  // Realtime subscription
  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${user.id}`,
      }, () => qc.invalidateQueries({ queryKey: ["notifications"] }))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id, qc]);

  const unreadCount = query.data?.filter((n) => !n.read).length ?? 0;
  return { ...query, unreadCount, markAllRead };
}

// ─── SEARCH ──────────────────────────────────────────────────────────────────
export function useSearch(query: string) {
  return useQuery({
    queryKey: ["search", query],
    staleTime: STALE.LONG,
    queryFn: async (): Promise<SearchResult[]> => {
      if (!query.trim()) return [];
      const { data, error } = await supabase.rpc("search_all", { query });
      if (error) throw error;
      return (data ?? []) as SearchResult[];
    },
    enabled: query.trim().length > 1,
  });
}

// ─── BOOKMARK ────────────────────────────────────────────────────────────────
export function useBookmark(postId: string) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: bookmarked } = useQuery({
    queryKey: ["bookmark", postId, user?.id],
    staleTime: STALE.DEFAULT,
    queryFn: async (): Promise<boolean> => {
      if (!user) return false;
      const { data } = await supabase
        .from("bookmarks")
        .select("post_id")
        .eq("post_id", postId)
        .eq("user_id", user.id)
        .maybeSingle();
      return !!data;
    },
    enabled: !!user,
  });

  const toggle = useMutation({
    mutationFn: async (): Promise<void> => {
      if (!user) throw new Error("Not authenticated");
      if (bookmarked) {
        await supabase.from("bookmarks").delete()
          .eq("post_id", postId).eq("user_id", user.id);
      } else {
        await supabase.from("bookmarks").insert({ post_id: postId, user_id: user.id });
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bookmark", postId] }),
  });

  return { bookmarked: !!bookmarked, toggle: toggle.mutate };
}

export function useUserAchievements(userId?: string) {
  return useQuery({
    queryKey: ["achievements", userId],
    staleTime: STALE.STATIC,
    queryFn: async (): Promise<Achievement[]> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("user_achievements")
        .select("achievement:achievements(*)")
        .eq("user_id", userId)
        .order("earned_at", { ascending: false })
        .limit(8);
      if (error) throw error;
      return (data ?? []).map((row: any) => row.achievement).filter(Boolean) as Achievement[];
    },
    enabled: !!userId,
  });
}

export function useAllAchievements() {
  return useQuery({
    queryKey: ["achievements", "all"],
    staleTime: STALE.STATIC,
    queryFn: async (): Promise<Achievement[]> => {
      const { data, error } = await supabase
        .from("achievements")
        .select("*")
        .order("points", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Achievement[];
    },
  });
}

export function useLeaderboard(userId?: string) {
  return useQuery({
    queryKey: ["leaderboard", userId],
    staleTime: STALE.DEFAULT,
    queryFn: async () => {
      const { data: entries, error } = await supabase
        .from("leaderboard_entries")
        .select("user_id, points, profiles(username, display_name, avatar_url)")
        .order("points", { ascending: false })
        .limit(50);
      if (error) throw error;

      const rows = (entries ?? []) as any[];
      const ranked = rows.map((row, idx) => ({ ...row, rank: idx + 1 }));
      const myEntry = userId ? ranked.find((r) => r.user_id === userId) : null;

      return { top: ranked.slice(0, 5), myEntry };
    },
    enabled: true,
  });
}

export function useAdminAnalytics() {
  return useQuery({
    queryKey: ["admin-analytics"],
    staleTime: STALE.SHORT,
    queryFn: async () => {
      const since = new Date();
      since.setDate(since.getDate() - 10);
      const iso = since.toISOString();

      const [users, posts, likes, comments] = await Promise.all([
        supabase.from("profiles").select("created_at").gte("created_at", iso),
        supabase.from("posts").select("created_at, likes_count, comments_count").gte("created_at", iso),
        supabase.from("likes").select("created_at").gte("created_at", iso),
        supabase.from("comments").select("created_at").gte("created_at", iso),
      ]);
      if (users.error) throw users.error;
      if (posts.error) throw posts.error;
      if (likes.error) throw likes.error;
      if (comments.error) throw comments.error;

      const labels = Array.from({ length: 8 }, (_, index) => {
        const day = new Date();
        day.setDate(day.getDate() - (7 - index));
        return day.toISOString().slice(0, 10);
      });
      const toSeries = (rows: { created_at: string }[] = []) => {
        const counts = labels.map((label) => rows.filter((row) => row.created_at.slice(0, 10) === label).length);
        const max = Math.max(1, ...counts);
        return counts.map((count) => Math.max(4, Math.round((count / max) * 100)));
      };

      // Activity: posts created, likes given, comments given
      const activityRows = [...(posts.data ?? []), ...(likes.data ?? []), ...(comments.data ?? [])];
      
      // Engagement: likes + comments received on posts (use the count fields on posts)
      const engagementRows = (posts.data ?? []).flatMap((post) => {
        const count = (post.likes_count ?? 0) + (post.comments_count ?? 0);
        return Array.from({ length: Math.min(count, 100) }, () => ({ created_at: post.created_at }));
      });

      return {
        growthSeries: toSeries(users.data ?? []),
        activitySeries: toSeries(activityRows),
        engagementSeries: toSeries(engagementRows),
      };
    },
  });
}

// ─── MODERATION ───────────────────────────────────────────────────────────────
import type { Report, ModerationLog } from "@/types";

export function useReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      postId, userId, commentId, reason, description,
    }: {
      postId?: string; userId?: string; commentId?: string;
      reason: string; description?: string;
    }): Promise<void> => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("reports").insert({
        reporter_id:         user.id,
        reported_post_id:    postId    ?? null,
        reported_user_id:    userId    ?? null,
        reported_comment_id: commentId ?? null,
        reason,
        description: description?.trim() || null,
      });
      if (error) throw error;
    },
  });
}

export function useAdminReports(status = "pending") {
  return useQuery({
    queryKey: ["admin-reports", status],
    staleTime: 30_000,
    queryFn: async (): Promise<Report[]> => {
      const { data, error } = await supabase
        .from("reports")
        .select(`
          *,
          reporter:profiles!reporter_id(username, avatar_url),
          post:posts!reported_post_id(content, user_id),
          user:profiles!reported_user_id(username, avatar_url, is_banned)
        `)
        .eq("status", status)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as Report[];
    },
  });
}

export function useModerationLog() {
  return useQuery({
    queryKey: ["moderation-log"],
    staleTime: 60_000,
    queryFn: async (): Promise<ModerationLog[]> => {
      const { data, error } = await supabase
        .from("moderation_log")
        .select("*, moderator:profiles!moderator_id(username, avatar_url)")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as ModerationLog[];
    },
  });
}

export function useBanUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, reason, permanent = false }: {
      userId: string; reason: string; permanent?: boolean;
    }): Promise<void> => {
      const { error } = await supabase.rpc("ban_user", {
        p_user_id: userId, p_reason: reason, p_permanent: permanent,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      qc.invalidateQueries({ queryKey: ["admin-reports"] });
      qc.invalidateQueries({ queryKey: ["moderation-log"] });
    },
  });
}

export function useUnbanUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (userId: string): Promise<void> => {
      const { error } = await supabase.rpc("unban_user", { p_user_id: userId });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-users"] });
      qc.invalidateQueries({ queryKey: ["moderation-log"] });
    },
  });
}

export function useRemovePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ postId, reason }: { postId: string; reason: string }): Promise<void> => {
      const { error } = await supabase.rpc("remove_post", {
        p_post_id: postId, p_reason: reason,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["posts"] });
      qc.invalidateQueries({ queryKey: ["admin-reports"] });
      qc.invalidateQueries({ queryKey: ["moderation-log"] });
    },
  });
}

export function useUpdateReport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: {
      id: string; status: "reviewing" | "actioned" | "dismissed";
    }): Promise<void> => {
      const { error } = await supabase
        .from("reports")
        .update({ status, reviewed_by: (await supabase.auth.getUser()).data.user?.id, reviewed_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-reports"] }),
  });
}

// ─── ADMIN SESSION TIMEOUT ──────────────────────────────────────────────────────
export interface UseAdminSessionOptions {
  /** Inactivity timeout in milliseconds (default: 15 minutes) */
  timeoutMs?: number;
  /** Warning before timeout in milliseconds (default: 2 minutes) */
  warningMs?: number;
  /** Only enforce for admin users (default: true) */
  adminOnly?: boolean;
}

export interface UseAdminSessionResult {
  /** Time remaining until session timeout (ms) */
  remainingMs: number;
  /** Whether the warning modal should be shown */
  showWarning: boolean;
  /** Whether the session has expired */
  expired: boolean;
  /** Reset the inactivity timer (call on user activity) */
  resetTimer: () => void;
  /** Force logout (call when user confirms or timeout expires) */
  forceLogout: () => Promise<void>;
}

/**
 * Admin session timeout hook — automatically logs out inactive admin users.
 * Shows a warning modal before timeout, allowing the user to extend their session.
 */
export function useAdminSession(options: UseAdminSessionOptions = {}): UseAdminSessionResult {
  const {
    timeoutMs = 15 * 60 * 1000,   // 15 minutes default
    warningMs = 2 * 60 * 1000,     // 2 minutes warning
    adminOnly = true,
  } = options;

  const { user, profile, signOut } = useAuth();
  const [remainingMs, setRemainingMs] = useState(timeoutMs);
  const [showWarning, setShowWarning] = useState(false);
  const [expired, setExpired] = useState(false);
  const lastActivityRef = useRef(Date.now());
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const forceLogout = useCallback(async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    await signOut();
  }, [signOut]);

  const resetTimer = useCallback(() => {
    lastActivityRef.current = Date.now();
    setShowWarning(false);
    setExpired(false);
    setRemainingMs(timeoutMs);
  }, [timeoutMs]);

  // Only run for admin users (if adminOnly is true)
  const isAdmin = profile?.is_admin ?? false;
  const shouldEnforce = !adminOnly || isAdmin;

  useEffect(() => {
    if (!shouldEnforce || !user) return;

    // Track user activity events
    const activityEvents = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    const handleActivity = () => {
      lastActivityRef.current = Date.now();
      setShowWarning(false);
    };

    activityEvents.forEach(event => {
      window.addEventListener(event, handleActivity);
    });

    // Check every second
    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current;
      const remaining = timeoutMs - elapsed;

      if (remaining <= 0) {
        // Timeout expired
        setExpired(true);
        setShowWarning(false);
        setRemainingMs(0);
        if (timerRef.current) clearInterval(timerRef.current);
        forceLogout();
      } else if (remaining <= warningMs && !showWarning) {
        // Show warning
        setShowWarning(true);
        setRemainingMs(remaining);
      } else {
        setRemainingMs(remaining);
      }
    }, 1000);

    return () => {
      activityEvents.forEach(event => {
        window.removeEventListener(event, handleActivity);
      });
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [shouldEnforce, user, timeoutMs, warningMs, showWarning, forceLogout]);

  return { remainingMs, showWarning, expired, resetTimer, forceLogout };
}