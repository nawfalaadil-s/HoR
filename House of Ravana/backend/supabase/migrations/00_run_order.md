# Migration Run Order

Run these files in the Supabase SQL Editor **in this exact order**:

| # | File | Creates |
|---|---|---|
| 1 | `01_profiles.sql` | profiles table, auto-create trigger, updated_at trigger |
| 2 | `02_friend_requests.sql` | friend_requests, RLS, notifications stub |
| 3 | `03_posts.sql` | posts, FTS index, posts_count trigger |
| 4 | `04_comments.sql` | comments, update policy, comments_count |
| 5 | `05_likes.sql` | likes, likes_count trigger |
| 6 | `06_notifications.sql` | notifications, realtime, deduplication |
| 7 | `07_storage.sql` | 3 storage buckets + delete policies |
| 8 | `08_follows.sql` | follows, follower/following counts, realtime |
| 9 | `09_messages.sql` | conversations, messages, realtime |
| 10 | `10_bookmarks_albums.sql` | bookmarks, albums, album_items |
| 11 | `11_groups_events.sql` | groups, group_members, events, event_attendees |
| 12 | `12_games_achievements.sql` | achievements, user_achievements, leaderboard_entries |
| 13 | `13_activity_search.sql` | activity_log, search_all() RPC, FTS indexes |
| 19 | `19_xp_system.sql` | xp_transactions, award_xp(), award_game_xp(), XP triggers |
| 20 | `20_login_streak.sql` | login_streak, last_login_date columns, update_login_streak() RPC |

## Notes
- Each migration depends on the previous ones — do **not** skip or reorder
- Migration `01` must run first — it creates the `set_updated_at()` function used by all others
- Migration `06` must run after `02`, `03`, `04` — it creates triggers on those tables