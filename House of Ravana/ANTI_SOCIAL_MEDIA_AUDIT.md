# ANTI_SOCIAL_MEDIA_AUDIT.md — House of Ravana

> *"If someone describes us as 'like Instagram but X' or 'Discord with a twist,' we have failed."*
> — PRODUCT_FOUNDATION.md
>
> This is a hard, honest audit of every feature that makes House of Ravana feel like existing social media platforms. No excuses. No "but it's themed differently." We measure against the vision: **Make people happier when they leave than when they arrived.**

**Author:** Product Audit
**Date:** June 2026

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [The Feed (Home.tsx)](#2-the-feed-hometsx)
3. [Explore / Discover (Explore.tsx)](#3-explore--discover-exploretsx)
4. [Likes / Ignitions](#4-likes--ignitions)
5. [Comments](#5-comments)
6. [Followers / Following](#6-followers--following)
7. [Notifications (Notifications.tsx)](#7-notifications-notificationstsx)
8. [Profiles (Profile.tsx / UserProfile.tsx)](#8-profiles-profiletsx--userprofiletsx)
9. [Discovery / Search](#9-discovery--search)
10. [Trending (Trending Topics / Trending Posts)](#10-trending-trending-topics--trending-posts)
11. [Reputation Scoring (Dashboard.tsx)](#11-reputation-scoring-dashboardtsx)
12. [Bookmarks](#12-bookmarks)
13. [The "Following" Pattern](#13-the-following-pattern)
14. [Master Table: Every Social Media Echo](#14-master-table-every-social-media-echo)
15. [The North Star Reframe: What Each Feature Must Become](#15-the-north-star-reframe-what-each-feature-must-become)

---

## 1. Executive Summary

### The Hard Truth

After auditing the entire frontend codebase, **House of Ravana is currently a social media platform with a gothic theme.** The visual design is unique, but the underlying mechanics — infinite scroll feeds, follower counts, like buttons, trending sections, explore pages, following/followers lists, notification types (like, comment, follow), bookmarking, and reputation calculated from followers * 7 + posts * 18 — are **identical to Instagram, Twitter/X, Reddit, and Threads.**

The theming is cosmetic. The architecture is a clone.

### What Must Change

| Pattern | Current State | Target |
|---|---|---|
| Primary interface | Infinite scroll feed (Home.tsx) | Command Center (Dashboard.tsx) |
| Social graph | Followers (asymmetric, broadcast) | Guilds (symmetric, bounded) |
| Content discovery | Algorithmic/trending (Explore.tsx) | Guild-based serendipity |
| Value metric | Likes/comments/followers | Reputation/legacy/presence |
| Engagement loop | Scroll → Like → Scroll → Repeat | Quest → Check-in → Create → Exit |
| AI role | None in social features | Cassie as concierge everywhere |

### Urgency

**This is not a "nice to have" refactor.** The entire product thesis — "make people happier when they leave" — is contradicted by features that are literally designed (on every other platform) to make people stay longer, scroll more, and feel worse. Every day these patterns remain, we are training users to treat House of Ravana like Instagram, which means they will leave feeling like they do after Instagram: worse.

---

## 2. The Feed (Home.tsx)

### Current Implementation

The Home page is an **infinite-scroll content feed** with:
- Filter bar: "All" / "Trending" / "Latest" / "Following"
- Infinite scroll with IntersectionObserver (rootMargin: "400px")
- CreatePost textarea at the top
- Post cards with: avatar, username, display name, timestamp, content, image
- Action bar: Heart (like), MessageCircle (comment), Flag (report), Bookmark
- "New posts" banner with refresh button
- "End of feed" message: "You've reached the edge of the cosmos"

### Clone Analysis

| Element | Cloned From | Why It's a Problem |
|---|---|---|
| Infinite scroll feed | **Every platform** | The core addiction mechanism of social media. No natural stopping point. |
| Filter tabs (All/Trending/Latest/Following) | **Twitter/X**, **Threads** | Exactly Twitter's "For You" / "Trending" / "Latest" / "Following" tabs. |
| CreatePost textarea at top of feed | **Twitter/X**, **Facebook** | The "what's on your mind?" prompt that centers broadcasting over connection |
| Post cards with avatar + name + timestamp + actions | **Instagram, Twitter/X, Threads** | The standard social media post unit. Form identical to Instagram. |
| Like (Heart) + Comment (MessageCircle) + Bookmark | **Instagram, Twitter/X** | The exact three-button action bar pattern. |
| "New posts — tap to view" banner | **Twitter/X**, **Instagram** | The "X new posts" refresh pattern that trains compulsive refresh. |
| Endless scroll with "loading more..." | **Instagram, Reddit** | No natural session boundary. |
| Sorted by likes_count for "trending" | **Reddit, Twitter/X** | Upvote/karma mechanism repurposed. |

### Verdict: REDESIGN — This is the most critical problem

The feed is **the anti-pattern that defines social media addiction**. It must be replaced, not reskinned.

**What it should become:** The feed should not exist as a primary interface. The **Command Center** (Dashboard.tsx) should be the landing page. Dispatches should be surfaced through:
- Guild-specific feeds (you see only your guild's dispatches, chronologically, finite)
- Cassie's briefing (she tells you what matters)
- Daily quests that guide you to specific dispatches

**Infinite scroll must be removed entirely.** Dispatches should be paginated with a "next page" button (not infinite), or better, limited to 10-15 per session with a clear "you've seen everything new" state.

### Redesign Proposal

| Current | Replace With |
|---|---|
| Home.tsx as landing page | Dashboard.tsx as landing page |
| Infinite scroll | Finite pagination (10 max, then "Come back tomorrow") |
| Filter tabs (All/Trending/Latest/Following) | Guild selector (you choose which guild to read) |
| CreatePost at top of feed | Dispatch button in Command Center |
| "New posts" banner | Cassie tells you: "3 new dispatches in Creator's Atelier" |
| Posts sorted by likes/date | Dispatches in reverse chronological (guild-scoped) |
| Like/comment/bookmark bar | Ignite (warm glow giving) + Response (not comment) |

---

## 3. Explore / Discover (Explore.tsx)

### Current Implementation

The Explore page is a **content discovery engine** with:
- Search bar for posts and users
- Categories: "All" / "Tech" / "Art" / "Music" / "Gaming" / "News" / "Lifestyle"
- Trending hashtags with rank, post count, and trend percentage (+124%, +87%, etc.)
- Popular Users sorted by followers_count (descending)
- Post feed sorted by trending/latest/top
- Sort options: "🔥 Trending" / "⏰ Latest" / "⭐ Top"
- Community stats: Members, Posts, Likes, Comments counts
- Discovery tips: "Follow hashtags", "Connect with active members", "Like and comment to boost engagement"

### Clone Analysis

| Element | Cloned From | Why It's a Problem |
|---|---|---|
| Search bar for content + users | **Twitter/X, Instagram** | Search is fine, but framed as "discover content" — not "find your guild" |
| Categories (Tech/Art/Music/Gaming) | **Reddit (subreddits), Pinterest** | Topic-based categorization is Reddit's model. Guilds should be community-based, not topic-based. |
| Trending hashtags with rank + trend % | **Twitter/X (Trending sidebar)** | Exact clone: rank number, hashtag name, post count, percentage change. This is the core of Twitter's outrage amplification engine. |
| Popular Users sorted by followers | **Instagram (Explore page)** | Promoting users by follower count creates influencer hierarchy. |
| Posts sorted by trending/latest/top | **Reddit (hot/new/top), Twitter/X** | The holy trinity of social media sorting. |
| Community stats (10K+ members, 50K+ posts) | **Reddit (subreddit stats)** | Flex metrics that create size-based FOMO |
| Discovery tips: "Like and comment to boost engagement" | **Every creator guide ever** | This literally tells users to play the engagement game. |
| "Follow" button on user cards | **Instagram, Twitter/X** | The asymmetric follow is the foundation of influencer culture. |

### Verdict: REDESIGN — This page is the second most critical problem

The Explore page is **literally a Twitter/X trending page + Instagram Explore + Reddit subreddit discovery** wrapped in a gothic theme. It must be eliminated or fundamentally reimagined.

**What it should become:** Guild discovery based on *emotional affinity*, not content categories. The user should be asked "What kind of energy are you looking for?" not "What topic interests you?" There should be no trending hashtags, no popular users sorted by followers, no engagement tips.

### Redesign Proposal

| Current | Replace With |
|---|---|
| Search bar (content + users) | Guild browser (search guilds by name, vibe, values) |
| Categories (Tech/Art/Music...) | Mood-based selection ("Create", "Think", "Play", "Connect", "Rest") |
| Trending hashtags with rank/% | REMOVE entirely |
| Popular Users by followers | REMOVE entirely |
| Posts sorted trending/latest/top | Guild-scoped chronological only |
| Community stats (10K members) | Guild size bands ("Intimate" <50, "Lively" 50-200, "Grand" 200+) |
| "Follow" button | "Request to join guild" button |
| Discovery tips (like/comment) | "Read something that moves you" |

---

## 4. Likes / Ignitions

### Current Implementation

Currently called "likes" in some places and "ignitions" in others:
- Code refers to `likes_count` in database schema
- UI uses Heart icon with count, fill animation
- `useLike` hook toggles like/unlike
- `post.likes_count` displayed on every post card
- Explore.tsx uses likes_count as trending sort: `order("likes_count", { ascending: false })`
- Notifications include "liked your post"

### Clone Analysis

| Element | Cloned From | Why It's a Problem |
|---|---|---|
| Heart icon + count | **Instagram, Twitter/X** | The standard like button. Creates social comparison. |
| Toggle like/unlike | **Every platform** | Binary judgment of content quality |
| likes_count used for sorting/trending | **Reddit (upvotes), Instagram (engagement)** | Creates popularity contest, rewards lowest-common-denominator content |
| "liked your post" notification | **Instagram, Facebook, Twitter/X** | The dopamine notification. Creates anticipation loop. |

### Verdict: REDESIGN — The concept is right (ignition), the implementation is wrong

"Ignite" is a beautiful metaphor. But currently it's just "like" with a different name. The database still calls it `likes_count`. The behavior is identical.

**What it should become:** Ignition should be a **generosity action**, not a validation action. The animatino should focus on what the *giver* feels, not what the receiver gets. Ignitions should NOT be countable publicly (no "X ignitions" displayed). Ignitions should NOT be used for content ranking. The ignition notification should be framed differently: "Someone was moved by your work."

### Redesign Proposal

| Current | Replace With |
|---|---|
| `likes_count` in DB | `ignitions_count` (rename everywhere) |
| Public count on post | Private to poster only ("3 people have ignited this") |
| Heart icon | Flame/spark icon with warm animation |
| "Liked your post" notification | "Was moved by your dispatch" |
| Used for trending sort | NEVER used for sorting |
| Toggle (like/unlike) | One-way ignition (can't "un-ignite" — it's a record of being moved) |

---

## 5. Comments

### Current Implementation

Comments exist as a standard threaded comment system:
- `MessageCircle` icon with count
- Comments linked to posts via `post_id`
- Comment notifications: "commented on your post"

### Clone Analysis

| Element | Cloned From | Why It's a Problem |
|---|---|---|
| Comment count on post card | **Every platform** | Creates engagement metrics pressure |
| "commented on your post" notification | **Instagram, Facebook** | Standard engagement notification |
| Threaded comments | **Reddit, YouTube** | Optimized for argument, not connection |

### Verdict: KEEP (renamed) — But reframe

Comments themselves are not the problem. Connection through conversation is the whole point. But the framing must change.

**What it should become:** "Responses" not "Comments." Responses should be framed as *continuation of a conversation*, not *feedback on content*. The poet's line-level highlighting (from EMOTIONAL_SYSTEM.md) should be the model: responses attached to specific moments, not generic threads.

### Redesign Proposal

| Current | Replace With |
|---|---|
| "Comments" | "Responses" |
| Comment count on post card | "X conversations" (focus on dialogue, not volume) |
| "commented on your post" | "Responded to your dispatch" |
| Generic thread | Line-level/contextual responses (poet model) |
| Sort by newest | Sort by most thoughtful (guild members' responses prioritized) |

---

## 6. Followers / Following

### Current Implementation

The codebase has a **full follower/following system**:
- `follows` table in Supabase (follower_id, following_id)
- `followers_count` and `following_count` on profiles
- `useFollow` hook (toggle follow/unfollow)
- FollowersPage.tsx with followers/following tabs
- Profile displays follower and following counts
- Reputation formula: `followers_count * 7 + posts_count * 18`
- Explore shows "Popular Users" sorted by followers_count
- User cards show follower count
- "started following you" notification type
- Feed has "Following" filter tab

### Clone Analysis

| Element | Cloned From | Why It's a Problem |
|---|---|---|
| Follow/unfollow toggle | **Twitter/X, Instagram, Threads** | The asymmetric follow graph is the foundation of influencer culture and social anxiety |
| Follower count displayed | **Every platform** | Creates status hierarchy, social comparison, performance anxiety |
| Following count displayed | **Every platform** | "Who follows whom" is surveillance, not connection |
| "Popular Users" sorted by followers | **Instagram** | Explicitly promotes popularity over substance |
| "started following you" notification | **Twitter/X, Instagram** | Creates anticipation/rejection anxiety |
| "Following" feed filter | **Twitter/X, Instagram** | Segregates content into "people I follow" vs "algorithmic" — both bad |

### Verdict: REMOVE — This is the third most critical problem

The follower/following system is **the structural foundation of every toxic social media platform**. It creates:
1. Influencer hierarchy (people with more followers are "more valuable")
2. Performance anxiety (you must perform to gain followers)
3. Social comparison (your follower count vs others')
4. Rejection sensitivity (someone unfollowed you)
5. Surveillance culture (who follows whom, who unfollowed)

House of Ravana should have **no follower/following system**. The primary relationship should be **guild membership**, not "following" individuals.

**What it should become:** Guild membership replaces following. You don't follow people — you join communities. Within a guild, you see all members' dispatches. You can appreciate specific members (ignite, respond), but you don't "follow" them.

The database tables (`follows`, `followers_count`, `following_count`) must be removed or deprecated. The `useFollow` hook must be deleted. The FollowersPage must be deleted.

### Redesign Proposal

| Current | Replace With |
|---|---|
| `follows` table | `guild_members` table (primary relationship) |
| `followers_count` / `following_count` | `guild_count`, `reputation_tier` |
| `useFollow` hook | `useGuildJoin` / `useGuildLeave` |
| FollowersPage.tsx | GuildMembers page |
| "started following you" notification | "[User] joined your guild" notification |
| "Following" feed filter | Guild selector (choose which guild's dispatches to see) |
| Popular Users by followers | Guild elders (selected by guild, not by count) |

---

## 7. Notifications (Notifications.tsx)

### Current Implementation

Notifications page with types:
- `like`: "liked your post"
- `comment`: "commented on your post"
- `friend_request`: "sent you a friend request"
- `follow`: "started following you"
- `mention`: "mentioned you"

Features: unread count badge, "mark all read" button, navigation to post on click, actor avatar + username.

### Clone Analysis

| Element | Cloned From | Why It's a Problem |
|---|---|---|
| "liked your post" | **Instagram, Twitter/X** | Dopamine notification, creates anticipation loop |
| "commented on your post" | **Instagram, Facebook** | Engagement FOMO |
| "started following you" | **Twitter/X, Instagram** | Social validation/rejection anxiety |
| Unread count badge | **Every platform** | Creates compulsion to clear, not to connect |
| "Mark all read" | **Every platform** | Treats notifications as task, not connection |

### Verdict: REDESIGN — Notifications must be reimagined as missives

Currently, notifications are **the same five types every social platform has**. This is the notification system of Instagram with gothic theming.

**What it should become:** Notifications should be replaced with **Missives** — contextual messages from Cassie and guild members. Not "X liked your post" but "Someone in your guild was moved by your work." Not "Y started following you" but "A new member has joined the Creator's Atelier — would you like to welcome them?"

### Redesign Proposal

| Current | Replace With |
|---|---|
| `like` notification | "was moved by your dispatch" (opt-in, framed as warmth) |
| `comment` notification | "responded to your dispatch" (framed as conversation) |
| `follow` notification | REMOVE (no follows) |
| `friend_request` | `guild_invite` ("invited you to join [Guild Name]") |
| `mention` notification | KEEP (but framed as "called for you in a conversation") |
| Unread count | Cassie's briefing ("You have 2 unread missives") |
| "Mark all read" | "Cassie, summarize what I missed" |
| Notification bell icon | Missives icon (scroll/letter visual) |

---

## 8. Profiles (Profile.tsx / UserProfile.tsx)

### Current Implementation

User profiles display:
- Avatar, display name, username, bio
- Followers count (clickable → followers page)
- Following count (clickable → following page)
- Posts count
- Reputation score (calculated from followers * 7 + posts * 18)
- Engagement percentage (followers / following * 18 + 48)
- Verified badge
- Follow/unfollow button
- User's posts feed
- Achievement badges

### Clone Analysis

| Element | Cloned From | Why It's a Problem |
|---|---|---|
| Follower count displayed prominently | **Instagram, Twitter/X** | Primary status metric in social media |
| Following count displayed | **Twitter/X, Instagram** | Enables follower/following ratio analysis (surveillance behavior) |
| Follow/unfollow button | **Every platform** | The asymmetric relationship that powers influencer culture |
| Posts count | **Instagram** | Quantity metric, not quality |
| Engagement ratio calculation | **Instagram (engagement rate)** | Literally copied from influencer analytics tools |
| Verified badge | **Twitter/X, Instagram** | Creates two-tier user hierarchy |

### Verdict: REDESIGN — Profiles should show who you ARE, not what you've ACCUMULATED

The profile is currently a **social media profile** — it displays metrics that quantify social value (followers, posts, engagement). This is exactly what Instagram profiles do.

**What it should become:** A profile should show:
- **Identity**: Name, avatar, guild affiliations, Cassie's description of you
- **Legacy**: Reputation tier, badges earned, Legacy Snapshots
- **Contribution**: What you've created, what conversations you've enriched
- **Presence**: When you were last active (not for surveillance, for "are you still here?" warmth)

No follower count. No following count. No engagement ratio. No posts count as a metric.

### Redesign Proposal

| Current | Replace With |
|---|---|
| Follower count | Guild affiliations ("Member of Creator's Atelier, Friend of The Library") |
| Following count | REMOVE entirely |
| Posts count | "X dispatches written" (archival, not metric) |
| Engagement ratio | REMOVE entirely |
| Follow/unfollow button | "Send missive" / "View guild" |
| Verified badge | Guild-vouched status ("Trusted by Creator's Atelier") |
| Reputation = followers*7 + posts*18 | Reputation = earned XP tier |
| Profile as content feed | Profile as legacy archive |

---

## 9. Discovery / Search

### Current Implementation

Search is implemented in Explore.tsx:
- Text search for posts and users (supabase query with `ilike`)
- "Search posts or users..." placeholder
- Filter button
- Basic text matching on content and username

### Clone Analysis

| Element | Cloned From | Why It's a Problem |
|---|---|---|
| Search posts + users | **Twitter/X, Instagram** | Treats people as content to be searched |
| Search by username | **Every platform** | Enables stalking/surveillance behavior |

### Verdict: REDESIGN — Search should find GUILDS, not people or posts

Searching for individual users by name enables surveillance behavior ("let me see what that person is posting"). Searching for content by keyword promotes content consumption over connection.

**What it should become:** Search should be primarily for **guild discovery**. "Find a guild that matches your energy." Guild names, descriptions, and values should be searchable. Individual user search should be limited to "find a friend to invite to a guild."

### Redesign Proposal

| Current | Replace With |
|---|---|
| Search posts + users | Search guilds (name, description, values) |
| Search by username | "Invite a friend by username" (secondary, in guild context) |
| Text match on content | REMOVE (dispatches are discovered through guilds, not search) |
| Filter button | Guild filters (size, activity level, vibe) |

---

## 10. Trending (Trending Topics / Trending Posts)

### Current Implementation

Trending exists in multiple places:
- Explore.tsx: trending hashtags with rank (#1-#5), post count (12.4K), trend percentage (+124%)
- Home.tsx: "Trending" filter tab that sorts posts by `likes_count + comments_count`
- Dashboard.tsx: `useTrendingTopics` hook
- PostCard in Explore: "Trending" badge on posts with >100 likes

### Clone Analysis

| Element | Cloned From | Why It's a Problem |
|---|---|---|
| Ranked trending hashtags | **Twitter/X (Trending sidebar)** | Exact clone: rank, name, post count, percentage change |
| Posts sorted by engagement for "trending" | **Reddit (Hot), Twitter/X (Trending)** | Amplifies the most popular content, not the most meaningful |
| "Trending" badge on high-like posts | **Twitter/X, YouTube** | Creates status signal for popular content |
| Trending topics in Dashboard | **Twitter/X** | The trending feed is Twitter's most criticized feature — it amplifies outrage and division |

### Verdict: REMOVE — Trending is antithetical to the vision

"Trending" is **the feature that most directly contradicts the mission**. The entire concept of trending is based on:
1. **Popularity = value** (the opposite of "every voice matters")
2. **Outrage amplification** (controversial content trends, not meaningful content)
3. **Crowd psychology** ("this is popular so you should care")
4. **Temporal urgency** ("this is happening NOW" — FOMO)

House of Ravana should have **zero trending features**. No trending hashtags. No trending posts. No trending topics. No "popular" section.

**What it should become:** Instead of trending, surface **guild-curated content** — dispatches that guild members have specifically recommended. This is community-vetted, not algorithmically amplified.

### Redesign Proposal

| Current | Replace With |
|---|---|
| Trending hashtags | REMOVE entirely |
| Trending posts sorted by likes | Guild picks (members nominate dispatches) |
| "Trending" badge | "Recommended by your guild" badge |
| Trending topics in Dashboard | "What your guild is talking about" (guild-scoped) |

---

## 11. Reputation Scoring (Dashboard.tsx)

### Current Implementation

The reputation score in Dashboard.tsx is calculated as:

```typescript
const reputationScore = (profile?.followers_count || 0) * 7 + (profile?.posts_count || 0) * 18;
const repPct = Math.min(100, Math.round(reputationScore / 50));
```

UserProfile.tsx has a similar formula:

```typescript
const score = (profile.followers_count || 0) * 7 + (profile.posts_count || 0) * 18;
```

And an engagement ratio:

```typescript
const engagement = Math.min(100, Math.round(((profile.followers_count || 0) / Math.max(1, profile.following_count || 1)) * 18 + 48));
```

### Clone Analysis

| Element | Cloned From | Why It's a Problem |
|---|---|---|
| Reputation = followers * 7 + posts * 18 | **Instagram (influence score)** | This is literally an influencer scoring algorithm. It rewards popularity (followers) + volume (posts), not quality or contribution. |
| Engagement = followers/following * 18 + 48 | **Instagram engagement rate** | The exact metric influencer analytics tools use. Punishes users who follow more people than follow them. |
| repPct capped at 100 | **Karma / upvote scores** | Compresses meaningful reputation into a gamified percentage |

### Verdict: REDESIGN — Reputation must be decoupled from followers and posts entirely

The current reputation formula **replicates the exact value system of Instagram**: more followers + more posts = higher status. This is the opposite of what House of Ravana stands for.

**What it should become:** Reputation should be based on:
- **Presence** (daily check-ins, guild participation)
- **Contribution** (igniting others' work, welcoming new members)
- **Legacy** (time in community, badges earned)
- **Quality** (responses received, not volume of output)
- **Guild health** (helping guild thrive)

Zero weight on followers. Zero weight on post count.

### Redesign Proposal

| Current | Replace With |
|---|---|
| `followers * 7 + posts * 18` | XP-based tier system (already designed in RETENTION_SYSTEM.md) |
| Engagement ratio (followers/following) | REMOVE entirely |
| repPct | Reputation tier name (Initiate → Trusted Vanguard → Royal Architect) |
| Score displayed as number | Tier displayed as title with visual badge |

---

## 12. Bookmarks

### Current Implementation

`useBookmark` hook toggles bookmark on/off. Bookmark icon on post cards. Bookmark filled/outline state.

### Clone Analysis

| Element | Cloned From | Why It's a Problem |
|---|---|---|
| Bookmark toggle | **Twitter/X (Bookmarks), Instagram (Save)** | Content hoarding behavior. Encourages treating dispatches as content to consume later. |
| Bookmark icon on every post | **Instagram, Twitter/X** | Standard save-for-later pattern |

### Verdict: KEEP (renamed) — But reframe as "Archive" or "Treasury"

Bookmarking itself is not harmful — saving something meaningful is a positive behavior. But the framing matters.

**What it should become:** "Treasured" not "Bookmarked." Saving a dispatch should be framed as *"this matters to me, I want to keep it"* not *"I'll consume this later."* The Treasury should be a personal collection of dispatches that moved you, not a content queue.

### Redesign Proposal

| Current | Replace With |
|---|---|
| "Bookmark" | "Treasure" |
| Bookmark queue | Personal Treasury (curated collection) |
| Toggle save/unsave | "Keep forever" / "Release" |
| Bookmark icon | Chest/chest icon |

---

## 13. The "Following" Pattern

### Current Implementation

The "Following" concept appears throughout:
- `"following"` as a FeedFilter value
- `"following"` tab in FollowersPage
- `following_count` on profiles
- "Find people to follow" in empty feed CTAs
- "Following" stat pill in Dashboard

### Clone Analysis

| Element | Cloned From | Why It's a Problem |
|---|---|---|
| "Following" feed filter | **Twitter/X, Instagram** | Creates a filtered view that still centers individual broadcasting |
| "Following" count | **Instagram, Twitter/X** | Social metric that enables comparison |
| "Find people to follow" CTA | **Every platform on onboarding** | Directs users toward broadcast relationships, not community |

### Verdict: REMOVE — Replace with guild membership

The concept of "following" individuals must be eliminated from the product. There should be no "following" filter, no "following" count, no "find people to follow."

Users relate to each other through **shared guild membership**, not through asymmetric follow relationships.

### Redesign Proposal

| Current | Replace With |
|---|---|
| "Following" feed filter | "My Guilds" feed selector |
| "Following" count on profile | Guild affiliations |
| "Find people to follow" | "Discover guilds that match your energy" |
| Following tab in FollowersPage | REMOVE entire page |

---

## 14. Master Table: Every Social Media Echo

```
┌────────────────────────────┬────────────┬──────────────────┬──────────────┬────────────────────────┐
│ FEATURE                    │ CLONE OF   │ WHAT IT DOES     │ SEVERITY     │ RECOMMENDATION         │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ Home.tsx infinite feed     │ Instagram  │ Endless scroll   │ 🔴 CRITICAL  │ REDESIGN → Dashboard   │
│                            │ Twitter/X  │ with no exit     │              │ as landing page        │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ Feed filter tabs           │ Twitter/X  │ All/Trending/    │ 🔴 CRITICAL  │ REDESIGN → Guild       │
│ (All/Trending/Latest/Foll) │ Threads    │ Latest/Following │              │ selector                │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ Explore.tsx trending       │ Twitter/X  │ Ranked hashtags  │ 🔴 CRITICAL  │ REMOVE entirely        │
│ hashtags with rank %       │            │ with trend %     │              │                         │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ Followers/Following system │ Instagram  │ Asymmetric       │ 🔴 CRITICAL  │ REMOVE → Guild         │
│ (follows table, counts,    │ Twitter/X  │ follow graph     │              │ membership replaces    │
│ FollowersPage.tsx)         │            │                  │              │                         │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ Reputation = followers*7   │ Instagram  │ Quantifies       │ 🔴 CRITICAL  │ REDESIGN → XP-based    │
│ + posts*18                 │            │ social value     │              │ tier system             │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ Popular Users by           │ Instagram  │ Promotes most    │ 🔴 CRITICAL  │ REMOVE entirely        │
│ followers_count            │            │ popular users    │              │                         │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ Post sorted by likes_count │ Reddit     │ Engagement-based │ 🟠 HIGH      │ REMOVE → Guild-        │
│ for "trending"             │ Twitter/X  │ ranking          │              │ curated only           │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ Engagement ratio           │ Instagram  │ Follower/follow- │ 🟠 HIGH      │ REMOVE entirely        │
│ (followers/following*18+48)│ Analytics  │ ing ratio        │              │                         │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ Like/Heart button + count  │ Instagram  │ Public validation│ 🟠 HIGH      │ REDESIGN → Private     │
│                            │ Twitter/X  │ metric           │              │ ignition (no count)    │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ "liked your post" notif    │ Instagram  │ Dopamine notif   │ 🟠 HIGH      │ REDESIGN → "was moved  │
│                            │ Facebook   │                  │              │ by your dispatch"      │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ "started following you"    │ Twitter/X  │ Social validation│ 🟠 HIGH      │ REMOVE (no follows)    │
│ notification               │ Instagram  │ notification     │              │                         │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ Profile: follower count,   │ Instagram  │ Social metrics   │ 🟠 HIGH      │ REDESIGN → Legacy      │
│ following count, posts cnt │ Twitter/X  │ on profile       │              │ & identity display     │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ CreatePost textarea at     │ Twitter/X  │ Centers broad-   │ 🟡 MEDIUM    │ REDESIGN → Dispatch    │
│ top of feed                │ Facebook   │ casting          │              │ from Command Center    │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ Categories (Tech/Art/      │ Reddit     │ Topic-based      │ 🟡 MEDIUM    │ REDESIGN → Mood-based  │
│ Music/Gaming/News)         │            │ categorization   │              │ guild discovery        │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ Verified badge             │ Twitter/X  │ Two-tier user    │ 🟡 MEDIUM    │ REDESIGN → Guild-      │
│                            │ Instagram  │ hierarchy        │              │ vouched status         │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ New posts banner           │ Twitter/X  │ Refresh-compel   │ 🟡 MEDIUM    │ REDESIGN → Cassie      │
│ ("X new posts — tap")      │ Instagram  │ ling pattern     │              │ briefing instead       │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ Bookmark toggle            │ Twitter/X  │ Save-for-later   │ 🟢 LOW       │ KEEP → rename to       │
│                            │ Instagram  │ content queue    │              │ "Treasure"             │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ Comments + count           │ Reddit     │ Engagement       │ 🟢 LOW       │ KEEP → rename to       │
│                            │ YouTube    │ metric           │              │ "Responses"            │
├────────────────────────────┼────────────┼──────────────────┼──────────────┼────────────────────────┤
│ Community stats            │ Reddit     │ Size flex        │ 🟢 LOW       │ KEEP → reframe as      │
│ (10K members, 50K posts)   │            │                  │              │ guild-level only       │
└────────────────────────────┴────────────┴──────────────────┴──────────────┴────────────────────────┘
```

### Severity Summary

| Severity | Count | Action |
|---|---|---|
| 🔴 CRITICAL | 6 | Must change before launch — these define the product category |
| 🟠 HIGH | 6 | Must change within first month post-launch |
| 🟡 MEDIUM | 4 | Should change, lower priority |
| 🟢 LOW | 2 | Nice to have, not blocking |

---

## 15. The North Star Reframe: What Each Feature Must Become

### From Social Media Mechanics to Belonging Mechanics

```
┌────────────────────────────┬─────────────────────────────────┬────────────────────────────────────┐
│ SOCIAL MEDIA FEATURE       │ CURRENT (Clone)                 │ TARGET (Belonging-First)           │
├────────────────────────────┼─────────────────────────────────┼────────────────────────────────────┤
│ Landing page               │ Infinite scroll feed (Home.tsx) │ Command Center (Dashboard.tsx)     │
│ Primary relationship       │ Follow (asymmetric, broadcast)  │ Guild membership (symmetric, bounded)│
│ Content discovery          │ Explore/Trending/Algorithm      │ Guild-scoped chronological         │
│ Value metric               │ Likes, followers, comments      │ Reputation tier, ignitions, legacy │
│ User profile               │ Follower count, posts count     │ Guild affiliations, badges, legacy │
│ Notification               │ "liked your post"               │ "was moved by your dispatch"       │
│ Content ranking            │ By engagement (likes + comments)│ By guild curation (member picks)   │
│ Search                     │ For posts and users             │ For guilds and their values        │
│ Status signal              │ Verified badge                  │ Guild-vouched "trusted member"     │
│ Content creation           │ "Post something" (broadcast)    │ "Add to the guild" (contribute)    │
│ Session end                │ Never (infinite scroll)         │ After 5-7 minutes (intentional)    │
│ AI role                    │ None (or content recommendation)│ Cassie as concierge (serves user)  │
│ Social graph               │ Follower network                │ Guild map (communities, not people)│
│ Retention mechanism        │ Streaks, notifications, FOMO    │ Earned momentum, guild expectacy   │
│ Growth mechanism           │ Viral loops, influencer invites │ Guild discovery, shared snapshots  │
└────────────────────────────┴─────────────────────────────────┴────────────────────────────────────┘
```

### The One-Sentence Test

For every feature, ask:

> **"Does this feature exist on Instagram, Twitter/X, Reddit, or Facebook?"**

If yes, it must be:
1. **Removed** (if the concept itself is harmful — trending, followers)
2. **Redesigned** (if the concept is salvageable but execution is clone — likes→ignitions, comments→responses)
3. **Reframed** (if the concept is neutral but the language is clone — bookmarks→treasures)

If no, it's probably aligned with the vision:
- Guilds (not on mainstream social media)
- Cassie concierge (not on mainstream social media)
- Quest system (not on mainstream social media)
- Legacy system (not on mainstream social media)
- Reputation tiers (not on mainstream social media)
- Command Center dashboard (not on mainstream social media)

**The features that have no social media equivalent are the features that define House of Ravana. Double down on those. Strip away everything else.**

---

## Appendix: Immediate Action Items

### Tier 1: Must Fix Before Public Launch (6 items)

| # | Feature | Action | Effort |
|---|---|---|---|
| 1 | Home.tsx infinite feed | Replace with Dashboard as landing page | High (weeks) |
| 2 | Followers/following system | Remove entire system, migrate to guild membership | High (weeks) |
| 3 | Explore.tsx trending | Remove trending hashtags, popular users, engagement tips | Medium (days) |
| 4 | Reputation formula | Change from followers*7 + posts*18 to XP-based tiers | Medium (days) |
| 5 | Feed filter tabs | Replace All/Trending/Latest/Following with guild selector | Medium (days) |
| 6 | Like button + count | Replace with private ignition (no public count) | Low (days) |

### Tier 2: Fix Within First Month (6 items)

| # | Feature | Action | Effort |
|---|---|---|---|
| 7 | Notification types | Replace "liked your post" / "started following you" | Medium (days) |
| 8 | Engagement ratio | Remove from profile | Low (hours) |
| 9 | Profile metrics | Remove follower/following/posts counts | Medium (days) |
| 10 | "Following" everywhere | Replace with guild references | Medium (days) |
| 11 | CreatePost at feed top | Move to Command Center | Low (days) |
| 12 | Categories (Tech/Art/...) | Replace with mood-based guild discovery | Medium (days) |

### Tier 3: Fix When Possible (4 items)

| # | Feature | Action | Effort |
|---|---|---|---|
| 13 | Verified badge | Replace with guild-vouched status | Low (days) |
| 14 | New posts banner | Replace with Cassie briefing integration | Low (days) |
| 15 | Discover tips | Remove "like and comment to boost" | Low (hours) |
| 16 | Community stats | Move to guild-level only | Low (hours) |

---

*"The opposite of a social media platform is not a different social media platform with a different theme. It is a fundamentally different architecture of connection."*

House of Ravana currently has the right theme but the wrong architecture. This audit shows the gap. Closing it is the work.