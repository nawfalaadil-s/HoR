# House of Ravana — Final Security Remediation & Production Hardening Report

> **Developer:** Nawfal Aadil S (Co-Founder)

**Audit Date:** 2026-12-10  
**Scope:** `Source Code/HoR` — FastAPI Backend (`backend/`), PostgreSQL + Alembic (`hor_backend`), Supabase SQL & RLS (`House of Ravana/backend/supabase/`), React/Vite PWA (`frontend/`), Docker Compose & GitHub Actions CI  
**Target Release:** Controlled Invite-Only Beta in India

---

## 1. Executive Summary & Release Classification

- **Vulnerabilities Assessed (Excluding Previously Mitigated Baseline Controls):** 12 items (`H-01` through `H-12`), plus `H-13` (controls verified **ALREADY FIXED** before this pass).
- **Fixed in Code & Verified in Automated Tests / Isolated PostgreSQL 18:** 10 items (`H-01` through `H-10`, noting non-critical `react-router` 6.x npm advisory tracked separately).
- **Already Fixed Before This Pass:** Core backend RBAC/IDOR guards (`AuthorizationManager`, `assert_account_owner`, `assert_record_owner`), server-side ban enforcement (`is_user_banned`), `profiles` SELECT/UPDATE column scoping (`get_my_profile`, `admin_list_profiles`, `PUBLIC_PROFILE_COLUMNS`, `SELF_PROFILE_COLUMNS`), `create_direct_conversation()`, `user_blocks`, Cassie opt-in consent & India crisis helpline prompt, proxy-aware `get_client_ip`, and CI workflows.
- **Pending Manual Owner / Live Infrastructure Actions (CRITICAL BLOCKERS):** 2 critical external items (`H-11`: provider rotation of historically committed keys; `H-12`: applying and verifying Supabase migrations `24`–`28` on live/staging cloud Supabase + configuring production Redis & live AAL2 admin MFA enrollment).

