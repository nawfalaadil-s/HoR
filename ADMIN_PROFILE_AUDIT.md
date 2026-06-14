# Admin Profile Audit

**Files audited:**
- `frontend/src/pages/Admin.tsx` — admin dashboard (only surface where the admin acts as themselves)
- `frontend/src/pages/AdminLogin.tsx` — admin authentication gate
- `frontend/src/pages/ProfileSettings.tsx` — shared profile edit page (used by admins and users alike)
- `frontend/src/components/ProtectedRoute.tsx` — `AdminRoute` guard
- `frontend/src/components/DashboardLayout.tsx` — sidebar admin link logic
- `frontend/src/contexts/AuthContext.tsx` — session, profile, presence, theme
- `frontend/src/types/index.ts` — `Profile`, `ModerationLog`, `UserBan` type definitions

No files were modified. Findings only.

---

## Scope Clarification

There is **no dedicated Admin Profile page** in this codebase. The admin identity is handled entirely through:

1. A single boolean field `profiles.is_admin` that gates access
2. `AdminLogin.tsx` — the authentication form
3. `Admin.tsx` — the dashboard where the admin operates
4. `ProfileSettings.tsx` — the **same** edit page shared with all regular users; no admin-specific settings exist

The admin has no separate profile view, no admin-specific account settings, no role management UI for themselves, and no dedicated admin account page. Everything documented below reflects how the admin is represented and managed across these four surfaces.

---

## Existing Fields

The admin identity is built entirely on the shared `Profile` type (`types/index.ts`). There are no admin-specific type extensions.

### Fields from `Profile` type relevant to admin identity

| Field | Type | Where used for admin | Status |
|---|---|---|---|
| `user_id` | `string` | Route guard check in `AdminRoute`; written to `moderation_log.moderator_id` on every action | Live |
| `username` | `string` | Displayed in `moderation_log` table as `@{entry.moderator?.username}`; shown in sidebar mini-profile | Live |
| `display_name` | `string \| null` | Shown in `DashboardLayout` sidebar mini-profile; falls back to `username` | Live |
| `avatar_url` | `string \| null` | Shown in `DashboardLayout` sidebar avatar | Live — read only, no upload |
| `is_admin` | `boolean` | Gate for `AdminRoute`; used in `AdminLogin` post-auth check; controls Crown link in `DashboardLayout` | Live — only field that defines admin status |
| `is_verified` | `boolean` | Not used anywhere in admin-specific surfaces | Unused in admin context |
| `is_banned` | `boolean` | Checked by `AuthContext` — if `true`, renders ban screen before any page renders, **including the admin dashboard** | Live — an admin can be banned and locked out |
| `ban_reason` | `string \| null` | Shown on ban screen in `AuthContext` | Live |
| `theme` | `string` | Applied globally via `AuthContext.updateTheme()` — affects admin dashboard appearance | Live |
| `language` | `string` | Loaded but not applied in any visible admin-facing UI | Unused in admin context |
| `bio` | `string \| null` | Editable via shared `ProfileSettings`; not shown on any admin surface | Stored but irrelevant to admin role |
| `website` | `string \| null` | Editable via shared `ProfileSettings`; never rendered anywhere | Dead field for admin and users alike |
| `followers_count` | `number` | Not shown on any admin surface | Irrelevant in admin context |
| `following_count` | `number` | Not shown on any admin surface | Irrelevant in admin context |
| `posts_count` | `number` | Not shown on any admin surface | Irrelevant in admin context |
| `created_at` | `string` | Not shown on any admin surface | Irrelevant in admin context |
| `updated_at` | `string` | Not shown on any admin surface | Irrelevant in admin context |

### Fields from `ModerationLog` type — the only admin-action record

| Field | Type | Used | Notes |
|---|---|---|---|
| `moderator_id` | `string` | Written by RPCs (`ban_user`, `remove_post`) | The admin's `user_id` is recorded here on every action |
| `moderator?.username` | `string` (join) | Rendered in Mod Log tab | Shows `@username` of the admin who acted |
| `action` | `string` | Rendered with color badge | `ban`, `unban`, `remove_post` etc. |
| `target_user_id` | `string \| null` | Displayed truncated (8 chars) | Not navigable |
| `target_post_id` | `string \| null` | Displayed truncated (8 chars) | Not navigable |
| `target_report_id` | `string \| null` | **Never displayed** | Present in type, absent from UI |
| `reason` | `string \| null` | Displayed in Reason column | Sourced from `window.prompt()` |
| `created_at` | `string` | Displayed as formatted datetime | Live |

