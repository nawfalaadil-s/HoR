# House of Ravana — Security Remediation Plan

> **Developer:** Nawfal Aadil S (Co-Founder)

**Priority:** Critical (Phase 1 — Implemented & Tested in Repository)  
**Scope:** Django Backend, Supabase RLS/Functions, Frontend Auth & Admin Surface, Secrets & CI/CD

---

## 1. Backend Authorization & RBAC (`SEC-01`)

### Current Vulnerability
- `AuthorizationManager` in `House of Ravana/backend/cassie/auth.py` defines `ROLE_HIERARCHY` (`user`, `moderator`, `admin`, `superadmin`) and `require_role` / `require_permission` decorators, **but zero views call them**.
- `AuthenticationMiddleware.process_request` only verifies that a JWT is valid; any authenticated user can call:
  - `PATCH /api/cassie/kingdom/update` (`kingdom_views.py:274`) — rewrites global season, day/year counts, total members/quests/impact, mood/energy.
  - `POST /api/cassie/seasons` (`kingdom_views.py:300`) — creates global seasons and changes `kingdom.current_season`.
  - `POST /api/cassie/world-events` & `PATCH /api/cassie/world-events/<uuid:event_id>` (`kingdom_views.py:378,458`) — creates/edits global world events.
  - `POST /api/cassie/guilds` (`kingdom_views.py:490`) — accepts arbitrary `founder_id` from body, allowing guild creation in another user's name.
  - `POST/PATCH /api/cassie/guilds/<uuid:guild_id>` (`kingdom_views.py:562`) — allows any user to edit any guild's status/description/max_members.
  - `POST /api/cassie/kingdom-achievements` & `PATCH /api/cassie/kingdom-achievements/<uuid:achievement_id>` (`kingdom_views.py:747,806`).
  - `POST /api/cassie/world-states` (`kingdom_views.py:836`).
  - `POST /api/cassie/evolve-kingdom` (`living_engine_views.py:958`) — triggers global world evolution on demand.
  - `POST /api/cassie/guilds/<uuid:guild_id>/join` (`kingdom_views.py:596`) — accepts `user_id` (checked by `OWNERSHIP_FIELDS` only if matching, but should default to `request.user`).

### Remediation Architecture
1. **Identity-to-Role Synchronization (`user_bridge.py` + `auth.py`):**
   - Extend `AuthorizationManager` with distinct `council` role between `user`/`moderator` and `admin` (without granting `council` full `admin` privileges).
   - Add server-side role resolution that inspects Django groups (`council`, `moderator`, `admin`, `superadmin`), `user.is_staff`/`is_superuser`, AND (when Supabase is configured) safely caches/syncs Supabase `profiles.is_admin`/`profiles.is_moderator` via `SUPABASE_SERVICE_ROLE_KEY` — **never** trusting client headers or frontend claims.
2. **View-Level Decorators & Object Checks:**
   - `kingdom_update`, `seasons` POST, `world_events` POST, `world_event_detail`, `kingdom_achievements` POST, `kingdom_achievement_detail`, `world_states` POST, `evolve_kingdom`: require `admin` or `council` (`require_any_role("council", "admin", "superadmin")` for world/season/event stewardship, `require_role("admin")` for global overrides/evolution).
   - `guilds` POST: require authenticated user; derive `founder` strictly from `request.user` (reject mismatched `founder_id` with `403`).
   - `guild_detail` PATCH: restrict to `guild.founder == request.user`, active guild leader/officer (`GuildMembership.role in {"founder", "leader", "admin"}`), or platform `admin`.
   - `guild_join` POST: derive joining user from `request.user` (reject mismatched `user_id` with `403`).

---

## 2. IDOR & Object-Level Authorization (`SEC-02`)

