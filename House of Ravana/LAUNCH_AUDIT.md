> **Target: June 30, 2026**
>
> *"Make people happier when they leave than when they arrived."*
>
> This audit compares the **current codebase** against the **launch-ready vision**. It identifies exactly what must change, what can wait, and what is already good enough.

**Auditor:** Senior Product Audit
**Date:** June 17, 2026

---

## Executive Summary

### Build Status: ✅ PASSES (0 errors, 0 warnings)

The frontend compiles cleanly. 2146 modules, 5.79s build time. PWA configured. This is not a technical problem.

### Launch Readiness: 🔴 NOT READY

**The codebase ships a social media platform with a gothic theme. The vision documents describe a belonging-first digital sanctuary. These are two different products.**

The gap is not in code quality — it's in product architecture. The code works. But it ships the wrong experience.

### The Critical Gap

| Area | In Code (What Ships) | In Vision (What Should Ship) |
|---|---|---|
| Landing page | Gaming/feature marketing | Emotional invitation ("where people know your name") |
| Home page | Infinite scroll feed with likes/followers | Digital Home with rooms, hearth, quests |
| Profile | Follower/following counts, engagement ratio | Legacy archive, guild affiliations, badges |
| Reputation | followers*7 + posts*18 (Instagram formula) | XP-based tier system (presence + contribution) |
| Discovery | Trending hashtags with rank/%, popular users | Guild browser by mood, serendipitous window |
| Notifications | "liked your post", "started following you" | Missives, Cassie briefing, guild activity |
| Cassie | Chat interface (like ChatGPT) | Cassie's Study (room, guided options) |
| Guilds | Hardcoded cards in Dashboard | No real guild system built yet |
| Navigation | 30+ routes for social media features | Simplified route map |

---

## 1. 🔴 Critical — Must Fix Before Launch

These are **launch blockers**. If any of these ship as-is, the product will be perceived as yet another social media clone.

### C-1: Landing Page (Index.tsx)

**Current state:** Markets features and gaming language.
**Must become:** Emotional invitation (per LANDING_V2.md).

| Current | Issue | Fix Needed |
|---|---|---|
| "A reputation civilization, not a social network" | Defensive comparison | "What if there was a place where people knew your name?" |
| "Create. Compete. Curate. Climb." | Gaming language | "A quiet space. Not a feed. Not a platform." |
| "10K+ Citizens · 0 Ads · 24/7 AI" | Metrics before emotion | Remove stats; replace with emotional testimonial |
| CTA: "Enter the Kingdom — Free" | Gaming + transactional | CTA: "Step inside. No pressure." |
| Nav: Vision, Reputation, Guilds, The AI, FAQ | Feature-focused | Nav: The Feeling, Belonging, Creation, Our Promise, FAQ |
| Section: "Social platforms extract from you" | Negative framing | The Feeling section (Before → After) |
| Section: Reputation tiers as marketing | Feature-selling | The Room (belonging) + The Witness (creation) |
| Visual: Electric lime, Orbitron, particle effects | Gaming aesthetic | Warm amber, serif fonts, room photography |

**Effort:** 1-2 days for copy + visual redesign
**Dependency:** None — purely frontend

---

### C-2: Home Page (Home.tsx)

**Current state:** Infinite scroll feed with likes, comments, bookmarks, trending filter.
**Must become:** Digital Home (per HOME_EXPERIENCE.md).

| Current | Issue | Fix Needed |
|---|---|---|
| Landing page after login | User lands on a feed | User lands on Dashboard/Greeting |
| Infinite scroll (IntersectionObserver) | No natural exit | Finite pagination (10 max, then "come back") |
| Filter tabs: All/Trending/Latest/Following | Twitter/X clone | Guild selector or remove entirely |
| CreatePost textarea at top | Centers broadcasting | Move to Garden/Writing Desk |
| Post card: Heart + count, Comment + count, Bookmark | Social media engagement bar | Ignite (private count), Response (no count) |
| "New posts" refresh banner | Trains compulsive refresh | Remove; Cassie briefing instead |
| "Following" filter | Asymmetric follow graph | Remove (no follows) |
| Sorted by likes_count for trending | Upvote/karma mechanism | Chronological only, guild-scoped |

**Effort:** 1-2 weeks to build the Digital Home
**Dependency:** Requires Guild system to be functional (C-3)

---

### C-3: Guild System (Not Built)

