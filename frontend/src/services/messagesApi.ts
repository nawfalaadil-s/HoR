// Developer: Nawfal Aadil S (Co-Founder)
import { apiRequest } from "@/services/apiClient";

export interface PublicUserSummary {
  id: number;
  supabase_user_id?: string | null;
  public_id: string;
  username: string;
  display_name: string;
  avatar_url?: string | null;
  avatar_style?: string;
  avatar_seed?: string | null;
  avatar_config?: Record<string, unknown>;
  legacy_title?: string;
  is_online?: boolean;
}

export interface ChatMessageReaction {
  emoji: string;
  count: number;
  user_ids: number[];
}

export interface ChatReplyPreview {
  id: string;
  sender_id: number;
  sender_username: string;
  content: string;
}

export interface ChatMessageItem {
  id: string;
  conversation_id: string;
  sender_id: number;
  sender?: PublicUserSummary | null;
  client_msg_id?: string | null;
  content: string;
  media_url?: string | null;
  media_type?: string | null;
  reply_to_id?: string | null;
  reply_preview?: ChatReplyPreview | null;
  story_id?: string | null;
  status: "sent" | "delivered" | "read" | string;
  delivered_at?: string | null;
  read_at?: string | null;
  edited_at?: string | null;
  deleted_at?: string | null;
  is_deleted?: boolean;
  reactions: ChatMessageReaction[];
  created_at: string;
}

export interface ChatConversationItem {
  id: string;
  is_group: boolean;
  title?: string | null;
  peer?: PublicUserSummary | null;
  participants: PublicUserSummary[];
  unread_count: number;
  last_message?: {
    id: string;
    sender_id: number;
    content: string;
    status: string;
    created_at: string;
  } | null;
  last_message_at: string;
}

export async function searchUsers(
  q: string,
  cursor?: string | null,
  limit = 20,
): Promise<{ users: PublicUserSummary[]; next_cursor: string | null; has_more: boolean }> {
  const sp = new URLSearchParams();
  if (q.trim()) sp.set("q", q.trim());
  if (cursor) sp.set("cursor", cursor);
  sp.set("limit", String(limit));
  return apiRequest(`/users/search?${sp.toString()}`);
}

export async function blockUser(userId: string | number): Promise<void> {
  await apiRequest(`/users/${encodeURIComponent(String(userId))}/block`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function unblockUser(userId: string | number): Promise<void> {
  await apiRequest(`/users/${encodeURIComponent(String(userId))}/block`, { method: "DELETE" });
}

export async function listConversations(): Promise<ChatConversationItem[]> {
  const res = await apiRequest<{ conversations: ChatConversationItem[] }>("/messages/conversations");
  return res.conversations ?? [];
}

export async function createOrGetConversation(participantId: string | number): Promise<ChatConversationItem> {
  const res = await apiRequest<{ conversation: ChatConversationItem }>("/messages/conversations", {
    method: "POST",
    body: JSON.stringify({ participant_id: String(participantId) }),
  });
  return res.conversation;
}

export async function listConversationMessages(
  conversationId: string,
  limit = 50,
  offset = 0,
  before?: string | null,
): Promise<{ messages: ChatMessageItem[]; total: number; next_cursor?: string | null }> {
  const sp = new URLSearchParams({ limit: String(limit), offset: String(offset) });
  if (before) sp.set("before", before);
  return apiRequest(
    `/messages/conversations/${encodeURIComponent(conversationId)}/messages?${sp.toString()}`,
  );
}

export async function sendChatMessage(
  conversationId: string,
  payload: {
    content: string;
    media_url?: string | null;
    media_type?: string | null;
    reply_to_id?: string | null;
    story_id?: string | null;
    client_msg_id?: string | null;
  },
): Promise<ChatMessageItem> {
  const res = await apiRequest<{ message: ChatMessageItem }>(
    `/messages/conversations/${encodeURIComponent(conversationId)}/messages`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  return res.message;
}

export async function markConversationRead(conversationId: string): Promise<void> {
  await apiRequest(`/messages/conversations/${encodeURIComponent(conversationId)}/read`, {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export async function editChatMessage(messageId: string, content: string): Promise<{ id: string; content: string; edited_at: string }> {
  return apiRequest(`/messages/${encodeURIComponent(messageId)}`, {
    method: "PATCH",
    body: JSON.stringify({ content }),
  });
}

export async function deleteChatMessage(messageId: string): Promise<void> {
  await apiRequest(`/messages/${encodeURIComponent(messageId)}`, { method: "DELETE" });
}

export async function toggleMessageReaction(messageId: string, emoji: string): Promise<{ active: boolean }> {
  return apiRequest(`/messages/${encodeURIComponent(messageId)}/reactions`, {
    method: "POST",
    body: JSON.stringify({ emoji }),
  });
}

export async function uploadChatMedia(file: File): Promise<{ media_url: string; media_type: string }> {
  const form = new FormData();
  form.append("file", file);
  return apiRequest("/messages/media", { method: "POST", body: form });
}
