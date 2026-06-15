# Backend & Supabase Audit Report

**Project:** House of Ravana (HoR)  
**Date:** 2026-06-15  
**Auditor:** Automated Security & Architecture Review

---

## Executive Summary

The House of Ravana backend utilizes Supabase as its backend-as-a-service platform with a Django-based API layer for the Cassie AI chatbot. The system implements a comprehensive social media platform with profiles, posts, comments, likes, friend requests, follows, direct messages, groups, events, achievements, and moderation capabilities.

### Overall Assessment: **GOOD** with some areas for improvement

| Category | Status | Risk Level |
|----------|--------|------------|
| RLS Policies | ✅ Implemented | Low |
| Database Indexes | ✅ Well-optimized | Low |
| Storage Policies | ✅ Secure | Low |
| Auth Flows | ⚠️ Needs Review | Medium |
| Realtime Subscriptions | ✅ Configured | Low |
| RPC Functions | ✅ Secure | Low |

---

## 1. Row Level Security (RLS) Policies

### ✅ Status: WELL IMPLEMENTED

RLS is enabled on all tables with appropriate policies. The implementation follows the principle of least privilege.

### Tables with RLS Enabled

| Table | RLS Status | Policy Count |
|-------|------------|--------------|
| `profiles` | ✅ Enabled | 3 policies |
| `friend_requests` | ✅ Enabled | 4 policies |
| `posts` | ✅ Enabled | 5 policies |
| `comments` | ✅ Enabled | 5 policies |
| `likes` | ✅ Enabled | 3 policies |
| `notifications` | ✅ Enabled | 3 policies |
| `follows` | ✅ Enabled | 3 policies |
| `conversations` | ✅ Enabled | 1 policy |
| `conversation_participants` | ✅ Enabled | 2 policies |
| `messages` | ✅ Enabled | 3 policies |
| `bookmarks` | ✅ Enabled | 3 policies |
| `albums` | ✅ Enabled | 4 policies |
| `album_items` | ✅ Enabled | 3 policies |
| `groups` | ✅ Enabled | 5 policies |
| `group_members` | ✅ Enabled | 4 policies |
| `events` | ✅ Enabled | 5 policies |
| `event_attendees` | ✅ Enabled | 4 policies |
| `achievements` | ✅ Enabled | 1 policy |
| `user_achievements` | ✅ Enabled | 1 policy |
| `leaderboard_entries` | ✅ Enabled | 1 policy |
| `activity_log` | ✅ Enabled | 1 policy |
| `reports` | ✅ Enabled | 5 policies |
| `user_bans` | ✅ Enabled | 2 policies |
| `moderation_log` | ✅ Enabled | 2 policies |
| `report_notes` | ✅ Enabled | 1 policy |
| `cassie_conversations` | ✅ Enabled | 4 policies |
| `cassie_messages` | ✅ Enabled | 2 policies |
| `cassie_chats` | ✅ Enabled | 1 policy |

### Key RLS Policy Patterns

#### 1. User Ownership Pattern
```sql
-- Users can only modify their own data
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
```

#### 2. Role-Based Access Pattern
```sql
-- Moderators and admins have elevated privileges
CREATE POLICY "Moderators can view all reports"
  ON public.reports FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE user_id = auth.uid() 
      AND (is_admin = true OR is_moderator = true)
    )
  );
```

#### 3. Membership-Based Access Pattern
```sql
-- Only participants can access conversation data
CREATE POLICY "Participants can view messages"
  ON public.messages FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.conversation_participants cp
      WHERE cp.conversation_id = messages.conversation_id 
      AND cp.user_id = auth.uid()
    )
  );
```

#### 4. Public/Private Content Pattern
```sql
-- Public content visible to all, private requires membership
CREATE POLICY "Public groups viewable by all"
  ON public.groups FOR SELECT
  USING (is_private = false);

CREATE POLICY "Members can view private groups"
  ON public.groups FOR SELECT
  USING (
    is_private = true AND
    EXISTS (
      SELECT 1 FROM public.group_members gm 
      WHERE gm.group_id = id AND gm.user_id = auth.uid()
    )
  );
```

### ⚠️ RLS Concerns

1. **`cassie_chats` table**: Only has SELECT policy for users. INSERT is handled by service-role key bypassing RLS. This is intentional but should be documented.

2. **`group_members` policy**: The "Group members viewable" policy allows anyone to view all group members (`USING (true)`). Consider restricting for private groups.

