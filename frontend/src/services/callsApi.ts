// Developer: Nawfal Aadil S (Co-Founder)
import { apiRequest } from "@/services/apiClient";
import type { PublicUserSummary } from "@/services/messagesApi";

export interface CallSessionRecord {
  id: string;
  conversation_id: string;
  caller_id: number;
  callee_id: number;
  caller?: PublicUserSummary | null;
  callee?: PublicUserSummary | null;
  call_type: "audio" | "video";
  status: "ringing" | "active" | "missed" | "declined" | "ended";
  duration_seconds: number;
  started_at: string;
  answered_at?: string | null;
  ended_at?: string | null;
}

export async function initiateCallSession(
  conversationId: string,
  callType: "audio" | "video",
): Promise<CallSessionRecord> {
  const res = await apiRequest<{ call: CallSessionRecord }>("/calls", {
    method: "POST",
    body: JSON.stringify({ conversation_id: conversationId, call_type: callType }),
  });
  return res.call;
}

export async function acceptCallSession(callId: string): Promise<CallSessionRecord> {
  const res = await apiRequest<{ call: CallSessionRecord }>(`/calls/${encodeURIComponent(callId)}/accept`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  return res.call;
}

export async function declineCallSession(callId: string): Promise<CallSessionRecord> {
  const res = await apiRequest<{ call: CallSessionRecord }>(`/calls/${encodeURIComponent(callId)}/decline`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  return res.call;
}

export async function endCallSession(callId: string): Promise<CallSessionRecord> {
  const res = await apiRequest<{ call: CallSessionRecord }>(`/calls/${encodeURIComponent(callId)}/end`, {
    method: "POST",
    body: JSON.stringify({}),
  });
  return res.call;
}

export async function listCallHistory(): Promise<CallSessionRecord[]> {
  const res = await apiRequest<{ calls: CallSessionRecord[] }>("/calls/history");
  return res.calls ?? [];
}
