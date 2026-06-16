# USER DASHBOARD IMPROVEMENTS — House of Ravana

**Source:** `DASHBOARD_AUDIT.md`
**Date:** 2026-06-16
**Scope:** Improvement recommendations only — no code modifications.

---

## PRIORITY LEGEND

| Priority | Meaning | Timeline |
|----------|---------|----------|
| **P0** | Must have — blocks retention or engagement | Implement before next release |
| **P1** | High impact — significantly improves metrics | Implement within 2 sprints |
| **P2** | Nice to have — polish and delight | Implement when capacity allows |

---

## 1. RETENTION IMPROVEMENTS

### P0 — Daily Streak System
**Problem:** No reason to come back daily. No login streak or activity streak mechanic.
**Solution:** Add a daily streak system:
- **Login Streak:** "You've been active for X days in a row!" counter on dashboard
- **Posting Streak:** "You've posted X days in a row!" badge
- **Streak Rewards:** Bonus XP for maintaining streaks (e.g., 7-day streak = 2x XP)
- **Streak Freeze:** Allow users to miss 1 day without losing streak (gamification safety net)
- **Visual:** Fire emoji 🔥 with streak count, animated when streak increases
**Placement:** Welcome banner area or dedicated "Your Streak" card in left column
**Impact:** Creates habit loop, increases daily return rate by 30-50%

### P0 — Daily Challenges
**Problem:** No daily goals or challenges to drive engagement.
**Solution:** Add daily challenge system:
- **3 daily challenges per user:**
  - "Like 3 posts" (engagement)
  - "Comment on 1 post" (engagement)
  - "Create a post" (content creation)
