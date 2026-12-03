import { buildApiRequestInit } from "@/lib/apiAuth";

function normalizeApiBase(base: string): string {
  const trimmed = (base || "/api/cassie").trim().replace(/\/+$/, "");
  if (!trimmed || trimmed === "/") return "/api/cassie";
  if (trimmed.endsWith("/api/cassie")) return trimmed;
  if (trimmed.endsWith("/api")) return `${trimmed}/cassie`;
  return `${trimmed}/api/cassie`;
}

const API_BASE = normalizeApiBase(import.meta.env.VITE_API_BASE || "/api/cassie");

export type AllowMessagesPolicy = "everyone" | "followers" | "friends" | "none";

export interface PrivacyPreferences {
  is_private: boolean;
  allow_messages_from: AllowMessagesPolicy;
  cassie_memory_consent: boolean;
  cassie_retention_days: number;
  ai_provider_disclosure_accepted: boolean;
  updated_at: string | null;
}

export interface DeleteAccountResult {
  deleted: boolean;
  django_deleted: boolean;
  supabase_deleted: boolean;
  message: string;
}

async function privacyRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, buildApiRequestInit(options));
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (HTTP ${res.status})`);
  }
  return data as T;
}

export async function fetchPrivacyPreferences(): Promise<PrivacyPreferences> {
  const data = await privacyRequest<{ preferences: PrivacyPreferences }>("/privacy/preferences");
  return data.preferences;
}

export async function updatePrivacyPreferences(
  patch: Partial<Omit<PrivacyPreferences, "updated_at">>
): Promise<PrivacyPreferences> {
  const data = await privacyRequest<{ preferences: PrivacyPreferences }>("/privacy/preferences", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return data.preferences;
}

export async function exportMyData(): Promise<{ blob: Blob; filename: string; data: unknown }> {
  const res = await fetch(`${API_BASE}/account/export`, buildApiRequestInit({ method: "GET" }));
  if (!res.ok) {
    const err = await res.json().catch(() => null);
    throw new Error(err?.error || `Export failed (HTTP ${res.status})`);
  }
  const text = await res.text();
  const data = JSON.parse(text);
  const disposition = res.headers.get("Content-Disposition") || "";
  const match = disposition.match(/filename="?([^"]+)"?/i);
  const filename = match?.[1] || `house-of-ravana-export-${new Date().toISOString().slice(0, 10)}.json`;
  const blob = new Blob([text], { type: "application/json" });
  return { blob, filename, data };
}

export async function deleteMyAccount(params: {
  confirm_text: string;
  password?: string;
}): Promise<DeleteAccountResult> {
  return privacyRequest<DeleteAccountResult>("/account/delete", {
    method: "POST",
    body: JSON.stringify(params),
  });
}
