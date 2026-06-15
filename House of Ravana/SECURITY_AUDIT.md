# Security Audit Report

**Project:** House of Ravana (HoR)  
**Date:** 2026-06-15  
**Auditor:** Automated Security Review  
**Scope:** RLS, Storage Permissions, Admin Permissions, Session Security, Rate Limits, Auth Security

---

## Executive Summary

| Category | Status | Risk Level | Score |
|----------|--------|------------|-------|
| Row Level Security (RLS) | ✅ Implemented | Low | 8/10 |
| Storage Permissions | ✅ Secure | Low | 9/10 |
| Admin Permissions | ⚠️ Needs Review | Medium | 6/10 |
| Session Security | ⚠️ Partial | Medium | 7/10 |
| Rate Limiting | ⚠️ Partial | Medium | 5/10 |
| Authentication Security | ⚠️ Needs Review | Medium | 6/10 |

**Overall Security Score: 6.8/10 (MODERATE RISK)**

---

## 1. Row Level Security (RLS)

### Status: ✅ WELL IMPLEMENTED

RLS is enabled on all 28 tables with appropriate policies following the principle of least privilege.

### Tables with RLS Enabled

| Table | RLS | Policies | Assessment |
|-------|-----|----------|------------|
| `profiles` | ✅ | 3 | Secure - user ownership enforced |
| `posts` | ✅ | 5 | Secure - draft/archived states handled |
| `comments` | ✅ | 5 | Secure - moderation-aware |
| `likes` | ✅ | 3 | Secure - ownership enforced |
| `friend_requests` | ✅ | 4 | Secure - self-request prevention |
| `notifications` | ✅ | 3 | Secure - recipient-only access |
| `follows` | ✅ | 3 | Secure - ownership enforced |
| `messages` | ✅ | 3 | Secure - participant-only access |
| `conversations` | ✅ | 1 | Secure - participant-only access |
| `reports` | ✅ | 5 | Secure - role-based access |
| `user_bans` | ✅ | 2 | Secure - moderator + self-access |
| `moderation_log` | ✅ | 2 | Secure - moderator-only |
| `cassie_conversations` | ✅ | 4 | Secure - user ownership |
| `cassie_messages` | ✅ | 2 | Secure - conversation-based access |

### RLS Policy Patterns

#### 1. User Ownership (Secure)
```sql
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
```

#### 2. Role-Based Access (Secure)
```sql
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

#### 3. Membership-Based Access (Secure)
```sql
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

### ⚠️ RLS Concerns

1. **Group Members Privacy**: `group_members` policy allows anyone to view all members (`USING (true)`). Should be restricted for private groups.

2. **Event Attendees Privacy**: `event_attendees` policy allows anyone to view all attendees (`USING (true)`). Should be restricted for private events.

3. **Cassie Chats Bypass**: `cassie_chats` table INSERT is handled by service-role key, bypassing RLS. This is intentional but should be documented.

---

## 2. Storage Permissions

### Status: ✅ SECURE

Three storage buckets configured with appropriate RLS policies and user isolation.

### Storage Buckets Configuration

| Bucket | Public Read | File Size Limit | MIME Types Allowed |
|--------|-------------|-----------------|-------------------|
| `avatars` | ✅ | 5 MB | JPEG, PNG, WebP, GIF |
| `post-images` | ✅ | 10 MB | JPEG, PNG, WebP, GIF |
| `album-images` | ✅ | 10 MB | JPEG, PNG, WebP |

### Storage Security Features

✅ **User Isolation**: Files stored in UUID-named folders  
✅ **Public Read**: Images publicly readable for CDN performance  
✅ **MIME Restrictions**: Only image types allowed, preventing executable uploads  
✅ **Size Limits**: Appropriate limits prevent storage abuse  
✅ **User-Specific Write/Delete**: Users can only modify their own files

### Storage Policies

