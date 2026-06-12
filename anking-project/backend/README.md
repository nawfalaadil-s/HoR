# House of Ravana — Backend Setup (Supabase)

## Quick Start

### 1. Create a Supabase Project
1. Go to https://app.supabase.com → New Project
2. Note your **Project URL** and **Anon Key** (Project Settings → API)

### 2. Run Migrations (in order)
In the Supabase **SQL Editor**, run each file in `supabase/migrations/` in order:

```
01_profiles.sql          — User profiles + auto-create trigger
02_friend_requests.sql   — Friend requests with RLS
03_posts.sql             — Posts with full-text search
04_comments.sql          — Comments
05_likes.sql             — Likes with count trigger
06_notifications.sql     — Realtime notifications
07_storage.sql           — Storage buckets (avatars, post-images)
08_follows.sql           — Follow/follower system
09_messages.sql          — Direct messages + conversations
10_bookmarks_albums.sql  — Bookmarks and photo albums
11_groups_events.sql     — Groups and events
12_games_achievements.sql — Achievements and leaderboard
13_activity_search.sql   — Activity log + search_all() RPC
```

### 3. Enable Realtime
In Supabase Dashboard → Database → Replication, enable these tables:
- `notifications`
- `messages`
- `conversations`
- `follows`

### 4. Storage Buckets
The migration `07_storage.sql` creates:
- `avatars` — user profile pictures (5 MB limit)
- `post-images` — post attachments (10 MB limit)
- `album-images` — album photos (10 MB limit)

### 5. Copy Credentials to Frontend
Copy `frontend/.env.example` to `frontend/.env` and fill in:
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key
VITE_SUPABASE_PROJECT_ID=your_project_id
```

## Tables Created
| Table | Description |
|---|---|
| `profiles` | User profiles (extends auth.users) |
| `posts` | User posts with FTS index |
| `comments` | Post comments |
| `likes` | Post likes |
| `follows` | Follow relationships |
| `friend_requests` | Friend request system |
| `notifications` | Activity notifications |
| `conversations` | DM conversation threads |
| `messages` | Direct messages |
| `bookmarks` | Saved posts |
| `albums` + `album_items` | Photo albums |
| `groups` + `group_members` | Community groups |
| `events` + `event_attendees` | Events and RSVPs |
| `achievements` + `user_achievements` | Gamification |
| `leaderboard_entries` | Points leaderboard |
| `activity_log` | User activity history |
