import { buildApiRequestInit } from "@/lib/apiAuth";

function normalizeApiBase(base: string): string {
  const trimmed = (base || "/api/cassie").trim().replace(/\/+$/, "");
  if (!trimmed || trimmed === "/") return "/api/cassie";
  if (trimmed.endsWith("/api/cassie")) return trimmed;
  if (trimmed.endsWith("/api")) return `${trimmed}/cassie`;
  return `${trimmed}/api/cassie`;
}

const API_BASE = normalizeApiBase(import.meta.env.VITE_API_BASE || "/api/cassie");

export interface CassieChatTurn {
  role: string;
  content: string;
}

export interface CassieChatResponse {
  reply: string;
  session_id: string;
}

export interface CassieHistoryResponse {
  history: CassieChatTurn[];
}

export class CassieApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "CassieApiError";
    this.status = status;
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, buildApiRequestInit(options));
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    throw new CassieApiError(res.status, data?.error || `Cassie request failed (HTTP ${res.status})`);
  }

  return data as T;
}

export async function sendCassieMessage(message: string, sessionId: string): Promise<CassieChatResponse> {
  return request<CassieChatResponse>("/chat", {
    method: "POST",
    body: JSON.stringify({ message, session_id: sessionId }),
  });
}

export async function fetchCassieHistory(userId: string, sessionId: string): Promise<CassieChatTurn[]> {
  const query = new URLSearchParams({ user_id: userId, session_id: sessionId });
  const data = await request<CassieHistoryResponse>(`/chat?${query.toString()}`);
  return data.history ?? [];
}
