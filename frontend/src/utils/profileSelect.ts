/**
 * Least-privilege column projections for public.profiles.
 * Direct table SELECT must never request moderation/admin columns
 * (is_admin, is_moderator, is_banned, ban_reason, warning_count, etc.)
 * which are restricted to get_my_profile() and admin_list_profiles() RPCs.
 * @developer Nawfal Aadil S (Co-Founder)
 */
export const PUBLIC_PROFILE_COLUMNS =
  "user_id, username, display_name, avatar_url, bio, is_verified, is_private, followers_count, following_count, posts_count, xp, level, created_at";

export const SELF_PROFILE_COLUMNS =
  "user_id, username, display_name, avatar_url, bio, website, language, theme, is_verified, is_private, allow_messages_from, cassie_memory_consent, cassie_retention_days, followers_count, following_count, posts_count, xp, level, login_streak, last_login_date, created_at, updated_at";
