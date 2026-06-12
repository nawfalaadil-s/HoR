# House of Ravana - Supabase Backend Setup Guide

## Complete Setup Instructions to Fix Login Issues

### Prerequisites
- You have a Supabase project (Project ID: `rlrmllvnxioeiupclcdj`)
- Access to Supabase Dashboard SQL Editor

---

## Step 1: Run All Backend Migrations (IN ORDER)

Go to your Supabase Dashboard → SQL Editor and run each migration file in this exact order:

1. **01_profiles.sql** - User profiles table
2. **02_friend_requests.sql** - Friend requests
3. **03_posts.sql** - Posts with full-text search
4. **04_comments.sql** - Comments
5. **05_likes.sql** - Likes with count triggers
6. **06_notifications.sql** - Realtime notifications
7. **07_storage.sql** - Storage buckets
8. **08_follows.sql** - Follow/follower system
9. **09_messages.sql** - Direct messages
10. **10_bookmarks_albums.sql** - Bookmarks and albums
11. **11_groups_events.sql** - Groups and events
12. **12_games_achievements.sql** - Achievements and leaderboard
13. **13_activity_search.sql** - Activity log and search
14. **14_moderation.sql** - Moderation system

**Important:** Run them in order. Copy the entire content of each file and paste into the SQL Editor.

---

## Step 2: Create Test Users

Copy the content from `backend/SETUP_USERS.sql` and run it in Supabase SQL Editor.

This creates:
- **Regular User:** kiranraja164@gmail.com / password123
- **Admin User:** itsmekiranraja01@gmail.com / adminpass123

---

## Step 3: Test Login in Frontend

Refresh your browser at `http://localhost:8082`

### User Login Test
1. Click "Sign In"
2. Email: `kiranraja164@gmail.com`
3. Password: `password123`
4. Should redirect to `/home` dashboard

### Admin Login Test
1. Go to `http://localhost:8082/admin/login`
2. Email: `itsmekiranraja01@gmail.com`
3. Password: `adminpass123`
4. Should redirect to `/admin` dashboard

---

## Troubleshooting

### If migrations fail:
- Check for typos in SQL
- Ensure you're running them in order
- Some migrations might reference tables from previous ones

### If login still fails:
- Clear browser cache (Ctrl+Shift+Delete)
- Restart dev server (Ctrl+C and `npm run dev`)
- Verify users exist in Supabase Auth Users table

### If admin redirects to login:
- Verify `is_admin` flag is `true` in profiles table
- Check that profile row exists for the admin user

---

## Enable Realtime (Optional but Recommended)

For live features (notifications, messages, follows):
1. Go to Supabase Dashboard → Database → Replication
2. Enable these tables:
   - notifications
   - messages
   - conversations
   - follows

---

## Files Location
- Migrations: `backend/supabase/migrations/`
- User setup: `backend/SETUP_USERS.sql`
