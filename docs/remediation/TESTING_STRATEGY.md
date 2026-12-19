# House of Ravana — Testing & QA Strategy

> **Developer:** Nawfal Aadil S (Co-Founder)

**Baseline Replaced:** 6 backend tests, 4 frontend test files, 0 RLS tests -> Expanded to backend `cassie` unit/security/privacy/pagination suite (`cassie/tests.py`, `cassie/test_security.py`, `cassie/test_privacy.py`), PostgreSQL RLS/SQL migration suite (`supabase/tests/test_rls.py`), 5 frontend Vitest test suites (`30` tests), plus hardened GitHub Actions CI gates (`backend.yml`, `frontend.yml`).

---

## 1. Backend Testing (`House of Ravana/backend/cassie/tests/`)

Using Django's `TestCase` against real PostgreSQL (local PostgreSQL 18 + CI `postgres:15`):

1. **Authentication & Session Security:**
   - Login, refresh rotation, reuse detection, logout revocation, expired/tampered JWT rejection.
   - Supabase JWKS/ES256 & HS256 validation tests (mocked JWKS keypair).
   - Password validator enforcement on registration; login throttling (`429`) on repeated failures.
2. **Role-Based Access Control (RBAC) — Prove HTTP 403:**
   - Normal user (`user`) vs `council` vs `moderator` vs `admin` vs `superadmin` across all privileged endpoints:
     - `PATCH /api/cassie/kingdom/update`
     - `POST /api/cassie/seasons`
     - `POST /api/cassie/world-events`, `PATCH /api/cassie/world-events/<id>`
     - `POST /api/cassie/guilds`, `PATCH /api/cassie/guilds/<id>`
     - `POST /api/cassie/kingdom-achievements`, `PATCH /api/cassie/kingdom-achievements/<id>`
     - `POST /api/cassie/world-states`
     - `POST /api/cassie/evolve-kingdom`
     - Admin/moderation endpoints & MFA (`aal2`) gate.
3. **IDOR & Cross-Account Security:**
   - `User A` attempting GET/PATCH/POST/DELETE on `User B`'s:
     - `relationship_detail` (`Relationship` model!)
     - `trust_levels`, `shared_quests`, `relationship_memories`, `relationship_milestones`
     - `memories`, `legacy_books`, `onboarding_journey`, `burnout_indicators`, `loneliness_signals`, `overwhelm_signals`, `user_quests`, `complete_quest`, `companion_matches`, `legacy_projects`, `cassie/chat` history.
     - `guilds` (`founder_id` spoofing) and `guild_join` (`user_id` spoofing).
4. **Ban Enforcement:**
   - Banned user (`is_active=False` or Supabase `is_banned=True`) with an otherwise valid JWT receives HTTP `403` on protected APIs.
5. **Quest & Score Integrity:**
   - Quest completion fails when objectives are incomplete; double-completion returns `400` atomically; XP matches template reward; client cannot overwrite trust/impact/kingdom counters arbitrarily.
6. **Privacy: Export & Account Deletion:**
   - `GET /api/cassie/account/export` returns complete user-scoped JSON and never includes another user's records.
   - `DELETE /api/cassie/account` requires verification, removes/anonymizes Django records, calls Supabase deletion cleanly, and invalidates tokens.
   - Cassie history deletion (`DELETE /api/cassie/chat`) and memory consent enforcement.
7. **Pagination & Query Bounds:**
   - List endpoints respect `limit`/`offset` pagination metadata and reject abusive limits.

---

## 2. Database & RLS Testing (`House of Ravana/backend/supabase/tests/`)

Automated Python/psycopg test suite running against a real PostgreSQL instance with migrations `01`–`27` applied and simulated Supabase `auth` schema (`anon`, `authenticated`, `service_role` roles + JWT `request.jwt.claims`):
- **Anonymous (`anon`) access:** Denied `INSERT`/`UPDATE`/`DELETE` on all tables; denied `SELECT` on private tables (`messages`, `conversations`, `reports`, `user_bans`, `moderation_log`, `admin_role_log`, `cassie_chats`, `xp_transactions`, `friend_requests`).
- **Profile privilege escalation:** Authenticated user cannot update `is_admin`, `is_moderator`, `is_banned`, `is_verified`, `xp`, `level`; cannot read another user's `ban_reason`/`warning_count`.
- **RPC security:** `anon` and non-admin cannot call `update_user_role()`; `admin` call writes to `admin_role_log`; `update_login_streak()` rejects cross-user calls; `award_xp()` denied to `authenticated`.
- **Messaging isolation:** `User A` & `User B` create DM via `create_direct_conversation()`; `User C` cannot read conversation, participants, or messages, and cannot join.
- **Ban enforcement in RLS:** Banned user cannot insert posts, comments, likes, messages, friend requests, or group joins.
- **Private account posts:** Private user's posts hidden from non-followers, visible to followers and self.
- **Idempotency & Rollback:** Running migrations twice succeeds without error; rollback script executes cleanly.

---

## 3. Frontend Unit & Component Testing (`House of Ravana/frontend/src/test/`)

Using Vitest + React Testing Library (`jsdom`):
- Routing & guards (`ProtectedRoute`, `AdminRoute` with MFA/role check, `/post/:postId`, `/friends`, `/bookmarks`, `/liked`, `/following/:userId` tab initialization).
- Auth & Login/Registration validation and error states.
- Social feed interactions (create, edit, delete, like error handling, comment composer, bookmark toggle, share).
- Direct messaging (new conversation picker, batched participant rendering, send error handling).
- Friend requests (send, cancel, accept, reject, block).
- Guilds (create guild modal, join/leave, slug/UUID detail fetch).
- Privacy settings, data export trigger, account deletion confirmation dialog.
- Language switching (`en` ↔ `hi` actually updates rendered UI strings via `t()`).
- Accessibility preferences (`high-contrast`, `reduced-motion`, `text-scale` DOM classes applied; dialog `role="dialog"` / Escape handling).

---

## 4. End-to-End Browser Verification (Phase 5)

Execute browser automation (Playwright) against the running Vite + Django stack covering all 12 critical journeys:
1. Register & log in (with validation & error checks).
2. View & edit profile.
3. Publish, edit, and delete a post.
4. Like, bookmark, and comment on a post.
5. Send, accept/reject a friend request.
6. Start a new DM conversation.
7. Send & receive a message in a conversation.
8. Create & join a guild.
9. Change privacy, language (`hi`), and accessibility (`reduced_motion`, `high_contrast`) settings and verify real UI impact.
10. Export personal data.
11. Delete account and verify session termination.
12. Verify unauthorized access (normal user hitting admin/global mutation/other user's resources) is denied (`403` / redirect).

*(Note: Live Supabase & OpenAI calls will be tested if credentials are configured; otherwise E2E runs against local PostgreSQL + mocked/local auth/Supabase test harness, clearly documented in the final report without fabricating live cloud verification.)*

---

## 5. CI/CD Quality Gates

- **Backend CI:** `manage.py check --deploy`, `makemigrations --check --dry-run`, `manage.py migrate`, `manage.py test cassie`, PostgreSQL RLS test suite, `flake8`, `bandit -r cassie config -ll`, `pip-audit` (or safety check), full-repo secret scan.
- **Frontend CI:** `tsc --noEmit`, `npm run lint`, `npm test -- --coverage`, blocking `npm audit --audit-level=high`, `npm run build` on **all** PRs and pushes, bundle size verification.
- **Zero silent skips:** Failing security, RLS, or build checks block merge/deployment.
