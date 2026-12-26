// Developer: Nawfal Aadil S (Co-Founder)
import { useState, useEffect, useCallback, useRef } from "react";
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/services/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { PUBLIC_PROFILE_COLUMNS } from "@/utils/profileSelect";
import type { Achievement, Album, AlbumItem, Comment, FriendRequest, Post, Profile, Notification, SearchResult, LeaderboardEntry, Report, ModerationLog, CreationType } from "@/types";
import { CREATION_TYPES } from "@/types";

// ─── FEED FILTER TYPES ───────────────────────────────────────────────────────
export type FeedFilter = "all" | "trending" | "latest" | "following";

export const FEED_FILTER_LABELS: Record<FeedFilter, string> = {
  all:       " All",
  trending:  " Trending",
  latest:    "⏰ Latest",
  following: " Following",
};

// ─── Stale-time constants ────────────────────────────────────────────────────
const STALE = {
  SHORT:   30_000,   // 30 s  – notifications, messages
  DEFAULT: 60_000,   // 1 min – feed, profiles
  LONG:    120_000,  // 2 min – search
  STATIC:  3_600_000, // 1 hr  – achievements, leaderboard
} as const;

const PAGE_SIZE = 10;
let _realtimeChannelSeq = 0;
type RealtimePostInsert = Partial<Pick<Post, "user_id" | "is_draft">>;
type UserAchievementRow = { achievement: Achievement | null };
type LeaderboardRow = Pick<LeaderboardEntry, "user_id" | "points" | "profiles">;

export function buildCreationContent(content: string, type: CreationType, title: string): string {
  const fallbackTitle = content.trim().split("\n")[0].slice(0, 80) || "Untitled creation";
  return `[${type}] ${title.trim() || fallbackTitle}\n${content}`;
}

export function parseCreationContent(raw: string): { type: CreationType; title: string | null; content: string } {
  const match = /^\[([a-z_]+)\] ([^\n]*)\n([\s\S]*)$/.exec(raw);
  if (match && CREATION_TYPES.includes(match[1] as CreationType)) {
    return { type: match[1] as CreationType, title: match[2] || null, content: match[3] };
  }
  return { type: "idea", title: null, content: raw };
}

// ─── PROFILE ─────────────────────────────────────────────────────────────────
export function useProfile(userId?: string) {
  return useQuery({
    queryKey: ["profile", userId],
    staleTime: STALE.DEFAULT,
    queryFn: async (): Promise<Profile | null> => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select(PUBLIC_PROFILE_COLUMNS)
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

// ─── CREATIONS ───────────────────────────────────────────────────────────────
export function useFeedCreations() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["creations", "feed"],
    staleTime: STALE.DEFAULT,
    queryFn: async (): Promise<Post[]> => {
      const { data, error } = await supabase
        .from("posts")
        .select("*, profiles!posts_user_id_fkey(username, display_name, avatar_url, is_verified)")
        .eq("is_draft", false)
        .eq("is_archived", false)
        .eq("is_removed", false)
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return (data ?? []) as Post[];
    },
    enabled: !!user,
  });
}

/** @deprecated Use useFeedCreations instead */
export const useFeedPosts = useFeedCreations;