### Fields from `UserBan` type — what the `ban_user` RPC produces

| Field | Writable from UI | Notes |
|---|---|---|
| `is_permanent` | No — always `false` | `permanent` param exists in `useBanUser()` hook but is never passed as `true` from anywhere |
| `expires_at` | No | No expiry date input in any UI |
| `banned_by` | Implicit — set by RPC | The admin's `user_id` |
| `reason` | Yes — via `window.prompt()` | No form validation |

---

## Existing Settings

### What the admin can configure about themselves

The admin uses the **exact same** `ProfileSettings.tsx` page as every regular user. There are no admin-specific settings of any kind.

| Setting | Field | Editable | Saved to DB | Notes |
|---|---|---|---|---|
| Display name | `display_name` | Yes | `profiles.display_name` | Shared with all users |
| Bio | `bio` | Yes | `profiles.bio` | Shared with all users |
| Website | `website` | Yes (form input) | `profiles.website` | Never displayed anywhere |
| Theme | `theme` | Yes — via `/theme` page | `profiles.theme` via `AuthContext.updateTheme()` | Affects the whole app UI including admin dashboard |
| Language | `language` | Yes — via `/language` page | Not verified in scope | Not rendered in admin dashboard |
| Avatar | `avatar_url` | No | N/A | Read-only; no upload mechanism for anyone |
| Username | `username` | No | N/A | No change mechanism for anyone |
| Email | (Supabase Auth) | No | N/A | No email change UI |
| Password | (Supabase Auth) | No | N/A | No password change UI |

### What the admin cannot configure about themselves

| Item | Detail |
|---|---|
| Admin role toggle | `is_admin` can only be set manually via Supabase Studio or direct DB access. There is no UI — not even for a super-admin — to grant or revoke admin status. |
| Verified badge | `is_verified` cannot be toggled from any UI anywhere in the project. |
| Account deletion | No account deletion or deactivation flow for the admin account. |
| Session management | No UI to view or invalidate active sessions. |
| API key or token management | None. |

---

## Permissions

### How admin access is granted

Admin status is controlled **entirely** by a single boolean column:

```
profiles.is_admin = true
```

There is no roles table, no permissions table, no scoped access system, and no distinction between admin tiers (e.g. super admin vs. moderator vs. editor). Every user with `is_admin = true` has identical full access.

### How admin access is enforced at each layer

| Layer | Mechanism | Strength |
|---|---|---|
| Route guard (`AdminRoute`) | Checks `profile.is_admin` from `AuthContext` after authentication | Client-side only — can be bypassed if RLS is not set on the DB |
| Admin login post-auth check (`AdminLogin`) | After `signInWithPassword`, queries `profiles.select("is_admin")` and calls `signOut()` if false | Client-side only — same limitation |
| Dashboard data queries (`Admin.tsx`) | No admin check at query level — queries fire on mount regardless; RLS on Supabase must enforce row-level restriction | Depends entirely on DB-level RLS |
| Moderation RPCs (`ban_user`, `remove_post`, `unban_user`) | No admin check in the front-end call — the RPC is called directly; enforcement depends on whether the RPC itself checks caller permissions server-side | Depends on RPC implementation |
| `DashboardLayout` sidebar admin link | Shows Crown icon only if `profile.is_admin` | UI cosmetic only — not a security control |

### Permission scope — what `is_admin = true` unlocks

