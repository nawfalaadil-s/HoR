// Developer: Nawfal Aadil S (Co-Founder)
import { apiRequest } from "@/services/apiClient";

export interface AdminOverviewData {
  metrics: {
    total_accounts: number;
    active_accounts: number;
    suspended_accounts: number;
    new_registrations_24h: number;
    new_registrations_7d: number;
    new_registrations_30d: number;
    dau: number;
    wau: number;
    mau: number;
    total_communities: number;
    total_published_posts: number;
    total_contributions: number;
    total_reflections: number;
    reported_content: number;
    pending_moderation_cases: number;
  };
  health: {
    api_status: string;
    database_status: string;
    cache_backend: string;
    background_tasks_status: string;
    system_errors_24h: number;
  };
  trends: Array<{
    date: string;
    registrations: number;
    active_users: number;
    sessions: number;
    creations: number;
  }>;
  feature_usage: Record<string, number>;
}

export interface PrivacyPreservingAdminUser {
  public_id: string;
  username: string;
  legacy_title: string;
  is_active: boolean;
  is_banned: boolean;
  ban_reason?: string | null;
  roles: string[];
  date_joined: string | null;
  last_login: string | null;
  activity_summary: {
    contributions: number;
    legacy_projects: number;
    moderation_reports: number;
  };
}

export interface ModerationCaseItem {
  id: string;
  target_type: "user" | "post" | "comment" | "community";
  target_id: string;
  reported_public_id: string | null;
  reported_username: string | null;
  reason: string;
  details: string;
  status: "pending" | "reviewing" | "actioned" | "dismissed" | "appealed";
  moderator_notes: string;
  action_taken: string | null;
  appeal_text: string | null;
  appeal_status: string | null;
  action_history: Array<{ event: string; at: string; actor_public_id?: string; action_taken?: string; notes?: string }>;
  created_at: string | null;
  updated_at: string | null;
}

export interface AdminAuditEntry {
  id: string;
  actor_public_id: string | null;
  action: string;
  target_type: string;
  target_id: string;
  details: Record<string, unknown>;
  created_at: string | null;
}

export function fetchAdminOverview(): Promise<AdminOverviewData> {
  return apiRequest<AdminOverviewData>("/admin/overview");
}

export function fetchAdminUsers(params?: { limit?: number; offset?: number; search?: string }): Promise<{
  users: PrivacyPreservingAdminUser[];
  count: number;
  total: number;
}> {
  const qs = new URLSearchParams();
  if (params?.limit) qs.set("limit", String(params.limit));
  if (params?.offset) qs.set("offset", String(params.offset));
  if (params?.search) qs.set("search", params.search);
  return apiRequest(`/admin/users?${qs.toString()}`);
}

export function suspendAdminUser(publicId: string, reason: string, permanent = false): Promise<{ banned: boolean }> {
  return apiRequest(`/admin/users/${encodeURIComponent(publicId)}/suspend`, {
    method: "POST",
    body: JSON.stringify({ reason, permanent }),
  });
}

export function reactivateAdminUser(publicId: string): Promise<{ banned: boolean }> {
  return apiRequest(`/admin/users/${encodeURIComponent(publicId)}/reactivate`, {
    method: "POST",
  });
}

export function fetchModerationCases(status = "all", limit = 50, offset = 0): Promise<{
  cases: ModerationCaseItem[];
  total: number;
}> {
  return apiRequest(`/admin/moderation?status=${encodeURIComponent(status)}&limit=${limit}&offset=${offset}`);
}

export function submitModerationCase(payload: {
  target_type: "user" | "post" | "comment" | "community";
  target_id: string;
  reported_user_identifier?: string;
  reason: string;
  details?: string;
}): Promise<{ case: ModerationCaseItem }> {
  return apiRequest("/admin/moderation", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateModerationCase(
  caseId: string,
  payload: {
    status: "pending" | "reviewing" | "actioned" | "dismissed" | "appealed";
    moderator_notes?: string;
    action_taken?: string;
    appeal_status?: "accepted" | "rejected" | "pending" | "none";
  },
): Promise<{ case: ModerationCaseItem }> {
  return apiRequest(`/admin/moderation/${encodeURIComponent(caseId)}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function fetchAdminAuditLogs(limit = 50, offset = 0): Promise<{
  admin_logs: AdminAuditEntry[];
  moderation_logs: Array<Record<string, unknown>>;
  role_logs: Array<Record<string, unknown>>;
}> {
  return apiRequest(`/admin/audit-logs?limit=${limit}&offset=${offset}`);
}
