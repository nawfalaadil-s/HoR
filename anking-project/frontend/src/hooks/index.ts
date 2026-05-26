import { useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { Post, Profile, Notification, SearchResult } from "@/types";

// ─── Stale-time constants ────────────────────────────────────────────────────
const STALE = {
  SHORT:   30_000,   // 30 s  – notifications, messages
  DEFAULT: 60_000,   // 1 min – feed, profiles
  LONG:    120_000,  // 2 min – search
  STATIC:  3_600_000, // 1 hr  – achievements, leaderboard
} as const;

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

export function useUserPosts(userId?: string, includeDrafts = false) {
  return useQuery({
    queryKey: ["posts", "user", userId, includeDrafts],
    staleTime: STALE.DEFAULT,
    queryFn: async (): Promise<Post[]> => {
      let q = supabase
        .from("posts")
        .select("*, profiles(username, display_name, avatar_url)")
        .eq("user_id", userId!);
      if (!includeDrafts) q = q.eq("is_draft", false);
      const { data, error } = await q.order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Post[];
    },
    enabled: !!userId,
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
