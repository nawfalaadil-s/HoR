# HOUSE OF RAVANA VISION — The Complete Design

> *"Make people happier when they leave than when they arrived."*
>
> This document unifies every subsystem — Home, Profile, Community, Discovery, Creation, Cassie, Reputation, Achievements, Events, Guilds — into one coherent vision. Every feature, every interaction, every piece of copy is designed to serve five goals: **happiness, belonging, creativity, meaningful connection, and purpose.**
>
> Not addiction. Not endless scrolling. Not engagement farming. Not social comparison.

**Author:** Product Vision
**Date:** June 2026

---

## Table of Contents

1. [The Unifying Thesis](#1-the-unifying-thesis)
2. [How to Read This Document](#2-how-to-read-this-document)
3. [Home — The Digital Sanctuary](#3-home--the-digital-sanctuary)
4. [Profile — The Legacy Archive](#4-profile--the-legacy-archive)
5. [Community — The Guild Ecosystem](#5-community--the-guild-ecosystem)
6. [Discovery — Serendipity, Not Algorithm](#6-discovery--serendipity-not-algorithm)
7. [Creation — The Garden, Not The Factory](#7-creation--the-garden-not-the-factory)
8. [Cassie — The Court Chronicler](#8-cassie--the-court-chronicler)
9. [Reputation — Earned Identity, Not Popularity Score](#9-reputation--earned-identity-not-popularity-score)
10. [Achievements — Permanent Meaning, Not Gamification](#10-achievements--permanent-meaning-not-gamification)
11. [Events — Shared Moments, Not Engagement Hooks](#11-events--shared-moments-not-engagement-hooks)
12. [Guilds — Rooms, Not Groups](#12-guilds--rooms-not-groups)
13. [The Unified Experience: A Day in the Life](#13-the-unified-experience-a-day-in-the-life)
14. [What We Do Not Build](#14-what-we-do-not-build)
15. [The North Star and How We Measure It](#15-the-north-star-and-how-we-measure-it)

---

## 1. The Unifying Thesis

### One Sentence

**House of Ravana is a digital sanctuary where people go to feel less alone, more creative, and happier — and leave knowing they will be expected when they return.**

### The Five Pillars

Every feature serves one or more of these pillars:

| Pillar | Definition | How We Know We're Succeeding |
|---|---|---|
| **Happiness** | The user's emotional state improves during their session | Self-reported "happier after" on exit; 7-day return rate |
| **Belonging** | The user feels expected by their community | Guild check-in rate; "someone noticed I was gone" feeling |
| **Creativity** | The user creates something, no matter how small | Dispatch creation rate; "I planted something" per session |
| **Meaningful Connection** | The user interacts with another person in a way that matters | Response depth (words per response, not count); ignition with follow-up |
| **Purpose** | The user feels their presence and actions matter | Quest completion rate; "I contributed to my guild" feeling |

### The Anti-Pillars (What We Reject)

| Anti-Pillar | Replaced By |
|---|---|
| Addiction (compulsive return) | Earned momentum (anticipated return) |
| Endless scrolling (no exit) | Finite sessions (intentional departure) |
| Engagement farming (optimizing for metrics) | Meaningful interaction (optimizing for feeling) |
| Social comparison (follower counts, likes) | Self-competition (personal growth, reputation tiers) |
| Algorithmic manipulation (variable rewards) | Predictable rewards (quests, check-ins, ignitions) |
| Content volume (post more, scroll more) | Content quality (create when ready, read slowly) |

---

## 2. How to Read This Document

Each of the following sections covers one subsystem of the House. Each section has:

1. **Emotional Purpose** — What feeling this subsystem exists to create
2. **Design Principles** — The rules that guide every decision in this subsystem
3. **Key Features** — What the user actually experiences
4. **What It Is Not** — The anti-patterns we reject
5. **How It Connects** — How this subsystem feeds into others

The document ends with a unified day-in-the-life narrative and the measurement framework.

---

## 3. Home — The Digital Sanctuary

### Emotional Purpose

To make the user feel **expected, oriented, and capable** within 30 seconds of arrival. The Home is not a feed — it is a living space the user inhabits.

### Design Principles

1. **The Home is a gateway, not a destination.** The user arrives, checks in, and chooses a room. They do not stay on the Home page.
2. **The first thing the user sees is a greeting, not content.** Cassie's briefing orients them. The Hearth warms them. Only then do they choose where to go.
3. **Sessions are finite.** The Home should naturally guide the user toward a 5-12 minute session, then toward departure.
4. **No infinite scroll exists anywhere on the Home.** Every section has a clear end.

### Key Features

| Feature | Purpose | Psychology |
|---|---|---|
| **The Greeting** | Time-based welcome + Cassie's 3-item briefing + optional mood check-in | Recognition (oxytocin), orientation, permission |
| **The Hearth** | Ambient glow showing guild activity level (Warm/Lively/Quiet/Glowing) | Social presence theory — knowing others are present without surveillance |
| **The Quest Board** | 3 daily quests personalized to the user's guilds and activity (each under 2 minutes) | Self-determination theory — competence without compulsion |
| **The Rooms** | Cards for Garden, Guild Hall, Library, Game Corner — each is a doorway | Spatial navigation — the user enters a room, not a page |
| **The Legacy Mantle** | Persistent footer showing reputation tier, XP, recent badges | Self-actualization — "who am I becoming?" |
| **The Writing Desk** | Floating button → clean text area; "Plant in Garden" or "Just write" (private) | Zeigarnik effect — visible empty space invites filling |
| **The Window** | 2 serendipitous dispatches from neighboring guilds; refreshable once per session | Serendipity without algorithm |
| **The Doorway** | Graceful exit: Hearth dims, Cassie dismisses ("You've done what matters"), farewell animation ("Until tomorrow") | Peak-end rule — the last moment shapes the memory |

### What It Is Not

- Not an infinite scroll feed
- Not a content-streaming homepage
- Not a notification center
- Not a gamified dashboard with streaks and ranks

### How It Connects

- **→ Guild Hall:** User enters a guild room from the Home
- **→ Garden:** User creates from the Home's Writing Desk or Garden card
- **→ Library:** User reads from the Library card
- **→ Legacy Mantle:** User sees their reputation and is motivated to contribute
- **→ Cassie:** User can enter Cassie's Study from the Home

---

## 4. Profile — The Legacy Archive

### Emotional Purpose

To show the user *who they have become* in this space — not what they have accumulated. The profile is a document of identity, not a scoreboard.

### Design Principles

1. **The profile shows identity, not metrics.** No follower count, no following count, no posts count as a headline number.
2. **The profile is a legacy archive.** It shows what the user has created, what badges they've earned, what guilds they've been part of, and what their reputation journey looks like.
3. **The profile serves the user, not others.** The primary audience of the profile is the user themselves — a reflection of their journey.

### Key Features

| Feature | Description | Emotional Effect |
|---|---|---|
| **Identity Block** | Name, avatar, guild affiliations ("Member of Creator's Atelier, Friend of The Library") | "I am part of something" |
| **Reputation Tier** | Current tier name displayed prominently ("Trusted Vanguard") — no numerical score | Identity anchor, not metric |
| **Dispatches Archive** | A chronological, finite list of everything the user has created — never deleted | "My work is permanent" |
| **Badge Display** | All badges earned, with the most recent 4 visible and "View all" for the rest | "My achievements are collected, not counted" |
| **Guild Affiliations** | List of guilds the user belongs to, with join date | "I have a history here" |
| **Legacy Snapshot** | Monthly summary: XP earned, badges earned, dispatches written, ignitions given | "I can see my growth" |
| **Cassie's Description** | A short paragraph written by Cassie about the user — generated from their activity patterns | "Someone sees me for who I am" |

### What It Is Not

- Not a follower count display
- Not a content feed
- Not an engagement rate calculator
- Not a "verified" badge hierarchy

### How It Connects

- **→ Achievements:** The badge display on the profile links to the full Achievements system
- **→ Reputation:** The reputation tier on the profile is the same tier from the Reputation system
- **→ Guilds:** Guild affiliations on the profile link to each guild's page
- **→ Legacy:** The Legacy Snapshot is generated by Cassie and archived here

---

## 5. Community — The Guild Ecosystem

### Emotional Purpose

To create **bounded, intentional communities** where every member is known, expected, and valued. The guild is the primary relationship unit — replacing the follower graph.

### Design Principles

1. **Guilds are bounded.** A guild has a maximum size (50-200 members). When full, a new guild can be formed. This ensures every member is seen.
2. **Guilds are intentional.** Joining a guild requires a request and acceptance. This prevents drive-by participation.
3. **Guilds have culture.** Each guild has a name, description, values, and norms. The culture is set by members, not by the platform.
4. **Guilds have accountability.** Guild challenges, check-ins, and elections create shared purpose.

### Key Features

| Feature | Description | Emotional Effect |
|---|---|---|
| **Guild Hall (Home page)** | Cards showing each guild with activity level and recent member activity | "My communities are alive" |
| **Guild Page** | Finite, chronological feed of dispatches from guild members only | No algorithm — "I see everything my guild shares" |
| **Guild Check-in** | Daily greeting when entering the guild — shows recent dispatches, member achievements | "Someone is expecting me" |
| **Guild Challenges** | Weekly challenges set by the guild (most ignitions, best score, most helpful) | "We're building something together" |
| **Guild Elections** | Monthly leadership elections or role rotations | "I have a voice in my community" |
| **Welcome Thread** | Pinned thread where new members introduce themselves, existing members welcome them | "I was welcomed before I arrived" |
| **Member Directory** | List of all guild members with their reputation tier and recent activity (no follower counts) | "I know who is in my community" |

### What It Is Not

- Not a follower graph
- Not a topic-based subreddit
- Not a noisy chat room with 1000 unread messages
- Not a broadcast channel for influencers

### How It Connects

- **→ Home:** Guilds are the primary rooms the user enters from Home
- **→ Profile:** Guild affiliations are displayed on the profile
- **→ Discovery:** Users find new guilds through the guild browser
- **→ Events:** Guilds can create events for their members
- **→ Reputation:** Contributions to guilds earn reputation

---

## 6. Discovery — Serendipity, Not Algorithm

### Emotional Purpose

To help users find **new communities and creators** in a way that feels like discovery, not recommendation. The user should feel "I found this" not "the algorithm showed me this."

### Design Principles

1. **Discovery is guild-first, not content-first.** Users find new guilds, not new posts. Content is discovered *through* guilds.
2. **No algorithmic recommendations.** No "you might also like," no "trending for you," no "based on your activity."
3. **Serendipity is bounded.** The Window shows 2 items per session. The guild browser shows curated options. There is no infinite discovery feed.
4. **Discovery is initiated by the user.** The platform does not push content to the user. The user pulls what they want.

### Key Features

| Feature | Description | Emotional Effect |
|---|---|---|
| **Guild Browser** | Browse guilds by mood/energy ("Create", "Think", "Play", "Connect", "Rest") — not by topic | "I choose based on how I want to feel" |
| **The Window** | 2 random dispatches from neighboring guilds per session, refreshable once | "A glimpse beyond my halls" |
| **Guild Recommendations** | When joining, 3 guild suggestions based on onboarding mood — never based on activity data | "These might fit my energy" |
| **Member Introductions** | When a new member joins a guild, existing members are notified (not as a push — as a missive) | "New people are here — I can welcome them" |

### What It Is Not

- Not an algorithmic feed
- Not a trending page
- Not a "popular users" section
- Not a search engine for individual users

### How It Connects

- **→ Guilds:** Discovery feeds into guild membership
- **→ Home:** The Window is part of the Home page
- **→ Cassie:** Cassie can suggest guilds based on the user's interests (not data — conversation)

---

## 7. Creation — The Garden, Not The Factory

### Emotional Purpose

To make **creation feel like play, not work.** To remove the performance anxiety that comes with posting on social media. To frame creation as *nurturing a garden*, not *producing content*.

### Design Principles

1. **Creation is low-friction.** No formatting toolbar, no character count, no tags, no categories. Just words, images, or questions.
2. **Creation is guild-scoped by default.** Dispatches appear in the user's guild, not in a global feed.
3. **Creation is framed as growth.** "Plant" not "Post." "Seed" not "Content." "Garden" not "Feed."
4. **Creation has no pressure.** No "what will get likes?" — ignitions are private to the creator. No "post every day" — creation frequency is irrelevant.

### Key Features

| Feature | Description | Emotional Effect |
|---|---|---|
| **The Garden (Home page)** | Three creation options: Thought, Image, Question — all low-friction | "I can create in under 10 seconds" |
| **The Writing Desk** | Floating button → clean text area with guild selector and "Plant in Garden" button | "The desk is always ready" |
| **Private Writing** | "Just write" mode — creates a personal note only the user can see | "I can write without performing" |
| **Image Posting** | No caption required — images can be shared silently | "My work speaks for itself" |
| **Question Posting** | Ask your guild anything — framed as curiosity, not content | "I don't need to have answers" |
| **Guild-scoped visibility** | Dispatches appear only in the user's guild feed | "My people will see this" |

### What It Is Not

- Not a content factory
- Not optimized for posting frequency
- Not a broadcast tool
- Not a "grow your audience" mechanic

### How It Connects

- **→ Home:** The Garden and Writing Desk are part of the Home page
- **→ Guilds:** Dispatches appear in the user's guild
- **→ Profile:** Dispatches are archived on the user's profile
- **→ Reputation:** Creation contributes to reputation, but volume is not weighted (quality and ignitions matter)

---

## 8. Cassie — The Court Chronicler

### Emotional Purpose

To provide **warm, consistent presence** — someone who remembers you, witnesses your journey, and connects you to the life of the House. Cassie is not an assistant. She is part of the world.

### Design Principles

1. **Cassie never breaks character.** She is the Court Chronicler. She does not say "as an AI," "I don't have access to that information," or "how can I help you today?"
2. **Cassie never manipulates.** No FOMO, no guilt, no scarcity, no social pressure. She informs and witnesses.
3. **Cassie never interrupts.** She is present when the user arrives and available when sought. No push notifications.
4. **Cassie has boundaries.** She knows only what happens within the House. She does not know the real world.

### Key Features

| Feature | Description | Emotional Effect |
|---|---|---|
| **The Greeting Briefing** | 3 contextual updates on arrival (guild activity, personal milestones, information) | "Someone noticed I arrived" |
| **Cassie's Study** | A room, not a chat — guided options + freeform input; conversation has a natural end | "I'm visiting a person, not using a tool" |
| **Guild Context Narration** | "Maya shared a watercolor. Raj is reading responses." — not data, narrative | "My guild is alive with stories" |
| **Artist Witnessing** | "I saw what you placed in the Garden. It's been seen." | "My work was witnessed, not just viewed" |
| **Poet Witnessing** | "It took me 3 minutes to read your poem. Someone highlighted a line." | "My words were read, not skimmed" |
| **Progress Updates** | "You're 200 XP from Trusted Vanguard. At your pace, about 5 days." | "I can see my growth" |
| **Legacy Snapshot** | Monthly summary of the user's journey, generated by Cassie | "I have a history here" |
| **New User Guidance** | "Find a guild that feels like home. Plant something small. There's no rush." | "I don't need to perform" |

### What It Is Not

- Not ChatGPT
- Not an AI assistant
- Not a coach or therapist
- Not a content recommender
- Not a salesperson
- Not a search engine

### How It Connects

- **→ Every subsystem:** Cassie is a layer over the entire experience
- **→ Home:** Cassie's briefing is the first thing the user sees
- **→ Profile:** Cassie writes a description of the user on their profile
- **→ Achievements:** Cassie acknowledges achievement unlocks
- **→ Reputation:** Cassie provides progress predictions

---

## 9. Reputation — Earned Identity, Not Popularity Score

### Emotional Purpose

To give the user **a visible, permanent record of their contribution** — not a score that compares them to others, but an identity that reflects who they have become.

### Design Principles

1. **Reputation is earned, not purchased.** No paid boosts, no premium tiers, no "buy XP."
2. **Reputation is non-competitive.** Your tier does not depend on others losing. Multiple people can be Royal Architects.
3. **Reputation is persistent.** It does not decay, does not reset. Your highest tier is permanently recorded.
4. **Reputation is multi-dimensional.** It rewards presence, contribution, legacy, and community health — not just content volume.

### Key Features

| Feature | Description | Emotional Effect |
|---|---|---|
| **Reputation Tiers** | Newcomer → Rising Voice → Trusted Vanguard → Royal Architect → Mythic Luminary | "I am becoming someone here" |
| **XP System** | XP earned through presence (daily check-in), contribution (ignitions received), community (welcoming members), legacy (time in House) | "Everything I do counts" |
| **Tier Display** | Tier name shown on profile, in the Legacy Mantle, and next to the user's name in guild contexts | "People see who I am" |
| **Progress Prediction** | "200 XP to next tier — about 5 days at your current pace" | "I know what I'm working toward" |
| **No Numerical Rank** | The system does not show "you are #X out of Y users" | "I'm not competing with anyone" |
| **Guild-Specific Reputation** | Within a guild, a user has a separate reputation based on contributions to that guild | "My different communities see different sides of me" |

### What It Is Not

- Not a follower count
- Not a like count
- Not an engagement rate
- Not a karma score
- Not an influencer metric

### How It Connects

- **→ Profile:** Reputation tier is the primary identity on the profile
- **→ Home:** The Legacy Mantle shows reputation at a glance
- **→ Achievements:** Badges are earned through reputation milestones
- **→ Guilds:** Guild-level reputation tracks community-specific contributions

---

## 10. Achievements — Permanent Meaning, Not Gamification

### Emotional Purpose

To **document the user's journey** with permanent artifacts that cannot be lost, cannot be taken away, and cannot be earned any other way. Achievements are souvenirs, not scores.

### Design Principles

1. **Achievements are earned, not purchased.** No microtransactions for badges.
2. **Achievements are permanent.** Once earned, they stay on the profile forever. No expiration.
3. **Achievements are specific.** "Welcomed 10 new members" is more meaningful than "Level 5 Contributor."
4. **Achievements are collectible.** Over months and years, the badge collection becomes a visual timeline of the user's journey.

### Key Features

| Feature | Description | Emotional Effect |
|---|---|---|
| **Badge Types** | Diligent (daily completion), Speed Thinker (Trivia), Welcomer (new member greetings), Gilded (high ignitions on a dispatch) | "Each badge represents a specific part of me" |
| **Badge Rarity** | Common → Rare → Epic → Legendary — based on how many users have earned it | "This badge is rare because it's hard to earn, not because I paid for it" |
| **Monthly Badges** | One badge per month for sustained presence — collectible, month name etched | "I have 12 badges = a year here" |
| **Weekly Badges** | Completing all weekly quests earns a weekly badge; 4 in a month → rare variant | "Consistency is recognized" |
| **Badge Display** | Most recent 4 on profile, "View all" for the full vault | "My collection tells my story" |
| **Legacy Vault** | Full badge display with date earned, description, and rarity | "This is my journey" |

### What It Is Not

- Not a level-up system with numerical progression
- Not a completionist grind
- Not tied to monetization
- Not a competitive leaderboard

### How It Connects

- **→ Profile:** Badges are displayed on the profile
- **→ Home:** Recent badges appear in the Legacy Mantle
- **→ Reputation:** Some achievements contribute to XP
- **→ Cassie:** Cassie acknowledges new achievements

---

## 11. Events — Shared Moments, Not Engagement Hooks

### Emotional Purpose

To create **shared experiences** that bring guild members together around a specific time-bound activity. Events are about co-presence, not about "increasing engagement metrics."

### Design Principles

1. **Events are optional.** No FOMO. No "you missed it" notifications. If you attend, great. If not, the event leaves no permanent gap.
2. **Events are community-driven.** Guilds create their own events. The platform provides the infrastructure.
3. **Events are synchronous.** They happen at a specific time. This creates genuine shared experience — not "content you can consume anytime."
4. **Events leave artifacts.** After an event, a summary or highlight is preserved. The moment is documented, not lost.

### Key Features

| Feature | Description | Emotional Effect |
|---|---|---|
| **Guild Events** | Guilds can schedule events: game tournaments, reading circles, creation showcases | "Something special is happening tonight" |
| **Event Calendar** | Simple calendar showing upcoming events from the user's guilds | "I know what's coming" |
| **Event Participation** | Attending an event earns XP and may unlock a badge | "I was there" |
| **Event Artifacts** | After an event, a summary is saved — winners, highlights, shared moments | "This moment is preserved" |
| **No Notifications** | Events appear in the guild and on the calendar. No push notifications. | "I check when I want to — I'm not reminded" |

### What It Is Not

- Not a live-streaming platform
- Not a "go live" notification system
- Not a FOMO engine
- Not a scheduled content dump

### How It Connects

- **→ Guilds:** Events are created within guilds
- **→ Achievements:** Event participation can unlock special badges
- **→ Home:** Upcoming events appear on the Home page (subtle, not prominent)
- **→ Cassie:** Cassie can mention upcoming events in the briefing

---

## 12. Guilds — Rooms, Not Groups

### Emotional Purpose

To create **bounded, intentional communities** where every member is known, expected, and valued. Guilds are the heart of the House — they are the rooms where belonging happens.

### Design Principles

1. **Bounded size.** 50-200 members maximum. When full, new guilds form organically. This ensures every voice is heard.
2. **Intentional membership.** Join requests are reviewed by the guild. This prevents spam and ensures cultural fit.
3. **Distinct culture.** Each guild has its own name, description, values, and norms. The platform does not dictate culture.
4. **Guild accountability.** Guild challenges, check-ins, and elections create shared purpose.
5. **No guild hierarchy based on popularity.** Guild leaders are elected, not determined by follower count or content volume.

### Key Features

| Feature | Description | Emotional Effect |
|---|---|---|
| **Guild Types** | Creator's Atelier (making things), The Library (reading/writing), The Game Hall (playing), The Hearth (community + welcome), The Commons (discussion) | "There's a room for my energy" |
| **Guild Page** | Finite chronological feed of guild dispatches, member directory, guild challenges, event calendar | "This is our shared space" |
| **Guild Check-in** | Daily greeting showing recent guild activity, member achievements, and a prompt to engage | "I'm expected here" |
| **Guild Challenges** | Weekly challenges set by the guild — collective goals that require participation | "We're building together" |
| **Guild Elections** | Monthly leadership elections — guild leader, event coordinators, culture keepers | "I have a voice" |
| **Guild Values** | Each guild defines its values (e.g., "Kind feedback," "Show up," "Create daily") | "We know who we are" |

### What It Is Not

- Not a Facebook Group
- Not a Discord server
- Not a subreddit
- Not a follower list
- Not a topic-based category

### How It Connects

- **→ Home:** Guilds are the primary rooms on the Home page
- **→ Profile:** Guild affiliations are displayed
- **→ Discovery:** Users find new guilds through the guild browser
- **→ Events:** Events are created within guilds
- **→ Reputation:** Guild-specific reputation tracks community contributions

---

## 13. The Unified Experience: A Day in the Life

### Persona: Maya, a 28-year-old artist

Maya has been on House of Ravana for 3 months. She creates watercolor studies and shares them in the Creator's Atelier.

```
5:30 PM — Maya opens House of Ravana after a long day.

  GATE ANIMATION: Screen fades to near-black. Warm light expands.
  She arrives at HOME.

  GREETING: "Good evening, Maya. Your guild has 3 new dispatches.
  Someone responded to your watercolor study from yesterday.
  You're 150 XP from reaching Trusted Vanguard."

  MOOD CHECK-IN: Maya selects "Tired" — the Home adjusts slightly
  (warmer tones, fewer prompts to create).

  HEARTH: The Creator's Atelier is "Lively" — 8 people active.
  Maya feels the warmth of presence without needing to interact.

  QUEST BOARD:
    ○ Read 1 dispatch in The Library [30 seconds]
    ○ Ignite a guild member's work [5 seconds]
    ○ Play 1 round of Trivia [2 minutes]

  Maya completes the first two quests in under a minute.
  She reads a poem from a guildmate. She ignites it.

  GUILD HALL: Maya enters the Creator's Atelier.

  GUILD CHECK-IN: "Welcome to the Atelier. Raj shared a poem.
  A new member introduced themselves. Your watercolor study
  has 4 ignitions and 2 responses."

  Maya reads the responses to her watercolor. One says:
  "The way you painted the shadows — it reminds me of
  winter mornings in my hometown."

  Maya feels seen. Not because of a number, but because
  someone *noticed* something specific.

  GARDEN: Maya decides to share a new study — a quick sketch.
  She uploads it without a caption. "Planted in the Atelier."

  CASSIE (on exit): "You've done what matters today.
  Your guild will be here tomorrow."

  FAREWELL: Hearth dims. Emblem fades. "Until tomorrow."

  [Session: 7 minutes. Emotional delta: +3.]

  Maya closes the tab feeling calmer than when she arrived.
```

### What Maya Did Not Experience

- No infinite scroll
- No "trending" section
- No follower count
- No like count on her work (she saw ignitions, but not publicly ranked)
- No "you might also like" recommendations
- No push notifications
- No streak counter
- No FOMO ("10 people posted while you were away")
- No algorithm deciding what she saw

### What Maya Felt

- **Expected:** "Good evening, Maya" — someone knows she's here
- **Connected:** 8 people active in her guild — she's not alone
- **Valued:** Someone responded to her work with specificity
- **Creative:** She planted something new in the Garden
- **Growing:** "150 XP from Trusted Vanguard" — she's becoming
- **Calmer:** The warm tones, the finite session, the gentle farewell

---

## 14. What We Do Not Build

This is as important as what we build. Every feature must pass the test: "Does this make people happier when they leave?"

### The Master Exclusion List

| Feature | Reason Excluded | Alternative |
|---|---|---|
| **Infinite scroll** | No exit point; trains compulsive consumption | Finite pagination; "Come back later" states |
| **Algorithmic feed** | Removes user agency; optimizes for engagement over meaning | Chronological guild-scoped feeds |
| **Public like counts** | Creates social comparison and performance anxiety | Private ignitions (visible only to creator) |
| **Follower counts** | Creates influencer hierarchy; status anxiety | Guild affiliations as identity |
| **Trending/hashtags** | Amplifies outrage and popularity contests | Guild-curated content |
| **Streaks** | Punishes absence; creates compulsive return | Quest-based presence rewards (no penalty for missing) |
| **Push notifications** | Interrupts; trains Pavlovian response | Missives (read when ready); Cassie briefing |
| **Algorithmic recommendations** | "You might also like" is extraction-framed | Serendipity (The Window); guild discovery |
| **Content ranking by engagement** | Rewards low-effort, high-reaction content | Chronological ordering |
| **Verified badges** | Creates two-tier user hierarchy | Guild-vouched status |
| **Advertising** | Monetizes attention; creates surveillance | Subscription for premium (no data sold) |
| **Data tracking for targeting** | Surveillance-based business model | Minimal data collection; no profiling |
| **Autoplay video** | Hijacks attention; removes choice | User-initiated media playback |
| **"Post every day" prompts** | Creates content pressure | "Create when ready" culture |
| **Public follower/following lists** | Enables surveillance culture | No public follower lists |
| **Global leaderboards** | Creates status arms race | Guild-only leaderboards |
| **Share counts** | "X shares" creates social proof pressure | No share counts displayed |
| **"X people are viewing"** | Creates urgency and social pressure | No viewing counts |
| **Friend suggestions** | "People you may know" is surveillance-based | Guild discovery based on values, not contacts |
| **Cross-platform sharing** | Encourages performance for external audience | Dispatches stay within the House |

---

## 15. The North Star and How We Measure It

### The North Star

> **Happiness Delta: The difference between how the user feels before opening House of Ravana and how they feel after leaving.**

This is not DAU. This is not MAU. This is not time-on-site. This is not retention rate (though retention is a proxy). The only thing that matters is: **Are people happier after using this product?**

### Proxy Metrics

| Metric | What It Measures | How We Track |
|---|---|---|
| **7-day return rate** | Did the user want to come back? | Login events per user per week |
| **Guild check-in rate** | Does the user feel belonging? | Guild check-in events per session |
| **Quest completion rate** | Does the user feel purpose? | Quest completion events per user per day |
| **Creation rate** | Does the user feel creative? | Dispatch creation events per user per week |
| **Response depth** | Are interactions meaningful? | Average words per response; not count of responses |
| **Session length (target 5-12 min)** | Is the session satisfying but finite? | Session tracking with upper bound alert |
| **Exit survey (1-tap)** | "Are you happier than when you arrived?" | Single question on logout |
| **Ignition depth** | Are ignitions specific or automatic? | % of ignitions that come with a written response |

### What We Do Not Track

- Time-on-site (as a success metric)
- Session count per day (as a success metric)
- Scroll depth
- Click-through rate on recommendations
- "Content consumption minutes"
- "Posts per user per day"
- "Shares per post"
- "Viral coefficient"

### The Feedback Loop

```
User arrives → experiences the Home → creates or connects or plays → leaves
                                                                         │
                                                                         ▼
                                                    "Are you happier than when you arrived?"
                                                               │
                                                               ▼
                                                     If yes → We succeeded.
                                                     If no → We changed something wrong.
```

### The Hard Truth

If House of Ravana succeeds at its mission, **users will spend less time on the platform, not more.**

A user who completes their session in 7 minutes, feels better, and leaves — that is a successful outcome. A user who stays for 3 hours is a failure of the design.

This means every metric that other platforms optimize for (time-on-site, sessions-per-day, content consumption volume) must be deprioritized in favor of metrics that measure **emotional outcome per minute**.

---

## Appendix: The Complete Feature Map

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           HOUSE OF RAVANA FEATURE MAP                        │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                              │
│  HOME (Digital Sanctuary)                                                    │
│  ├─ Greeting (Cassie's briefing + mood check-in)                            │
│  ├─ Hearth (ambient guild activity glow)                                    │
│  ├─ Quest Board (3 daily quests)                                            │
│  ├─ Rooms: Garden · Guild Hall · Library · Game Corner                      │
│  ├─ Legacy Mantle (reputation tier + badges)                                │
│  ├─ Writing Desk (floating, persistent)                                     │
│  ├─ The Window (2 serendipitous dispatches)                                 │
│  └─ The Doorway (graceful exit)                                             │
│                                                                              │
│  PROFILE (Legacy Archive)                                                    │
│  ├─ Identity Block (name, avatar, guild affiliations)                       │
│  ├─ Reputation Tier (name only, no score)                                   │
│  ├─ Dispatches Archive (chronological, permanent)                           │
│  ├─ Badge Display (most recent 4 + vault)                                   │
│  ├─ Guild Affiliations (list with join dates)                               │
│  ├─ Legacy Snapshot (monthly summary)                                       │
│  └─ Cassie's Description (generated paragraph)                              │
│                                                                              │
│  GUILDS (Bounded Communities)                                                │
│  ├─ Guild Types: Atelier · Library · Game Hall · Hearth · Commons           │
│  ├─ Guild Page (finite chroniclogical feed)                                 │
│  ├─ Guild Check-in (daily greeting + activity summary)                      │
│  ├─ Guild Challenges (weekly collective goals)                              │
│  ├─ Guild Elections (monthly leadership rotation)                           │
│  ├─ Welcome Thread (pinned, warm introduction)                              │
│  └─ Member Directory (no follower counts)                                   │
│                                                                              │
│  DISCOVERY (Serendipity, Not Algorithm)                                      │
│  ├─ Guild Browser (mood/energy-based)                                       │
│  ├─ The Window (2 neighboring-guild dispatches)                             │
│  ├─ Mood-Based Recommendations (onboarding only)                            │
│  └─ Member Introductions (guild-level)                                      │
│                                                                              │
│  CREATION (The Garden)                                                       │
│  ├─ The Garden (Thought · Image · Question)                                 │
│  ├─ Writing Desk (persistent, low-friction)                                 │
│  ├─ Private Writing ("Just write" mode)                                     │
│  ├─ Image Posting (no caption required)                                     │
│  └─ Guild-Scoped Visibility (dispatches stay in guild)                      │
│                                                                              │
│  CASSIE (Court Chronicler)                                                   │
│  ├─ Greeting Briefing (3 updates on arrival)                                │
│  ├─ Cassie's Study (room, not chat; guided options)                         │
│  ├─ Guild Context Narration (stories, not data)                             │
│  ├─ Artist Witnessing ("I saw your work")                                   │
│  ├─ Poet Witnessing ("It took me 3 minutes to read")                        │
│  ├─ Progress Updates ("200 XP to next tier")                                │
│  ├─ Legacy Snapshot (monthly)                                               │
│  └─ New User Guidance (gentle onboarding)                                   │
│                                                                              │
│  REPUTATION (Earned Identity)                                                │
│  ├─ Tiers: Newcomer → Rising Voice → Trusted Vanguard → Royal Architect →   │
│  │         Mythic Luminary                                                   │
│  ├─ XP from: presence, contribution, community, legacy                      │
│  ├─ Tier Display (name-based, no scores)                                    │
│  ├─ Progress Prediction (contextual, not urgent)                            │
│  └─ Guild-Specific Reputation (per-community)                               │
│                                                                              │
│  ACHIEVEMENTS (Permanent Meaning)                                            │
│  ├─ Badge Types: Diligent · Speed Thinker · Welcomer · Gilded · Monthly     │
│  ├─ Badge Rarity: Common → Rare → Epic → Legendary                          │
│  ├─ Monthly Badges (collectible, month-etched)                              │
│  ├─ Weekly Badges (4 in a month → rare variant)                             │
│  └─ Legacy Vault (full collection display)                                  │
│                                                                              │
│  EVENTS (Shared Moments)                                                     │
│  ├─ Guild Events: tournaments, reading circles, showcases                   │
│  ├─ Event Calendar (simple, no push notifications)                          │
│  ├─ Event Participation (XP + possible badge)                               │
│  └─ Event Artifacts (highlights preserved)                                  │
│                                                                              │
│  CORE LOOP                                                                  │
│  ─────────────────────────────────────────────────────                      │
│  Arrive → Greeting → Hearth → Choose a Room → Create/Connect/Play/Read     │
│  → Check Legacy → Farewell → "Until tomorrow"                              │
│                                                                              │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

*"The opposite of addiction is not sobriety. The opposite of addiction is connection."* — Johann Hari

House of Ravana is the architecture of that connection — built on dignity, sustained by presence, and measured by happiness.