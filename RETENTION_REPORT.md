# RETENTION REPORT — Dashboard.tsx

**File:** `House of Ravana/frontend/src/pages/Dashboard.tsx`
**Date:** 2026-06-16
**Build Status:** ✅ Passed (`vite build` — 22.71s, 0 errors)

---

## Changes Made

### 1. Daily Login Streak
- **Storage:** localStorage per user (`hor_streak_{user_id}`)
- **Logic:** On dashboard load, compares `lastLogin` to today/yesterday
  - Same day → keeps current streak
  - Yesterday → increments streak
  - Older → resets to 1
- **Display:** `GlassCard` with flame icon, streak count, "days in a row 🔥"
- **Hide condition:** Hidden when `loginStreak === 0` (first visit)

### 2. Welcome Back Card
- **Trigger:** User has unread notifications (`unreadCount > 0`) or unread notification rows
- **Display:** `GlassCard` with 👋 icon, notification count, "View notifications →" link
- **Hide condition:** Hidden when no unread notifications

### 3. Getting Started Checklist
- **Data source:** `profile` object (avatar_url, bio, posts_count, followers_count)
- **Items:** 4 checklist items with ✓/○ indicators
  - Add a profile photo (`profile.avatar_url`)
  - Write your bio (`profile.bio`)
  - Publish your first post (`posts_count > 0`)
  - Get your first follower (`followers_count > 0`)
- **Display:** Progress counter (e.g., "2/4 completed"), strikethrough on completed items
- **Hide condition:** Hidden when all 4 items are complete (`setupDone >= setupItems.length`)

### 4. Daily Featured Content
- **Data source:** `posts` from `useFeedPosts()` — finds the post with the highest `likes_count`
- **Display:** `GlassCard` in right column with "Top Post Today" label, post preview, author info, like/comment counts
- **Hide condition:** Hidden when no posts exist (`featuredPost === null`)
- **Interaction:** Clickable — navigates to `/home`

---

## Data Sources Used

| Feature | Data Source | Table/API |
|---------|-------------|-----------|
| Daily Streak | localStorage | Client-side only |
| Welcome Back | `useNotifications()` | `notifications` table |
| Getting Started | `profile` from `useAuth()` | `profiles` table |
| Daily Featured | `useFeedPosts()` | `posts` table |

**No fake data used.** All features use real Supabase data or client-side localStorage.

---

## Section Visibility Summary

| Section | Condition | Visible When |
|---------|-----------|-------------|
| Daily Streak | `loginStreak > 0` | Always after first visit |
| Welcome Back | `isReturning` | Unread notifications exist |
| Getting Started | `showGettingStarted` | Profile incomplete |
| Daily Featured | `featuredPost` | Posts exist in feed |

---

## Desktop Layout

All retention sections appear in the **left column** (desktop only, `hidden lg:block lg:col-span-3`), between Quick Actions and Cassie Widget. Daily Featured appears in the **right column** below Daily Quote.

---

*Report generated. No code modifications beyond Dashboard.tsx and hooks/index.ts.*