```sql
-- Example: Avatar bucket policies
CREATE POLICY "Avatars publicly accessible"
  ON storage.objects FOR SELECT USING (bucket_id = 'avatars');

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

---

## 3. Admin Permissions

### Status: ⚠️ NEEDS REVIEW

Admin and moderator permissions are implemented but have some concerns.

### Permission Hierarchy

| Role | Capabilities |
|------|--------------|
| **Admin** (`is_admin = true`) | Full access, permanent bans, delete reports |
| **Moderator** (`is_moderator = true`) | View/update reports, temporary bans, remove content |
| **User** (default) | Own content only, create reports |

### Admin Security Functions

```sql
-- Ban function with admin-only permanent bans
CREATE OR REPLACE FUNCTION public.ban_user(...)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_mod_id UUID := auth.uid();
BEGIN
  -- Check if moderator
  IF NOT public.is_moderator(v_mod_id) THEN
    RAISE EXCEPTION 'Unauthorized';
  END IF;
  
  -- Check if permanent and admin
  IF p_permanent = true AND NOT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = v_mod_id AND is_admin = true
  ) THEN
    RAISE EXCEPTION 'Only admins can issue permanent bans';
  END IF;
  -- ...
END;
$$;
```

### ⚠️ Admin Concerns

1. **No MFA for Admins**: Admin accounts lack multi-factor authentication
2. **Role Assignment via DB**: Admin/moderator roles assigned directly in database without approval workflow
3. **No Admin Audit Trail**: While `moderation_log` exists, admin role changes are not logged
4. **Privilege Escalation Risk**: A compromised moderator account could attempt privilege escalation

### ✅ Admin Strengths

1. **Role-Based RLS**: Proper role checks in all moderation policies
2. **SECURITY DEFINER Functions**: Moderator functions use proper security context
3. **Moderation Audit Log**: All moderation actions are logged
4. **Permanent Ban Restriction**: Only admins can issue permanent bans

---

## 4. Session Security

### Status: ⚠️ PARTIAL

Session management relies on Supabase Auth with some gaps.

### Session Configuration

| Setting | Value |
|---------|-------|
| JWT Expiry | 3600 seconds (1 hour) |
| Session Timeout | 1 hour (frontend check) |
| Refresh Token | Enabled (Supabase default) |
| Secure Cookies | Handled by Supabase |

### Frontend Session Handling

```typescript
// From AuthContext.tsx
const SESSION_TIMEOUT_MS = 60 * 60 * 1000; // 1 hour

const loadSession = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  
  // Check session age and clear if expired
  if (session?.user) {
    const createdAt = session.user.created_at 
      ? new Date(session.user.created_at).getTime() : 0;
    const expiresAt = session.expires_at 
      ? session.expires_at * 1000 : createdAt + SESSION_TIMEOUT_MS;
    if (Date.now() > expiresAt) {
      await supabase.auth.signOut();
      // Clear all state...
    }
  }
  // ...
};
```

### ⚠️ Session Concerns

1. **No Concurrent Session Limit**: Users can have unlimited active sessions
2. **No Session Revocation UI**: Users cannot view/revoke active sessions
3. **No IP Binding**: Sessions not bound to originating IP
4. **No Device Fingerprinting**: No device tracking for suspicious activity
5. **Cassie Anonymous Sessions**: AI chat allows NULL user_id for guest sessions

### ✅ Session Strengths

1. **JWT-Based Auth**: Secure token-based authentication
2. **Automatic Expiry Check**: Frontend validates session age
3. **Proper Sign-Out**: Clean session cleanup on logout
4. **Supabase Security**: Leverages Supabase's secure auth infrastructure

---

## 5. Rate Limiting

### Status: ⚠️ PARTIAL

Rate limiting is implemented only for the Cassie AI endpoint.

### Rate Limit Configuration

| Endpoint | Limit | Window | Implementation |
|----------|-------|--------|----------------|
| Cassie AI Chat | 10 req/min | 60 seconds | In-process (Django) |
| Supabase Auth | Default | Default | Supabase managed |
| API Endpoints | None | N/A | Not implemented |

### Cassie AI Rate Limiting

```python
# From views.py
RATE_LIMIT = int(os.environ.get("CASSIE_RATE_LIMIT", "10"))  # requests per minute
RATE_WINDOW = 60  # seconds

