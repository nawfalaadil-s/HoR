# GAMIFICATION REPORT — Dashboard.tsx

**File:** `House of Ravana/frontend/src/pages/Dashboard.tsx`
**Supporting Files:** `hooks/index.ts`, `types/index.ts`, `12_games_achievements.sql`
**Date:** 2026-06-16
**Build Status:** ✅ Passed (`vite build` — 22.71s, 0 errors)

---

## Changes Made

### 1. XP Display & Level
- **Data source:** `leaderboard_entries` table via `useLeaderboard()` hook
- **Derivation:** XP = `leaderboard.myEntry.points`, Level = `Math.floor(XP / 500) + 1`
- **Display:** `GlassCard` with medal icon, "Level N" header, XP count, gradient progress bar to next level, "X XP to Level N+1"
- **Hide condition:** Hidden when `myXp === 0` (no leaderboard entry)

### 2. Achievement Progress Widget
- **Data sources:** `useUserAchievements()` (earned) + `useAllAchievements()` (total)
- **Tables:** `user_achievements` + `achievements` (Supabase, real data)
- **Display:** `GlassCard` with trophy icon, "N / M earned" counter, percentage, gradient progress bar, top 3 achievements with icon/name/points, "View all achievements →" link
- **Hide condition:** Hidden when `totalAchievements === 0` (no achievements in DB)
- **Seeded achievements:** 10 achievements in DB (first_post, social_butterfly, explorer, storyteller, influencer, legend, night_owl, early_bird, chatterbox, photo_pro)

### 3. Leaderboard Position Widget
- **Data source:** `leaderboard_entries` table via `useLeaderboard()` hook
- **Display:** `GlassCard` with trending icon, "Your Rank" header, rank number (e.g., "#42"), top 3 players with rank/name/points (current user highlighted), "View full leaderboard →" link
- **Hide condition:** Hidden when `myRank === null` or `myXp === 0`
- **Rank calculation:** Server-side in `useLeaderboard()` — fetches all entries ordered by points descending, assigns rank by index position

### 4. Weekly Challenge Card
- **Data source:** `useDashboardActivityStats()` (real activity data)
- **Challenges (3):**
  - "Get 10 likes this week" → Engagement stat
  - "Gain 3 new followers" → New Followers stat
  - "Receive 5 comments" → Comments stat
- **Display:** `GlassCard` with target icon, "Weekly Goal" header, 3 progress bars with current/target counters, green bar when 100% complete
- **Hide condition:** Hidden when `activityStats` is empty/null

---

## New Hooks Added (hooks/index.ts)

| Hook | Purpose | Table |
|------|---------|-------|
| `useAllAchievements()` | Fetch all available achievements | `achievements` |
| `useLeaderboard(userId?)` | Fetch leaderboard entries with ranks, user's position | `leaderboard_entries` + `profiles` |

---

## Data Flow

```
Supabase Tables
├── achievements          → useAllAchievements() → total count, names, icons
├── user_achievements     → useUserAchievements() → earned count, names, points
├── leaderboard_entries   → useLeaderboard() → XP, rank, top 5
├── posts                 → useFeedPosts() → most liked post (daily featured)
├── notifications         → useNotifications() → unread count (welcome back)
└── profiles              → useAuth() → avatar, bio, posts, followers (getting started)
```

**No mock data used.** All features use real Supabase data or localStorage.

---

## Section Visibility Summary

| Section | Condition | Data Source |
|---------|-----------|-------------|
| XP & Level | `myXp > 0` | `leaderboard_entries` |
| Achievements | `totalAchievements > 0` | `achievements` table |
| Leaderboard | `myRank !== null && myXp > 0` | `leaderboard_entries` |
| Weekly Challenge | `activityStats.length > 0` | `posts`, `follows`, `bookmarks` |

---

## Gamification Architecture

```
User earns achievement
  → award_achievement() RPC called
  → user_achievements row inserted
  → leaderboard_entries.points incremented
  → Dashboard reads leaderboard_entries → shows XP, Level, Rank
  → Dashboard reads user_achievements + achievements → shows progress
```

---

## Desktop Layout

All gamification sections appear in the **left column** (desktop only, `hidden lg:block lg:col-span-3`), between Quick Actions and Cassie Widget. Order:

1. User Stats (existing)
2. Quick Actions (existing)
3. Daily Streak (retention)
4. **XP & Level** (gamification)
5. **Achievement Progress** (gamification)
6. **Leaderboard Position** (gamification)
7. Getting Started (retention, new users only)
8. **Weekly Challenge** (gamification)
9. Welcome Back (retention)
10. Cassie Widget (existing)

---

*Report generated. No code modifications beyond Dashboard.tsx and hooks/index.ts.*