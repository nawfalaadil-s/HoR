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

## Notes

- Do not skip or reorder migrations.
- Migration `01` must run first because later migrations use its shared helpers.
- Migration `06` must run after `02`, `03`, `04`, and `05` because it creates notification triggers for those tables.
- Migrations `14` and `15` are a pair: run moderation table/column changes before moderation policies.
- Migrations `21` and `22` are follow-up hardening migrations and must run after the feature migrations they patch.