# In-process rate limiter
_rate_store: dict = defaultdict(list)  # user_id -> [timestamp, ...]

def _is_rate_limited(user_id: str) -> bool:
    now = time.time()
    timestamps = [t for t in _rate_store[user_id] if now - t < RATE_WINDOW]
    _rate_store[user_id] = timestamps
    if len(timestamps) >= RATE_LIMIT:
        return True
    _rate_store[user_id].append(now)
    return False
```

### ⚠️ Rate Limit Concerns

1. **In-Process Storage**: Rate limits reset on server restart
2. **No Distributed Rate Limiting**: Not suitable for multi-instance deployments
3. **No API Rate Limiting**: General API endpoints lack rate limits
4. **No Supabase Custom Limits**: Relying on Supabase defaults for auth rate limiting
5. **Easy to Bypass**: User ID-based limiting can be bypassed with different user IDs

### ✅ Rate Limit Strengths

1. **Configurable Limit**: Rate limit configurable via environment variable
2. **Proper HTTP Status**: Returns 429 status code when exceeded
3. **User-Friendly Message**: Clear error message when rate limited

---

## 6. Authentication Security

### Status: ⚠️ NEEDS REVIEW

Authentication relies on Supabase Auth with some security gaps.

### Auth Configuration

| Setting | Value |
|---------|-------|
| Signup Enabled | Yes |
| Email Confirmation | Not required |
| Password Policy | Supabase defaults |
| MFA | Not configured |
| OAuth Providers | Not configured |

### Username Validation

```sql
-- Prevents injection via username
ALTER TABLE public.profiles
  ADD CONSTRAINT username_format 
  CHECK (username ~ '^[a-zA-Z0-9_]{3,30}$');
