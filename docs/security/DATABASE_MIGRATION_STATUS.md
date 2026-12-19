# Database Migration Status — House of Ravana

> **Developer:** Nawfal Aadil S (Co-Founder)

Tracks repository state vs. verified PostgreSQL 18 test execution vs. live cloud infrastructure status.

---

## 1. Dual-Database Schema Inventory

### A. FastAPI Backend (`hor_backend` via Alembic)
- **Migrations Present:** `backend/alembic/versions/53e7e6e861ee_initial_schema.py`
- **Automated Verification:**
  - `pytest` SQLite migration test (`test_alembic_upgrade_head_on_fresh_sqlite_db`): **PASSED** (verifies >= 85 tables including `users`, `kingdoms`, `quest_templates`, `user_quests`, `living_memories`, `user_privacy_preferences`).
  - Real PostgreSQL 18.4 (`alembic upgrade head` into `hor_backend`): **PASSED**.
- **Live Cloud Status:** **REQUIRES LIVE INFRASTRUCTURE VERIFICATION** before release.

### B. Supabase Social & RLS Schema (`House of Ravana/backend/supabase/migrations/`)

| Migration File | Repo Present | Verified in Isolated PG18 (`test_rls.py`) | Live Cloud Status | Notes / Dependencies |
|---|---|---|---|---|
| `01`–`23` (+ `fix_trigger_like_xp.sql`) | Yes | **PASSED** | Historically applied (re-verify via SQL inspection) | Core tables, moderation, XP, messaging RLS |
| `24_privilege_escalation_hardening.sql` | Yes | **PASSED** (incl. idempotent re-run) | **UNKNOWN** — requires live SQL check | Column-level `profiles` UPDATE, `update_user_role()` NULL guard, `admin_role_log_view`, `update_login_streak()` |
| `25_rls_corrections.sql` | Yes | **PASSED** (incl. idempotent re-run) | **CONFIRMED UNAPPLIED** per `00_run_order.md` | Messaging & private group/event INSERT RLS |
| `26_logic_corrections.sql` | Yes | **PASSED** (incl. idempotent re-run) | **UNAPPLIED (repo-only)** per `00_run_order.md` | Immutable columns, restrictive policies, `award_xp` revoke |
| `27_remediation_rls_and_security.sql` | Yes | **PASSED** (incl. idempotent re-run) | **UNAPPLIED** | Restores `admin_role_log` in `update_user_role()`, column-scoped `profiles` SELECT, `get_my_profile()`, `user_blocks`, `create_direct_conversation()`, ban enforcement. Rollback: `rollback/27_rollback.sql`. |
| `28_search_and_privilege_hardening.sql` | Yes (New) | **PASSED** (incl. idempotent re-run) | **UNAPPLIED** | `search_posts`/`search_profiles` `security_invoker`, `search_all` `SECURITY INVOKER` + privacy/block/removal/ban filtering + anon revoke, `profiles` `INSERT` revoke, NFKC/case-insensitive/reserved username trigger, `award_game_xp` allowlist/bounds/lock/idempotency/cooldown/cap, `get_user_upcoming_events` + moderation/helper `PUBLIC`/`anon` revokes. Rollback: `rollback/28_rollback.sql`. |

---

## 2. Live Staging / Cloud Verification Queries (Owner Must Run Before Applying)

Run read-only checks against staging/production SQL Editor first:
```sql
SELECT has_table_privilege('authenticated', 'public.profiles', 'INSERT') AS can_insert_profiles;
SELECT has_function_privilege('anon', 'public.search_all(text)', 'EXECUTE') AS anon_can_search;
SELECT reloptions FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND c.relname='search_posts';
```

Apply only after taking a backup/PITR snapshot and verifying in a staging Supabase project first in strict order (`24` -> `25` -> `26` -> `27` -> `28`).
