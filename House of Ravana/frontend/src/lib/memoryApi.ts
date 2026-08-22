/**
 * API client for Living Memory System, Legacy System, and Real World Impact System.
 */

import type {
  LivingMemory,
  LegacyBook,
  LegacyHighlight,
  RealWorldImpact,
  ImpactMetrics,
  Anniversary,
  Milestone,
  MeaningfulConversation,
  MemoryDashboard,
  MemoryType,
  BookType,
  ImpactCategory,
  AnniversaryType,
  MilestoneType,
  // Time Well Spent
  UsageSession,
  DailyReflection,
  // Community Council
  CouncilMember,
  CommunityEvent,
  MentorshipRelationship,
  // Contribution Economy
  Contribution,
  ContributionMetrics,
  ContributionType,
  Skill,
  UserSkill,
  // Accessibility
  AccessibilityPreferences,
  LanguagePreference,
} from "@/types";
import { buildApiRequestInit } from "@/lib/apiAuth";

function normalizeApiBase(base: string): string {
  const trimmed = (base || "/api/cassie").trim().replace(/\/+$/, "");
  if (!trimmed || trimmed === "/") return "/api/cassie";
  if (trimmed.endsWith("/api/cassie")) return trimmed;
  if (trimmed.endsWith("/api")) return `${trimmed}/cassie`;
  return `${trimmed}/api/cassie`;
}

const API_BASE = normalizeApiBase(import.meta.env.VITE_API_BASE || "/api/cassie");

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, buildApiRequestInit(options));

  if (!res.ok) {
    const error = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(error.error || `HTTP ${res.status}`);
  }

  return res.json();
}

// ── Living Memory System ──────────────────────────────────────────────────────

export async function getMemories(
  userId: string,
  params?: {
    memory_type?: MemoryType;
    limit?: number;
    offset?: number;
  }
): Promise<{ memories: LivingMemory[]; count: number }> {
  const searchParams = new URLSearchParams({ user_id: userId });
  if (params?.memory_type) searchParams.set("memory_type", params.memory_type);
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.offset) searchParams.set("offset", String(params.offset));

  return request(`/memories?${searchParams.toString()}`);
}

