// Developer: Nawfal Aadil S (Co-Founder)
import { apiRequest } from "@/services/apiClient";
import type { PublicUserSummary } from "@/services/messagesApi";

export interface FeedCommentItem {
  id: string;
  post_id?: string;
  user_id: number;
  author?: PublicUserSummary | null;
  parent_id?: string | null;
  content: string;
  created_at: string;
}

export interface FeedPostItem {
  id: string;
  author_id: number;
  author?: PublicUserSummary | null;
  caption: string;
  media_urls: string[];
  visibility: "public" | "guild" | "private";
  guild_id?: string | null;
  likes_count: number;
  comments_count: number;
  liked_by_me: boolean;
  bookmarked_by_me: boolean;
  recent_comments: FeedCommentItem[];
  created_at: string;
}

export interface StoryItem {
  id: string;
  author_id: number;
  media_url?: string | null;
  media_type: "text" | "image" | "video";
  text_overlay: string;
  background_style: string;
  viewed_by_me: boolean;
  views_count?: number | null;
  viewers?: PublicUserSummary[] | null;
  expires_at: string;
  created_at: string;
}

export interface StoryAuthorGroup {
  author_id: number;
  author?: PublicUserSummary | null;
  has_unviewed: boolean;
  is_self: boolean;
  stories: StoryItem[];
  latest_at: string;
}

export async function listFeedPosts(params: {
  visibility?: "all" | "public" | "guild" | "private" | "bookmarked";
  guild_id?: string;
  limit?: number;
  offset?: number;
} = {}): Promise<{ posts: FeedPostItem[]; total: number }> {
  const sp = new URLSearchParams();
  if (params.visibility) sp.set("visibility", params.visibility);
  if (params.guild_id) sp.set("guild_id", params.guild_id);
  if (params.limit !== undefined) sp.set("limit", String(params.limit));
  if (params.offset !== undefined) sp.set("offset", String(params.offset));
  return apiRequest(`/feed/posts?${sp.toString()}`);
}

export async function createFeedPost(payload: {
  caption: string;
  media_urls: string[];
  visibility: "public" | "guild" | "private";
  guild_id?: string | null;
}): Promise<FeedPostItem> {
  const res = await apiRequest<{ post: FeedPostItem }>("/feed/posts", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.post;
}

export async function deleteFeedPost(postId: string): Promise<void> {
  await apiRequest(`/feed/posts/${encodeURIComponent(postId)}`, { method: "DELETE" });
}

export async function togglePostLike(postId: string): Promise<{ liked: boolean; likes_count: number }> {
  return apiRequest(`/feed/posts/${encodeURIComponent(postId)}/like`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function togglePostBookmark(postId: string): Promise<{ bookmarked: boolean }> {
  return apiRequest(`/feed/posts/${encodeURIComponent(postId)}/bookmark`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function listPostComments(postId: string): Promise<FeedCommentItem[]> {
  const res = await apiRequest<{ comments: FeedCommentItem[] }>(`/feed/posts/${encodeURIComponent(postId)}/comments`);
  return res.comments ?? [];
}

export async function addPostComment(
  postId: string,
  content: string,
  parentId?: string | null,
): Promise<{ comment: FeedCommentItem; comments_count: number }> {
  return apiRequest(`/feed/posts/${encodeURIComponent(postId)}/comments`, {
    method: "POST",
    body: JSON.stringify({ content, parent_id: parentId ?? null }),
  });
}

export async function deletePostComment(commentId: string): Promise<void> {
  await apiRequest(`/feed/comments/${encodeURIComponent(commentId)}`, { method: "DELETE" });
}

export async function reportFeedPost(
  postId: string,
  reason: string,
  details = "",
): Promise<{ case_id: string; status: string; post_id: string }> {
  return apiRequest(`/feed/posts/${encodeURIComponent(postId)}/report`, {
    method: "POST",
    body: JSON.stringify({ reason, details }),
  });
}

export async function uploadFeedMedia(file: File): Promise<{ media_url: string; media_type: string }> {
  const form = new FormData();
  form.append("file", file);
  return apiRequest("/feed/media", { method: "POST", body: form });
}

export async function listActiveStories(): Promise<StoryAuthorGroup[]> {
  const res = await apiRequest<{ story_groups: StoryAuthorGroup[] }>("/stories");
  return res.story_groups ?? [];
}

export async function createStory(payload: {
  media_url?: string | null;
  media_type: "text" | "image" | "video";
  text_overlay: string;
  background_style: string;
}): Promise<StoryItem> {
  const res = await apiRequest<{ story: StoryItem }>("/stories", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return res.story;
}

export async function deleteStory(storyId: string): Promise<void> {
  await apiRequest(`/stories/${encodeURIComponent(storyId)}`, { method: "DELETE" });
}

export async function markStoryViewed(storyId: string): Promise<{ views_count: number }> {
  return apiRequest(`/stories/${encodeURIComponent(storyId)}/view`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function replyToStory(storyId: string, content: string): Promise<{ conversation_id: string; message_id: string }> {
  return apiRequest(`/stories/${encodeURIComponent(storyId)}/reply`, {
    method: "POST",
    body: JSON.stringify({ content }),
  });
}

export async function uploadStoryMedia(file: File): Promise<{ media_url: string; media_type: string }> {
  const form = new FormData();
  form.append("file", file);
  return apiRequest("/stories/media", { method: "POST", body: form });
}
