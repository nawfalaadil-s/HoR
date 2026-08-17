# House of Ravana Backend Setup

## Quick Start

### 1. Create a Supabase Project

1. Go to https://app.supabase.com and create a new project.
2. Note your Project URL and anon/publishable key from Project Settings > API.

### 2. Run Migrations

In the Supabase SQL Editor, run every SQL file in `supabase/migrations/` in order:

```text
01_profiles.sql
02_friend_requests.sql
03_posts.sql
04_comments.sql
05_likes.sql
06_notifications.sql
07_storage.sql
08_follows.sql
09_messages.sql
10_bookmarks_albums.sql
11_groups_events.sql
12_games_achievements.sql
13_activity_search.sql
14_moderation.sql
15_moderation_policies.sql
16_cassie_ai.sql
17_cassie_chats.sql
18_security_audit_logging.sql
19_xp_system.sql
20_login_streak.sql
21_production_fixes.sql
22_production_hardening.sql
```

See `supabase/migrations/00_run_order.md` for dependency notes and descriptions.

### 3. Enable Realtime

In Supabase Dashboard > Database > Replication, enable these tables:

- `notifications`
- `messages`
- `conversations`
- `follows`

### 4. Storage Buckets

Migration `07_storage.sql` creates:

- `avatars` - user profile pictures, 5 MB limit
- `post-images` - post attachments, 10 MB limit
- `album-images` - album photos, 10 MB limit

### 5. Configure Environment Variables

Copy `frontend/.env.example` to `frontend/.env` and fill in:

```text
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_or_publishable_key
VITE_SUPABASE_ANON_KEY=your_anon_or_publishable_key
VITE_SUPABASE_PROJECT_ID=your_project_id
VITE_API_BASE=http://localhost:8000
VITE_API_URL=http://localhost:8000
VITE_CASSIE_API_URL=/api/cassie/chat
```

For Django to accept Supabase bearer tokens, also set backend environment variables:

```text
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your_anon_or_publishable_key
SUPABASE_JWT_SECRET=your_supabase_jwt_secret
SUPABASE_JWT_AUDIENCE=authenticated
```

## Tables Created

| Table | Description |
|---|---|
| `profiles` | User profiles extending Supabase auth users |
| `posts` | User posts with FTS index |
| `comments` | Post comments |
| `likes` | Post likes |
| `follows` | Follow relationships |
| `friend_requests` | Friend request system |
| `notifications` | Activity notifications |
| `conversations` | Direct message conversation threads |
| `messages` | Direct messages |
| `bookmarks` | Saved posts |
| `albums` / `album_items` | Photo albums |
| `groups` / `group_members` | Community groups |
| `events` / `event_attendees` | Events and RSVPs |
| `achievements` / `user_achievements` | Gamification |
| `leaderboard_entries` | Points leaderboard |
| `activity_log` | User activity history |
