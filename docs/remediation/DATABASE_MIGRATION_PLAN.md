# House of Ravana — Database & Migration Plan

> **Developer:** Nawfal Aadil S (Co-Founder)

**Scope:** Dual-Database Architecture (Django PostgreSQL + Supabase PostgreSQL)  
**Critical Risk:** Migrations `24`, `25`, and `26` are `UNKNOWN` / `NO` (unapplied) on live Supabase per `00_run_order.md`, and `25`/`26` contain logic bugs that must be corrected before production application.

---

## 1. Current Database Environment & Verification Status

| Store | Schema / Migrations | Current State | Verification Method |
|---|---|---|---|
| **Django PostgreSQL** | `cassie/migrations/0001`–`0008` (71 models including `UserPrivacyPreference`) | Verified cleanly against isolated PostgreSQL 18 (`houseofravana_test`) | `manage.py makemigrations --check --dry-run` & `manage.py migrate` pass with zero pending drift. |
| **Supabase PostgreSQL** | `backend/supabase/migrations/01`–`27` + `fix_trigger_like_xp.sql` (plus `rollback/27_rollback.sql`) | `01`–`27` executed & tested locally in PostgreSQL 18 (`hor_rls_test`); live cloud project still requires staged execution by owner | `supabase/tests/test_rls.py` verifies `01`–`27` execution, `anon`/cross-user/banned RLS policies, `create_direct_conversation()`, and `admin_role_log_view`. |

---

## 2. Specific Defects Found in Existing Migrations `24`, `25`, `26`

1. **`24_privilege_escalation_hardening.sql` (Status: UNKNOWN on live):**
   - Fixes table-level `UPDATE` grant on `public.profiles` (restricts `authenticated` to `username, display_name, avatar_url, bio, website, language, theme`).
   - Fixes `NULL` admin-guard bypass in `update_user_role()` and logs role changes into `public.admin_role_log`.
   - Sets `security_invoker = true` on `admin_role_log_view`.
   - Restricts `update_login_streak(p_user_id)` to `auth.uid() = p_user_id` or `service_role`.
   - **Action:** Must be verified on staging/live and preserved.

2. **`25_rls_corrections.sql` (Status: Confirmed UNAPPLIED on live):**
   - Adds `INSERT` policies on `conversations`, `conversation_participants` (add *other* participant when already a participant), `groups` (private), and `events` (private).
   - **Defect:** Header claims a creator→participant trigger exists on `public.conversations`, **but no such trigger is created in `25`**. Without a trigger or `SECURITY DEFINER` RPC, a client creating a conversation cannot insert their own initial `conversation_participants` row once `"Users can join conversations"` is dropped in `26`!

3. **`26_logic_corrections.sql` (Status: Repo-only / UNAPPLIED):**
   - **Defect A (Messaging Bootstrap Deadlock):** Drops `"Users can join conversations"` on `conversation_participants` (line 1) without creating a creator-participant trigger or `create_direct_conversation()` RPC.
   - **Defect B (Audit Log Regression):** Redefines `public.update_user_role()` (lines 84–121) **without** the `INSERT INTO public.admin_role_log` block that `24` carefully added, silently dropping admin role-change audit records!
   - **Defect C (Profile Moderation Column Leak):** `01_profiles.sql` `SELECT USING (true)` still exposes `is_admin`, `is_moderator`, `is_banned`, `ban_reason`, `warning_count`, `report_count`, `total_reports_received` to any caller.

---

## 3. Target Remediation Migration (`27_remediation_rls_and_security.sql`)

We will **never** blindly run destructive statements or drop user data. Migration `27` will be strictly additive/idempotent (`CREATE OR REPLACE`, `ADD COLUMN IF NOT EXISTS`, `DROP POLICY IF EXISTS` + `CREATE POLICY`):

1. **Restore `update_user_role()` Audit Trail:** Re-apply `24`'s `admin_role_log` insert inside `update_user_role()` so `26` does not lose audit logging.
2. **Fix Direct Messaging Bootstrap & Privacy:**
   - Create `public.create_direct_conversation(p_other_user_id UUID) RETURNS UUID` (`SECURITY DEFINER`, `SET search_path = public`):
     - Rejects `auth.uid() IS NULL`, self-DM (`auth.uid() = p_other_user_id`), banned users (`is_user_banned(auth.uid())`), and blocked users (`user_blocks`).
     - Finds existing 2-person conversation between `auth.uid()` and `p_other_user_id` if one already exists (preventing duplicate DM threads!), or creates a new `conversations` row and inserts both `conversation_participants` atomically.
   - Grant `EXECUTE` to `authenticated` and `service_role`.