3. **`event_attendees` policy**: The "Event attendees viewable" policy allows anyone to view all attendees (`USING (true)`). Consider restricting for private events.

---

## 2. Database Indexes

### ✅ Status: WELL OPTIMIZED

The database has comprehensive indexing for performance optimization.

### Index Summary

| Table | Index Count | Key Indexes |
|-------|-------------|-------------|
| `profiles` | 1 | FTS index on username/display_name/bio |
| `friend_requests` | 3 | sender_id, receiver_id+status, status |
| `posts` | 4 | user_id, created_at, feed composite, FTS |
| `comments` | 3 | post_id, user_id, removed status |
| `likes` | 1 | user_id |
| `notifications` | 2 | user_id+created_at, unread filter |
| `follows` | 2 | follower_id, following_id |
| `messages` | 2 | conversation_id+created_at, sender_id |
| `conversation_participants` | 1 | user_id |
| `bookmarks` | 1 | user_id+created_at |
| `albums` | 1 | user_id |
| `album_items` | 1 | album_id+position |
| `groups` | 4 | owner_id, name, created_at, is_private |
| `group_members` | 3 | user_id, group_id, role |
| `events` | 5 | host_id, group_id, starts_at, dates, online/private |
| `event_attendees` | 3 | event_id, user_id, status |
| `activity_log` | 1 | user_id+created_at |
| `reports` | 6 | status+priority, reporter, post, user, comment, created_at |
| `user_bans` | 2 | user_id+created_at, active bans filter |
| `moderation_log` | 2 | moderator_id, target_user_id |
| `report_notes` | 1 | report_id |
| `cassie_conversations` | 1 | user_id+updated_at |
| `cassie_messages` | 1 | conversation_id+created_at |
| `cassie_chats` | 2 | session_id, user_id (partial) |

### Notable Index Patterns

#### 1. Full-Text Search Indexes
```sql
-- Posts FTS
CREATE INDEX idx_posts_fts ON public.posts USING GIN(fts);

-- Profiles FTS
CREATE INDEX idx_profiles_fts ON public.profiles
  USING GIN(to_tsvector('english', username || display_name || bio));
```

#### 2. Composite Indexes for Common Queries
```sql
-- Feed query optimization
CREATE INDEX idx_posts_feed ON public.posts(user_id, is_draft, is_archived, created_at DESC);

-- Notifications with unread filter
CREATE INDEX idx_notifications_unread ON public.notifications(user_id, read) WHERE read = false;

-- Messages ordered by time
CREATE INDEX idx_messages_conversation ON public.messages(conversation_id, created_at DESC);
```

#### 3. Partial Indexes for Active Records
```sql
-- Only index active bans
CREATE INDEX idx_user_bans_active ON public.user_bans(user_id) 
  WHERE lifted_at IS NULL AND (is_permanent = true OR expires_at > now());

-- Only index non-anonymous cassie chats
CREATE INDEX idx_cassie_chats_user ON public.cassie_chats (user_id, created_at ASC)
  WHERE user_id IS NOT NULL;
```

### ✅ Index Recommendations

The indexing strategy is comprehensive. No additional indexes are recommended at this time.

---

## 3. Storage Policies

### ✅ Status: SECURE

Three storage buckets are configured with appropriate RLS policies.

### Storage Buckets

| Bucket | Public | File Size Limit | MIME Types |
|--------|--------|-----------------|------------|
| `avatars` | ✅ Yes | 5 MB | JPEG, PNG, WebP, GIF |
| `post-images` | ✅ Yes | 10 MB | JPEG, PNG, WebP, GIF |
| `album-images` | ✅ Yes | 10 MB | JPEG, PNG, WebP |

### Storage Policies

#### Avatars Bucket
```sql
-- Public read access
CREATE POLICY "Avatars publicly accessible"
  ON storage.objects FOR SELECT USING (bucket_id = 'avatars');

-- User-specific write/delete (folder = user_id)
CREATE POLICY "Users upload own avatar"
  ON storage.objects FOR INSERT WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users delete own avatar"
  ON storage.objects FOR DELETE USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
```

#### Post Images Bucket
```sql
-- Public read access
CREATE POLICY "Post images publicly accessible"
  ON storage.objects FOR SELECT USING (bucket_id = 'post-images');

-- User-specific write/delete
CREATE POLICY "Users upload own post images"
  ON storage.objects FOR INSERT WITH CHECK (
    bucket_id = 'post-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users delete own post images"
  ON storage.objects FOR DELETE USING (
    bucket_id = 'post-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
```