/** Infinite-scroll feed hook with filter support. */
export function useFeedCreationsInfinite(filter: FeedFilter = "all") {
  const { user } = useAuth();

  const buildQuery = useCallback(
    (cursor?: string) => {
      let q = supabase
        .from("posts")
        .select("*, profiles!posts_user_id_fkey(username, display_name, avatar_url, is_verified)")
        .eq("is_draft", false)
        .eq("is_archived", false)
        .eq("is_removed", false)
        .limit(PAGE_SIZE);

      if (filter === "trending") {
        q = q
          .order("likes_count", { ascending: false })
          .order("comments_count", { ascending: false })
          .order("created_at", { ascending: false });
        if (cursor) {
          q = q.lt("created_at", cursor);
        }
      } else if (filter === "following" && user?.id) {
        q = q.not("user_id", "eq", user.id);
      } else {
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
    const { data, error } = await supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", user.id);
    if (error) throw error;
    return (data ?? []).map((r) => r.following_id);
  }, [user?.id, filter]);

  return useInfiniteQuery({
    queryKey: ["creations", "feed", "infinite", filter, user?.id],
    staleTime: STALE.DEFAULT,
    queryFn: async ({ pageParam }: { pageParam: string | undefined }): Promise<Post[]> => {
      if (filter === "following") {
        const followingIds = await fetchFollowingIds();
        if (followingIds.length === 0) return [];

        let q = supabase
          .from("posts")
          .select("*, profiles!posts_user_id_fkey(username, display_name, avatar_url, is_verified)")
          .eq("is_draft", false)
          .eq("is_archived", false)
          .eq("is_removed", false)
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

/** @deprecated Use useFeedCreationsInfinite instead */
export const useFeedPostsInfinite = useFeedCreationsInfinite;

/** Realtime subscription for new-creation indicator */
export function useFeedNewCreationsCount() {
  const { user } = useAuth();
  const [count, setCount] = useState(0);
  const latestRef = useRef<string>(new Date().toISOString());

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`feed-new-creations:${++_realtimeChannelSeq}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "posts" },
        (payload) => {
          const newPost = payload.new as RealtimePostInsert | null;
          if (newPost && newPost.user_id !== user.id && !newPost.is_draft) {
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

/** @deprecated Use useFeedNewCreationsCount instead */
export const useFeedNewPostsCount = useFeedNewCreationsCount;

export function useFeedRealtime() {
  const qc = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel(`feed-creations:${++_realtimeChannelSeq}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "posts" }, () => {
        qc.invalidateQueries({ queryKey: ["creations", "feed"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "likes" }, () => {
        // Keep invalidation consistent with the feed query key to avoid extra/unnecessary refetches
        qc.invalidateQueries({ queryKey: ["creations", "feed"] });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "comments" }, () => {
        // Keep invalidation consistent with the feed query key to avoid extra/unnecessary refetches
        qc.invalidateQueries({ queryKey: ["creations", "feed"] });
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [qc]);
}

export function useUserCreations(userId?: string, includeDrafts = false, limit = 50) {
  const upperLimit = Math.min(limit, 100);
  return useQuery({
    queryKey: ["creations", "user", userId, includeDrafts, upperLimit],
    staleTime: STALE.DEFAULT,
    queryFn: async (): Promise<Post[]> => {
      let q = supabase
        .from("posts")
        .select("*, profiles!posts_user_id_fkey(username, display_name, avatar_url)")
        .eq("user_id", userId!)
        .eq("is_removed", false);
      if (!includeDrafts) q = q.eq("is_draft", false).eq("is_archived", false);
      const { data, error } = await q.order("created_at", { ascending: false }).limit(upperLimit);
      if (error) throw error;
      return (data ?? []) as Post[];
    },
    enabled: !!userId,
  });
}

/** @deprecated Use useUserCreations instead */
export const useUserPosts = useUserCreations;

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

export function useCreateCreation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      content,
      image_url,
      is_draft,
      type,
      title,
    }: {
      content: string;
      image_url?: string;
      is_draft?: boolean;
      type?: CreationType;
      title?: string;
    }): Promise<Post> => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      const creationContent = type ? buildCreationContent(content, type, title ?? "") : content;
      const { data, error } = await supabase
        .from("posts")
        .insert({ user_id: user.id, content: creationContent, image_url, is_draft: is_draft ?? false })
        .select()
        .single();
      if (error) throw error;
      return data as Post;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["creations"] }),
  });
}

/** @deprecated Use useCreateCreation instead */
export const useCreatePost = useCreateCreation;

export function useEditCreation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      creationId,
      content,
      is_draft,
    }: {
      creationId: string;
      content: string;
      is_draft?: boolean;
    }): Promise<Post> => {
      const updates: { content: string; is_draft?: boolean } = { content: content.trim() };
      if (is_draft !== undefined) updates.is_draft = is_draft;
      const { data, error } = await supabase
        .from("posts")
        .update(updates)
        .eq("id", creationId)
        .select("*, profiles!posts_user_id_fkey(username, display_name, avatar_url, is_verified)")
        .single();
      if (error) throw error;
      return data as Post;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["creations"] });
      qc.invalidateQueries({ queryKey: ["drafts"] });
      qc.invalidateQueries({ queryKey: ["my-posts"] });
      qc.invalidateQueries({ queryKey: ["post", vars.creationId] });
      toast.success(vars.is_draft === false ? "Draft published" : "Post updated");
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Failed to update post");
    },
  });
}