**Current state:** Hardcoded guild cards in Dashboard.tsx. No actual guild infrastructure in frontend.

```
// Dashboard.tsx lines 529-546 — HARDCODED
{ name: "Innovators' Atelier", members: 24, ... },
{ name: "Bards' Circle", members: 18, ... },
{ name: "Strategists' Keep", members: 12, ... },
{ name: "Wayfarers' Lodge", members: 31, ... },
```

Backend has migration `11_groups_events.sql` for groups/events, but:
- No `useGuilds` hook in hooks/index.ts
- No guild creation flow
- No guild join/leave flow
- No guild check-in system
- No guild-specific feed
- No guild member directory

**This is the single largest missing piece.** Without guilds, there are no "rooms" for the user to enter, no bounded communities, no belonging infrastructure. The Home redesign (C-2) depends on guilds.

**Effort:** 2-3 weeks for backend + frontend
**Dependency:** Backend migration 11_groups_events.sql exists — needs frontend implementation

---

### C-4: Reputation Formula (Dashboard.tsx, UserProfile.tsx)

**Current state:** Calculates reputation as `followers_count * 7 + posts_count * 18`. Calculates engagement as `followers / following * 18 + 48`.

```typescript
// Dashboard.tsx line 217
const reputationScore = (profile?.followers_count || 0) * 7 + (profile?.posts_count || 0) * 18;

// UserProfile.tsx lines 84-88
const score = (profile.followers_count || 0) * 7 + (profile.posts_count || 0) * 18;
const engagement = Math.min(100, Math.round(((profile.followers_count || 0) / Math.max(1, profile.following_count || 1)) * 18 + 48));
```

**This is an Instagram influencer scoring algorithm.** It rewards popularity (followers) + volume (posts). It contradicts the entire vision.

**Must become:** XP-based tier system from RETENTION_SYSTEM.md.

| Current | Fix Needed |
|---|---|
| `followers * 7 + posts * 18` | XP from presence + contribution + community + legacy |
| Engagement ratio `followers/following * 18 + 48` | Remove entirely |
| Numerical score displayed | Tier name only (Trusted Vanguard, etc.) |
| Tiers based on score thresholds | Tiers based on XP thresholds |
| "Trust Score: X" label | "Reputation Tier: Trusted Vanguard" |

**Effort:** 3-5 days
**Dependency:** Needs XP tracking system (could use existing leaderboard points)

---

### C-5: Profile — Follower/Following Metrics (Profile.tsx, UserProfile.tsx)

**Current state:** Displays follower count, following count, posts count, engagement percentage. Has Follow/Unfollow button. Has clickable follower/following count links to FollowersPage.

**Must become:** Legacy Archive with guild affiliations, badges, reputation tier.

| Current | Fix Needed |
|---|---|
| Follower count (clickable → /followers/:userId) | Guild affiliations ("Member of Creator's Atelier") |
| Following count (clickable → /following/:userId) | Remove entirely |
| Posts count | "X dispatches" (archival, not metric) |
| Engagement ratio | Remove entirely |
| Follow/Unfollow button | "Send missive" / "View guild" |
| Reputation = followers*7 + posts*18 | Reputation tier (XP-based) |
| Verified badge | Guild-vouched status (future) |

**Effort:** 3-5 days
**Dependency:** C-3 (Guild system), C-4 (Reputation formula)

---

### C-6: Explore / Discovery (Explore.tsx)

**Current state:** Trending hashtags with rank + trend %, Popular Users sorted by followers, categories (Tech/Art/Music/Gaming), sort by Trending/Latest/Top.
**Must become:** Guild browser by mood/energy. No trending, no popular users, no engagement-based sorting.

