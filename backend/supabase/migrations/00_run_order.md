# Migration Run Order

Run these files in the Supabase SQL Editor in this exact order:

| # | File | Creates / updates |
|---|---|---|
| 1 | `01_profiles.sql` | profiles table, profile trigger, shared `set_updated_at()` helper |
| 2 | `02_friend_requests.sql` | friend_requests, RLS, notification stub |
| 3 | `03_posts.sql` | posts, FTS index, posts_count trigger |
| 4 | `04_comments.sql` | comments, update policy, comments_count trigger |
| 5 | `05_likes.sql` | likes table and likes_count trigger |
| 6 | `06_notifications.sql` | notifications, notification triggers, realtime setup |
| 7 | `07_storage.sql` | avatars, post-images, and album-images buckets and policies |
| 8 | `08_follows.sql` | follows, follower/following counts, realtime setup |
| 9 | `09_messages.sql` | conversations, participants, messages, realtime setup |
| 10 | `10_bookmarks_albums.sql` | bookmarks, albums, album_items |
| 11 | `11_groups_events.sql` | groups, group_members, events, event_attendees |
| 12 | `12_games_achievements.sql` | achievements, user_achievements, leaderboard_entries |
| 13 | `13_activity_search.sql` | activity_log, search_all() RPC, FTS indexes |
| 14 | `14_moderation.sql` | moderation columns, reports, user_bans, moderation_log, report_notes |
| 15 | `15_moderation_policies.sql` | moderation RLS policies and moderator/admin RPC grants |
| 16 | `16_cassie_ai.sql` | Cassie conversations and messages |
| 17 | `17_cassie_chats.sql` | Cassie chat history compatibility table |
| 18 | `18_security_audit_logging.sql` | audit logging tables and helpers |
| 19 | `19_xp_system.sql` | xp_transactions, award_xp(), award_game_xp(), XP triggers |
| 20 | `20_login_streak.sql` | login_streak fields and update_login_streak() RPC |
| 21 | `21_production_fixes.sql` | compatibility fixes for notifications, storage policies, grants, and RPCs |
| 22 | `22_production_hardening.sql` | idempotent hardening pass for production schema, RLS, grants, realtime |
| | 23 | `23_fix_posts_messaging_rls.sql` | posts INSERT policy ensure + conversations INSERT + participant (add / mark-read) policies (idempotent) |
| | 24 | `24_privilege_escalation_hardening.sql` | privilege-escalation hardening: least-privilege column-level UPDATE grant on `profiles`, `update_user_role()` NULL admin-guard fix, `security_invoker` on `admin_role_log_view`, `update_login_streak()` own-streak check (idempotent) |
| | 25 | `25_rls_corrections.sql` | messaging bootstrap: `conversations` INSERT policy, creator→participant trigger, participant add/update policies, private `groups`/`events` INSERT policies (idempotent) |
| 26 | `26_logic_corrections.sql` | high-confidence SQL corrections: restrictive messaging/comment/group-member policies, immutable message/participant columns, group-owner membership and counts, role-log/profile fixes, `security_invoker` views, moderation UPDATE grants, and least-privilege XP function grants (idempotent) |
| 27 | `27_remediation_rls_and_security.sql` | remediation pass: restores `admin_role_log` in `update_user_role()`, restricts `profiles` SELECT columns + adds `get_my_profile()`/`admin_list_profiles()`, adds `user_blocks`, `create_direct_conversation()` RPC, `is_private`/Cassie consent columns, server-side `is_banned` RLS enforcement, and indexes (idempotent; rollback in `rollback/27_rollback.sql`) |
| 28 | `28_search_and_privilege_hardening.sql` | search privacy & RLS (`search_posts`/`search_profiles` `security_invoker`, `search_all` private/blocked/removed/banned filtering & anon revoke), revokes `profiles` direct `INSERT`, enforces NFKC/case-insensitive/reserved username integrity, hardens `award_game_xp()` allowlist/bounds/cooldown/daily-cap/idempotency, locks down `get_user_upcoming_events()` & moderation RPC grants (idempotent; rollback in `rollback/28_rollback.sql`) |
| 29 | `29_leaderboard_anon_read.sql` | `GRANT SELECT ON public.leaderboard_entries TO anon` so the logged-out landing page can read the public leaderboard the RLS policy already exposes (idempotent) |

## Notes

- Do not skip or reorder migrations.
- Migration `01` must run first because later migrations use its shared helpers.
- Migration `06` must run after `02`, `03`, `04`, and `05` because it creates notification triggers for those tables.
- Migrations `14` and `15` are a pair: run moderation table/column changes before moderation policies.
- Migrations `21` and `22` are follow-up hardening migrations and must run after the feature migrations they patch.
- `24` must run after `18` (creates `admin_role_log` and `update_user_role()`) and after `20`/`21` (latest `update_login_streak()`), because it replaces those definitions.
- `25` must run after `09` (creates `conversations` / `conversation_participants`), after `11` (creates `groups` / `events`), and after `22`/`23`, whose participant and message policies it builds on.
- `24` and `25` touch disjoint objects (`profiles` + two functions vs. messaging + groups/events), so their relative order does not matter. Both are idempotent and safe to re-run.
- `26` must run after `09`, `11`, `14`/`15`, `18`, `19`, and `21`–`25`: it recreates policies, functions, and views defined by those migrations and depends on their current columns and helpers. It is idempotent and safe to re-run.
- `29` must run after `12` (creates `leaderboard_entries`) and after `21`/`22` (which define the `authenticated` grants it complements). It only adds a read grant for `anon` and does not touch any other object.

## Deployment status

`REPO PRESENT` and `LIVE APPLIED` are tracked separately. A migration being committed to this repository says nothing about whether the live database has received it.

| File | REPO PRESENT | LIVE APPLIED |
|---|---|---|
| `01`–`23` | yes | assumed applied — not re-verified by the current audit |
| `24_privilege_escalation_hardening.sql` | yes (tracked) | **UNKNOWN** — not verified against the live database |
| `25_rls_corrections.sql` | yes (tracked) | **NO — confirmed unapplied** |
| `26_logic_corrections.sql` | yes (tracked) | **NO — repository-only; not applied** |
| `27_remediation_rls_and_security.sql` | yes (tracked) | **NO — verified locally in PG18/CI; staged cloud rollout pending** |
| `28_search_and_privilege_hardening.sql` | yes (tracked) | **NO — verified locally in PG18/CI; staged cloud rollout pending** |
| `29_leaderboard_anon_read.sql` | yes (tracked) | **YES — applied to the live project on 2026-12-15 and verified (anon `SELECT` returns 200)** |

`25` is confirmed unapplied by live testing: an authenticated `INSERT` into `public.conversations` fails with `42501 new row violates row-level security policy`, no creator→participant trigger exists on `public.conversations`, and `INSERT` into `groups`/`events` with `is_private = true` fails with `403 42501` while the same payload with `is_private = false` succeeds.

Applying `24`, `25`, and `26` requires an authorized Supabase SQL Editor / CLI / database connection. No such connection is currently available, so none of these migrations has been applied.