#### Album Images Bucket
```sql
-- Public read access
CREATE POLICY "Album images publicly accessible"
  ON storage.objects FOR SELECT USING (bucket_id = 'album-images');

-- User-specific write/delete
CREATE POLICY "Users upload own album images"
  ON storage.objects FOR INSERT WITH CHECK (
    bucket_id = 'album-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users delete own album images"
  ON storage.objects FOR DELETE USING (
    bucket_id = 'album-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
```

### ✅ Storage Security Assessment

- **User isolation**: Each user's files are stored in folders named after their UUID
- **Public read**: Images are publicly readable for performance (CDN-friendly)
- **MIME type restrictions**: Only image types allowed, preventing executable uploads
- **File size limits**: Appropriate limits prevent storage abuse

---

## 4. Authentication Flows

### ⚠️ Status: NEEDS REVIEW

The authentication system relies on Supabase Auth with some concerns.

### Auth Configuration

```toml
# From supabase/config.toml
[auth]
enabled = true
site_url = "http://localhost:8080"
jwt_expiry = 3600  # 1 hour
enable_signup = true
```

### Redirect URLs Configured
- `https://webapp-first-then-app.lovable.app`
- `http://localhost:8080`
- `http://localhost:5173`

### Auth Flow Components

#### 1. Auto-Profile Creation Trigger
```sql
-- Creates profile automatically on user signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

The `handle_new_user()` function:
- Extracts username from `raw_user_meta_data->>'username'`
- Falls back to `user_{first 8 chars of UUID}` if not provided
- Extracts display_name from metadata if provided
- Handles conflicts gracefully with `ON CONFLICT DO NOTHING`

#### 2. Username Validation
```sql
-- Prevents injection via username
ALTER TABLE public.profiles
  ADD CONSTRAINT username_format CHECK (username ~ '^[a-zA-Z0-9_]{3,30}$');
```

### ⚠️ Auth Concerns

1. **No email confirmation required**: Users can sign up without verifying email
2. **No rate limiting on auth endpoints**: Supabase provides default rate limiting but custom limits not configured
3. **JWT expiry is 1 hour**: Consider if this is appropriate for your use case
4. **No MFA configured**: Consider adding for admin/moderator accounts
5. **Cassie chat allows anonymous access**: `user_id` can be NULL for guest sessions

### ✅ Auth Strengths

1. **Secure password policies**: Supabase enforces strong password requirements by default
2. **Automatic profile creation**: Seamless user onboarding
3. **Username validation**: Prevents injection attacks via username field
4. **Service role key separation**: Django backend uses service_role key for Cassie chat persistence

---

## 5. Realtime Subscriptions

### ✅ Status: PROPERLY CONFIGURED

Realtime is enabled on tables that benefit from live updates.

### Tables with Realtime Enabled

| Table | Realtime Status | Use Case |
|-------|-----------------|----------|
| `notifications` | ✅ Enabled | Live notification updates |
| `follows` | ✅ Enabled | Follower count updates |
| `messages` | ✅ Enabled | Live chat messages |
| `conversations` | ✅ Enabled | Conversation updates |

### Realtime Configuration

```sql
-- Notifications realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- Follows realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.follows;