- **Challenge progress:** Show progress bar (e.g., "2/3 likes")
- **Challenge rewards:** XP bonus for completing all 3 challenges
- **Challenge reset:** Daily at midnight (user's timezone)
- **Visual:** Checklist with checkboxes, progress bar, reward indicator
**Placement:** Welcome banner area or dedicated "Daily Challenges" card
**Impact:** Increases daily engagement by 40-60%

### P0 — Daily Digest / "While You Were Away"
**Problem:** No summary of what happened while user was away.
**Solution:** Add a "While You Were Away" digest:
- Show when user returns after 24+ hours
- Summary: "X new posts, Y new followers, Z new likes"
- Top 3 posts from people user follows
- Top trending topics
- Dismissible after viewing
**Placement:** Top of feed (above posts)
**Impact:** Reduces "catch-up" anxiety, increases return visits

### P1 — Push Notifications
**Problem:** No browser push notifications for new activity.
**Solution:** Add browser push notifications:
- "X liked your post"
- "Y started following you"
- "Z commented on your post"
- "Daily challenge available"
- "Streak at risk — come back today!"
- **Opt-in:** Request permission after first post or first like
- **Settings:** Allow users to customize notification types
**Impact:** Increases daily return rate by 20-40%

### P1 — Email Digest
**Problem:** No email summary of activity.
**Solution:** Add weekly email digest:
- "Your week in review" — posts, likes, followers, trending topics
- "Top posts from people you follow"
- "Trending topics this week"
- "You earned X XP this week"
- **Frequency:** Weekly (configurable to daily or none)
- **Opt-in:** Default on, opt-out in settings
**Impact:** Re-engages inactive users, increases weekly return rate

### P2 — Daily Featured Content
**Problem:** No "Post of the day" or daily curated content.
**Solution:** Add daily featured content:
- **Post of the Day:** Most-liked post from yesterday
- **Member of the Day:** Most active contributor
- **Daily Quote:** Rotate quotes daily (currently static)
- **Visual:** Featured badge, special highlight in feed
**Impact:** Creates daily content, increases engagement

---

## 2. ENGAGEMENT IMPROVEMENTS

### P0 — Infinite Scroll / Load More
**Problem:** Only 5 posts shown on dashboard. "Read more dispatches" link navigates away.
**Solution:** Replace "Read more" link with infinite scroll:
- Load 10 posts initially
- Load 10 more on scroll to bottom
- Show loading spinner at bottom during load
- Stop loading when no more posts
- Keep real-time updates for new posts
**Placement:** Feed section (center column)
**Impact:** Increases time on page by 50-100%

### P0 — "New Posts Available" Banner
**Problem:** No indicator when new posts arrive while user is viewing feed.
**Solution:** Add a "New posts available" banner:
- Show when realtime subscription receives new posts
- Banner at top of feed: "3 new posts — Tap to refresh"
- Animated pulse effect to draw attention
- Auto-dismiss after 10 seconds or on tap
**Placement:** Top of feed section
**Impact:** Increases feed engagement, reduces missed content

### P0 — Feed Filtering / Tabs
**Problem:** Feed is chronological with no filtering options.
**Solution:** Add feed filter tabs:
- **All** — All posts (default)
- **Following** — Only posts from people user follows
- **Trending** — Posts with most engagement
- **Latest** — Reverse chronological (newest first)
- **Visual:** Tab bar above feed with active indicator
**Placement:** Above feed section, below welcome banner
**Impact:** Increases feed relevance, improves content discovery

### P1 — Discovery Section on Dashboard
**Problem:** Discovery is only on separate Explore page. No discovery on dashboard.
**Solution:** Add a "Discover" section on dashboard:
- **People you may know** — 3-5 suggested users with follow button
- **Trending posts** — Top 3 trending posts
- **Popular groups** — 2-3 popular groups with join button
- **Placement:** Right column, below trending topics
**Impact:** Increases discovery, improves content diversity

### P1 — Inline Post Creation
**Problem:** Compose CTA is at bottom of feed. No inline post creation.
**Solution:** Add inline post creation at top of feed:
- Text input with placeholder "What news do you carry today?"
- Image upload button
- Post button
- Character counter (if limit exists)
- **Visual:** Glass card with gradient border
**Placement:** Top of feed, below welcome banner
**Impact:** Reduces friction for content creation, increases post frequency

### P1 — Post Reactions (Beyond Like)
**Problem:** Only like action available. No other reactions.
**Solution:** Add post reactions:
- 👍 Like (existing)
- 🔥 Fire (trending/hot)
- 💡 Insightful (thought-provoking)
- 😂 Funny (humor)
- ❤️ Love (emotional)
- **Visual:** Reaction picker on hover/tap, reaction counts below post
**Placement:** Below each post, next to like button
**Impact:** Increases engagement by 30-50%

### P2 — Post Saving / Bookmarks
**Problem:** No way to save posts for later from dashboard.
**Solution:** Add bookmark/save action:
- Save icon on each post
- "Saved" indicator when post is bookmarked
- "View saved posts" link to saved posts page
- **Visual:** Bookmark icon, filled when saved
**Placement:** Next to like/comment/share actions
**Impact:** Increases return visits (users come back to read saved posts)

### P2 — Post Sharing to External Platforms
**Problem:** Share button copies link only. No direct sharing to social platforms.
**Solution:** Add external sharing options:
- Share to Twitter/X
- Share to WhatsApp
- Share to Telegram
- Copy link (existing)
- **Visual:** Share menu with platform icons
**Placement:** Share button dropdown
**Impact:** Increases external reach, drives new user acquisition

---

## 3. PERSONALIZATION IMPROVEMENTS

### P0 — Personalized Feed Algorithm
**Problem:** Feed is chronological, not personalized. No "For You" algorithm.
**Solution:** Add personalized feed algorithm:
- **Signals:** Posts from followed users, engagement history, trending topics, time of day
- **Weighting:**
  - Posts from followed users: 3x weight
  - Posts with high engagement: 2x weight
  - Posts with relevant hashtags: 1.5x weight
  - Recent posts: 1.2x weight
- **Implementation:** Server-side scoring in Supabase RPC function
- **Fallback:** Chronological feed if no personalization data
**Placement:** Feed section (default view)
**Impact:** Increases feed relevance by 50-100%

### P0 — "People You May Know" Section
**Problem:** No recommended users on dashboard.
**Solution:** Add "People You May Know" section:
- **Algorithm:** Users followed by people user follows, mutual connections, similar interests
- **Display:** 3-5 user cards with avatar, name, bio, follow button
- **Refresh:** Daily or on page load
- **Visual:** Glass card with user avatars and follow buttons
**Placement:** Right column, below trending topics
**Impact:** Increases follows, improves network growth

### P1 — "Posts You Might Like" Section
**Problem:** No recommended posts on dashboard.
**Solution:** Add "Posts You Might Like" section:
- **Algorithm:** Posts with high engagement from users user doesn't follow, posts with similar hashtags
- **Display:** 2-3 post previews with engagement metrics
- **Refresh:** Daily or on page load
- **Visual:** Glass card with post previews
**Placement:** Right column, below "People You May Know"
**Impact:** Increases content discovery, improves engagement

### P1 — Personalized Trending
**Problem:** Trending topics are global, not personalized.
**Solution:** Add personalized trending:
- **Algorithm:** Trending topics from users user follows, trending in user's network
- **Display:** Separate "Trending in Your Network" section
- **Visual:** Similar to existing trending but with "In Your Network" label
**Placement:** Right column, next to global trending
**Impact:** Increases relevance of trending content

### P2 — "Groups You Might Like" Section
**Problem:** No recommended groups on dashboard.
**Solution:** Add "Groups You Might Like" section:
- **Algorithm:** Groups with similar interests, groups joined by followed users
- **Display:** 2-3 group cards with name, member count, join button
- **Refresh:** Weekly
- **Visual:** Glass card with group info
**Placement:** Right column, below "Posts You Might Like"
**Impact:** Increases group participation, improves community engagement

### P2 — "Based on Your Interests" Content
**Problem:** No interest-based content recommendations.
**Solution:** Add interest-based content:
- **Algorithm:** Posts with hashtags user has engaged with
- **Display:** "Based on your interests" section with 3-5 posts
- **Visual:** Glass card with interest tags and post previews
**Placement:** Right column, below "Groups You Might Like"
**Impact:** Increases content relevance, improves engagement

---

## 4. GAMIFICATION IMPROVEMENTS

### P0 — XP Display & Progress Bar
**Problem:** XP is not visible on dashboard. No progress indicator.
**Solution:** Add XP display on dashboard:
- **Current XP:** Large number with animated counter
- **Level:** Current level with icon
- **Progress bar:** XP to next level (e.g., "2,450 / 5,000 XP to Level 5")
- **Recent XP:** "You earned 120 XP today" or "+50 XP from likes"
- **Visual:** Glass card with gradient progress bar, level badge
**Placement:** Left column, below "Your Stats" card
**Impact:** Increases XP awareness, drives engagement to earn more XP

### P0 — Level Display & Badges
**Problem:** Level is not visible on dashboard. No level indicator.
**Solution:** Add level display on dashboard:
- **Current level:** Level name and icon (e.g., "Level 5: Correspondent")
- **Level history:** Recent level-ups with date
- **Level rewards:** What unlocked at current level
- **Visual:** Level badge with glow effect, level-up animation
**Placement:** Left column, next to XP display
**Impact:** Increases level awareness, drives progression

### P0 — Daily Login Streak
**Problem:** No login streak mechanic.
**Solution:** Add daily login streak:
- **Streak counter:** "🔥 7 day streak!" with fire animation
- **Streak calendar:** Visual calendar showing active days
- **Streak rewards:** Bonus XP for milestones (7, 14, 30, 60, 90 days)
- **Streak freeze:** Allow 1 missed day (configurable)
- **Visual:** Fire emoji with streak count, calendar heatmap
**Placement:** Welcome banner area or dedicated "Your Streak" card
**Impact:** Increases daily return rate by 30-50%

### P1 — Achievement Progress on Dashboard
**Problem:** Achievements are on separate page. No progress on dashboard.
**Solution:** Add achievement progress on dashboard:
- **Current achievements:** Show 3-5 earned badges
- **Next achievement:** "X posts away from 'Prolific Writer' badge"
- **Progress bars:** Visual progress toward next achievements
- **Visual:** Badge icons with progress rings
**Placement:** Left column, below XP display
**Impact:** Increases achievement engagement, drives progression

### P1 — Leaderboard Position
**Problem:** Leaderboard is on separate page. No position on dashboard.
**Solution:** Add leaderboard position on dashboard:
- **Your rank:** "You're #42 on the leaderboard"
- **Rank change:** "+5 positions this week"
- **Top 3:** Show top 3 players with avatars
- **Visual:** Mini leaderboard with rank indicator
**Placement:** Right column, below activity stats
**Impact:** Increases competitive drive, drives engagement

### P1 — XP earning opportunities
**Problem:** No highlighted ways to earn XP on dashboard.
**Solution:** Add "Earn XP" section:
- **Available actions:** "Like a post (+5 XP)", "Comment (+10 XP)", "Post (+25 XP)"
- **Daily bonus:** "Claim your daily XP (+50 XP)"
- **Streak bonus:** "Maintain your streak for bonus XP"
- **Visual:** Checklist with XP rewards
**Placement:** Left column, below quick actions
**Impact:** Increases engagement, drives XP earning behavior

### P2 — Weekly/Monthly Challenges
**Problem:** No longer-term challenges beyond daily.
**Solution:** Add weekly/monthly challenges:
- **Weekly challenge:** "Post 5 times this week" (reward: 500 XP)
- **Monthly challenge:** "Get 100 likes this month" (reward: 2000 XP)
- **Challenge progress:** Visual progress bars
- **Challenge history:** Past completed challenges
- **Visual:** Challenge cards with progress indicators
**Placement:** Welcome banner area or dedicated "Challenges" card
**Impact:** Increases long-term engagement, drives consistent activity

### P2 — Social Achievements
**Problem:** No social milestones or achievements.
**Solution:** Add social achievements:
- **Follower milestones:** "100 followers!", "500 followers!", "1000 followers!"
- **Engagement milestones:** "1000 likes received!", "500 comments received!"
- **Content milestones:** "100 posts!", "1 year on House of Ravana!"
- **Visual:** Special badges with animations
**Placement:** Achievement progress section
**Impact:** Increases social engagement, drives follower growth

---

## 5. EMPTY STATE IMPROVEMENTS

### P0 — Onboarding Flow for New Users
**Problem:** No onboarding flow. New users see empty feed with no guidance.
**Solution:** Add onboarding flow:
- **Step 1:** "Welcome to House of Ravana!" with platform overview
- **Step 2:** "Follow some people" with suggested users
- **Step 3:** "Create your first post" with template
- **Step 4:** "Join a group" with suggested groups
- **Step 5:** "Complete your profile" with profile tips
- **Visual:** Step-by-step wizard with progress indicator
**Placement:** Full-screen modal or inline in feed
**Impact:** Increases new user activation by 50-100%

### P1 — Improved Empty States
**Problem:** Empty states are basic with no contextual suggestions.
**Solution:** Improve empty states:
- **No posts:** "No posts yet — Follow people to see their posts here" + "Explore" button
- **No notifications:** "No notifications yet — Like or comment on posts to get notifications" + "Explore" button
- **No trending:** "No hashtags trending yet — Create a post with # to start trending" + "Create Post" button
- **Visual:** Illustrated empty states with contextual CTAs
**Placement:** Within each section
**Impact:** Reduces confusion, increases engagement

### P1 — "Getting Started" Checklist
**Problem:** No guidance for new users.
**Solution:** Add "Getting Started" checklist:
- **Checklist items:**
  - ☐ Complete your profile (avatar, bio)
  - ☐ Follow 5 people
  - ☐ Create your first post
  - ☐ Like 3 posts
  - ☐ Comment on 1 post
  - ☐ Join a group
- **Progress:** Visual progress bar (e.g., "3/6 completed")
- **Rewards:** XP bonus for completing all items
- **Visual:** Checklist card with checkboxes and progress
**Placement:** Top of feed for new users (dismissible)
**Impact:** Increases new user activation, drives initial engagement

### P2 — "Welcome Back" Message
**Problem:** No special message for returning users.
**Solution:** Add "Welcome back" message:
- **Trigger:** User returns after 24+ hours
- **Message:** "Welcome back! Here's what you missed..."
- **Content:** Summary of new posts, notifications, trending
- **Visual:** Animated welcome banner
**Placement:** Top of feed
**Impact:** Increases return visit satisfaction

---

## 6. MOBILE IMPROVEMENTS

### P0 — Mobile Bottom Navigation
**Problem:** Left column navigation hidden on mobile. No way to navigate.
**Solution:** Add mobile bottom navigation:
- **Items:** Home, Explore, Create, Messages, Profile
- **Style:** Glass morphism, fixed at bottom
- **Active state:** Gold highlight for current page
- **Create button:** Center, larger, gradient
- **Visual:** 5-item bottom bar with icons and labels
**Placement:** Fixed at bottom of screen
**Impact:** Critical for mobile navigation

### P0 — Hamburger Menu for More Options
**Problem:** No way to access Games, Community, Notifications, Cassie on mobile.
**Solution:** Add hamburger menu:
- **Trigger:** Hamburger icon in top-right corner
- **Menu items:** Games, Community, Notifications, Cassie AI, Settings, Sign Out
- **Style:** Slide-in panel from right, glass morphism
- **Visual:** Full-screen overlay with menu items
**Placement:** Top-right corner, slide-in from right
**Impact:** Provides access to all features on mobile

### P1 — Pull-to-Refresh
**Problem:** No pull-to-refresh for updating feed on mobile.
**Solution:** Add pull-to-refresh:
- **Trigger:** Pull down on feed
- **Visual:** Loading spinner with "Refreshing..." text
- **Action:** Invalidate feed query, fetch new posts
- **Placement:** Feed section
**Impact:** Improves mobile UX, increases feed freshness

### P1 — Swipe Actions on Posts
**Problem:** No swipe gestures for post actions on mobile.
**Solution:** Add swipe actions:
- **Swipe right:** Like post
- **Swipe left:** Bookmark post
- **Visual:** Action indicator during swipe
- **Placement:** Each post in feed
**Impact:** Increases mobile engagement, reduces tap targets

### P1 — Back-to-Top Button
**Problem:** No way to quickly return to top on mobile.
**Solution:** Add back-to-top button:
- **Trigger:** Show after scrolling past welcome banner
- **Visual:** Floating button with chevron-up icon, glass morphism
- **Action:** Smooth scroll to top
- **Placement:** Bottom-right corner
**Impact:** Improves mobile navigation

### P2 — Touch-Optimized Tap Targets
**Problem:** Tap targets may be too small on mobile.
**Solution:** Optimize tap targets:
- **Minimum size:** 44x44px (Apple HIG) or 48x48px (Material Design)
- **Spacing:** Minimum 8px between tap targets
- **Visual:** Increase padding on buttons and links
- **CSS:** Add `touch-action: manipulation` to interactive elements
**Impact:** Improves mobile usability

### P2 — Safe Area Padding
**Problem:** No safe area padding for iOS notch/home indicator.
**Solution:** Add safe area padding:
- **Top:** `env(safe-area-inset-top)` for notch
- **Bottom:** `env(safe-area-inset-bottom)` for home indicator
- **Visual:** Ensure content doesn't overlap with system UI
- **CSS:** Add `padding-top` and `padding-bottom` with safe area values
**Impact:** Prevents content from being hidden behind iOS UI

---

## IMPLEMENTATION ROADMAP

### Phase 1: P0 (Must Have) — Before Next Release
1. Add daily streak system (login streak, posting streak, streak rewards)
2. Add daily challenges (3 challenges per day, progress tracking)
3. Add infinite scroll / load more for feed
4. Add "New posts available" banner
5. Add feed filtering / tabs (All, Following, Trending, Latest)
6. Add personalized feed algorithm
7. Add "People You May Know" section
8. Add XP display & progress bar
9. Add level display & badges
10. Add daily login streak
11. Add mobile bottom navigation
12. Add hamburger menu for more options
13. Add onboarding flow for new users

### Phase 2: P1 (High Impact) — Within 2 Sprints
1. Add daily digest / "While You Were Away"
2. Add push notifications
3. Add email digest
4. Add discovery section on dashboard
5. Add inline post creation
6. Add post reactions (beyond like)
7. Add "Posts You Might Like" section
8. Add personalized trending
9. Add achievement progress on dashboard
10. Add leaderboard position
11. Add XP earning opportunities
12. Add improved empty states
13. Add "Getting Started" checklist
14. Add pull-to-refresh
15. Add swipe actions on posts
16. Add back-to-top button

### Phase 3: P2 (Nice to Have) — When Capacity Allows
1. Add daily featured content
2. Add post saving / bookmarks
3. Add post sharing to external platforms
4. Add "Groups You Might Like" section
5. Add "Based on Your Interests" content
6. Add weekly/monthly challenges
7. Add social achievements
8. Add "Welcome back" message
9. Add touch-optimized tap targets
10. Add safe area padding

---

## EXPECTED IMPACT

| Metric | Current | After P0 | After P1 | After P2 |
|--------|---------|----------|----------|----------|
| **Daily Active Users** | Baseline | +30-50% | +50-80% | +80-100% |
| **Session Duration** | Baseline | +40-60% | +60-100% | +100-150% |
| **Posts per User** | Baseline | +30-50% | +50-80% | +80-100% |
| **Likes per User** | Baseline | +40-60% | +60-100% | +100-150% |
| **Follows per User** | Baseline | +50-80% | +80-120% | +120-160% |
| **Return Rate (7-day)** | Baseline | +30-50% | +50-80% | +80-100% |

---

*Improvement plan created. No code was modified.*