| Action | Available |
|---|---|
| View all users (50 at a time) | Yes |
| Search users by username | Yes |
| Ban any user | Yes |
| Unban any user | Yes |
| View all posts (50 at a time) | Yes |
| Remove any post | Yes |
| View all reports by status | Yes |
| Update report status (pending → reviewing → actioned/dismissed) | Yes |
| Ban user directly from a report | Yes |
| Remove post directly from a report | Yes |
| View full moderation log | Yes |
| View platform-wide KPI stats | Yes |
| Promote another user to admin | No |
| Demote another admin | No |
| Verify or unverify a user | No |
| Permanently ban a user | No (hook supports it, UI does not expose it) |
| Delete a post from DB | No (only soft-remove via `is_removed = true`) |
| Delete a user account | No |
| View or manage messages | No |
| View or manage notifications | No |
| Edit another user's profile | No |

### No role hierarchy

All admins are equal. There is no concept of:
- Super admin
- Moderator (sub-admin)
- Editor (the login page calls admins "Editor" cosmetically but there is no separate editor role)
- Read-only admin

---

## Security Features

### What is implemented

| Feature | Implementation | Notes |
|---|---|---|
| Email + password authentication | `supabase.auth.signInWithPassword()` in `AdminLogin.tsx` | Standard Supabase Auth |
| Post-login `is_admin` verification | Queries `profiles` after auth; signs out and throws if `is_admin` is false | Client-side check; requires matching DB record |
| Auto-redirect if already authenticated admin | `useEffect` in `AdminLogin` checks `user && profile?.is_admin` and redirects | Working |
| Route guard for `/admin` | `AdminRoute` in `ProtectedRoute.tsx` redirects to `/admin/login` if not authenticated or not admin | Client-side |
| Auth spinner during profile load | `AdminRoute` shows spinner while `profile` is null to prevent premature redirect | Prevents race condition |
| Moderation action logging | All ban/unban/remove actions write to `moderation_log` table via RPCs | Server-side audit trail |
| `reviewed_by` + `reviewed_at` on reports | `useUpdateReport()` sets these fields on report status changes | Accountability trail |
| Descriptive auth error messages | `getAuthErrorMessage()` maps Supabase error codes to human-readable strings | UX feature, not security |
| Password visibility toggle | Show/hide password button on login form | UX feature |
| Input sanitization on user search | `search.trim().replace(/[%_\\]/g, '\\$&')` before `ilike` query | Prevents ReDoS / pattern injection |
| `noValidate` on login form + manual validation | Prevents HTML5 browser validation; custom JS validation used | Standard pattern |
| Presence heartbeat (30s interval) | `AuthContext` tracks admin online status same as regular users | Not admin-specific |
| Ban screen blocks access for banned users | `AuthContext` renders ban screen instead of children if `profile.is_banned` | Applies to admins too |

### What is NOT implemented

| Missing Security Feature | Detail |
|---|---|
| Two-factor authentication (2FA) | No 2FA anywhere in the project. Admin login uses password only. |
| Login rate limiting (application layer) | Supabase handles rate limiting at the auth layer; no application-level lockout or CAPTCHA. The error message mentions waiting 1 minute but no lockout logic exists in the code. |
| Session timeout | No idle session timeout. Sessions persist indefinitely via Supabase `persistSession: true`. |
| Session listing or revocation | No UI to see active admin sessions or force a logout from another device. |
| IP allowlist / geographic restriction | None. |
| Admin action confirmation dialogs | All destructive actions (ban, remove) use `window.prompt()` — no styled confirmation modal, no "are you sure?", no undo. |
| Permanent ban requires no extra confirmation | The `permanent` flag in `useBanUser()` is never surfaced — no distinction and no extra gate for permanent vs. temporary bans. |
| Admin cannot ban themselves (no self-ban guard) | The Ban button renders for every user row including the currently logged-in admin. The RPC may or may not have a self-ban guard server-side, but none exists client-side. |
| Server-side admin check on RPC calls | `ban_user`, `remove_post`, `unban_user` are called directly from the client. Whether they validate the caller's admin status depends on the RPC definition in Supabase, which is outside this codebase. |
| Audit log for admin logins | `moderation_log` only records moderation actions (ban, remove). Admin login events, dashboard access, and data reads are not logged anywhere. |
| CSRF protection | Relying entirely on Supabase's JWT-based auth; no additional CSRF token mechanism. |
| Password strength enforcement | `minLength={8}` is the only constraint on the login form. No complexity requirements, no breach detection. |
| Email confirmation check before admin grant | The `getAuthErrorMessage` function handles the "email not confirmed" Supabase error, but there is no proactive check — an admin with an unconfirmed email simply gets an error on login. |