3. **Profile Privacy & Moderation Column Protection:**
   - Add `is_private BOOLEAN DEFAULT false` and `allow_messages_from TEXT DEFAULT 'everyone' CHECK (allow_messages_from IN ('everyone', 'followers', 'friends', 'none'))` to `public.profiles` (and update column-level `GRANT UPDATE` for `authenticated` to include `is_private`, `allow_messages_from`).
   - Add `public.user_blocks` table (`blocker_id`, `blocked_id`, `created_at`) with owner-only RLS.
   - Restrict `public.profiles` column-level `SELECT` / create safe `public_profiles` view or revoke direct `anon`/`authenticated` SELECT on sensitive moderation columns (`ban_reason`, `warning_count`, `last_warning_at`, `report_count`, `total_reports_received`), OR split moderation metadata while preserving `my_profile` / moderator RPCs — carefully ensuring existing frontend `profiles` queries remain compatible (never breaking `AuthContext` or `UserProfile`).
   - *Compatibility check:* Because PostgREST `select("*")` fails if column-level `REVOKE SELECT` is used on columns included in `*`, we must verify exact frontend `profiles` `.select(...)` calls across the entire codebase before choosing between column-level revocation (updating frontend `.select()` lists) vs moving/scrubbing sensitive moderation columns via a separate `profile_moderation_state` table/view. (We will inspect all `.from("profiles").select(...)` calls in Phase 1 before writing migration `27`!)
4. **Server-Side `is_banned` Enforcement in RLS:**
   - Update `INSERT`/`UPDATE`/`DELETE` policies on social tables (`posts`, `comments`, `likes`, `bookmarks`, `follows`, `friend_requests`, `conversations`, `conversation_participants`, `messages`, `groups`, `group_members`, `events`, `event_attendees`, `reports`, `cassie_conversations`, `cassie_messages`) to require `NOT public.is_user_banned(auth.uid())`.
5. **Private-Account Post Visibility RLS (if `is_private = true`):**
   - Update `posts` `SELECT` policy so if author's `profiles.is_private = true`, only `auth.uid() = user_id`, accepted followers (`follows`), or moderators can read the post.
6. **Cassie Privacy & Retention:**
   - Add `cassie_memory_consent BOOLEAN DEFAULT false` and `cassie_retention_days INTEGER DEFAULT 30` to `profiles` (or user preferences), plus user `DELETE` policy on `cassie_chats` so users can delete their own Cassie conversation history directly or via Django.
7. **Indexes for Performance:**
   - Add missing indexes on `friend_requests(sender_id, status)`, `friend_requests(receiver_id, status)`, `follows(follower_id, following_id)`, `likes(post_id, user_id)`, `bookmarks(user_id, created_at DESC)`, `cassie_chats(user_id, session_id, created_at)`.

---

## 4. Rollback Strategy

Every schema/policy change in `27_remediation_rls_and_security.sql` will have a paired `rollback/27_rollback.sql` script:
- Drops newly added policies/triggers/functions (`create_direct_conversation`, `user_blocks` policies) and restores the previous `24`/`25`/`26` function/policy definitions without dropping user data columns (`is_private`, `user_blocks`) unless explicitly requested.
- Before applying to any live/staging Supabase database:
  1. Take a full `pg_dump` / Supabase Point-in-Time Recovery (PITR) snapshot.
  2. Run a pre-flight check inspecting `pg_policies`, `information_schema.role_column_grants`, and `pg_proc` to determine exact live state of `24`, `25`, `26`.
  3. Apply `24` (if missing) → `25` (if missing) → `26` (if missing) → `27` inside a staging transaction/test project first.
  4. Run automated RLS regression tests (`anon`, `user_a`, `user_b`, `banned_user`, `moderator`, `admin`) before touching production.

---

## 5. Django Migrations Plan

- Inspect `cassie/migrations/0001`–`0007`, add any required model fields (e.g., `CassieMemoryPreference` or fields on existing models + DB indexes on high-traffic `user`/`created_at` columns), generate `0008_*.py`, and validate with `python manage.py makemigrations --check --dry-run` and `python manage.py migrate --check`.
- In `.github/workflows/backend.yml`, change `migrate --check || migrate` to strict `migrate` on fresh CI DB followed by `makemigrations --check --dry-run` so un-migrated model changes ALWAYS fail CI.