export function useDeleteCreation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (creationId: string): Promise<void> => {
      const { error } = await supabase.from("posts").delete().eq("id", creationId);
      if (error) throw error;
    },
    onSuccess: (_d, creationId) => {
      qc.invalidateQueries({ queryKey: ["creations"] });
      qc.invalidateQueries({ queryKey: ["drafts"] });
      qc.invalidateQueries({ queryKey: ["my-posts"] });
      qc.invalidateQueries({ queryKey: ["post", creationId] });
      qc.invalidateQueries({ queryKey: ["bookmarked-posts"] });
      qc.invalidateQueries({ queryKey: ["liked-posts"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Failed to delete post");
    },
  });
}

/** @deprecated Use useDeleteCreation instead */
export const useDeletePost = useDeleteCreation;

// ─── POST DETAIL & COMMENTS ──────────────────────────────────────────────────
export function usePostDetail(postId?: string) {
  return useQuery({
    queryKey: ["post", postId],
    staleTime: STALE.SHORT,
    queryFn: async (): Promise<Post | null> => {
      if (!postId) return null;
      const { data, error } = await supabase
        .from("posts")
        .select("*, profiles!posts_user_id_fkey(username, display_name, avatar_url, is_verified)")
        .eq("id", postId)
        .maybeSingle();
      if (error) throw error;
      return (data as Post | null) ?? null;
    },
    enabled: !!postId,
  });
}

export function useComments(postId?: string) {
  return useQuery({
    queryKey: ["comments", postId],
    staleTime: STALE.SHORT,
    queryFn: async (): Promise<Comment[]> => {
      if (!postId) return [];
      const { data, error } = await supabase
        .from("comments")
        .select("*, profiles!comments_user_id_fkey(username, display_name, avatar_url, is_verified)")
        .eq("post_id", postId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Comment[];
    },
    enabled: !!postId,
  });
}

export function useCreateComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ postId, content }: { postId: string; content: string }): Promise<Comment> => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      const trimmed = content.trim();
      if (!trimmed) throw new Error("Comment cannot be empty");
      const { data, error } = await supabase
        .from("comments")
        .insert({ post_id: postId, user_id: user.id, content: trimmed })
        .select("*, profiles!comments_user_id_fkey(username, display_name, avatar_url, is_verified)")
        .single();
      if (error) throw error;
      return data as Comment;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["comments", vars.postId] });
      qc.invalidateQueries({ queryKey: ["post", vars.postId] });
      qc.invalidateQueries({ queryKey: ["creations"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Failed to post comment");
    },
  });
}

export function useDeleteComment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ commentId }: { commentId: string; postId: string }): Promise<void> => {
      const { error } = await supabase.from("comments").delete().eq("id", commentId);
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["comments", vars.postId] });
      qc.invalidateQueries({ queryKey: ["post", vars.postId] });
      qc.invalidateQueries({ queryKey: ["creations"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Failed to delete comment");
    },
  });
}