-- Messages realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
```

### ✅ Realtime Assessment

- **Appropriate table selection**: Only tables that need live updates are enabled
- **Security maintained**: RLS policies still apply to realtime subscriptions
- **Performance considered**: Not all tables are published (reduces overhead)

### Tables NOT Using Realtime (Intentional)

- `posts`, `comments`, `likes`: Read-heavy, updates via polling acceptable
- `profiles`: Updates infrequent, polling acceptable
- `groups`, `events`: Updates infrequent, polling acceptable

---

## 6. RPC Functions (Stored Procedures)

### ✅ Status: SECURE

RPC functions use `SECURITY DEFINER` appropriately with proper access controls.

### RPC Function Summary

| Function | Security | Purpose |
|----------|----------|---------|
| `handle_new_user()` | SECURITY DEFINER | Auto-create profile on signup |
| `set_updated_at()` | Standard | Update timestamp trigger |
| `update_posts_count()` | SECURITY DEFINER | Maintain post count |
| `update_comments_count()` | SECURITY DEFINER | Maintain comment count |
| `update_post_likes_count()` | SECURITY DEFINER | Maintain like count |
| `create_like_notification()` | SECURITY DEFINER | Create like notifications |
| `create_comment_notification()` | SECURITY DEFINER | Create comment notifications |
| `create_friend_request_notification()` | SECURITY DEFINER | Create friend request notifications |
| `update_follow_counts()` | SECURITY DEFINER | Maintain follow counts |
| `bump_conversation_updated_at()` | SECURITY DEFINER | Update conversation timestamp |
| `search_all(query)` | SECURITY DEFINER | Full-text search across posts/profiles |
| `award_achievement(p_user_id, p_slug)` | SECURITY DEFINER | Award achievements |
| `get_cassie_conversation(p_id)` | SECURITY DEFINER | Get AI chat history |
| `bump_cassie_conversation_updated_at()` | SECURITY DEFINER | Update AI chat timestamp |
| `is_user_banned(p_user_id)` | SECURITY DEFINER | Check ban status |
| `is_moderator(p_user_id)` | SECURITY DEFINER | Check moderator status |
| `create_report(...)` | SECURITY DEFINER | Create content reports |
| `ban_user(...)` | SECURITY DEFINER | Ban users (moderator only) |
| `unban_user(...)` | SECURITY DEFINER | Unban users (moderator only) |
| `remove_post(...)` | SECURITY DEFINER | Remove posts (moderator only) |
| `restore_post(...)` | SECURITY DEFINER | Restore posts (moderator only) |
| `check_user_not_banned()` | Standard | Trigger to prevent banned user actions |
| `is_group_member(p_group_id, p_user_id)` | SECURITY DEFINER | Check group membership |
| `is_group_admin(p_group_id, p_user_id)` | SECURITY DEFINER | Check group admin status |
| `get_user_upcoming_events(p_user_id)` | SECURITY DEFINER | Get user's upcoming events |
| `update_group_members_count()` | SECURITY DEFINER | Maintain group member count |
| `update_event_attendees_count()` | SECURITY DEFINER | Maintain event attendee count |

### Security Patterns

#### 1. Search Path Setting
```sql
-- Prevents search path hijacking
CREATE OR REPLACE FUNCTION public.search_all(query TEXT)
RETURNS TABLE (...) LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
```

#### 2. Authorization Checks in Functions
```sql
-- Ban function checks moderator status
CREATE OR REPLACE FUNCTION public.ban_user(...)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_mod_id UUID := auth.uid();
BEGIN
  IF NOT public.is_moderator(v_mod_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  -- ... rest of function
END;
$$;
```

#### 3. Trigger-Based Enforcement
```sql
-- Prevents banned users from creating content
CREATE OR REPLACE FUNCTION public.check_user_not_banned()
RETURNS TRIGGER AS $$
BEGIN
  IF public.is_user_banned(auth.uid()) THEN
    RAISE EXCEPTION 'Your account has been banned';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER check_ban_on_posts
  BEFORE INSERT ON public.posts
  FOR EACH ROW
  EXECUTE FUNCTION public.check_user_not_banned();
```

### ✅ RPC Security Assessment

- **Proper use of SECURITY DEFINER**: Functions that need elevated privileges use it correctly
- **Search path locking**: Functions use `SET search_path = public` to prevent hijacking
- **Authorization in functions**: Moderator functions check permissions internally
- **Trigger enforcement**: Content creation blocked for banned users at database level

---

## 7. Moderation System

### ✅ Status: COMPREHENSIVE

A full moderation system is implemented with reports, bans, and audit logging.

### Moderation Tables

| Table | Purpose |
|-------|---------|
| `reports` | User-generated content reports |
| `user_bans` | Ban records with expiration |
| `moderation_log` | Audit trail of moderator actions |
| `report_notes` | Private moderator notes on reports |

### Report Reasons Supported
- spam
- harassment
- hate_speech
- misinformation
- adult_content
- violence
- impersonation
- self_harm
- copyright
- private_info
- threats
- other

### Report Status Workflow
1. `pending` → Initial state
2. `reviewing` → Under moderator review
3. `actioned` → Action taken
4. `dismissed` → No action needed
5. `escalated` → Escalated to admin

### Priority System
- Priority 3 (High): self_harm, threats, violence
- Priority 1 (Normal): All other reasons

### Moderation Actions
- `ban_user()` - Temporary or permanent bans
- `unban_user()` - Lift bans
- `remove_post()` - Remove content
- `restore_post()` - Restore removed content

---

## 8. Django Backend (Cassie AI)

### ⚠️ Status: REVIEW NEEDED

The Django backend handles Cassie AI chat functionality.

### Configuration

| Setting | Value |
|---------|-------|
| Database | SQLite3 (local development) |
| Debug | Environment variable controlled |
| Secret Key | Environment variable required |
| Allowed Hosts | Configurable via environment |

### Cassie AI Integration

```python
# Key configuration
SUPABASE_URL = os.environ.get("SUPABASE_URL", "")
SUPABASE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
OPENAI_API_KEY = os.environ.get("OPENAI_API_KEY", "")

# Rate limiting
RATE_LIMIT = int(os.environ.get("CASSIE_RATE_LIMIT", "10"))  # per minute
RATE_WINDOW = 60  # seconds
```

### ⚠️ Django Security Concerns

1. **SQLite3 in production**: Consider PostgreSQL for production deployment
2. **In-process rate limiting**: Rate limits reset on server restart
3. **No CSRF protection on chat endpoint**: `@csrf_exempt` used (acceptable for API but document why)
4. **Service role key exposure**: Django backend has full database access via service_role key

### ✅ Django Security Strengths

1. **Environment variable configuration**: Secrets not hardcoded
2. **Rate limiting implemented**: Prevents abuse of AI endpoint
3. **Error handling**: Graceful degradation when services unavailable
4. **Logging configured**: Debug logging for troubleshooting

---

## 9. Recommendations

### High Priority

1. **Enable email confirmation** for new user signups
2. **Add MFA support** for admin and moderator accounts
3. **Switch to PostgreSQL** for Django backend in production
4. **Implement proper session management** for Cassie chat (currently uses in-process storage)

### Medium Priority

1. **Add rate limiting** to Supabase auth endpoints via custom configuration
2. **Review public access policies** for group_members and event_attendees
3. **Add audit logging** for sensitive operations (profile changes, etc.)
4. **Implement soft delete** for critical tables (posts, comments, profiles)

### Low Priority

1. **Add database connection pooling** for high-traffic scenarios
2. **Implement caching** for frequently accessed data (profiles, posts)
3. **Add backup automation** for database and storage
4. **Set up monitoring** for database performance and errors

---

## 10. Compliance Checklist

| Requirement | Status | Notes |
|-------------|--------|-------|
| Data encryption at rest | ✅ | Supabase provides encryption |
| Data encryption in transit | ✅ | HTTPS/TLS enforced |
| User data isolation | ✅ | RLS policies enforce isolation |
| Audit logging | ✅ | moderation_log table |
| Rate limiting | ⚠️ | Implemented for Cassie only |
| Input validation | ✅ | Username regex, content checks |
| SQL injection prevention | ✅ | Parameterized queries, RLS |
| XSS prevention | ⚠️ | Frontend responsibility |
| CSRF protection | ⚠️ | Django CSRF exempt on API |
| Session management | ⚠️ | Supabase handles auth sessions |

---

## Appendix: Migration File Summary

| Migration | Tables Created | Key Features |
|-----------|----------------|--------------|
| 01_profiles.sql | profiles | Auto-create trigger, username validation |
| 02_friend_requests.sql | friend_requests | Self-request prevention |
| 03_posts.sql | posts | FTS, draft/archived states |
| 04_comments.sql | comments | Count triggers |
| 05_likes.sql | likes | Like count maintenance |
| 06_notifications.sql | notifications | Deduplication, realtime |
| 07_storage.sql | storage buckets | User folder isolation |
| 08_follows.sql | follows | Follow counts, realtime |
| 09_messages.sql | conversations, messages | Private messaging, realtime |
| 10_bookmarks_albums.sql | bookmarks, albums | Personal collections |
| 11_groups_events.sql | groups, events | Group management, RSVP |
| 12_games_achievements.sql | achievements, leaderboard | Gamification |
| 13_activity_search.sql | activity_log | Unified search RPC |
| 14_moderation.sql | reports, bans, logs | Full moderation system |
| 15_moderation_policies.sql | RLS policies | Enhanced moderation RLS |
| 16_cassie_ai.sql | cassie tables | AI chat history |
| 17_cassie_chats.sql | cassie_chats | Backend proxy table |

---

*End of Audit Report*