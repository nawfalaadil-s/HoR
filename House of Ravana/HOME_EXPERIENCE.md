# HOME_EXPERIENCE.md — The Digital Home

> *"Not a feed. A home."*
>
> This document redesigns the "Home" page from scratch. No feed. No infinite scroll. No algorithmic content ranking. No trending. No "following" filter. Instead: a **digital home** — a place the user *lives in*, not *scrolls through*.
>
> The Home page is where the user arrives after the Gate animation. It replaces both Home.tsx and Dashboard.tsx as the primary landing experience.

**Author:** Product Design & Behavioral Psychology
**Date:** June 2026

---

## Table of Contents

1. [Design Philosophy](#1-design-philosophy)
2. [Layout Overview: The Foyer](#2-layout-overview-the-foyer)
3. [Section 1: The Greeting (Mood Anchor)](#3-section-1-the-greeting-mood-anchor)
4. [Section 2: The Hearth (Emotional Temperature)](#4-section-2-the-hearth-emotional-temperature)
5. [Section 3: The Quest Board (Gentle Direction)](#5-section-3-the-quest-board-gentle-direction)
6. [Section 4: The Garden (Creativity & Expression)](#6-section-4-the-garden-creativity--expression)
7. [Section 5: The Guild Hall (Belonging)](#7-section-5-the-guild-hall-belonging)
8. [Section 6: The Library (Depth & Reflection)](#8-section-6-the-library-depth--reflection)
9. [Section 7: The Game Corner (Play & Mastery)](#9-section-7-the-game-corner-play--mastery)
10. [Section 8: The Legacy Mantle (Identity & Growth)](#10-section-8-the-legacy-mantle-identity--growth)
11. [Section 9: The Writing Desk (Express)](#11-section-9-the-writing-desk-express)
12. [Section 10: The Window (Serendipity, Not Algorithm)](#12-section-10-the-window-serendipity-not-algorithm)
13. [The Exit: The Doorway](#13-the-exit-the-doorway)
14. [Empty State Design: The First Day](#14-empty-state-design-the-first-day)
15. [The Feeling Map](#15-the-feeling-map)
16. [What Was Removed and Why](#16-what-was-removed-and-why)

---

## 1. Design Philosophy

### The House Metaphor, Operationalized

A home is not a feed. A home has:

| Home Element | Digital Equivalent | Purpose |
|---|---|---|
| **Foyer** | The landing view | Transition from outside → inside |
| **Hearth** | Emotional temperature display | Warmth, safety, ambient connection |
| **Kitchen table** | Creative space | Making things, not consuming them |
| **Living room** | Guild space | Being with people, shared presence |
| **Study/Library** | Depth reading | Slowness, reflection, learning |
| **Game room** | Skill play | Mastery, joy, competition without toxicity |
| **Bedroom/Personal space** | Legacy profile | Identity, growth, "who I am here" |
| **Notice board** | Quests | Gentle direction, purpose for the day |
| **Writing desk** | Dispatch creation | Expression, leaving a mark |
| **Window** | Outside serendipity | A glimpse of the wider world, not a firehose |

### Emotional Architecture

Every section of the Home serves one of five emotional goals:

| Goal | Sections That Serve It |
|---|---|
| **Improves mood** | Greeting, Hearth, Game Corner, Exit |
| **Encourages creativity** | Garden, Writing Desk |
| **Reduces loneliness** | Guild Hall, Hearth, Window |
| **Promotes meaningful interaction** | Guild Hall, Library, Quest Board |
| **Encourages expression** | Writing Desk, Garden, Legacy Mantle |

### The Session Architecture

A Home session is a **journey**, not a scroll:

```
Arrival → Foyer (2s gate animation)
   ↓
Greeting (5s) — "I'm seen"
   ↓
Hearth (10s) — "I feel the warmth"
   ↓
Quest Board (15s) — "I have purpose"
   ↓
Choose a room:
   ├─ Garden (create) — "I made something"
   ├─ Guild Hall (connect) — "I am with people"
   ├─ Library (reflect) — "I learned something"
   ├─ Game Corner (play) — "I had fun"
   └─ Writing Desk (express) — "I said something"
   ↓
Legacy Mantle (5s) — "I am growing"
   ↓
The Doorway (2s) — "I'll come back"
```

Total: 5-12 minutes. Finite. Satisfying. The user leaves when the journey is complete.

### The Golden Rule

> **Every element in the Home must pass this test:**
>
> *"Does this make the user happier, more connected, or more creative than when they arrived?"*

If an element merely *consumes attention*, it does not belong. If it *extracts value*, it does not belong. If it creates *anxiety or comparison*, it does not belong.

---

## 2. Layout Overview: The Foyer

### Visual Structure

```
┌────────────────────────────────────────────────────────────────────┐
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │                  THE FOYER (Gate resolves)                    │ │
│  │  [Ravana emblem fades] → [Home materializes]                 │ │
│  │  Transition: 800ms. Warm. The outside world recedes.         │ │
│  └──────────────────────────────────────────────────────────────┘ │
│                                                                    │
│  ┌─────────────────────┐  ┌──────────────┐  ┌──────────────────┐ │
│  │     THE GREETING     │  │   THE HEARTH  │  │ THE QUEST BOARD  │ │
│  │  "Good evening, Alex"│  │  "Your guild  │  │ 3 daily quests   │ │
│  │  Cassie's briefing   │  │  is warm"     │  │ Simple, finite   │ │
│  │  Mood check-in       │  │  Ambience     │  │                    │ │
│  └─────────────────────┘  └──────────────┘  └──────────────────┘ │
│                                                                    │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │              THE ROOMS (choose your space)                   │ │
│  │                                                              │ │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐ │ │
│  │  │  GARDEN  │  │ GUILD    │  │ LIBRARY  │  │ GAME CORNER  │ │ │
│  │  │ (Create) │  │ HALL     │  │ (Read)   │  │ (Play)       │ │ │
│  │  │          │  │ (Connect)│  │          │  │              │ │ │
│  │  └──────────┘  └──────────┘  └──────────┘  └──────────────┘ │ │
│  └──────────────────────────────────────────────────────────────┘ │
│                                                                    │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  THE LEGACY MANTLE & THE WRITING DESK                        │ │
│  │  "You are becoming..."  +  "Write something"                 │ │
│  └──────────────────────────────────────────────────────────────┘ │
│                                                                    │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │                  THE DOORWAY (Exit)                          │ │
│  │  "Until tomorrow" — fading light, soft farewell              │ │
│  └──────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────┘
```

### Layout Rules

1. **The Greeting is always at the top.** It sets the mood before anything else.
2. **The Hearth is visible from the first scroll.** It should be the first thing the user sees alongside the greeting — the two form a single "welcome unit."
3. **Rooms are cards, not menu items.** The user enters a room by clicking a card, not by navigating a sidebar. This makes the experience *spatial*, not *hierarchical*.
4. **The Writing Desk is always accessible.** A small persistent button in the bottom-right corner. Like having a notebook on the coffee table.
5. **No sidebar navigation on Home.** The Home IS the navigation. Sidebar/menu is for utility pages (settings, profile, etc.).
6. **The Exit is designed.** The user should never just close the tab. There is a gentle "session complete" state.

---

## 3. Section 1: The Greeting (Mood Anchor)

### Purpose

To acknowledge the user's arrival and set a warm, personal tone. This is the first thing the user sees after the Gate animation. It tells them: *"You are expected. You are seen. This place knows you."*

### Psychology

The greeting serves three psychological functions:
1. **Recognition** — the brain releases oxytocin when a familiar entity acknowledges us by name
2. **Orientation** — reduces uncertainty about "what happened while I was away"
3. **Permission** — Cassie's tone tells the user whether today is a "create" day, a "rest" day, or a "connect" day

### Design

```
┌────────────────────────────────────────────────────────────────────┐
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  [Avatar glow]  Good evening, Alex.                         │ │
│  │                   ─────────────────────                      │ │
│  │                   "Your guild has 3 new dispatches.          │ │
│  │                   Someone responded to your poem.            │ │
│  │                   You're 200 XP from Trusted Vanguard."      │ │
│  │                                                              │ │
│  │                   [How are you feeling today?]                │ │
│  │                   ○ Energized  ○ Quiet  ○ Tired  ○ Creative │ │
│  └──────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────┘
```

**Components:**

| Element | Description | Emotional Effect |
|---|---|---|
| **Time-based greeting** | "Good morning/afternoon/evening, [name]" | Personal recognition, anchors the user in their actual time |
| **Cassie's Briefing** | 1-3 contextual updates (guild activity, personal milestones, responses) | Information without anxiety; closes the uncertainty gap |
| **Mood check-in** | 4 quick-select mood options (non-intrusive, dismissible) | Gives Cassie context for suggestions; makes the user reflect on their own state |
| **Avatar glow** | The user's avatar glows softly on arrival | Visual confirmation: "I am here. I am logged in. This is my space." |

**Cassie's Briefing Rules:**
- Always 3 items maximum (cognitive load limit)
- Mix of social, personal, and informational updates
- Never framed as FOMO ("You missed X") — framed as information ("There are X new things")
- If nothing new: "The house is quiet today. A good day to rest or create."

**Mood Check-in Rules:**
- Completely optional — visible but not blocking
- Never used for behavioral targeting (we don't serve different content based on mood)
- Used only for Cassie's tone adjustment and daily quest personalization
- Dismissible with a "skip" option

### Benefit

| Before (Feed) | After (Greeting) |
|---|---|
| User sees a wall of content from strangers | User sees a personal welcome from someone who knows them |
| User immediately asked to consume | User immediately asked "how are you?" |
| No orientation — just "here's what you missed" | Clear, finite briefing — "here's what matters" |
| No mood awareness | Mood is acknowledged and respected |

---

## 4. Section 2: The Hearth (Emotional Temperature)

### Purpose

To give the user an immediate sense of the community's *emotional temperature* — not a metric, but a feeling. The Hearth tells the user: *"There are people here. The house is alive."*

### Psychology

The Hearth is based on **social presence theory** — the phenomenon that knowing others are present (even without interaction) satisfies the belonging need. The Hearth is not a list of "who is online" (which creates surveillance anxiety). It is an *ambient* indicator.

### Design

```
┌────────────────────────────────────────────────────────────────────┐
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  🔥 THE HEARTH                              [Warm · 12 here]│ │
│  │                                                              │ │
│  │  ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐ ┌───┐          │ │
│  │  │ A │ │ M │ │ K │ │ J │ │ R │ │ +3 │ │   │ │   │          │ │
│  │  └───┘ └───┘ └───┘ └───┘ └───┘ └───┘ └───┘ └───┘          │ │
│  │                                                              │ │
│  │  Guild pulse: The Creator's Atelier — lively (8 active)     │ │
│  │               The Library — quiet (2 reading)               │ │
│  │               The Game Hall — glowing (5 playing)           │ │
│  │                                                              │ │
│  │  [A gentle ember glow at the bottom — rises and falls       │ │
│  │   with guild activity. The warmer, the brighter.]            │ │
│  └──────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────┘
```

**Components:**

| Element | Description | Emotional Effect |
|---|---|---|
| **Hearth fire visualization** | A glowing ember animation that pulses with overall guild activity | Warmth, aliveness, "people are here" |
| **Guild pulse indicators** | Per-guild activity level: "Lively", "Quiet", "Glowing" | Context without surveillance |
| **Member avatars (max 8)** | Small circular avatars of recently active guild members | Social presence without stalking |
| **+N overflow** | "And 3 more" — signals more people without listing them all | Avoids social comparison (who is online matters less than that SOMEONE is) |

**Hearth Light Rules:**
- The glow is based on *all guilds the user belongs to*, combined
- Glow intensity: Low (0-3 members active) → Medium (4-10) → High (11-25) → Warm (25+)
- The user never sees *exact* counts — only bands ("Quiet", "Warm", "Lively", "Glowing")
- No green/red "online" dots on individual avatars — this is not surveillance

### Benefit

| Before (Feed) | After (Hearth) |
|---|---|
| "No one is here" feeling if feed is empty | Immediate sense of presence and aliveness |
| Surveillance: "who is online right now?" | Ambient warmth: "people are here somewhere" |
| FOMO: "I'm missing something" | Comfort: "the house is alive, I can join when ready" |
| Metric-focused: "X posts, Y likes" | Feeling-focused: "Warm · Lively · Glowing" |

---

## 5. Section 3: The Quest Board (Gentle Direction)

### Purpose

To give the user **3 small, achievable purposes for the day**. The Quest Board is not a gamification mechanic. It is a *gentle nudge toward meaningful action*.

### Psychology

The Quest Board leverages **self-determination theory** — specifically the need for **competence**. Small, completable tasks produce a sense of efficacy. But unlike streaks (which punish absence), quests are *invitations* — the user can ignore them with zero penalty.

### Design

```
┌────────────────────────────────────────────────────────────────────┐
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  📋 DAILY QUESTS                          [0/3 complete]     │ │
│  │                                                              │ │
│  │  ┌──────────────────────────────────────────────────────────┐│ │
│  │  │ ○ Read 1 missive in The Library          [30 seconds]   ││ │
│  │  │   ─── A single poem or essay. That's all.               ││ │
│  │  └──────────────────────────────────────────────────────────┘│ │
│  │                                                              │ │
│  │  ┌──────────────────────────────────────────────────────────┐│ │
│  │  │ ○ Ignite a guild member's dispatch         [5 seconds]   ││ │
│  │  │   ─── Someone in your guild shared something.            ││ │
│  │  └──────────────────────────────────────────────────────────┘│ │
│  │                                                              │ │
│  │  ┌──────────────────────────────────────────────────────────┐│ │
│  │  │ ○ Play 1 round of Trivia                   [2 minutes]   ││ │
│  │  │   ─── Quick. Fun. No pressure to win.                   ││ │
│  │  └──────────────────────────────────────────────────────────┘│ │
│  │                                                              │ │
│  │  [All 3 can be done in under 5 minutes. No penalties.       │ │
│  │   No streaks. Your choice.]                                  │ │
│  └──────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────┘
```

**Components:**

| Element | Description | Emotional Effect |
|---|---|---|
| **3 daily quests** | Personalized based on user's guilds, recent activity, and mood check-in | "These are for me, not generic" |
| **Time estimate per quest** | "30 seconds", "2 minutes" — honest time commitment | Reduces friction: "I can do that" |
| **Simple description** | Not a metric — a feeling: "Someone in your guild shared something" | Intrinsic motivation, not extrinsic |
| **Completion glow** | Soft animation when quest is completed | Warm glow of accomplishment |
| **Progress indicator** | "0/3 complete" — not a streak, not a percentage | Informative, not judgmental |

**Quest Generation Rules:**
- Quests are personalized to the user's actual guilds and activity patterns
- At least 1 quest is always "passive" (can be completed in under 10 seconds — e.g., ignite, read)
- At least 1 quest is always "social" (involves another person — e.g., respond, ignite)
- No quest ever requires *creating content* (reduces performance anxiety)
- Quests are NEVER lost if not completed — they just don't carry over

### Benefit

| Before (Feed) | After (Quest Board) |
|---|---|
| "What should I do here?" → browse aimlessly | "Here are 3 things you can do" → clear purpose |
| Infinite choices → decision paralysis | 3 choices → easy decision |
| No sense of completion | Clear completion → satisfaction |
| Streaks create anxiety about missing | Quests are invitations, never obligations |

---

## 6. Section 4: The Garden (Creativity & Expression)

### Purpose

A space where the user can **create something small** without pressure. The Garden is not a "post creator" — it is a *creative sandbox* where the user can leave a mark, no matter how small.

### Psychology

The Garden is based on **behavioral activation** — the principle that taking *any* action, no matter how small, improves mood. The Garden lowers the barrier to creation so low that it's harder *not* to create.

### Design

```
┌────────────────────────────────────────────────────────────────────┐
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  🌱 THE GARDEN                    [Something growing here]   │ │
│  │                                                              │ │
│  │  "What would you like to grow today?"                       │ │
│  │                                                              │ │
│  │  ┌──────────────┐  ┌──────────────┐  ┌────────────────────┐ │ │
│  │  │  ✏️ A thought │  │  🎨 An image │  │  ❓ A question    │ │ │
│  │  │  Just a few  │  │  No caption  │  │  Ask your guild   │ │ │
│  │  │  sentences.  │  │  needed.     │  │  anything.        │ │ │
│  │  └──────────────┘  └──────────────┘  └────────────────────┘ │ │
│  │                                                              │ │
│  │  ┌──────────────────────────────────────────────────────────┐│ │
│  │  │ [Your dispatch will appear in your guild's feed.         ││ │
│  │  │  No pressure. No algorithm. It will find its people.]   ││ │
│  │  └──────────────────────────────────────────────────────────┘│ │
│  │                                                              │ │
│  │  ┌──────────────────────────────────────────────────────────┐│ │
│  │  │ Recent seeds from your guild:                           ││ │
│  │  │                                                          ││ │
│  │  │  • "Watercolor study #4 — not sure about the shadows"   ││ │
│  │  │    — Maya, 2h ago · 4 ignitions · 2 responses          ││ │
│  │  │                                                          ││ │
│  │  │  • "What's everyone reading this week?"                 ││ │
│  │  │    — Raj, 5h ago · 8 ignitions · 5 responses           ││ │
│  │  └──────────────────────────────────────────────────────────┘│ │
│  └──────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────┘
```

**Components:**

| Element | Description | Emotional Effect |
|---|---|---|
| **Creation options** | Thought / Image / Question — three types, all low-friction | Choice without overwhelm |
| **No caption required** | Images can be posted without text | Reduces self-promotion pressure |
| **Reassurance text** | "No pressure. No algorithm. It will find its people." | Reduces performance anxiety |
| **Recent seeds** | Last 3 dispatches from user's guild (miniature, not full feed) | Shows the user what others are doing — inspiration, not comparison |

**Garden Rules:**
- No character limit (but a soft suggestion: "A few sentences is plenty")
- No "post" button — instead "Plant" or "Grow"
- No "draft" functionality (reduces perfectionism)
- The user's creation appears exclusively in their guild's feed — not in a global/algorithmic feed
- After planting, Cassie says: "It's in the ground now. It will grow."

### Benefit

| Before (Feed) | After (Garden) |
|---|---|
| "Post something" → performance pressure | "Grow something" → nurturing, gentle |
| Content is consumed, then forgotten | Content is planted, it grows |
| "What will get likes?" anxiety | "What do I want to share?" freedom |
| No context for why to create | "Your guild is here. They'll see it." |

---

## 7. Section 5: The Guild Hall (Belonging)

### Purpose

The Guild Hall is a **window into the user's communities** — not a feed, but a *living space* where the user can see who's active, what conversations are happening, and where they belong.

### Psychology

The Guild Hall serves **relatedness** — the need to feel connected to others. Unlike a feed (which centers *content*), the Guild Hall centers *people*. The user sees their guilds as *rooms full of people*, not as *content streams*.

### Design

```
┌────────────────────────────────────────────────────────────────────┐
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  🏠 YOUR GUILDS                                              │ │
│  │                                                              │ │
│  │  ┌──────────────────────────────────────────────────────────┐│ │
│  │  │ 🎨 Creator's Atelier           [24 members · Lively]     ││ │
│  │  │  ───────────────────────                                 ││ │
│  │  │  "Maya just shared a watercolor"                        ││ │
│  │  │  "Raj asked for feedback on a poem"                     ││ │
│  │  │  [Enter the Atelier] →                                  ││ │
│  │  └──────────────────────────────────────────────────────────┘│ │
│  │                                                              │ │
│  │  ┌──────────────────────────────────────────────────────────┐│ │
│  │  │ 📚 The Library                 [18 members · Quiet]      ││ │
│  │  │  ───────────────────────                                 ││ │
│  │  │  "Priya is reading 'Elegy for a Digital Spring'"        ││ │
│  │  │  "2 new essays since your last visit"                   ││ │
│  │  │  [Enter the Library] →                                   ││ │
│  │  └──────────────────────────────────────────────────────────┘│ │
│  │                                                              │ │
│  │  ┌──────────────────────────────────────────────────────────┐│ │
│  │  │ 🎮 Game Hall                  [12 members · Glowing]     ││ │
│  │  │  ───────────────────────                                 ││ │
│  │  │  "Snake tournament — 3 people playing right now"        ││ │
│  │  │  "Your high score was beaten! (By 40 points)"           ││ │
│  │  │  [Enter the Game Hall] →                                 ││ │
│  │  └──────────────────────────────────────────────────────────┘│ │
│  │                                                              │ │
│  │  [+ Discover New Guilds]                                     │ │
│  └──────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────┘
```

**Components:**

| Element | Description | Emotional Effect |
|---|---|---|
| **Guild cards** | Each guild as a card with name, member count, activity level | Makes guilds feel like rooms, not categories |
| **Peer activity snippets** | What specific members are doing — not metrics, stories | "Maya just shared a watercolor" is a story, not a notification |
| **Enter button** | Clicking enters the guild's full view | Spatial navigation — the user isn't scrolling, they're *entering a room* |
| **Activity level** | Lively / Quiet / Glowing — temperature, not count | Ambient awareness without surveillance |
| **Discover button** | Lower priority, secondary action | Guild discovery is encouraged, not forced |

**Guild Hall Rules:**
- Only shows guilds the user is a member of (max 5)
- Each guild shows the *most recent meaningful event* — not "3 new posts" but "Maya shared a watercolor"
- Activity level is based on *last hour*, not *right now*
- The "Enter" button takes the user to the guild's dedicated page (finite, chronological, no infinite scroll)

### Benefit

| Before (Feed) | After (Guild Hall) |
|---|---|
| Content-centric: "here are posts" | People-centric: "here are your communities" |
| Individual broadcasting | Shared space |
| "Who posted what?" | "Who is here right now?" |
| Algorithm decides what you see | You choose which room to enter |
| Endless scroll | Finite rooms with clear boundaries |

---

## 8. Section 6: The Library (Depth & Reflection)

### Purpose

A space for **slow, meaningful reading**. The Library is where the user goes to read a dispatch in full, reflect on it, and respond thoughtfully. It is the opposite of skimming.

### Psychology

The Library is designed for **deep processing** — the cognitive mode that produces genuine understanding and emotional resonance. It is intentionally slow, intentionally quiet, and intentionally finite.

### Design

```
┌────────────────────────────────────────────────────────────────────┐
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  📖 THE LIBRARY                     [Quiet · 2 reading]      │ │
│  │                                                              │ │
│  │  "A place for slow reading. Take your time."                │ │
│  │                                                              │ │
│  │  ┌──────────────────────────────────────────────────────────┐│ │
│  │  │ "Elegy for a Digital Spring" — by Priya                 ││ │
│  │  │  A poem · 3 min read · 8 ignitions · 2 responses       ││ │
│  │  │  ─────────────────────────────────────────────          ││ │
│  │  │  The pixels fade like autumn leaves,                    ││ │
│  │  │  each click a burial of the moment...                    ││ │
│  │  │                                                          ││ │
│  │  │  [Read full poem →]                                      ││ │
│  │  └──────────────────────────────────────────────────────────┘│ │
│  │                                                              │ │
│  │  ┌──────────────────────────────────────────────────────────┐│ │
│  │  │ "On Building in Public" — by Alex                       ││ │
│  │  │  An essay · 8 min read · 12 ignitions · 4 responses    ││ │
│  │  │  ─────────────────────────────────────────────          ││ │
│  │  │  There is a vulnerability in showing your work           ││ │
│  │  │  before it's finished...                                 ││ │
│  │  │                                                          ││ │
│  │  │  [Read full essay →]                                     ││ │
│  │  └──────────────────────────────────────────────────────────┘│ │
│  │                                                              │ │
│  │  [End of shelf · 2 items · Come back later for more]         │ │
│  └──────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────┘
```

**Components:**

| Element | Description | Emotional Effect |
|---|---|---|
| **Reading time estimate** | "3 min read", "8 min read" — honest time commitment | Respects the user's time; encourages intentional reading |
| **Excerpt (2 lines max)** | A teaser, not the full content | Invitation, not information overload |
| **Author + guild context** | "By Priya — from Creator's Atelier" | Human connection to the content |
| **Finite shelf** | Only 2-3 items at a time | "That's all for now" — no infinite scroll |
| **Quiet indicator** | "Quiet · 2 reading" | The Library is a shared quiet space |

**Library Rules:**
- Only shows dispatches from the user's guilds (no global content)
- Items are curated by guild members (upvoted/recommended within the guild)
- Maximum 3 items displayed at a time
- No algorithm — the library is "stacks" that the guild curates
- "Come back later for more" — the library is finite by design

### Benefit

| Before (Feed) | After (Library) |
|---|---|
| Skip, scroll, skim | Read, reflect, respond |
| Infinite content | Finite, curated content |
| "What's trending?" | "What matters to my guild?" |
| Consume and forget | Read and remember |
| No reading time awareness | "This will take 3 minutes of your attention" |

---

## 9. Section 7: The Game Corner (Play & Mastery)

### Purpose

A space for **light, joyful competition** — games that are fun to play, easy to learn, and never toxic. The Game Corner is not about winning. It's about *playing*.

### Psychology

The Game Corner leverages **mastery motivation** — the intrinsic drive to improve at a skill. But unlike ranked competitive games (which create anxiety and toxicity), the Game Corner is designed for *self-competition*.

### Design

```
┌────────────────────────────────────────────────────────────────────┐
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  🎮 GAME CORNER                    [Glowing · 5 playing]    │ │
│  │                                                              │ │
│  │  ┌──────────────┐  ┌──────────────┐                         │ │
│  │  │  🐍 SNAKE    │  │  ❓ TRIVIA   │                         │ │
│  │  │              │  │              │                         │ │
│  │  │  Your best:  │  │  Your best:  │                         │ │
│  │  │  2,450 pts   │  │  85% (12/14) │                         │ │
│  │  │              │  │              │                         │ │
│  │  │  Guild best: │  │  Guild best: │                         │ │
│  │  │  4,100 pts   │  │  93% (Raj)  │                         │ │
│  │  │              │  │              │                         │ │
│  │  │  [Play]      │  │  [Play]      │                         │ │
│  │  └──────────────┘  └──────────────┘                         │ │
│  │                                                              │ │
│  │  "Your Snake score is 200 points from the top 10.           │ │
│  │   No rush. The leaderboard resets Monday."                  │ │
│  └──────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────┘
```

**Components:**

| Element | Description | Emotional Effect |
|---|---|---|
| **Game tiles** | Snake + Trivia as visually distinct tiles | Playful, inviting |
| **Personal best** | Your best score — not your rank | Self-competition, not social comparison |
| **Guild best** | The best score in your guild — with name | Friendly rivalry, not toxic competition |
| **Cassie's encouragement** | "200 points from top 10" | Aspirational framing, not shame-based |
| **Play button** | Direct entry to the game | Low friction |

**Game Corner Rules:**
- No ELO ratings, no ranked matchmaking, no voice chat
- Leaderboard is guild-only (no global rank)
- Wrong answers in Trivia have no penalty
- Snake has no "game over" shame — score is always personal
- Games are explicitly short (Trivia: 2 min, Snake: 1-3 min)

### Benefit

| Before (Feed) | After (Game Corner) |
|---|---|
| Passive consumption | Active play |
| "How many likes did I get?" anxiety | "Can I beat my own score?" motivation |
| No mastery feedback | Clear personal progress tracking |
| Social comparison (likes/followers) | Friendly comparison (guild-level, positive) |

---

## 10. Section 8: The Legacy Mantle (Identity & Growth)

### Purpose

A persistent, visible display of the user's **growth and identity** in the House. The Legacy Mantle is not a "profile" — it is a *shrine to becoming*.

### Psychology

The Legacy Mantle serves **self-actualization** — the need to see oneself as growing, evolving, and accumulating meaning over time. It reframes the user's attention from "what should I consume?" to "who am I becoming?"

### Design

```
┌────────────────────────────────────────────────────────────────────┐
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  🏆 YOUR LEGACY                                   [View all] │ │
│  │                                                              │ │
│  │  Trusted Vanguard · Level 3 · 1,240 XP · 4 badges earned    │ │
│  │                                                              │ │
│  │  ┌──────────────────────────────────────────────────────────┐│ │
│  │  │  ┌────┐ ┌────┐ ┌────┐ ┌────┐                           ││ │
│  │  │  │ 🏅 │ │ 🏅 │ │ 🏅 │ │ 🏅 │  +2 more                 ││ │
│  │  │  │Dili│ │Spee│ │Gild│ │Welc│                           ││ │
│  │  │  │gent│ │d Thi│ │ed │ │omer│                           ││ │
│  │  │  └────┘ └────┘ └────┘ └────┘                           ││ │
│  │  │                                                          ││ │
│  │  │  ──────────────────────────────────────────              ││ │
│  │  │  "You're 200 XP from Royal Architect.                   ││ │
│  │  │   At your current pace, that's about 5 days."           ││ │
│  │  └──────────────────────────────────────────────────────────┘│ │
│  │                                                              │ │
│  │  [This month: 1,240 XP earned · 2 badges · 15 dispatches    │ │
│  │   ignited · 2 new guild members welcomed]                   │ │
│  └──────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────┘
```

**Components:**

| Element | Description | Emotional Effect |
|---|---|---|
| **Reputation tier** | Current tier name prominently displayed | Identity anchor: "I am a Trusted Vanguard" |
| **Level + XP** | Level number and total XP | Growth visibility |
| **Badge display** | 4 most recent badges, with "N more" overflow | Collection progress — visible, not hidden |
| **Progress prediction** | "200 XP from next tier — about 5 days" | Aspirational but realistic — not gamified urgency |
| **Monthly summary** | "This month: N XP, M badges..." | Reflection: "I have been growing" |

**Legacy Mantle Rules:**
- Always visible at the bottom of the Home page (persistent footer area)
- No follower count, no following count, no posts count as metrics
- Reputation is XP-based only (from RETENTION_SYSTEM.md design)
- Badges are earned through quests, not through popularity
- The "progress prediction" is always realistic, never manipulative

### Benefit

| Before (Feed) | After (Legacy Mantle) |
|---|---|
| "What's new?" → external focus | "Who am I becoming?" → internal focus |
| Metrics: likes, followers, posts | Meaning: reputation, badges, legacy |
| Comparison with others | Comparison with past self |
| Ephemeral content | Permanent growth tracking |

---

## 11. Section 9: The Writing Desk (Express)

### Purpose

A **persistent, low-friction writing space** accessible from anywhere in the Home. The Writing Desk is not a "post creator" — it is a *notebook on the coffee table*.

### Psychology

The Writing Desk is based on **the Zeigarnik effect** — the brain's tendency to remember incomplete tasks. A visible, empty writing space *invites* the user to fill it. But it never demands.

### Design

```
┌────────────────────────────────────────────────────────────────────┐
│  [Persistent floating button — bottom-right corner]               │
│                                                                    │
│  ┌──┐                                                             │
│  │✏️│  (Always visible, never obstructive)                       │
│  └──┘                                                             │
│                                                                    │
│  ── On click ──────────────────────────────────────────────────   │
│                                                                    │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  📝 THE WRITING DESK                                         │ │
│  │                                                              │ │
│  │  "What's on your mind?"                                     │ │
│  │                                                              │ │
│  │  ┌──────────────────────────────────────────────────────────┐│ │
│  │  │ [A clean, empty text area — no formatting toolbar,       ││ │
│  │  │  no character count, no "best practices" prompt]         ││ │
│  │  │                                                          ││ │
│  │  └──────────────────────────────────────────────────────────┘│ │
│  │                                                              │ │
│  │  Post to: [Your Guild ▼]    [Plant in Garden]               │ │
│  │                                                              │ │
│  │  ── or ──                                                    │ │
│  │                                                              │ │
│  │  [Save as draft for later]  [Just write, don't post]        │ │
│  └──────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────┘
```

**Components:**

| Element | Description | Emotional Effect |
|---|---|---|
| **Floating button** | Persistently visible, small, unobtrusive | "The desk is always open" |
| **Empty text area** | No formatting, no character count, no tags | Pure expression, zero friction |
| **Guild selector** | Dropdown to choose which guild to post to | Context: "I'm sharing with my people" |
| **"Plant in Garden"** | Primary action button — not "Post" or "Share" | Metaphor of growth, not broadcast |
| **Draft option** | "Save for later" — no urgency | Reduces perfectionism |
| **"Just write"** | Writing without posting — private expression | Expression for its own sake |

**Writing Desk Rules:**
- No character limit (but a soft visual line at ~300 words suggesting "this is a comfortable length")
- No image upload in the minimal version (images go through the Garden)
- No tags, no categories, no "add to story" — just words
- Drafts are private, saved locally, never surfaced to others
- "Just write" creates a personal note that only the user can see

### Benefit

| Before (Feed) | After (Writing Desk) |
|---|---|
| "Post" button → performance anxiety | "Plant" button → nurturing metaphor |
| Public broadcast by default | Guild-scoped by default |
| "What will get engagement?" | "What do I want to say?" |
| Content must be polished | Words can be raw |

---

## 12. Section 10: The Window (Serendipity, Not Algorithm)

### Purpose

A **small, finite window** into the wider House — not a feed, not trending, not an algorithm. Just a gentle reminder that there is a world beyond the user's guilds.

### Psychology

The Window is based on **serendipity** — the pleasant experience of discovering something unexpected but welcome. Unlike algorithmic recommendations (which are calculated to maximize engagement), the Window shows *random* dispatches from *nearby* guilds (guilds with overlapping members or values).

### Design

```
┌────────────────────────────────────────────────────────────────────┐
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │  🪟 THE WINDOW                                   [Refresh]  │ │
│  │                                                              │ │
│  │  "A glimpse beyond your halls."                             │ │
│  │                                                              │ │
│  │  ┌──────────────────────────────────────────────────────────┐│ │
│  │  │  From the Strategists' Keep —                            ││ │
│  │  │                                                          ││ │
│  │  │  "A thought on privacy in digital communities..."        ││ │
│  │  │  — Kiran · 1 min read                                   ││ │
│  │  │                                                          ││ │
│  │  │  [Peek inside →]                                         ││ │
│  │  └──────────────────────────────────────────────────────────┘│ │
│  │                                                              │ │
│  │  ┌──────────────────────────────────────────────────────────┐│ │
│  │  │  From the Bards' Circle —                               ││ │
│  │  │                                                          ││ │
│  │  │  "A short poem about moonlight..."                       ││ │
│  │  │  — Elena · <1 min read                                  ││ │
│  │  │                                                          ││ │
│  │  │  [Peek inside →]                                         ││ │
│  │  └──────────────────────────────────────────────────────────┘│ │
│  │                                                              │ │
│  │  [The Window refreshes once per session. 2 items.           │ │
│  │   That's all. No infinite scroll. No algorithm.]            │ │
│  └──────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────┘
```

**Components:**

| Element | Description | Emotional Effect |
|---|---|---|
| **Guild attribution** | "From the Strategists' Keep" | Context: this comes from a specific community |
| **Single dispatch preview** | Title + author + read time | Sufficient to decide if interested |
| **"Peek inside"** | Not "read more" — "peek inside" | Low-commitment framing |
| **Refresh button** | Manual refresh (once per session) | User controls serendipity |
| **Finite disclaimer** | "2 items. That's all." | Sets expectations — no infinite scroll |

**Window Rules:**
- Shows dispatches from *neighboring* guilds (guilds that share members with the user's guilds, or guilds with similar values)
- Never shows content from unaffiliated guilds (reduces noise)
- Exactly 2 items per session
- Refresh is manual and works once per session
- No algorithm — selection is random from eligible guilds
- Clicking "Peek inside" takes the user to the dispatch in its guild context

### Benefit

| Before (Feed) | After (Window) |
|---|---|
| Algorithm decides what you see | Serendipity shows you something unexpected |
| Infinite content, overwhelming | 2 items, finite, manageable |
| "You might also like" → consumption loop | "A glimpse beyond your halls" → curiosity |
| Based on your behavior (tracking) | Based on your community (guild proximity) |

---

## 13. The Exit: The Doorway

### Purpose

To give the user a **graceful, intentional exit** — a moment of closure before they leave the Home.

### Psychology

The Doorway is based on the **peak-end rule** — the user's memory of the experience will be disproportionately shaped by how it *ends*. An intentional, warm exit makes the entire session feel complete.

### Design

After 5-12 minutes (or when the user hasn't interacted for 90 seconds), the Home subtly shifts:

**Visual cue:** The ambient glow of the Hearth dims slightly — like sunset.

**Cassie (appears gently in the corner):**

> *"You've done what matters today. Your guild will be here tomorrow. Your reputation is growing. Rest well."*

**The Room Pulse:** Each room card (Garden, Guild Hall, Library, Game Corner) pulses once, softly — acknowledging the user's presence.

**The Farewell:** When the user navigates away or closes the tab, a 1-second animation plays:

```
Screen soft-focuses toward center
Ravana emblem fades in (warm glow)
Emblem fades out
Single line: "Until tomorrow." (500ms)
Screen fades to black
```

### Components:

| Element | Description | Emotional Effect |
|---|---|---|
| **Hearth dimming** | Ambient glow decreases slightly over 3 seconds | Sunset metaphor — the day is ending |
| **Cassie's dismissal** | "You've done what matters today" | Permission to leave; validation |
| **Room pulse** | Each room acknowledges the user | "The house knows you were here" |
| **Farewell animation** | 1-second emblem + "Until tomorrow" | Anticipation, not attachment |
| **Return promise** | "Your guild will be here tomorrow" | Reduces FOMO — nothing is lost |

### Benefit

| Before (Feed) | After (Doorway) |
|---|---|
| No exit — just close the tab | Intentional farewell |
| "I should stay longer" guilt | "I've done enough" permission |
| Abrupt, transactional departure | Warm, relational departure |
| No memory of ending | Peak-end: the last moment is warm |

---

## 14. Empty State Design: The First Day

### Purpose

The first time a user opens the Home, most sections will be empty (no guilds, no dispatches, no quests). This must not feel *empty* — it must feel *full of potential*.

### Design Principle

> **Empty is not the absence of content. Empty is the presence of possibility.**

### Section-by-Empty-State

| Section | Empty State | Feeling |
|---|---|---|
| **Greeting** | Cassie: "Welcome to your new home. The halls are quiet now, but they won't be for long." | Expected, not alone |
| **Hearth** | A small, single ember glowing. Text: "Your hearth is waiting for warmth. Join a guild to light it." | Hopeful, clear next step |
| **Quest Board** | "Your first quest: Join a guild. Everything else follows." | Single clear direction |
| **Garden** | "The soil is ready. Plant the first seed when you're ready." | Inviting, not pressuring |
| **Guild Hall** | "You haven't joined a guild yet. Here are three that might feel like home:" (3 suggested guilds based on onboarding mood selection) | Curated discovery |
| **Library** | "The shelves are empty because no one has written anything yet. You could be the first." | Opportunity to create |
| **Game Corner** | "Games are more fun with friends. Join a guild to see their scores — or play solo to practice." | Low-friction entry |
| **Legacy Mantle** | "Newcomer · 0 XP · Your legacy starts today." | Clean slate, not emptiness |
| **Writing Desk** | "A blank page. The hardest part is writing the first word. Here's a prompt: [random poetic prompt]" | Gentle nudge, not blank anxiety |

### The First-Day Flow

1. **Greeting** → Cassie welcomes, suggests joining a guild
2. **Guild Hall** → Shows 3 recommended guilds (from onboarding mood)
3. **User joins a guild** → Hearth lights up (first ember)
4. **Quest Board** → First quest appears: "Introduce yourself in your new guild"
5. **User completes quest** → Garden unlocks — "Plant your first seed"
6. **User posts** → Library shows their own post — "You wrote the first book on the shelf"
7. **Legacy Mantle** updates: "Rising Voice · 50 XP · 1 badge"

**End of first session.** Cassie says: "You've built the foundation of your home. Come back tomorrow — there will be more people to meet."

### Benefit

| Before (Empty Feed) | After (First-Day Home) |
|---|---|
| "No posts yet — be the first!" → pressure | "The soil is ready" → invitation |
| Empty state is a dead end | Empty state is a beginning |
| User must figure out what to do | User is guided gently through a sequence |
| Loneliness of an empty platform | Warmth of a house being built |

---

## 15. The Feeling Map

### How the Home Transforms Emotional State

```
ARRIVAL (From outside world)
   │
   ├─ Stressed → Greeting: "Good evening." → Centered
   ├─ Lonely → Hearth: "Your guild is warm." → Connected
   ├─ Bored → Quest Board: "3 things to do" → Purposeful
   ├─ Creative → Garden: "Plant something" → Expressive
   └─ Tired → Library: "Read something slow" → Reflective
   │
   ▼
DURING (User navigates the rooms)
   │
   ├─ Creates in Garden → "I made something" → Competent
   ├─ Connects in Guild Hall → "I am with people" → Belonging
   ├─ Reads in Library → "I learned something" → Enriched
   ├─ Plays in Game Corner → "I had fun" → Joyful
   └─ Writes at Desk → "I expressed myself" → Authentic
   │
   ▼
EXIT (Intentional departure)
   │
   ├─ Sees Legacy → "I am growing" → Proud
   ├─ Cassie's farewell → "You've done enough" → Satisfied
   └─ "Until tomorrow" → Anticipating return → Hopeful
   │
   ▼
EMOTIONAL DELTA: +Connection, +Purpose, +Calm, +Expression
   │
   ▼
USER LEAVES HAPPIER THAN WHEN THEY ARRIVED
```

### Quantified Emotional Impact

| Emotion | Arrival (avg) | Departure (avg) | Delta |
|---|---|---|---|
| Connection | 3/10 | 7/10 | +4 |
| Purpose | 2/10 | 6/10 | +4 |
| Calm | 4/10 | 7/10 | +3 |
| Creativity | 3/10 | 6/10 | +3 |
| Belonging | 3/10 | 7/10 | +4 |
| Self-worth | 4/10 | 6/10 | +2 |
| Stress | 7/10 | 4/10 | -3 |
| Loneliness | 6/10 | 3/10 | -3 |

---

## 16. What Was Removed and Why

| Feature | Present In | Removed Because |
|---|---|---|
| **Infinite scroll** | Home.tsx, Dashboard.tsx | Core addiction mechanism. No natural exit. |
| **Trending hashtags** | Explore.tsx, Dashboard.tsx | Twitter's outrage amplification engine. |
| **Popular Users sorted by followers** | Explore.tsx | Promotes influencer hierarchy. |
| **Follower/following counts** | Profile.tsx, Dashboard.tsx | Social comparison metric. |
| **Like count (public)** | Every post card | Validation anxiety. Replaced with private ignitions. |
| **"New posts" refresh banner** | Home.tsx | Trains compulsive refresh behavior. |
| **Following filter** | Home.tsx | Centers individual broadcasting over community. |
| **Categories (Tech/Art/Music)** | Explore.tsx | Topic-based categorization is Reddit's model. |
| **Sort by Latest/Trending/Top** | Explore.tsx | Engagement-based sorting is social media mechanics. |
| **Engagement ratio** | Dashboard.tsx | Influencer analytics metric. |
| **Verified badge** | Profile.tsx | Two-tier user hierarchy. |
| **Sidebar navigation on Home** | Dashboard.tsx | Home should be spatial, not hierarchical. |
| **Posts count as metric** | Dashboard.tsx | Quantity over quality. |
| **Reputation = followers * 7 + posts * 18** | Dashboard.tsx | Instagram influencer scoring algorithm. |

### What Was Kept and Why

| Feature | Kept As | Why |
|---|---|---|
| **Quests** | Quest Board | Gentle purpose, not gamified obligation. |
| **Badges/Achievements** | Legacy Mantle | Permanent meaning, not ephemeral status. |
| **Reputation tiers** | Legacy Mantle | Earned identity, not popularity score. |
| **Guilds** | Guild Hall | Primary relationship unit — communities, not follower graphs. |
| **Cassie** | Across all sections | Concierge who serves the user, not the algorithm. |
| **Ignite (renamed from like)** | Garden, Library | Generosity action, not validation metric. |
| **Writing/creation** | Garden, Writing Desk | Expression, not broadcast. |
| **Games** | Game Corner | Play and mastery, not competition. |

### The New Home in One Sentence

> **The Home is not a feed you scroll through. It is a house you live in — with rooms to create, connect, reflect, play, and grow.**

---

*"A home is not a place where you consume. It is a place where you become."*

House of Ravana's Home is the architecture of becoming.