export async function createMemory(data: {
  user_id: string;
  memory_type: MemoryType;
  title: string;
  description: string;
  context_data?: Record<string, any>;
  occurred_at?: string;
}): Promise<{ memory: LivingMemory }> {
  return request("/memories", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateMemory(
  memoryId: string,
  data: {
    celebrated?: boolean;
    title?: string;
    description?: string;
  }
): Promise<{ memory: LivingMemory }> {
  return request(`/memories/${memoryId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteMemory(memoryId: string): Promise<{ success: boolean }> {
  return request(`/memories/${memoryId}`, {
    method: "DELETE",
  });
}

// ── Legacy System ─────────────────────────────────────────────────────────────

export async function getLegacyBooks(
  userId: string,
  bookType?: BookType
): Promise<{ legacy_books: LegacyBook[]; count: number }> {
  const searchParams = new URLSearchParams({ user_id: userId });
  if (bookType) searchParams.set("book_type", bookType);

  return request(`/legacy-books?${searchParams.toString()}`);
}

export async function generateLegacyBook(data: {
  user_id: string;
  book_type?: BookType;
  period_start?: string;
  period_end?: string;
}): Promise<{ legacy_book: LegacyBook }> {
  return request("/legacy-books", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getLegacyBook(
  bookId: string
): Promise<{ legacy_book: LegacyBook }> {
  return request(`/legacy-books/${bookId}`);
}

// ── Real World Impact System ──────────────────────────────────────────────────

export async function getImpacts(
  userId: string,
  params?: {
    category?: ImpactCategory;
    limit?: number;
    offset?: number;
  }
): Promise<{ impacts: RealWorldImpact[]; count: number }> {
  const searchParams = new URLSearchParams({ user_id: userId });
  if (params?.category) searchParams.set("category", params.category);
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.offset) searchParams.set("offset", String(params.offset));

  return request(`/impacts?${searchParams.toString()}`);
}

export async function createImpact(data: {
  user_id: string;
  category: ImpactCategory;
  title: string;
  description: string;
  impact_score?: number;
  related_users?: string[];
  related_guilds?: string[];
  related_projects?: string[];
  evidence?: Record<string, any>;
  occurred_at?: string;
}): Promise<{ impact: RealWorldImpact }> {
  return request("/impacts", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getImpactMetrics(
  userId: string
): Promise<{ impact_metrics: ImpactMetrics }> {
  return request(`/impacts/metrics/${userId}`);
}

// ── Anniversaries ─────────────────────────────────────────────────────────────

export async function getAnniversaries(
  userId: string,
  upcoming = false
): Promise<{ anniversaries: Anniversary[]; count: number }> {
  const searchParams = new URLSearchParams({
    user_id: userId,
    upcoming: String(upcoming),
  });
  return request(`/anniversaries?${searchParams.toString()}`);
}

export async function createAnniversary(data: {
  user_id: string;
  anniversary_type: AnniversaryType;
  title: string;
  description: string;
  original_date: string;
  is_annual?: boolean;
  context_data?: Record<string, any>;
}): Promise<{ anniversary: Anniversary }> {
  return request("/anniversaries", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// ── Milestones ────────────────────────────────────────────────────────────────

export async function getMilestones(
  userId: string,
  params?: {
    milestone_type?: MilestoneType;
    limit?: number;
    offset?: number;
  }
): Promise<{ milestones: Milestone[]; count: number }> {
  const searchParams = new URLSearchParams({ user_id: userId });
  if (params?.milestone_type) searchParams.set("milestone_type", params.milestone_type);
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.offset) searchParams.set("offset", String(params.offset));

  return request(`/milestones?${searchParams.toString()}`);
}

export async function createMilestone(data: {
  user_id: string;
  milestone_type: MilestoneType;
  title: string;
  description: string;
  achieved_at?: string;
  context_data?: Record<string, any>;
}): Promise<{ milestone: Milestone }> {
  return request("/milestones", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// ── Meaningful Conversations ──────────────────────────────────────────────────

export async function getConversations(
  userId: string,
  params?: { limit?: number; offset?: number }
): Promise<{ conversations: MeaningfulConversation[]; count: number }> {
  const searchParams = new URLSearchParams({ user_id: userId });
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.offset) searchParams.set("offset", String(params.offset));

  return request(`/conversations?${searchParams.toString()}`);
}

export async function createConversation(data: {
  user_id: string;
  participant_ids: string[];
  summary: string;
  key_insights?: string[];
  emotional_impact: MeaningfulConversation["emotional_impact"];
  occurred_at?: string;
}): Promise<{ conversation: MeaningfulConversation }> {
  return request("/conversations", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

export async function getMemoryDashboard(
  userId: string
): Promise<MemoryDashboard> {
  return request(`/dashboard/memory/${userId}`);
}

// ─── Time Well Spent System ────────────────────────────────────────────────────

export async function getUsageSessions(
  userId: string,
  params?: { limit?: number; offset?: number }
): Promise<{ sessions: UsageSession[]; count: number }> {
  const searchParams = new URLSearchParams({ user_id: userId });
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.offset) searchParams.set("offset", String(params.offset));

  return request(`/usage-sessions?${searchParams.toString()}`);
}

export async function createUsageSession(data: {
  user_id: string;
  started_at?: string;
  ended_at?: string;
  duration_minutes?: number;
  break_taken?: boolean;
  break_duration_minutes?: number;
  activities?: string[];
  mood_before?: string;
  mood_after?: string;
  reflection?: string;
}): Promise<{ session: UsageSession }> {
  return request("/usage-sessions", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getDailyReflections(
  userId: string,
  params?: { limit?: number; offset?: number }
): Promise<{ reflections: DailyReflection[]; count: number }> {
  const searchParams = new URLSearchParams({ user_id: userId });
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.offset) searchParams.set("offset", String(params.offset));

  return request(`/daily-reflections?${searchParams.toString()}`);
}

export async function createDailyReflection(data: {
  user_id: string;
  date: string;
  highlights?: string[];
  challenges?: string[];
  gratitude?: string;
  lessons_learned?: string;
  tomorrow_intention?: string;
  mood_rating?: number;
}): Promise<{ reflection: DailyReflection }> {
  return request("/daily-reflections", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

// ─── Community Council System ──────────────────────────────────────────────────

export async function getCouncilMembers(params?: {
  role?: string;
  active_only?: boolean;
}): Promise<{ council_members: CouncilMember[]; count: number }> {
  const searchParams = new URLSearchParams();
  if (params?.role) searchParams.set("role", params.role);
  if (params?.active_only !== undefined) searchParams.set("active_only", String(params.active_only));

  return request(`/council-members?${searchParams.toString()}`);
}

export async function getCommunityEvents(params?: {
  event_type?: string;
  upcoming?: boolean;
}): Promise<{ events: CommunityEvent[]; count: number }> {
  const searchParams = new URLSearchParams();
  if (params?.event_type) searchParams.set("event_type", params.event_type);
  if (params?.upcoming) searchParams.set("upcoming", "true");

  return request(`/community-events?${searchParams.toString()}`);
}

export async function getMentorshipRelationships(
  userId: string,
  role?: "mentor" | "mentee"
): Promise<{ relationships: MentorshipRelationship[]; count: number }> {
  const searchParams = new URLSearchParams({ user_id: userId });
  if (role) searchParams.set("role", role);

  return request(`/mentorship-relationships?${searchParams.toString()}`);
}

// ─── Contribution Economy System ────────────────────────────────────────────────

export async function getContributions(
  userId: string,
  params?: { category?: string; limit?: number; offset?: number }
): Promise<{ contributions: Contribution[]; count: number }> {
  const searchParams = new URLSearchParams({ user_id: userId });
  if (params?.category) searchParams.set("category", params.category);
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.offset) searchParams.set("offset", String(params.offset));

  return request(`/contributions?${searchParams.toString()}`);
}

export async function getContributionMetrics(
  userId: string
): Promise<{ contribution_metrics: ContributionMetrics }> {
  return request(`/contributions/metrics/${userId}`);
}

export async function getContributionTypes(): Promise<{ contribution_types: ContributionType[]; count: number }> {
  return request("/contribution-types");
}

export async function getSkills(params?: { category?: string; difficulty?: string }): Promise<{ skills: Skill[]; count: number }> {
  const searchParams = new URLSearchParams();
  if (params?.category) searchParams.set("category", params.category);
  if (params?.difficulty) searchParams.set("difficulty", params.difficulty);

  return request(`/skills?${searchParams.toString()}`);
}

export async function getUserSkills(
  userId: string
): Promise<{ user_skills: UserSkill[]; count: number }> {
  const searchParams = new URLSearchParams({ user_id: userId });
  return request(`/user-skills?${searchParams.toString()}`);
}

// ─── Accessibility & Inclusion System ──────────────────────────────────────────

export async function getAccessibilityPreferences(
  userId: string
): Promise<{ accessibility_preferences: AccessibilityPreferences }> {
  const searchParams = new URLSearchParams({ user_id: userId });
  return request(`/accessibility-preferences?${searchParams.toString()}`);
}

export async function updateAccessibilityPreferences(data: {
  user_id: string;
  [key: string]: any;
}): Promise<{ accessibility_preferences: AccessibilityPreferences }> {
  return request("/accessibility-preferences", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getLanguagePreferences(
  userId: string
): Promise<{ language_preferences: LanguagePreference[]; count: number }> {
  const searchParams = new URLSearchParams({ user_id: userId });
  return request(`/language-preferences?${searchParams.toString()}`);
}