> **Beta Go/No-Go Classification:** **NOT READY FOR BETA** until the project owner completes the two external blockers: (1) rotating historical credentials (`SECRET_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `OPENAI_API_KEY`, DB password) and (2) applying & verifying Supabase migrations `24`–`28` against the cloud Supabase project (`25`–`28` confirmed/tracked unapplied on live cloud; `24` unknown). All codebase and SQL migration fixes are complete and passing automated verification.

---

## 2. Phase 1 Risk Assessment & Remediation Summary

| ID | Finding | Baseline Verdict | Final Verification Layer | Summary of Remediation |
|---|---|---|---|---|
| **H-01** | `search_all(TEXT)`, `search_posts`, `search_profiles` RLS/privacy bypass | **CONFIRMED** | **Fixed in code · Verified in isolated PG18 RLS tests** | `28_search_and_privilege_hardening.sql`: sets `security_invoker = true` on `search_posts`/`search_profiles`, converts `search_all(TEXT)` to `SECURITY INVOKER`, excludes removed/private/blocked/banned content, revokes `PUBLIC`/`anon` privileges. |
| **H-02** | `public.profiles` `INSERT` privileges not revoked after `24`/`27` | **PARTIALLY FIXED** | **Fixed in code · Verified in isolated PG18 RLS tests** | `28_search_and_privilege_hardening.sql`: revokes `INSERT` on `public.profiles` from `PUBLIC`, `anon`, `authenticated` (signups continue via `SECURITY DEFINER` `handle_new_user()` trigger). |
| **H-03** | Unlimited `award_game_xp()` farming & `complete_quest()` arg-swap bug | **CONFIRMED** | **Fixed in code · Verified in PG18 RLS + pytest** | `28`: restricts `award_game_xp()` to allowlisted games (`snake`<=150, `memory`<=100, `trivia`<=100), locks `profiles` row, adds `p_session_id` idempotency key, 10s cooldown & 500 XP/UTC-day cap, revokes `xp_transactions` client writes. Fixed `living_engine.py:459` `AuthorizationManager.has_role(db, current_user, ...)` + added frontend `p_session_id`. |
| **H-04** | Local JWT admin MFA bypass & unenrolled admin UI entry | **PARTIALLY FIXED** | **Fixed in code · Verified in pytest** (UI AAL2 live enrollment requires cloud Supabase) | `security.py:680`: `require_admin_mfa` fails closed whenever `payload.get("aal") != "aal2"` across ALL token types. `ProtectedRoute.tsx` & `AdminLogin.tsx` require `currentLevel === "aal2"` and trigger TOTP enrollment if unenrolled. |
| **H-05** | OAuth/JWT unverified email & Unicode/case username collisions | **CONFIRMED** | **Fixed in code · Verified in pytest + PG18 + Vitest** | `security.py` adds `validate_and_normalize_username()` (NFKC, ASCII `3-30`, no silent truncation, reserved names blocked). `auth.py` enforces per-IP throttles & casefold lookups. `supabase_service.py` rejects `anon` role & `email_verified=False`. `username.ts` & `28` enforce matching rules. |
| **H-06** | Exposed Postgres `5432:5432` & default `changeme_in_env` | **CONFIRMED** | **Fixed in code** (live host deployment requires server verification) | `docker-compose.yml` binds Postgres to `127.0.0.1:5432:5432`, requires `POSTGRES_PASSWORD:?...`, defaults `DEBUG=false`. |
| **H-07** | Public `/docs` in prod, `DEBUG=True` RL bypass, permissive prod startup | **PARTIALLY FIXED** | **Fixed in code · Verified in pytest** | `config.py` enforces fail-closed startup when `ENVIRONMENT=production` (`DEBUG=False`, `REQUIRE_ADMIN_MFA=True`, `REDIS_URL` set, strong `JWT_SECRET_KEY`), disables public `/docs`/`/redoc`/`/openapi.json` by default when non-debug/non-testing (`ENABLE_PUBLIC_DOCS`), and keeps global RL active even when `DEBUG=True`. |
| **H-08** | Duplicate `localStorage["hor_access_token"]` & inline CSP script | **PARTIALLY FIXED** | **Fixed in code · Verified in pytest + Vitest + Vite build** | `apiAuth.ts` & `AuthContext.tsx` move API bearer token to in-memory variable (clearing legacy `hor_access_token`). `frontend/index.html` externalizes theme init into `public/theme-init.js` and removes inline `onload`. `config.py` removes `'unsafe-inline'` from CSP `script-src`. |
| **H-09** | Account deletion error checks, Storage cleanup & token revocation | **PARTIALLY FIXED** | **Fixed in code · Verified in pytest** (live Supabase Storage API not verified) | `privacy_service.py` fails on HTTP `None`/`>=400` during Supabase cleanup, cleans `avatars`/`post-images`/`album-images` objects under `{sb_uid}/`, logs workflow ID/steps; `privacy.py` revokes active Bearer JWT. |
| **H-10** | Terms age "13+" conflicts with India DPDPA `<18` rules | **CONFIRMED** | **Fixed in code · Verified in Vitest/build** (requires Indian legal counsel sign-off) | `PublicInfoPage.tsx` updated for 18+ beta eligibility & DPDPA Data Principal / Grievance Officer contact (`support@houseofravana.app`). |
| **H-11** | Historical `.env` secrets in Git history | **CONFIRMED** | **Pending manual owner action** | Rotation checklist written in [SECRET_ROTATION_CHECKLIST.md](./SECRET_ROTATION_CHECKLIST.md); git history intentionally NOT rewritten automatically. |
| **H-12** | Migrations `24`–`28` on live cloud Supabase | **REQUIRES LIVE INFRASTRUCTURE VERIFICATION** | **Verified in isolated PG18 (`test_rls.py`) · Pending live cloud rollout** | Rollout & verification runbook documented in [DATABASE_MIGRATION_STATUS.md](./DATABASE_MIGRATION_STATUS.md). |
| **H-13** | Core RBAC, IDOR guards, bans, Cassie consent, helplines | **ALREADY FIXED** | **Verified in automated tests** | Preserved and verified across backend & PG18 suites. |

---

## 3. Verified Test & Build Evidence (Executed After Final Edit)

| Check | Command | Actual Outcome |
|---|---|---|
| **Backend Pytest Suite** | `.venv\Scripts\python.exe -m pytest -v` | **19 passed, 0 failed** (SQLite offline suite covering auth, MFA, username NFKC, CSP, prod config fail-closed, Alembic SQLite upgrade, quests/IDOR, Cassie consent, fail-closed deletion) |
| **Backend OpenAPI Compile** | `python -c "from app.main import app; app.openapi()"` | **Passed** (`241` paths compiled) |
| **Backend Syntax & Secret Scan** | `python -m compileall -q app tests` + regex scan | **Passed** (`0` secret matches) |
| **PostgreSQL 18 SQL & RLS Suite** | `python "House of Ravana/backend/supabase/tests/test_rls.py"` | **Passed** (`ALL POSTGRESQL MIGRATIONS (01..28) AND RLS SECURITY ASSERTIONS PASSED!`, including idempotency re-runs `22..28`) |
| **PostgreSQL 18 Alembic Upgrade** | `alembic -c alembic.ini upgrade head` against `hor_backend` on PG18 | **Passed** (`Running upgrade -> 53e7e6e861ee, initial_schema`) |
| **Frontend TypeScript, Lint, Unit Tests, Build** | `npx tsc --noEmit`, `npm run lint`, `npm test -- --run`, `npm run build` | **Passed** (`7` test files, `37` tests passed; production build + PWA SW generated) |
| **Frontend Bundle Secret Scan & Critical Audit** | regex scan on `dist/` + `npm audit --omit=dev --audit-level=critical` | **Passed** (`0` leaked secrets in `dist/`, `0` critical npm vulnerabilities; `react-router` 6.x has 1 moderate & 1 high non-critical advisory) |
| **Flake8 / Bandit Local Run** | `python -m flake8` / `bandit` | **Not installed in local Windows `.venv`** (configured and active in `.github/workflows/backend.yml`) |