### Current Vulnerabilities
- `cassie/middleware.py:47`: `"relationship_detail": ("MentorshipRelationship", "relationship_id", ("mentor", "mentee"))` — wrong model! `onboarding_views.relationship_detail` operates on `Relationship` (`user_a`, `user_b`), so `MentorshipRelationship.objects.filter(pk=relationship_id).first()` returns `None` and `middleware.py` skips the check (`if record is None: return None`).
- `onboarding_views.py` sub-resources (`trust_levels`, `shared_quests`, `relationship_memories`, `relationship_milestones`) accept `relationship_id` via GET query param or POST JSON body without checking if `request.user` is `user_a` or `user_b`.
- Other views accepting `user_id` / `resource_id` / `guild_id` must be verified against `request.user`.

### Remediation
1. Fix `RECORD_OWNERS["relationship_detail"]` in `middleware.py` to `("Relationship", "relationship_id", ("user_a", "user_b"))`.
2. Add a shared helper `_require_relationship_member(request, relationship_id)` in `onboarding_views.py` returning `(relationship, None)` or `(None, 403/404 JsonResponse)` and apply it to `relationship_detail`, `trust_levels`, `shared_quests`, `relationship_memories`, and `relationship_milestones`.
3. Audit every `views.py` endpoint for `OWNERSHIP_FIELDS` (`user_id`, `userId`, `userid`, `founder_id`, `creator_id`, `mentor_id`, `mentee_id`) and enforce explicit `request.user` checks inside the views as defense in depth (so a middleware bypass or `is_staff` edge case cannot expose records).
4. Add automated cross-account security tests (`User A` attempting to read/modify `User B`'s relationships, memories, wellbeing signals, quests, guilds).

---

## 3. Server-Side Ban Enforcement & Session Invalidation (`SEC-05`)

### Current Vulnerability
- `AuthContext.tsx:356-388` renders a ban screen in React if `profile.is_banned` is true.
- Neither Django (`AuthenticationMiddleware`) nor most Supabase RLS policies check `is_banned`. A banned user can replay their valid JWT against `/api/cassie/*` or Supabase REST directly.

### Remediation
1. **Django Enforcement:**
   - Check ban status on every authenticated `/api/cassie/*` request in `AuthenticationMiddleware` (checking `not user.is_active` locally AND querying Supabase `profiles.is_banned` via service role with short TTL cache `ban_status:<supabase_uuid>`, invalidated immediately on ban/unban). Return HTTP `403` with `{"error": "Account suspended"}`.
   - When an admin bans a user via Django admin endpoint, set `user.is_active = False`, call `JWTManager.revoke_user_tokens(user.id)`, and call Supabase Auth Admin sign-out/ban if configured.
2. **Supabase RLS Enforcement:**
   - In migration `27_remediation_rls_and_security.sql`, enforce `NOT public.is_user_banned(auth.uid())` in `INSERT`/`UPDATE`/`DELETE` policies for `posts`, `comments`, `likes`, `bookmarks`, `follows`, `friend_requests`, `conversations`, `conversation_participants`, `messages`, `groups`, `group_members`, `events`, `event_attendees`, `reports`, and `cassie_chats`.

---

## 4. Admin Security & MFA (`SEC-06`)

### Current Vulnerability
- `AdminLogin.tsx:297-315` renders a disabled "Enable 2FA (Coming Soon)" card.
- `AdminLogin.tsx` only accepts `is_admin`, whereas `AdminRoute` (`ProtectedRoute.tsx`) accepts `is_admin || is_moderator`.
- `Admin.tsx` is a 1,158-line monolith performing direct Supabase table queries without backend-enforced MFA or admin API endpoints.

### Remediation
1. **Supabase TOTP MFA (`AdminLogin.tsx` & `ProtectedRoute.tsx`):**
   - Integrate `supabase.auth.mfa.listFactors()`, `enroll({ factorType: 'totp' })`, `challenge()`, and `verify()` in `AdminLogin.tsx` so admins must verify AAL2 (`aal2`) before entering `/admin`.
   - Require `aal2` in `AdminRoute` for `is_admin` (configurable via env/project support with clear setup flow if no factor is enrolled yet).
   - Align role gating: separate Moderator Console permissions from Admin Console permissions cleanly.
2. **Django Admin API & Audit Trail:**
   - Add server-side admin endpoints (`/api/cassie/admin/users`, `/api/cassie/admin/ban`, `/api/cassie/admin/unban`, `/api/cassie/admin/audit-logs`) gated by `AuthorizationManager.require_role("admin")` (or `"moderator"` for moderation-only actions) + AAL2 JWT `aal` claim verification when Supabase JWT is used.
3. **Modularize `Admin.tsx`:** Split into `AdminOverview`, `AdminUsersPanel`, `AdminReportsPanel`, `AdminModerationLogs`, `AdminSecurityPanel` without removing any working functionality.

---

## 5. Auth Surface, Rate Limiting & Headers (`SEC-07`, `SEC-08`)

1. **Local Django Auth (`views.py` & `auth.py`):**
   - Call Django `validate_password(password)` in `auth_register`.
   - Add `ALLOW_LOCAL_DJANGO_AUTH` setting (default `True` when `DEBUG=True`, configurable `False` in Supabase-only production) so open local registration cannot bypass Supabase email verification/MFA in production.
   - Add per-account & per-IP login failure tracking (`login_attempts:<username>` / `ip:<ip>`) in Django cache with exponential lockout / `429` + security audit logging.
2. **Shared Rate Limiter (`middleware.py` & `views.py`):**
   - Move `RateLimitMiddleware` and Cassie `_is_rate_limited` to Django `cache` (works with Redis when `REDIS_URL` is configured, and `LocMemCache` in single-process/test mode).
   - Parse `X-Forwarded-For` safely using `TRUSTED_PROXY_COUNT` instead of blindly trusting the leftmost client-spoofable header.
3. **Security Headers (`settings.py` & `middleware.py`):**
   - Add `Content-Security-Policy` headers on backend responses and document production Nginx/CDN CSP for the SPA.

---

## 6. Secrets & Repository Hygiene (`SEC-09`)

1. **Historical Exposure:** Do **NOT** rewrite git history automatically. Document the affected historical `.env` paths (`House of Ravana/backend/.env`, `anking-project/.env`, `anking-project/backend/.env`, `anking-project/frontend/.env`) and require manual key rotation (`DJANGO_SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `OPENAI_API_KEY`) by the project owner prior to production go-live.
2. **CI Secret Scanning:** Upgraded `.github/workflows/backend.yml` and `frontend.yml` to scan backend (`cassie/`, `config/`, `supabase/`) and frontend (`src/`, `public/`, plus built `dist/` bundle verification) for `sk-proj-`, `sb_secret_`, `SUPABASE_SERVICE_ROLE_KEY`, and private key markers.

---

## 7. Implementation Summary (Verified)
- Added centralized role/MFA resolution in `cassie/auth.py` (`AuthorizationManager`, `cache_rate_limit`, `get_client_ip`, `is_user_banned`) and shared REST/Auth client `cassie/supabase_client.py` with URL scheme validation.
- Enforced server-side ban checks in `AuthenticationMiddleware` and token refresh, fixed `RECORD_OWNERS["relationship_detail"]` IDOR mapping, and added explicit membership/ownership guards across `kingdom_views.py`, `living_engine_views.py`, `onboarding_views.py`, `memory_views.py`, and `legacy_views.py`.
- Added Django `admin_views.py` (`/api/cassie/admin/*`) and TOTP MFA (`aal2`) enforcement across `AdminLogin.tsx` and `ProtectedRoute.tsx`.
- Removed `profiles.select("*")` client queries via `frontend/src/lib/profileSelect.ts` (`PUBLIC_PROFILE_COLUMNS` / `SELF_PROFILE_COLUMNS`).
