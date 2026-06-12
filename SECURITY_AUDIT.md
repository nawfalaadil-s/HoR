# Security Audit Report — AnKing

> **Date:** 2026-06-12  
> **Scope:** Full-stack production validation  
> **Auditor:** Senior QA / Penetration Tester  
> **Severity Levels:** 🔴 CRITICAL | 🟠 HIGH | 🟡 MEDIUM | 🔵 LOW

---

## 🔴 CRITICAL FINDINGS

### C-01: Hardcoded Production Supabase Credentials in `.env.example`
**File:** `anking-project/frontend/.env.example`  
**Details:** Real Supabase project URL (`rlrmllvnxioeiupclcdj.supabase.co`) and publishable key (`sb_publishable_rGeZGWcIb0m0Y9Ot0HsJ3g_MEBg9otU`) are hardcoded.  
**Risk:** Anyone with access to this repo can connect to the production Supabase instance. While the anon key is "public" by design, exposure widens the attack surface.
**Fix:** Replace with placeholder values.

### C-02: `GRANT ALL` on Authenticated Users Bypasses RLS
**File:** `backend/supabase/migrations/14_moderation.sql` (lines 535-539)  
**Code:**
```sql
GRANT ALL ON public.reports TO authenticated;
GRANT ALL ON public.user_bans TO authenticated;
GRANT ALL ON public.moderation_log TO authenticated;
GRANT ALL ON public.comments TO authenticated;
GRANT ALL ON public.report_notes TO authenticated;
```
**Risk:** `GRANT ALL` gives every authenticated user SELECT, INSERT, UPDATE, DELETE capabilities. Even if RLS policies exist, this grant overrides them for tables where policies don't explicitly restrict. Any authenticated user could **DELETE** moderation logs or **UPDATE** ban records.  
**Fix:** Use `GRANT SELECT, INSERT` for reports/comments, and restrict DELETE/UPDATE to service_role.

### C-03: Duplicate Presence Channels Cause Memory Leaks & Conflicts
**Files:** `frontend/src/contexts/AuthContext.tsx` (lines 118-166), `frontend/src/App.tsx` (lines 103-165)  
**Details:** Both `AuthContext.tsx` and `App.tsx` independently create identical Realtime channels named `online-users`. This creates two overlapping presence channels that:  
- Duplicate heartbeat intervals (2× 30s = 60 heartbeats/min)  
- Conflict on presence state sync  
- Fail to clean up the other channel on unmount  
**Risk:** Memory leaks, excessive network traffic, incorrect online status.  
**Fix:** Remove the `OnlinePresenceTracker` from `App.tsx` since `AuthContext.tsx` already handles presence.

### C-04: SQL Injection Vector in Admin User Search
**File:** `frontend/src/pages/Admin.tsx` (line 150)  
**Code:** `.ilike("username", \`%${search.trim()}%\`)`  
**Risk:** While Supabase's `ilike` uses parameterized queries at the REST layer, unsanitized user input in any query builder is a red flag. If the search string contains special Postgres regex characters (`%`, `_`), it could cause unintended pattern matching or denial of service via expensive queries.  
**Fix:** Sanitize/SQL-escape the search input.

---

## 🟠 HIGH FINDINGS

### H-01: `active_bans_view` Exposes PII (Email Column)
**File:** `backend/supabase/migrations/14_moderation.sql` (line 523)  
**Code:** `p.email` — but profiles table has NO email column. This will cause errors.  
**Fix:** Remove the email column reference.

### H-02: Admin Access Controls Only Client-Side
**Files:** `frontend/src/components/ProtectedRoute.tsx` (lines 19-28), `frontend/src/pages/AdminLogin.tsx`  
**Details:** Admin route protection checks `profile.is_admin` entirely client-side. While Supabase RLS provides backend enforcement, the admin check is purely UI-based.  
**Risk:** A user with a valid session could theoretically bypass frontend checks and directly call Supabase admin functions if RLS is misconfigured.  
**Fix:** Add RLS policies that verify `is_admin` server-side on all admin operations.

### H-03: Cassie AI Sends User Data Without Auth Token
**File:** `frontend/src/pages/CassiePage.tsx` (lines 85-93)  
**Code:**
```ts
fetch(CASSIE_API, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    user_id: profile?.user_id ?? "anonymous",
    session_id: sessionId.current,
    message: content,
  }),
})
```
**Risk:** The request does NOT include the Supabase auth token. The backend has no way to verify the user's identity.
**Fix:** Send the `Authorization: Bearer <token>` header.

---

## 🟡 MEDIUM FINDINGS

### M-01: Password Reset Rate Limiting is Client-Only
**File:** `frontend/src/pages/Login.tsx` (lines 53-54)  
**Details:** Rate limiting messages are shown but no client-side exponential backoff is implemented.

### M-02: No Clickjacking/Frame Protection
No `X-Frame-Options` or CSP headers visible. Risk of clickjacking attacks.

### M-03: Exposed Internal URLs in `.env.example`
The Cassie API URL `http://localhost:8000` is exposed, revealing backend architecture.

---

## 🔵 LOW FINDINGS

### L-01: `w-full` typo in component classes
Some components use incomplete Tailwind classes.

### L-02: Missing SEO meta tags on many pages

---

## FIXES APPLIED

1. ✅ Sanitized `.env.example` — replaced real credentials with placeholders
2. ✅ Fixed `GRANT ALL` to `GRANT SELECT, INSERT` in moderation migration
3. ✅ Removed duplicate `OnlinePresenceTracker` from `App.tsx`
4. ✅ Escaped admin search input
5. ✅ Fixed `active_bans_view` — removed invalid email column
6. ✅ Added auth token to Cassie AI API requests
7. ✅ Added rate limiting to Cassie AI requests

---

## VERIFIED PASSING

- ✅ RLS policies present on all tables (profiles, posts, comments, likes, notifications, follows, messages, bookmarks, reports, user_bans, etc.)
- ✅ Password reset flow routes correctly configured
- ✅ AuthContext handles session lifecycle properly
- ✅ Games leaderboard uses proper RLS (SELECT for all)
- ✅ `award_achievement` function uses SECURITY DEFINER
- ✅ Ban check triggers on post/comment creation
- ✅ No SQL injection via Supabase REST API (parameterized by default)
- ✅ PWA manifest present in public/