---

## Mock Data

All mock data in the admin context is on the dashboard itself. There is nothing mock specific to the admin's own profile identity — the admin reads real fields from `AuthContext.profile`. The mock data items below affect what the admin *sees* about the platform, not about themselves.

### Hardcoded delta badges on KPI tiles

```
Correspondents tile: "+12.8%"
Dispatches tile:     "+8.4%"
```
Static strings implying growth. No previous-period data exists in the codebase.

### Bar chart data arrays (Growth Intelligence card)

```js
const growthSeries    = [34, 42, 39, 58, 64, 73, 88, 94];
const activitySeries  = [72, 61, 83, 69, 91, 77, 96, 89, 100, 84];
const engagementSeries = [52, 65, 61, 76, 82, 78, 90, 94];
```
All three are module-level constants. Identical on every page load for every admin forever.

### Platform Posture ring metric formulas

```js
safetyScore    = Math.max(72, 98 - pendingReports * 4)   // floor: 72
engagementScore = Math.min(99, 68 + round((posts/users)*8)) // baseline: 68
velocityScore  = Math.min(99, 71 + round((notifs+pendingReports)*2)) // baseline: 71
```
All three derived from live counts but with hardcoded floors/baselines/caps. Safety can never drop below 72% regardless of how many pending reports exist.

### AI Insights recommendations

```
"Prioritize creators with high replies but low follower conversion."
"Review reports before they age past the trust window."
"Monitor notification volume for engagement fatigue."
```
Three hardcoded static strings. Identical for every admin session. Not generated by any AI model or service.

### AdminLogin sidebar — "Admin Benefits"

```
"Content Moderation — Manage posts, users, and reports with full editorial control."
"Analytics & Insights — Access platform metrics, engagement data, and growth reports."
"System Health — Monitor performance, review logs, and maintain platform integrity."
```
Static marketing copy. "Analytics & Insights" and "System Health" describe capabilities that do not exist as described.

### Pressroom tab — Moderation Directives

Six static guidance strings. Informational only. Not generated from policy data.

---

## Missing Features

| Missing Feature | Evidence / Context |
|---|---|
| Dedicated admin profile page | No `/admin/profile` route exists. The admin has no separate profile view. They share the same public `/profile` page as regular users with no admin-specific sections. |
| Admin identity display on dashboard | The admin dashboard (`Admin.tsx`) shows no indication of who is logged in — no avatar, no username, no greeting. The hero section just says "Admin Dashboard" with no personalization. |
| Admin-specific profile fields | No `role`, `permissions`, `admin_since`, `admin_notes`, or any other admin-specific field exists beyond the single `is_admin` boolean. |
| Password change from admin settings | No password change UI. Requires direct Supabase Studio access. |
| Email change from admin settings | No email change UI for the admin account. |
| 2FA / MFA enrollment | Not implemented anywhere. Critical gap for an admin account. |
| Admin session management | No view of active sessions. No "sign out all devices" button. |
| Admin activity log / login history | `moderation_log` records actions but not logins, dashboard access, or data reads. There is no `admin_audit_log` table. |
| Self-ban protection | No client-side guard preventing an admin from banning themselves. |
| Role hierarchy | No moderator sub-role, no read-only admin, no super-admin. One role, one level. |
| Promote / demote users to admin | No UI exists. Must be done via Supabase Studio direct DB edit. |
| Grant / revoke verified badge | `is_verified` field exists on `Profile` type. No UI to set it for any user. |
| Permanent ban control | `useBanUser()` hook has `permanent?: boolean` param. It is never passed as `true` from any UI. All bans are temporary with no duration. |
| Ban expiry and duration control | `UserBan.expires_at` field exists in the type. Never set from any UI. |
| Admin notification inbox | Admins receive no in-dashboard notifications for new reports, escalations, or urgent flags. The pending reports count on the KPI tile is the only signal. |
| Account deletion | No mechanism to delete the admin account or any user account (only soft ban). |
| Admin-only audit search/filter | Mod log is read-only, fixed to last 50 entries, no date filter, no actor filter. |
| Multi-admin coordination | No indication if another admin is currently logged in or acting on the same report. No claim/lock on reports. |
| Back to main app link from admin dashboard | No navigation back to `/home` or the main platform from `Admin.tsx`. The only exit is sign-out or manually changing the URL. |
| Forgot password for admin | No link to password reset on the admin login page (`AdminLogin.tsx`). Regular users have `/forgot-password`. Admins have nothing. |