```

### Auto-Profile Creation

```sql
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
```

### Django Security Settings

```python
# From settings.py
SECRET_KEY = environ.get('DJANGO_SECRET_KEY', 'replace-this-in-production-use-env-var')
DEBUG = environ.get('DJANGO_DEBUG', 'False').lower() == 'true'
ALLOWED_HOSTS = environ.get('DJANGO_ALLOWED_HOSTS', 'localhost,127.0.0.1,.anking.app').split(',')

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]
```

### ⚠️ Auth Concerns

1. **No Email Confirmation**: Users can sign up without verifying email address
2. **No MFA Support**: No multi-factor authentication for any accounts
3. **Weak Default Secret**: Django secret key has fallback default value
4. **CSRF Exempt API**: Cassie chat endpoint uses `@csrf_exempt`
5. **Service Role Key Exposure**: Django backend has full database access via service_role key
6. **Anonymous Chat Access**: Cassie allows `user_id = "anonymous"` bypassing auth
7. **No Brute Force Protection**: No account lockout after failed attempts

### ✅ Auth Strengths

1. **Strong Password Validators**: Django enforces password complexity
2. **Username Format Validation**: Regex prevents injection attacks
3. **Environment Variable Secrets**: Proper secret management pattern
4. **Secure Password Hashing**: Supabase uses bcrypt by default
5. **HTTPS Enforcement**: Supabase enforces TLS for all connections

---

## 7. Security Recommendations

### 🔴 Critical (Fix Immediately)

1. **Enable Email Confirmation**
   - Require email verification before account activation
   - Prevents fake accounts and improves security

2. **Remove Default Secret Key**
   - Change Django SECRET_KEY fallback to raise an error
   - Force production deployment to set proper secret

3. **Disable Anonymous Chat Access**
   - Remove `user_id = "anonymous"` support from Cassie
   - Require authentication for all chat functionality

4. **Implement Admin MFA**
   - Add multi-factor authentication for admin accounts
   - Critical for preventing account takeover

### 🟡 High Priority (Fix Within 1 Month)

1. **Add Distributed Rate Limiting**
   - Implement Redis-based rate limiting for production
   - Add rate limits to all API endpoints

2. **Fix Group/Event Privacy**
   - Restrict `group_members` visibility for private groups
   - Restrict `event_attendees` visibility for private events

3. **Add Session Management UI**
   - Allow users to view active sessions
   - Enable session revocation

4. **Implement Admin Audit Logging**
   - Log all admin role changes
   - Track privilege escalations

### 🟢 Medium Priority (Fix Within 3 Months)

1. **Add Brute Force Protection**
   - Implement account lockout after failed login attempts
   - Add CAPTCHA for suspicious activity

2. **Implement Concurrent Session Limits**
   - Limit number of active sessions per user
   - Add device fingerprinting

3. **Add IP Binding for Sessions**
   - Bind sessions to originating IP address
   - Alert on IP changes during session

4. **Switch Django to PostgreSQL**
   - Replace SQLite3 with PostgreSQL for production
   - Enables better scalability and security

### 🔵 Low Priority (Future Improvements)

1. **Add OAuth Providers**
   - Support Google, GitHub, etc. for easier signup

2. **Implement Content Security Policy**
   - Add CSP headers for XSS prevention

3. **Add Security Headers**
   - HSTS, X-Frame-Options, X-Content-Type-Options

4. **Implement Backup Automation**
   - Automated database and storage backups

---

## 8. Compliance Checklist

| Requirement | Status | Notes |
|-------------|--------|-------|
| Data encryption at rest | ✅ | Supabase provides encryption |
| Data encryption in transit | ✅ | HTTPS/TLS enforced |
| User data isolation | ✅ | RLS policies enforce isolation |
| Audit logging | ⚠️ | Only moderation actions logged |
| Rate limiting | ⚠️ | Only Cassie AI endpoint |
| Input validation | ✅ | Username regex, content checks |
| SQL injection prevention | ✅ | Parameterized queries, RLS |
| XSS prevention | ⚠️ | Frontend responsibility |
| CSRF protection | ⚠️ | Django CSRF exempt on API |
| Session management | ⚠️ | Basic implementation |
| Password policy | ✅ | Strong validators configured |
| MFA support | ❌ | Not implemented |
| Email verification | ❌ | Not required |
| Account lockout | ❌ | Not implemented |

---

## 9. Security Score Summary

```
┌─────────────────────────────┬────────┬─────────────┐
│ Category                    │ Score  │ Risk Level  │
├─────────────────────────────┼────────┼─────────────┤
│ Row Level Security (RLS)    │ 8/10   │ Low         │
│ Storage Permissions         │ 9/10   │ Low         │
│ Admin Permissions           │ 6/10   │ Medium      │
│ Session Security            │ 7/10   │ Medium      │
│ Rate Limiting               │ 5/10   │ Medium      │
│ Authentication Security     │ 6/10   │ Medium      │
├─────────────────────────────┼────────┼─────────────┤
│ OVERALL                     │ 6.8/10 │ MODERATE    │
└─────────────────────────────┴────────┴─────────────┘
```

---

## 10. Conclusion

The House of Ravana application has a **solid security foundation** with well-implemented RLS policies, secure storage permissions, and proper use of Supabase's security features. However, there are **moderate security gaps** in authentication, rate limiting, and session management that should be addressed.

### Key Takeaways:
- ✅ **Strong**: Database security (RLS), storage isolation
- ⚠️ **Needs Work**: Authentication hardening, rate limiting, admin security
- ❌ **Missing**: MFA, email verification, distributed rate limiting

### Immediate Actions Required:
1. Enable email confirmation for new signups
2. Remove default secret key fallback
3. Disable anonymous chat access
4. Implement MFA for admin accounts

---

*End of Security Audit Report*