// ─── LIKES ───────────────────────────────────────────────────────────────────
export function useLike(creationId: string) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: liked } = useQuery({
    queryKey: ["like", creationId, user?.id],
    staleTime: STALE.DEFAULT,
    queryFn: async (): Promise<boolean> => {
      if (!user) return false;
      const { data, error } = await supabase
        .from("likes")
        .select("post_id")
        .eq("post_id", creationId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
    enabled: !!user,
  });

  const toggle = useMutation({
    mutationFn: async (): Promise<void> => {
      if (!user) throw new Error("Not authenticated");
      const res = (liked
        ? await supabase.from("likes").delete().eq("post_id", creationId).eq("user_id", user.id)
        : await supabase.from("likes").insert({ post_id: creationId, user_id: user.id })) as {
        error?: { message: string } | null;
      } | null;
      if (res?.error) throw new Error(res.error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["like", creationId] });
      qc.invalidateQueries({ queryKey: ["creations"] });
      qc.invalidateQueries({ queryKey: ["post", creationId] });
      qc.invalidateQueries({ queryKey: ["liked-posts"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Could not update like");
    },
  });

  const safeToggle = () => {
    if (toggle.isPending) return; // prevent concurrent duplicate requests
    toggle.mutate();
  };

  return { liked: !!liked, toggle: safeToggle };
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
      const { data, error } = await supabase
        .from("follows")
        .select("follower_id")
        .eq("follower_id", user.id)
        .eq("following_id", targetUserId)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
    enabled: !!user && !!targetUserId && user.id !== targetUserId,
  });

  const toggle = useMutation({
    mutationFn: async (): Promise<void> => {
      if (!user || !targetUserId) throw new Error("Missing params");
      const { error } = isFollowing
        ? await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", targetUserId)
        : await supabase.from("follows").insert({ follower_id: user.id, following_id: targetUserId });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["follow"] });
      qc.invalidateQueries({ queryKey: ["followers"] });
      qc.invalidateQueries({ queryKey: ["profile", targetUserId] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Failed to update follow status");
    },
  });

  const safeToggle = () => {
    if (toggle.isPending) return; // prevent concurrent duplicate requests
    toggle.mutate();
  };

  return { isFollowing: !!isFollowing, toggle: safeToggle, busy: toggle.isPending };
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
    // Invalidate using the same queryKey shape as the notifications query to avoid incorrect/extra refetches.
    qc.invalidateQueries({ queryKey: ["notifications", user?.id] });
  }, [user?.id, qc]);

  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel(`notifications:${user.id}:${++_realtimeChannelSeq}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${user.id}`,
      }, () => qc.invalidateQueries({ queryKey: ["notifications", user?.id] }))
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
export function useBookmark(creationId: string) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: bookmarked } = useQuery({
    queryKey: ["bookmark", creationId, user?.id],
    staleTime: STALE.DEFAULT,
    queryFn: async (): Promise<boolean> => {
      if (!user) return false;
      const { data, error } = await supabase
        .from("bookmarks")
        .select("post_id")
        .eq("post_id", creationId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
    enabled: !!user,
  });

  const toggle = useMutation({
    mutationFn: async (): Promise<void> => {
      if (!user) throw new Error("Not authenticated");
      const { error } = bookmarked
        ? await supabase.from("bookmarks").delete().eq("post_id", creationId).eq("user_id", user.id)
        : await supabase.from("bookmarks").insert({ post_id: creationId, user_id: user.id });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["bookmark", creationId] });
      qc.invalidateQueries({ queryKey: ["bookmarked-posts"] });
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Could not update bookmark");
    },
  });

  const safeToggle = () => {
    if (toggle.isPending) return; // prevent concurrent duplicate requests
    toggle.mutate();
  };

  return { bookmarked: !!bookmarked, toggle: safeToggle, busy: toggle.isPending };
}

export function useBookmarkedPosts(userId?: string) {
  return useQuery({
    queryKey: ["bookmarked-posts", userId],
    staleTime: STALE.SHORT,
    queryFn: async (): Promise<Post[]> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("bookmarks")
        .select("post:posts(*, profiles!posts_user_id_fkey(username, display_name, avatar_url, is_verified))")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return ((data ?? []) as { post: Post | null }[])
        .map((row) => row.post)
        .filter((p): p is Post => Boolean(p && !p.is_removed && !p.is_draft));
    },
    enabled: !!userId,
  });
}

export function useLikedPosts(userId?: string) {
  return useQuery({
    queryKey: ["liked-posts", userId],
    staleTime: STALE.SHORT,
    queryFn: async (): Promise<Post[]> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("likes")
        .select("post:posts(*, profiles!posts_user_id_fkey(username, display_name, avatar_url, is_verified))")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return ((data ?? []) as { post: Post | null }[])
        .map((row) => row.post)
        .filter((p): p is Post => Boolean(p && !p.is_removed && !p.is_draft));
    },
    enabled: !!userId,
  });
}