---

## Broken Functionality

| Issue | Location | Detail |
|---|---|---|
| Admin can be banned by another admin | `Admin.tsx` correspondents table | The Ban button renders for every user row. There is no `u.user_id !== currentAdminId` exclusion. If admin A is logged in and admin B clicks Ban on admin A's row, the `ban_user` RPC fires. If it succeeds, admin A is banned. On next load, `AuthContext` renders the ban screen and locks them out of the admin dashboard. |
| Admin can see and act on their own account row | `Admin.tsx` correspondents table | Same issue — the logged-in admin's own row appears in the user table with a live Ban button. No self-exclusion exists. |
| `window.prompt()` for all destructive actions | Ban (×2), Remove Post (×2) | Native browser `prompt()` dialog is not styleable, has no validation, is blocked by some browsers and browser extensions, is inaccessible to screen readers, and provides no undo. Reason strings are passed directly to RPCs without sanitization. |
| No confirmation step before ban | `Admin.tsx` | Clicking Ban shows a `prompt()` for reason. If the admin types a reason and presses OK, the ban fires immediately. There is no "Confirm ban of @username?" step. |
| `banReason` and `removeReason` state variables declared but never used | `Admin.tsx` lines ~110–111 | `const [banReason, setBanReason] = useState("")` and `const [removeReason, setRemoveReason] = useState("")` are declared at component level but never read or written. Ban and remove reasons come from `window.prompt()` entirely. These are dead state variables. |
| Admin login page has no "Forgot password" link | `AdminLogin.tsx` | If an admin forgets their password they have no recovery path from the UI. The regular `/forgot-password` route exists but is not linked from the admin login page. |
| Login form uses `noValidate` + manual JS validation but `email.trim()` is applied on `onChange` | `AdminLogin.tsx` | `onChange={e => setEmail(e.target.value.trim())}` — trimming on every keystroke means the user cannot type a space anywhere in the email field even mid-input. While email addresses don't contain spaces, this prevents copy-paste of emails with leading/trailing whitespace from working intuitively (the trim on `onChange` strips it silently). This is a minor UX issue but can confuse users pasting emails. |
| `minLength={8}` on password input is HTML5 only | `AdminLogin.tsx` | The form uses `noValidate`, which disables HTML5 constraint validation including `minLength`. The `minLength` attribute has no effect. There is no JS check for password length. An admin can submit an empty password and get a Supabase auth error rather than a local validation message. The custom JS validation only checks `if (!password)` (empty string), not minimum length. |
| Admin dashboard has no identity header | `Admin.tsx` | The page shows "Admin Dashboard" as the title but no indication of which admin is logged in — no `profile.username`, no `profile.avatar_url`, no greeting. If multiple admins exist, the mod log is the only way to identify who did what. |
| Mod log `target_report_id` never displayed | `Admin.tsx` mod log table | `ModerationLog.target_report_id` is in the type and presumably written by RPCs, but the Mod Log table renders only `target_user_id` and `target_post_id`. `target_report_id` is silently discarded. |
| Profile settings `website` field always initialises to `""` | `ProfileSettings.tsx` | `website: ""` is hardcoded in the `useEffect` form initializer. If an admin has a saved website and opens `/settings/profile`, the website field is blank. Saving without re-entering it will overwrite the DB value with an empty string. Affects all users, including admins. |
| `AuthContext` ban check applies to admins | `AuthContext.tsx` | If `profile.is_banned = true`, `AuthContext` renders a "Account Suspended" screen instead of the app — for everyone including admins. A banned admin cannot reach the dashboard to unban themselves. There is no bypass or appeal mechanism in the code beyond the `support@houseofravana.app` email link. |
