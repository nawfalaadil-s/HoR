// Developer: Nawfal Aadil S (Co-Founder)
import { apiRequest, API_BASE } from "@/services/apiClient";
import { buildApiRequestInit } from "@/utils/apiAuth";
import type { AvatarConfig, AvatarStyle } from "@/utils/avatarGenerator";

export interface AnonymousIdentityPayload {
  public_id: string;
  username: string;
  avatar_style: AvatarStyle;
  avatar_seed: string;
  avatar_config: AvatarConfig;
  legacy_title: string;
  bio: string;
  last_username_change: string | null;
  created_at: string | null;
  anonymity_notice?: string;
}

export interface UsernameCheckResult {
  valid: boolean;
  available: boolean;
  normalized: string;
  reason: string | null;
}

export async function generateAnonymousUsernames(count = 5): Promise<string[]> {
  const res = await fetch(`${API_BASE}/identity/generate-username?count=${count}`, buildApiRequestInit());
  if (!res.ok) throw new Error("Unable to generate usernames");
  const data = await res.json();
  return Array.isArray(data?.suggestions) ? data.suggestions : [];
}

export async function checkUsernameAvailability(username: string): Promise<UsernameCheckResult> {
  const res = await fetch(
    `${API_BASE}/identity/check-username?username=${encodeURIComponent(username)}`,
    buildApiRequestInit(),
  );
  if (!res.ok) throw new Error("Username check failed");
  return res.json();
}

export async function fetchMyIdentity(): Promise<AnonymousIdentityPayload> {
  const data = await apiRequest<{ identity: AnonymousIdentityPayload }>("/identity/me");
  return data.identity;
}

export async function updateMyIdentity(patch: {
  username?: string;
  avatar_style?: AvatarStyle;
  avatar_seed?: string;
  regenerate_avatar?: boolean;
  avatar_config?: Partial<AvatarConfig>;
  legacy_title?: string;
  bio?: string;
}): Promise<AnonymousIdentityPayload> {
  const data = await apiRequest<{ identity: AnonymousIdentityPayload }>("/identity/me", {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  return data.identity;
}