// ─── FRIENDS & BLOCKING ──────────────────────────────────────────────────────
export function useFriendStatus(otherUserId?: string) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["friend-status", user?.id, otherUserId],
    staleTime: STALE.SHORT,
    queryFn: async (): Promise<FriendRequest | null> => {
      if (!user?.id || !otherUserId || user.id === otherUserId) return null;
      const { data, error } = await supabase
        .from("friend_requests")
        .select("*")
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${user.id})`)
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return (data as FriendRequest | null) ?? null;
    },
    enabled: !!user?.id && !!otherUserId && user.id !== otherUserId,
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["friend-status"] });
    qc.invalidateQueries({ queryKey: ["friend-requests"] });
    qc.invalidateQueries({ queryKey: ["friends-list"] });
  };

  const sendRequest = useMutation({
    mutationFn: async () => {
      if (!user?.id || !otherUserId) throw new Error("Missing user");
      const { error } = await supabase
        .from("friend_requests")
        .upsert(
          { sender_id: user.id, receiver_id: otherUserId, status: "pending" },
          { onConflict: "sender_id,receiver_id" }
        );
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Friend request sent");
      invalidate();
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : "Could not send request"),
  });

  const cancelOrRemove = useMutation({
    mutationFn: async (requestId: string) => {
      const { error } = await supabase.from("friend_requests").delete().eq("id", requestId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Connection updated");
      invalidate();
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : "Could not remove friend/request"),
  });

  const respond = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: "accepted" | "rejected" }) => {
      const { error } = await supabase.from("friend_requests").update({ status }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      toast.success(vars.status === "accepted" ? "Friend request accepted" : "Friend request declined");
      invalidate();
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : "Failed to update request"),
  });

  return {
    relation: query.data ?? null,
    isLoading: query.isLoading,
    sendRequest,
    cancelOrRemove,
    respond,
  };
}

export function useBlockUser(targetUserId?: string) {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["user-block", user?.id, targetUserId],
    staleTime: STALE.SHORT,
    queryFn: async (): Promise<boolean> => {
      if (!user?.id || !targetUserId || user.id === targetUserId) return false;
      const { data, error } = await supabase
        .from("user_blocks")
        .select("blocked_id")
        .eq("blocker_id", user.id)
        .eq("blocked_id", targetUserId)
        .maybeSingle();
      if (error) throw error;
      return !!data;
    },
    enabled: !!user?.id && !!targetUserId && user.id !== targetUserId,
  });

  const toggleBlock = useMutation({
    mutationFn: async () => {
      if (!user?.id || !targetUserId) throw new Error("Missing user");
      if (query.data) {
        const { error } = await supabase
          .from("user_blocks")
          .delete()
          .eq("blocker_id", user.id)
          .eq("blocked_id", targetUserId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("user_blocks")
          .insert({ blocker_id: user.id, blocked_id: targetUserId });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success(query.data ? "User unblocked" : "User blocked");
      qc.invalidateQueries({ queryKey: ["user-block", user?.id, targetUserId] });
      qc.invalidateQueries({ queryKey: ["creations"] });
      qc.invalidateQueries({ queryKey: ["conversations"] });
    },
    onError: (err: unknown) => toast.error(err instanceof Error ? err.message : "Could not update block"),
  });

  return { isBlocked: !!query.data, toggleBlock, busy: toggleBlock.isPending };
}

export function useFriendsList() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["friends-list", user?.id],
    staleTime: STALE.SHORT,
    queryFn: async (): Promise<{ requestId: string; friend: Pick<Profile, "user_id" | "username" | "display_name" | "avatar_url"> }[]> => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("friend_requests")
        .select(`
          id,
          sender_id,
          receiver_id,
          sender:profiles!sender_id(user_id, username, display_name, avatar_url),
          receiver:profiles!receiver_id(user_id, username, display_name, avatar_url)
        `)
        .eq("status", "accepted")
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);
      if (error) throw error;
      return ((data ?? []) as unknown as FriendRequest[])
        .map((row) => {
          const friend = row.sender_id === user.id ? row.receiver : row.sender;
          return friend ? { requestId: row.id, friend } : null;
        })
        .filter((x): x is { requestId: string; friend: Pick<Profile, "user_id" | "username" | "display_name" | "avatar_url"> } => Boolean(x));
    },
    enabled: !!user?.id,
  });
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
      return ((data ?? []) as UserAchievementRow[])
        .map((row) => row.achievement)
        .filter((achievement): achievement is Achievement => Boolean(achievement));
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

      const rows = (entries ?? []) as LeaderboardRow[];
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
        return counts.map((count) => Math.round((count / max) * 100));
      };

      const activityRows = [...(posts.data ?? []), ...(likes.data ?? []), ...(comments.data ?? [])];
      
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
export function useReport() {
  return useMutation({
    mutationFn: async ({
      creationId, postId, userId, commentId, reason, description,
    }: {
      creationId?: string; postId?: string; userId?: string; commentId?: string;
      reason: string; description?: string;
    }): Promise<void> => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("reports").insert({
        reporter_id:         user.id,
        reported_post_id:    creationId ?? postId ?? null,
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
      if (typeof supabase.rpc === "function") {
        const { data: rpcData, error: rpcErr } = await supabase.rpc("admin_list_reports", {
          p_status: status,
          p_limit: 50,
          p_offset: 0,
        });
        if (!rpcErr && Array.isArray(rpcData)) {
          return rpcData.map((row: Record<string, unknown>) => ({
            ...(row as unknown as Report),
            user: row.reported_username
              ? {
                  username: String(row.reported_username),
                  avatar_url: null,
                  is_banned: Boolean(row.reported_is_banned),
                }
              : undefined,
          }));
        }
      }
      const { data, error } = await supabase
        .from("reports")
        .select(`
          id, reporter_id, reported_user_id, reported_post_id, reported_comment_id, reason, description, status, created_at, updated_at,
          reporter:profiles!reporter_id(username, avatar_url),
          post:posts!reported_post_id(content, user_id),
          user:profiles!reported_user_id(username, avatar_url)
        `)
        .eq("status", status)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as unknown as Report[];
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

export function useRemoveCreation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ creationId, postId, reason }: { creationId?: string; postId?: string; reason: string }): Promise<void> => {
      const targetId = creationId ?? postId;
      if (!targetId) throw new Error("creationId or postId is required");
      const { error } = await supabase.rpc("remove_post", {
        p_post_id: targetId, p_reason: reason,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["creations"] });
      qc.invalidateQueries({ queryKey: ["admin-reports"] });
      qc.invalidateQueries({ queryKey: ["moderation-log"] });
    },
  });
}

/** @deprecated Use useRemoveCreation instead */
export const useRemovePost = useRemoveCreation;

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
  timeoutMs?: number;
  warningMs?: number;
  adminOnly?: boolean;
}

export interface UseAdminSessionResult {
  remainingMs: number;
  showWarning: boolean;
  expired: boolean;
  resetTimer: () => void;
  forceLogout: () => Promise<void>;
}

export function useAdminSession(options: UseAdminSessionOptions = {}): UseAdminSessionResult {
  const {
    timeoutMs = 15 * 60 * 1000,
    warningMs = 2 * 60 * 1000,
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

  const isPrivileged = (profile?.is_admin || profile?.is_moderator) ?? false;
  const shouldEnforce = !adminOnly || isPrivileged;

  useEffect(() => {
    if (!shouldEnforce || !user) return;

    const activityEvents = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    const handleActivity = () => {
      lastActivityRef.current = Date.now();
      setShowWarning(false);
    };

    activityEvents.forEach(event => {
      window.addEventListener(event, handleActivity);
    });

    timerRef.current = setInterval(() => {
      const elapsed = Date.now() - lastActivityRef.current;
      const remaining = timeoutMs - elapsed;

      if (remaining <= 0) {
        setExpired(true);
        setShowWarning(false);
        setRemainingMs(0);
        if (timerRef.current) clearInterval(timerRef.current);
        void forceLogout();
      } else if (remaining <= warningMs) {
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
  }, [shouldEnforce, user, timeoutMs, warningMs, forceLogout]);

  return { remainingMs, showWarning, expired, resetTimer, forceLogout };
}

// ─── ALBUMS & PHOTO ITEMS ─────────────────────────────────────────────────────
const ALLOWED_ALBUM_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_ALBUM_IMAGE_BYTES = 10 * 1024 * 1024;

export function useMyAlbums(userId?: string) {
  return useQuery({
    queryKey: ["albums", userId],
    staleTime: STALE.DEFAULT,
    queryFn: async (): Promise<Album[]> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("albums")
        .select("*")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Album[];
    },
    enabled: !!userId,
  });
}

export function useAlbumItems(albumId?: string | null) {
  return useQuery({
    queryKey: ["album-items", albumId],
    staleTime: STALE.DEFAULT,
    queryFn: async (): Promise<AlbumItem[]> => {
      if (!albumId) return [];
      const { data, error } = await supabase
        .from("album_items")
        .select("*")
        .eq("album_id", albumId)
        .order("position", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as AlbumItem[];
    },
    enabled: !!albumId,
  });
}

export function useCreateAlbum() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      title,
      description,
      isPublic = true,
    }: {
      title: string;
      description?: string;
      isPublic?: boolean;
    }): Promise<Album> => {
      if (!user) throw new Error("Not authenticated");
      const trimmedTitle = title.trim();
      if (!trimmedTitle) throw new Error("Album title is required");
      const { data, error } = await supabase
        .from("albums")
        .insert({
          user_id: user.id,
          title: trimmedTitle,
          description: description?.trim() || null,
          is_public: isPublic,
        })
        .select("*")
        .single();
      if (error) throw error;
      return data as Album;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["albums"] });
      toast.success("Album created");
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Could not create album");
    },
  });
}

export function useDeleteAlbum() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (albumId: string): Promise<void> => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("albums")
        .delete()
        .eq("id", albumId)
        .eq("user_id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["albums"] });
      qc.invalidateQueries({ queryKey: ["album-items"] });
      toast.success("Album deleted");
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Could not delete album");
    },
  });
}

export function useUploadAlbumPhoto() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      albumId,
      file,
      caption,
      setAsCover,
    }: {
      albumId: string;
      file: File;
      caption?: string;
      setAsCover?: boolean;
    }): Promise<AlbumItem> => {
      if (!user) throw new Error("Not authenticated");
      if (!ALLOWED_ALBUM_MIME_TYPES.has(file.type)) {
        throw new Error("Supported formats: JPEG, PNG, or WebP");
      }
      if (file.size > MAX_ALBUM_IMAGE_BYTES) {
        throw new Error("Image must be 10 MB or smaller");
      }

      const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
      const fileId = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const storagePath = `${user.id}/${albumId}/${fileId}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("album-images")
        .upload(storagePath, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;

      const { data: urlData } = supabase.storage.from("album-images").getPublicUrl(storagePath);
      const imageUrl = urlData.publicUrl;

      const { data: item, error: insertError } = await supabase
        .from("album_items")
        .insert({
          album_id: albumId,
          image_url: imageUrl,
          caption: caption?.trim() || null,
        })
        .select("*")
        .single();
      if (insertError) throw insertError;

      if (setAsCover) {
        await supabase
          .from("albums")
          .update({ cover_url: imageUrl })
          .eq("id", albumId)
          .eq("user_id", user.id);
      }
      return item as AlbumItem;
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["album-items", vars.albumId] });
      qc.invalidateQueries({ queryKey: ["albums"] });
      toast.success("Photo added to album");
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Could not upload photo");
    },
  });
}

export function useDeleteAlbumPhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ itemId }: { itemId: string; albumId: string }): Promise<void> => {
      const { error } = await supabase.from("album_items").delete().eq("id", itemId);
      if (error) throw error;
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ["album-items", vars.albumId] });
      toast.success("Photo removed");
    },
    onError: (err: unknown) => {
      toast.error(err instanceof Error ? err.message : "Could not remove photo");
    },
  });
}