| Current | Fix Needed |
|---|---|
| Trending hashtags (#1-#5 with +124% trends) | Remove entirely |
| Popular Users by followers_count | Remove entirely |
| Categories: Tech/Art/Music/Gaming/News | Mood-based: Create/Think/Play/Connect/Rest |
| Sort: Trending/Latest/Top | Remove (chronological only) |
| Search: posts + users | Search: guilds only |
| "Follow" button on user cards | "Request to join guild" |
| Discovery tips: "Like and comment to boost" | "Read something that moves you" |

**Effort:** 4-7 days
**Dependency:** C-3 (Guild system)

---

### C-7: Follower/Following System — Entire Infrastructure

**Current state:** Full follower/following system exists across:
- `08_follows.sql` migration (follows table)
- `useFollow` hook in hooks/index.ts
- `FollowersPage.tsx` with followers/following tabs
- `followers_count` / `following_count` on profiles
- "started following you" notification type
- "Following" filter in Home feed
- Follow/Unfollow buttons on profiles and user cards

**This is the structural foundation of every toxic social media platform.** It must be removed or deprecated before launch.

**Must become:** Guild membership is the primary relationship. No follower graph.

| Current | Fix Needed |
|---|---|
| `follows` table | `guild_members` table (primary relationship) |
| `useFollow` hook | `useGuildJoin` / `useGuildLeave` |
| `FollowersPage.tsx` | `GuildMembersPage` |
| "started following you" notification | "[User] joined your guild" |
| "Following" filter | Guild selector |
| Popular Users by followers | Guild elders (by election, not count) |

**Effort:** 1-2 weeks (database changes + frontend removal + migration)
**Dependency:** C-3 (Guild system) — guilds must exist before follows can be removed

---

### C-8: Notification Types (Notifications.tsx)

**Current state:** Standard social media notifications: "liked your post", "commented on your post", "sent you a friend request", "started following you", "mentioned you".

**Must become:** Missives — framed as warmth and information, not dopamine.

| Current | Fix Needed |
|---|---|
| "liked your post" | "was moved by your dispatch" (opt-in, frames as warmth) |
| "commented on your post" | "responded to your dispatch" |
| "started following you" | Remove (no follows) |
| "sent you a friend request" | "invited you to join [Guild Name]" |
| "mentioned you" | Keep (but frame as "called for you") |
| Notification bell icon | Missives icon (scroll/letter) |
| Unread count | Cassie's briefing ("You have 2 unread missives") |

**Effort:** 3-5 days
**Dependency:** C-7 (Follower removal), C-3 (Guild system)

---

### C-9: Cassie Interface (CassiePage.tsx)

**Current state:** Standard chat interface with text input, send button, message history scroll. Uses an animated GIF avatar. Says "Hey there! I'm Cassie, your House of Ravana companion." Prompts "Ask Cassie anything…"

**This is ChatGPT with a gothic theme.** Must become Cassie's Study.

| Current | Fix Needed |
|---|---|
| Text input: "Ask Cassie anything…" | Guided options + freeform (secondary) |
| Send button | Cassie responds naturally, conversation ends |
| Messages scroll up (infinite) | Finite conversation with natural close |
| Chat interface | Cassie's Study (room with desk, books, window) |
| "I'm Cassie, your House of Ravana companion" | "I'm Cassie, the Court Chronicler" |
| Animated GIF avatar | Illustrated character in a room setting |
| Can ask anything (outside world) | Guided toward House-relevant topics |
| No conversation end | Cassie closes: "That's all I have for now" |
| Typing indicator | Cassie pauses, then speaks |

**Effort:** 1-2 weeks
**Dependency:** None — can be done independently

---

### C-10: Cassie's Knowledge — Platform Awareness

**Current state:** Cassie has no knowledge of the user's guilds, recent activity, reputation, achievements, or community context. She is a generic chatbot.

**Must become:** Cassie knows the user's world within the House (per CASSIE_SYSTEM.md).

| Current | Fix Needed |
|---|---|
| No user context | Knows guilds, reputation tier, recent activity |
| Generic greetings | Personalized briefing: "3 new dispatches, 200 XP to next tier" |
| No guild awareness | "Maya shared a watercolor in the Atelier" |
| No progress awareness | "You're 150 XP from Trusted Vanguard" |
| No community pulse | "The Atelier is lively. 8 people active." |

**Effort:** 1-2 weeks (requires context-aware prompt construction)
**Dependency:** C-3 (Guild system), C-4 (Reputation system)

---

### Summary of Critical Items

| ID | Item | Effort | Dependency |
|---|---|---|---|
| C-1 | Landing page emotional redesign | 1-2 days | None |
| C-2 | Home page → Digital Home | 1-2 weeks | C-3 |
| C-3 | Guild system (not built) | 2-3 weeks | Backend migration exists |
| C-4 | Reputation formula (Instagram clone) | 3-5 days | XP tracking |
| C-5 | Profile — remove follower metrics | 3-5 days | C-3, C-4 |
| C-6 | Explore — remove trending/popular | 4-7 days | C-3 |
| C-7 | Follower/following infrastructure | 1-2 weeks | C-3 |
| C-8 | Notification types | 3-5 days | C-7, C-3 |
| C-9 | Cassie interface (chat → study) | 1-2 weeks | None |
| C-10 | Cassie knowledge (context awareness) | 1-2 weeks | C-3, C-4 |

**Critical path:** C-3 (Guilds) is the dependency for 6 other items. It is the single most important piece to build.
**Estimated total:** 5-8 weeks of development for all critical items.
**Risk:** Cannot ship all critical items by June 30 if starting from scratch.

**Recommendation:** 
- Ship C-1 (Landing page) + C-4 (Reputation formula fix) + C-9 (Cassie interface) + C-8 (Notification types) by June 30 as V1
- Mark C-3 (Guilds), C-2 (Digital Home), C-5 (Profile), C-6 (Explore), C-7 (Follows removal), C-10 (Cassie context) as V1.1 (July)
- The product WILL still feel like social media without guilds. But the landing page, reputation, Cassie, and notifications can set the right *tone*.

---

## 2. 🟠 Important — Fix if Time Permits

These are not launch blockers, but they will degrade the user experience if not addressed. Fix these between critical items and post-launch.

### I-1: Streak Display (Dashboard.tsx lines 187-188, 480-483)

**Current state:** "7-day streak" shown on Dashboard with Flame icon. Streak counter stored in localStorage.

**Vision says:** No streaks. No punishment for absence. Replace with "presence rewards" (login XP).

**Verdict:** The streak is localStorage-only (not server-side), so it won't cause data issues. But the visual presence of "Day Streak" with a flame icon communicates the exact opposite of the vision. **Fix if time permits — remove streak display, keep XP tracking.**

**Effort:** 1-2 hours

---

### I-2: Verified Badge (Home.tsx, Explore.tsx, UserProfile.tsx)

**Current state:** `is_verified` field on profiles, displayed as a gold star badge next to display names.

**Vision says:** No two-tier user hierarchy. Replace with guild-vouched status.

**Verdict:** Hardcoded in multiple components. Removing requires touching every place `is_verified` is referenced. **Fix if time permits — replace with guild-vouched status.**

**Effort:** 1-2 days

---

### I-3: "Trending" Badge on Posts (Explore.tsx line 193-197)

**Current state:** Posts with >100 likes get a "🔥 Trending" badge.

**Vision says:** No trending anywhere. No popularity signals.

**Verdict:** Remove the badge and the >100 threshold. **Fix if time permits — simply delete the conditional rendering.**

**Effort:** 30 minutes

---

### I-4: Empty State CTAs: "Find people to follow" (Home.tsx)

**Current state:** Empty feed CTAs include "Find people to follow" and "Discover users".

**Vision says:** No "follow" language. Replace with guild discovery.

**Verdict:** Easy copy changes. **Fix if time permits — change to "Discover guilds that match your energy".**

**Effort:** 15 minutes

---

### I-5: Dashboard Stats: "Decrees", "Retinue", "Oathbound" (Dashboard.tsx)

**Current state:** Stats show posts count ("Decrees"), followers count ("Retinue"), following count ("Oathbound").

**Vision says:** No follower/following metrics.

**Verdict:** These labels are cosmetic but the metrics behind them are the problem. **Fix if time permits — remove Retinue and Oathbound, keep only Decrees (renamed to "Dispatches").**

**Effort:** 1-2 hours

---

### I-6: "Friend Requests" Feature

**Current state:** `02_friend_requests.sql`, `FriendRequests.tsx`, "friend_request" notification type.

**Vision says:** Guild membership replaces friend requests. No friend graph.

**Verdict:** Friend requests are a separate social graph from follows. Both must eventually be replaced by guild membership. **Fix if time permits — hide friend request UI, redirect to guild invites.**

**Effort:** 1-2 days

---

### I-7: Music Page (MusicPage.tsx)

**Current state:** A `/music` route exists with a dedicated page. Likely unused or experimental.

**Verdict:** If the Music page doesn't serve a clear purpose aligned with the vision, it's dead weight. **Fix if time permits — either remove the route or align it with guilds (guild radio?).**

**Effort:** 1-2 hours

---

### I-8: Admin Dashboard (Admin.tsx) — Social Media Language

**Current state:** Admin dashboard uses phrases like "Prioritize creators with high replies but low follower conversion" and "Review reports before they age past the trust window."

**Verdict:** Admin tools are internal, but language still shapes culture. **Fix if time permits — update admin language to match vision.**

**Effort:** 1-2 hours

---

## 3. 🔵 Post-Launch

These are valid improvements that should not block V1. Schedule them after launch.

### P-1: Events System

**Current state:** Backend migration `11_groups_events.sql` exists. No frontend implementation.

**Vision says:** Events are shared moments within guilds.

**Verdict:** Events are a V2 feature. Guilds must exist first (C-3). **Post-launch.**

---

### P-2: Albums

**Current state:** Backend migration `10_bookmarks_albums.sql` includes albums. No frontend.

**Vision says:** Albums are not in the current feature map. Could be a guild-level feature.

**Verdict:** Not needed for V1. **Post-launch.**

---

### P-3: Music Page Functionality

**Current state:** `/music` route exists but unclear what it does.

**Verdict:** If it doesn't serve the vision, defer. **Post-launch.**

---

### P-4: Full Gamification System (Achievements, Leaderboards, XP Levels)

**Current state:** Basic achievement and leaderboard infrastructure exists. Dashboard shows Level, XP, Rank.

**Vision says:** Achievements are permanent meaning, not gamification. XP should be presence + contribution, not content volume.

**Verdict:** The current gamification system is functional but not aligned. Refactor it when the reputation system (C-4) is rebuilt. **Post-launch for full alignment — but fix the reputation formula (C-4) before launch.**

---

### P-5: Groups Feature

**Current state:** Backend migration for groups exists. No frontend.

**Verdict:** Groups are a pre-cursor to guilds. If guilds ship (C-3), groups are redundant. **Post-launch.**

---

### P-6: Hindi Language Support

**Current state:** Language context exists. Hindi translations may be partial.

**Verdict:** Important for the India market but not a launch blocker for V1. **Post-launch.**

---

### P-7: PWA / Offline Support

**Current state:** PWA is configured (service worker generated, manifest present). Offline support depends on caching strategy.

**Verdict:** Functional but not tested for offline. **Post-launch for optimization.**

---

### P-8: Mobile Responsiveness

**Current state:** Mobile bottom nav exists. Some pages are responsive, some may not be.

**Verdict:** Launch web-first. Mobile optimization is continuous. **Post-launch for polish.**

---

## 4. What's Already Good (Don't Touch)

These are aligned with the vision or functional enough to ship.

| Feature | Status | Why It's Good |
|---|---|---|
| **Build pipeline** | ✅ Clean build, 0 errors | Vite 7, TypeScript, PWA, lazy loading |
| **Authentication** | ✅ Login/signup/forgot/reset | Full Supabase auth flow |
| **Dark theme** | ✅ Near-black #09090f | Sanctuary aesthetic |
| **Cassie API integration** | ✅ SSE streaming, Claude backend | Technical foundation is solid |
| **Games (Snake, Trivia, Memory)** | ✅ Functional, guild-relative leaderboards | Joyful play, not toxic competition |
| **Presence tracking** | ✅ Online status, realtime | Technical infrastructure for guilds |
| **Realtime subscriptions** | ✅ Posts, notifications, messages | Ready for guild realtime features |
| **Language context** | ✅ English + Hindi | Infrastructure for i18n |
| **Theme selector** | ✅ 5 themes | User agency over visual experience |
| **Report/moderation** | ✅ Moderation queue, RLS | Safety infrastructure |
| **Route metadata** | ✅ SEO titles/descriptions per route | Good for discoverability |
| **PWA manifest** | ✅ Installable, splash screen | Technical readiness |

---

## 5. Launch Risk Assessment

### Timeline: June 30 (13 days from today)

| Risk Level | Scenario | Likelihood |
|---|---|---|
| 🔴 HIGH | Cannot ship all critical items by June 30 | 95% |
| 🟠 MEDIUM | Ships but feels like social media (not sanctuary) | 80% |
| 🟢 LOW | Ships with no build errors | 100% ✅ |
| 🟢 LOW | Ships with working auth, games, messaging | 90% ✅ |

### Realistic Path to June 30

Given 13 days, here is what is achievable:

**Week 1 (June 17-21): Build C-3 (Guilds) foundations**
- Create guild creation/joining/leaving frontend
- Build guild page with finite feed
- Build guild member directory
- This unlocks 6 other critical items

**Week 2 (June 22-28): Parallel workstreams**
- Team A: C-1 (Landing page) + C-8 (Notifications) + C-4 (Reputation formula)
- Team B: C-3 guild frontend completion + C-9 (Cassie interface) 
- Integration testing

**June 29-30: Polish + Launch**

**Ship with:** Different landing page, functioning guilds (basic), reputation formula fix, improved notifications, improved Cassie. **Postpone:** Full Digital Home, full profile redesign, full explore redesign, follower removal, Cassie context awareness.

### The Honest Recommendation

> **Ship V1 on June 30 with the critical fixes that are achievable.**
>
> Accept that V1 will not be the full vision. Launch with:
> 1. ✅ Emotional landing page (C-1)
> 2. ✅ Basic guild system (C-3 partial)
> 3. ✅ Fixed reputation formula (C-4)
> 4. ✅ Notification reframing (C-8)
> 5. ✅ Improved Cassie interface (C-9 partial)
>
> **Then ship V1.1 in July with:**
> - Full Digital Home (C-2)
> - Profile legacy archive (C-5)
> - Guild-based discovery (C-6)
> - Follower system removal (C-7)
> - Cassie context awareness (C-10)
>
> A product that is imperfect but launched is better than a perfect product that never ships. The landing page sets the *tone*. The guilds provide the *structure*. Everything else can iterate.

---

## 6. Quick Wins (Do First)

These are high-impact, low-effort changes that can be done in days, not weeks.

| Item | Effort | Impact | Change |
|---|---|---|---|
| Landing page hero copy | 2 hours | 🔴 HIGH | Replace "A reputation civilization" with "What if there was a place where people knew your name?" |
| Landing page CTA | 15 minutes | 🔴 HIGH | Replace "Enter the Kingdom — Free" with "Step inside. No pressure." |
| Reputation formula | 1 day | 🔴 HIGH | Remove followers*7 + posts*18, replace with XP-based display |
| Streak removal | 1 hour | 🟠 MEDIUM | Remove streak display from Dashboard |
| "Trending" badge removal | 30 minutes | 🟠 MEDIUM | Remove >100 likes badge from Explore |
| "Find people to follow" copy | 15 minutes | 🟠 MEDIUM | Change to "Discover guilds" |
| Dashboard stats removal | 1 hour | 🟠 MEDIUM | Remove Retinue/Oathbound from Dashboard |
| Notification copy | 2 hours | 🟠 MEDIUM | Change "liked your post" to "was moved by your dispatch" |
| Cassie greeting copy | 1 hour | 🟠 MEDIUM | Change "Hey there! I'm Cassie, your companion" to "I'm Cassie, the Court Chronicler" |
| Explore trending hashtags | 2 hours | 🟠 MEDIUM | Remove hardcoded trending hashtags from Explore.tsx |

### Quick Wins Total: ~2 days of work
### Impact: Changes the tone of the entire product from "gaming platform" to "warm sanctuary"

---

## 7. Verdict

| Question | Answer |
|---|---|
| **Can we launch on June 30?** | ✅ Yes, but with reduced scope |
| **Is the build stable?** | ✅ Yes — 0 errors, 5.79s build |
| **Does the code match the vision?** | ❌ No — significant gap |
| **What is the single biggest blocker?** | Guild system is not built (C-3) |
| **What is the fastest way to improve launch quality?** | Quick wins: landing page copy + reputation formula + notification copy (2 days) |
| **What should we absolutely not ship?** | The current landing page (Index.tsx) and the current reputation formula (followers*7 + posts*18) |

### Final Score: 4/10 Launch Readiness

| Dimension | Score | Why |
|---|---|---|
| Technical stability | 9/10 | Clean build, PWA, auth, realtime |
| Vision alignment | 2/10 | Codebase is social media, vision is sanctuary |
| User experience | 4/10 | Feeds + likes + followers = familiar disappointment |
| Differentiation | 3/10 | Theming is unique, mechanics are clones |
| Emotional impact | 3/10 | Gaming language, metrics, trending = low warmth |

**Minimum viable launch:** Fix C-1 (landing), C-4 (reputation), C-8 (notifications), C-9 (Cassie copy), and all Quick Wins. This gets you to 6/10.

**Full vision launch:** Add C-3 (guilds), C-2 (Digital Home), C-5 (profile), C-6 (explore), C-7 (follow removal). This gets you to 9/10.

---

*"The product that ships imperfect but honest is better than the product that never ships at all. But the product that ships the wrong experience is worse than the product that waits."*

House of Ravana needs to wait — at least a little — for the guilds to be real. But it can launch on June 30 with a different *feeling* by fixing the copy, the reputation system, and the notifications first.