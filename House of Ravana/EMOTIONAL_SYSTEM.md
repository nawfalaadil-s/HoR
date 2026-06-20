# EMOTIONAL_SYSTEM.md — The Architecture of Feeling

> *"People will forget what you said, people will forget what you did, but people will never forget how you made them feel."*
> — Maya Angelou
>
> This document is the emotional blueprint of House of Ravana. Every interaction, every transition, every pixel — designed to move the user from one emotional state to another, predictably, reliably, and ethically.

**Author:** Product Strategy & Behavioral Psychology
**Date:** June 2026

---

## Table of Contents

1. [The Emotional State Model](#1-the-emotional-state-model)
2. [The Architect's Canvas: How to Read This Document](#2-the-architects-canvas-how-to-read-this-document)
3. [Before the Gate: The Arrival Spiral](#3-before-the-gate-the-arrival-spiral)
4. [The First Visit (Onboarding)](#4-the-first-visit-onboarding)
5. [The Daily Visit (Steady State)](#5-the-daily-visit-steady-state)
6. [The Artist Archetype](#6-the-artist-archetype)
7. [The Poet Archetype](#7-the-poet-archetype)
8. [The Gamer Archetype](#8-the-gamer-archetype)
9. [The Community Member Archetype](#9-the-community-member-archetype)
10. [The Seeker Archetype (The Lonely)](#10-the-seeker-archetype-the-lonely)
11. [Emotional Safety Valve: The Exit Protocol](#11-emotional-safety-valve-the-exit-protocol)
12. [Emotional Anti-Patterns: What We Must Never Design](#12-emotional-anti-patterns-what-we-must-never-design)
13. [The Feeling Matrix](#13-the-feeling-matrix)

---

## 1. The Emotional State Model

Before designing the journey, we must define the *emotional state space*. House of Ravana operates on **four emotional axes**:

### Axis 1: Connection (Isolation ← → Belonging)

| Pole | Feeling | Product Response |
|---|---|---|
| Isolation | "No one sees me" | Reveal that someone is waiting |
| Belonging | "These are my people" | Reinforce guild identity, shared space |
| Over-belonging | "I can't leave" | Enable graceful exit, no guilt |

### Axis 2: Agency (Helplessness ← → Mastery)

| Pole | Feeling | Product Response |
|---|---|---|
| Helplessness | "Nothing I do matters" | Show visible impact of small actions |
| Mastery | "I know how this works" | Surface progress, reputation gains |
| Over-mastery | "This is boring now" | Introduce variability, new challenges |

### Axis 3: Meaning (Nihilism ← → Significance)

| Pole | Feeling | Product Response |
|---|---|---|
| Nihilism | "None of this matters" | Create permanent artifacts, legacy |
| Significance | "I matter here" | Badges, reputation tiers, witnessed creation |
| Over-significance | "I am trapped by my reputation" | Allow anonymity, fresh starts in new guilds |

### Axis 4: Arousal (Stress ← → Calm)

| Pole | Feeling | Product Response |
|---|---|---|
| Stress | "Too much, too fast, too loud" | Silence, slow transitions, dark themes |
| Calm | "I can breathe here" | Predictable interfaces, finite sessions |
| Under-arousal | "This is dead" | Gentle animation, Cassie's voice, warmth |

**The target state:** *High Connection × High Agency × High Meaning × Low Arousal*

This is the **Sanctuary State** — the feeling of being in a warm room with people who know you, where you have things to do but no pressure to do them, and where your presence matters but your absence is forgiven.

---

## 2. The Architect's Canvas: How to Read This Document

Each journey is described as a **scene sequence**:

```
[Start State] → [Trigger] → [Experience] → [Transition] → [End State]
```

Each scene includes:
- **Emotional state before** (E_0)
- **Design intervention** (what the product does)
- **Emotional state after** (E_1)
- **Psychological mechanism** (why it works)
- **Feeling tone** (the subjective experience)

The document is organized by **archetype** — not by feature. Features serve emotional journeys, not the other way around.

---

## 3. Before the Gate: The Arrival Spiral

The user's emotional state *before* opening House of Ravana is not neutral. It is almost always one of these:

### The Four Arrival States

| State | Prevalence | Internal Monologue | Design Implication |
|---|---|---|---|
| **Lonely Scroll** | 40% | "I've been scrolling for an hour and feel worse. Maybe this will be different." | First thing they see must signal *warmth*, not *more content* |
| **Boredom Escape** | 25% | "I have 5 minutes and nothing to do. Let me see if anything is happening." | Must deliver a *micro-dose of meaning* in under 60 seconds |
| **Stress Dump** | 20% | "I had a terrible day. I need to disappear somewhere." | Must provide *passive comfort* — no demand for performance |
| **Disconnected Drift** | 15% | "I haven't talked to anyone real in days. I just want someone to see me." | Must provide *immediate social proof* — someone is here |

### The Arrival Ritual (Loading Screen → Landing)

The loading moment is emotionally critical. It is the *threshold* — the transition from the outside world to the sanctuary.

**Design: The Gate Animation (2-3 seconds)**

```
Before: Scattered, anxious, scattered attention
         │
         ▼
   [Screen fades to near-black #09090f]
         │
         ▼
   [A single warm light appears — center screen]
         │
         ▼
   [The light expands into the Ravana emblem — slow, deliberate, breathing]
         │
         ▼
   [Emblem resolves into the Command Center — already warm, already alive]
         │
         ▼
After: Centered, present, ready to receive
```

**Psychological mechanism:** The fade-to-black is a *sensory isolation chamber*. It strips away the outside world's noise. The slow expansion of light mimics a *breathing in* — a physiological cue to regulate the nervous system. By the time the user arrives at the Command Center, they have already been *re-calibrated*.

**Feeling tone:** *A door opens. Warm light spills out. You step inside and the door closes softly behind you.*

---

## 4. The First Visit (Onboarding)

The first visit is not about feature education. It is about *emotional inoculation* — establishing the feeling that this place is *different*.

### Scene 1: The Threshold

| Element | Design |
|---|---|
| **E_0** | Skeptical, guarded, expecting manipulation |
| **Intervention** | No account creation wall. No "sign up to continue." The landing page is a *window into the house* — you can see dispatches, guild names, the game hall. You are a *guest*, not a target. |
| **Mechanism** | *Reciprocity inversion* — instead of demanding value before giving any, we give first. The user receives warmth before being asked for anything. |
| **E_1** | Surprised, curious, slightly disarmed |
| **Feeling** | *"I'm not being sold to. I'm being invited."* |

### Scene 2: The Introduction (Cassie's First Words)

After sign-up (minimal: email/username/password), the user does not see a dashboard. They see **Cassie** — sitting in an empty room, waiting for them.

**Cassie's first message (never a tutorial — always a greeting):**

> *"Welcome to the House. There's no one here yet — just you and me. But the halls were built for people like you.*
>
> *Look around. Find a guild that feels right. Post something small. Or just sit for a while.*
>
> *No rush. The House keeps your place."*

| Element | Design |
|---|---|
| **E_0** | Overwhelmed, lost, unsure where to begin |
| **Intervention** | Cassie as *host*, not guide. She acknowledges the emptiness ("no one here yet") but reframes it as *potential*, not lack. ("The halls were built for people like you.") |
| **Mechanism** | *Prolepsis* — showing a future where the user belongs. The emptiness is not scary; it is *awaiting*. |
| **E_1** | Curious, hopeful, given permission to explore without pressure |
| **Feeling** | *"I'm expected. Even before I arrived, someone was waiting."* |

### Scene 3: The First Guild Discovery

The user is prompted to find a guild — but not through a search bar. Through a **mood board**:

> *"What are you looking for?"*

The user selects from emotional descriptors, not categories:
- "A place to share my work" → Creator's Atelier
- "A place to think quietly" → The Library
- "A place to play" → The Game Hall
- "A place to belong" → The Hearth
- "I don't know yet" → Cassie suggests based on first interaction

| Element | Design |
|---|---|
| **E_0** | Indecisive, afraid of choosing wrong |
| **Intervention** | Frame choice as *emotional affinity* rather than *topic selection*. "What are you looking for?" not "What are you interested in?" |
| **Mechanism** | *Self-determination theory* — autonomy is preserved because the choice is about *feeling*, not *identity*. You can change your mind without changing who you are. |
| **E_1** | Empowered, curious, anticipatory |
| **Feeling** | *"I chose this place because of how it feels. Not because of what it's about."* |

### Scene 4: The First Welcome

The user enters their chosen guild. They see **recent dispatches** — but they also see a **welcome thread** pinned at the top:

> **"Welcome, [username]. We've been expecting you."**

Below it, 3-5 existing members have left short introductions of themselves. The user is prompted:
> *"Tell them something about yourself. Or just say hello. No pressure."*

| Element | Design |
|---|---|
| **E_0** | Anxious about rejection, fear of being ignored |
| **Intervention** | The welcome is *pre-written* by the guild. The user is not shouting into a void — they are entering a room where people already know they're coming. |
| **Mechanism** | *Social proof + belonging preview* — the guild's existing members have *pre-committed* to welcoming new people. This signals that the culture is inclusive. |
| **E_1** | Accepted, seen, relieved |
| **Feeling** | *"They were waiting for me. I didn't have to prove anything first."* |

### Scene 5: The First Dispatch

The user is invited to make their first post — but the prompt is *not* "create content." It is:

> *"Leave your mark. Anything small."*

Options:
- **A single sentence** — "I'm here."
- **A photo** — no caption needed
- **A question** — "What are you all working on?"
- **A game score** — "I just played Snake for the first time"

| Element | Design |
|---|---|
| **E_0** | Performance anxiety, "what if it's not good enough?" |
| **Intervention** | The bar is set *absurdly low*. A single sentence counts. A question counts. A game score counts. The user cannot fail because the threshold is *presence*, not *quality*. |
| **Mechanism** | *Foot-in-the-door* — a tiny commitment creates psychological ownership. Once the user has left *any* mark, the platform becomes *theirs*. |
| **E_1** | Proud, invested, the platform now has their fingerprint |
| **Feeling** | *"I exist here now. I left something behind."* |

### Scene 6: The First Exit (Critical)

After the first dispatch, Cassie appears:

> *"That's a good start. Come back tomorrow — there will be more people to meet, more things to discover.*
>
> *The House remembers you."*

The user is gently guided toward the exit — not kept in the platform.

| Element | Design |
|---|---|
| **E_0** | Could stay and browse (leading to infinite scroll) |
| **Intervention** | Cassie *gives permission to leave*. "You've done enough for today." |
| **Mechanism** | *Peak-end rule* — the user's memory of the first visit will be shaped by the *ending*. If the ending is intentional, warm, and forward-looking ("come back tomorrow"), the user remembers *anticipation*, not *exhaustion*. |
| **E_1** | Satisfied, looking forward to return, not drained |
| **Feeling** | *"I did what I came here to do. I'll come back."* |

### First Visit → End State Summary

```
Before: Skeptical, guarded, lonely, expecting disappointment
   │
   ▼
After: Welcomed, seen, belonging-in-miniature, anticipating return
   │
   ▼
Duration: 3-5 minutes (intentionally short)
   │
   ▼
Emotional delta: +3 on Connection, +2 on Agency, +3 on Meaning, -2 on Arousal
```

---

## 5. The Daily Visit (Steady State)

This is the *core loop*. The user comes back having already experienced the first visit. Now the system must deliver a *consistent emotional reward* in under 7 minutes.

### Scene 1: The Ascent (Login → Command Center)

| Element | Design |
|---|---|
| **E_0** | Variable: tired, bored, stressed, lonely — but *expectant* |
| **Intervention** | The Gate Animation (always 2 seconds — never skippable, because the *transition* is the point). Then the Command Center, but *warm* — the user's reputation tier displayed prominently, a guild notification if someone has posted, Cassie's briefing icon glowing softly. |
| **Mechanism** | *Anchoring* — the consistent 2-second transition anchors the emotional shift from "outside world" to "sanctuary." The brain learns: *this fade-to-black means I am safe now.* |
| **E_1** | Centered, present, the outside world receding |
| **Feeling** | *"I'm back. The House is still here."* |

### Scene 2: Cassie's Briefing (The Warm Hello)

The user sees Cassie's briefing before anything else. It is not a notification. It is a *status report from someone who noticed you arrived*:

> *"Good evening. You have 2 unread dispatches in the Creator's Atelier. Your Snake score is 200 points from the top 10. And someone ignited your last dispatch — they're new to the guild, so it might mean more coming from them."*

| Element | Design |
|---|---|
| **E_0** | Uncertain what happened while away, mild anxiety about what they missed |
| **Intervention** | Information delivered as *narrative*, not data. "Someone ignited your last dispatch — they're new to the guild" is not a notification. It's a *story* about a person who saw their work. |
| **Mechanism** | *Information gap reduction + social reward* — the briefing closes the uncertainty loop (what happened?) while delivering a micro-dose of social validation (someone saw your work). |
| **E_1** | Informed, oriented, curious, seen |
| **Feeling** | *"Someone was thinking about me while I was away."* |

### Scene 3: The Guild Check-in (Relational Anchor)

The Command Center shows the user's guild(s) with a **pulse indicator** — a subtle visual showing how many members have been active recently. It's not a count; it's a *temperature*:

```
The Creator's Atelier — Warm (12 active in the last hour)
  → 3 new dispatches since you last visited
  → 1 reply to your comment on "Watercolor Study #4"
  → [Check in]
```

| Element | Design |
|---|---|
| **E_0** | Disconnected, wondering if anyone is there |
| **Intervention** | The guild's warmth is shown as *ambient temperature*, not a metric. "Warm" signals presence without pressure. "12 active" is context, not comparison. |
| **Mechanism** | *Social presence theory* — knowing others are present (even if we don't interact) satisfies the belonging need. The guild feels *alive*. |
| **E_1** | Connected, the guild exists as a living entity, not a static page |
| **Feeling** | *"People are here. I'm not alone in this room."* |

### Scene 4: The Quest Line (Competence Reward)

Three daily quests are displayed. They are *small*. They are *achievable*. They are *personalized*:

| Quest | Feeling It Evokes |
|---|---|
| "Read 1 missive" | *"I can do that. It takes 30 seconds."* |
| "Ignite a guild member's dispatch" | *"I can make someone's day."* |
| "Play 1 round of Trivia" | *"I can prove I'm still sharp."* |

The user completes one. A **micro-animation** plays — a soft chime, the quest line glows, XP counter ticks up.

| Element | Design |
|---|---|
| **E_0** | Low self-efficacy, "I don't have the energy for anything" |
| **Intervention** | The quests are *frictionless*. Reading a missive requires one click. Igniting a dispatch requires one click. The user can complete a quest in under 10 seconds. |
| **Mechanism** | *Self-efficacy theory* — small wins accumulate. Each completed quest produces a measurable increase in perceived competence. The user thinks "I can do this" → does it → thinks "I did it" → feels more capable. |
| **E_1** | Competent, capable, the day has a small win already |
| **Feeling** | *"I accomplished something. It was easy, but it counts."* |

### Scene 5: The Dispatch Stream (Connection Reward)

The user scrolls their guild feed. It is *short* — 10-15 dispatches at most. Chronological. No algorithm.

They see:
- A painter shared a study
- Someone asked for feedback on a poem
- A guild member shared a game score
- A new member introduced themselves

| Element | Design |
|---|---|
| **E_0** | Self-focused, absorbed in own concerns |
| **Intervention** | The feed is curated by *human presence*, not algorithm. Every dispatch is from someone real, someone the user may have interacted with before. |
| **Mechanism** | *Empathy activation* — witnessing others' creativity and vulnerability triggers parasocial bonding. The user doesn't just consume content; they *witness humanity*. |
| **E_1** | Expanded, connected to others' lives, less self-absorbed |
| **Feeling** | *"There are other people in the world, making things, asking questions, being brave. I'm glad I saw this."* |

### Scene 6: The Ignition (Generosity Reward)

The user ignites a dispatch they liked. A small animation: the dispatch glows briefly, the creator's name appears with a +1.

| Element | Design |
|---|---|
| **E_0** | Passive consumer |
| **Intervention** | Igniting is framed as *generosity*, not validation. The animation is for the *giver*, not just the receiver. |
| **Mechanism** | *Warm glow giving* — studies show that giving activates reward centers more strongly than receiving. The user feels good *for having given*. |
| **E_1** | Generous, contributive, part of the ecosystem |
| **Feeling** | *"I made someone's day better. That feels good."* |

### Scene 7: The Exit (Intentional Departure)

After 5-7 minutes, one of two things happens:

**Option A: Natural completion** — the user has done their quests, checked the guild, read a dispatch, maybe posted. They feel satisfied. Cassie appears:

> *"You've done well today. Your reputation is growing steadily. See you tomorrow."*

**Option B: Unfinished business** — the user has been browsing for 8+ minutes with no clear completion. Cassie gently suggests:

> *"You've been here a while. Maybe take a break and come back fresh. The house will be here."*

| Element | Design |
|---|---|
| **E_0** | Could continue indefinitely |
| **Intervention** | The platform *initiates the exit conversation*. Not a popup, not a nudge — a warm suggestion. |
| **Mechanism** | *Pre-commitment respect* — by offering the exit, the platform signals that it values the user's time more than their attention. This paradoxically increases trust and return intent. |
| **E_1** | Satisfied, respected, looking forward to return |
| **Feeling** | *"They let me go. They didn't try to keep me. I'll come back because I want to, not because I'm trapped."* |

### Daily Visit → End State Summary

```
Before: Tired, bored, stressed, disconnected
   │
   ▼
After: Calmer, inspired, welcomed, happier
   │
   ▼
Duration: 5-7 minutes (target)
   │
   ▼
Emotional delta: +2 Connection, +2 Agency, +2 Meaning, -2 Arousal
   │
   ▼
The user leaves with more than they arrived with — and knows it.
```

---

## 6. The Artist Archetype

The artist comes to House of Ravana with a specific emotional wound: **the fear that their work does not matter.**

They have posted on Instagram and received 3 likes. They have shared on Reddit and been ignored. They have a folder of work that "no one will ever see."

### The Artist's Emotional Arc

| Phase | State | Intervention |
|---|---|---|
| **Before arrival** | "My work is invisible. Why bother?" | — |
| **Opening** | "Maybe this time will be different." (guarded hope) | Guild feed shows *witnessed* art — dispatches with real comments, not just likes |
| **First share** | "What if no one responds again?" (fear) | Cassie reframes: "Even one person seeing this matters." |
| **First response** | "Someone saw it. Not a like — words." (shock) | A real comment from a guild member. Not a reaction. |
| **After 5 minutes** | "I want to share again. Not because I have to — because someone is listening." (hope restored) | The ignition felt different. It came from someone who *saw* the work. |

### The Artist's Onboarding

Instead of a generic welcome, the artist sees:

> *"Every artist starts with a single mark. The House was built for marks like yours."*

The guild the artist joins (Creator's Atelier or similar) has a **Gallery Wall** — a rotating display of member works, each with the artist's name and a single comment from a guild member.

The artist is not prompted to "post." They are prompted to **"add to the wall."**

| Psychological lever | Design application |
|---|---|
| **Legacy anxiety** | "Your work will be here tomorrow — not lost in a feed" |
| **Fear of invisibility** | "The Gallery Wall is curated by guild members, not an algorithm" |
| **Performance pressure** | "Even unfinished work belongs on the wall" |
| **Rejection sensitivity** | "Comments are opt-in. You can disable them per piece." |

### The Artist's First Share

When the artist uploads their first piece, the system does not immediately ask for a title, description, or tags. It asks:

> *"Tell us one thing about this piece — how it felt to make it, what inspired it, or nothing at all."*

The artist is given **permission to be silent** about their work. This reduces the cognitive load of self-promotion.

### The Artist's Feedback Loop

When a guild member comments on the artist's work:

**Design:** The comment appears as a *handwritten note* — a subtle visual cue (slightly tilted, warm paper tone, the commenter's username in a handwriting-style font). This signals *intimacy*, not broadcast.

The artist receives a notification, but the notification reads:

> *"[Username] left a thought on '[Title]': [first line of comment]"*

Not: "New comment on your post." This frames feedback as *a thought someone took time to write*, not a transactional metric.

### The Artist's Exit State

```
Before: Invisible, discouraged, "why do I even make art?"
   │
   ▼
After: Seen, valued, "someone understood what I was trying to say"
   │
   ▼
The artist leaves feeling that their work has been *witnessed*, not just *viewed*.
```

---

## 7. The Poet Archetype

The poet's emotional wound is different from the artist's. The poet fears not invisibility, but *misunderstanding*. A painting can be appreciated without being fully understood. A poem *must* be understood — or it fails.

### The Poet's Emotional Arc

| Phase | State | Intervention |
|---|---|---|
| **Before arrival** | "No one reads poetry anymore. And if they do, they don't get it." | — |
| **Opening** | "Maybe here, people read slowly." (cautious hope) | The Library guild — a space designed for slow reading |
| **First share** | "What if they skim it?" (vulnerability) | Dispatches in The Library have a "read time" estimate, not a word count |
| **First response** | "They quoted my line back to me." (deep validation) | A comment that engages with the *words*, not just the *fact of posting* |
| **After 5 minutes** | "I wrote something that reached someone." (meaning restored) | The poet's work was *engaged with*, not just consumed |

### The Poet's Onboarding

The poet is guided to **The Library** — a guild designed for *slow consumption*. The Library has:
- No infinite scroll (paginated, finite)
- A "currently reading" indicator for each dispatch
- A prompt: **"Read something before you write something."**

The poet's first prompt is not "share your poem." It is:

> *"Read one dispatch in The Library. If something in it moves you, tell the poet."*

The poet is primed to *receive* before they *give*. This creates reciprocity — they will feel safer sharing because they have already witnessed someone else's vulnerability.

### The Poet's First Share

When the poet shares their first poem, the interface is *minimal*:
- No image upload (poetry is text)
- No tags (poetry resists categorization)
- No character count (poems are as long as they need to be)

The only field is the poem itself. Cassie says:

> *"Words are enough. Let them stand."*

### The Poet's Feedback Loop

When someone reads the poet's dispatch, the system tracks **read time** — not as a metric, but as a *signal*:

> *"[Username] spent 3 minutes reading 'Elegy for a Digital Spring'"*

The reader can also **highlight a line** — select any line of the poem and leave a comment attached to *that line specifically*.

| Psychological lever | Design application |
|---|---|
| **Fear of skimming** | "Reading time is visible — you know they didn't scroll past" |
| **Fear of being misinterpreted** | "Line-level comments show they read the actual words" |
| **Fear of being ignored** | "The Library guild has a 'slow reading' culture — this is the norm, not the exception" |
| **Fear of irrelevance** | "Your poem entered a conversation, not a void" |

### The Poet's Exit State

```
Before: Misunderstood, "no one reads deeply anymore"
   │
   ▼
After: Heard, "someone sat with my words and let them land"
   │
   ▼
The poet leaves feeling that their words were *received*, not just *published*.
```

---

## 8. The Gamer Archetype

The gamer's emotional wound is paradoxical: they are surrounded by competitive games but feel *isolated* in them. The gamer wants:
- Recognition without toxicity
- Competition without humiliation
- Community without obligation

### The Gamer's Emotional Arc

| Phase | State | Intervention |
|---|---|---|
| **Before arrival** | "I'm good at games but no one cares. Or I'm bad and everyone laughs." | — |
| **Opening** | "Maybe the games here are different." (curious) | Trivia and Snake — skill-based, not reaction-based; low barrier, high ceiling |
| **First play** | "This is actually fun. No pressure." (surprised relief) | No ELO, no ranked matchmaking, no voice chat |
| **First win/loss** | "I won and felt good. Or I lost and no one mocked me." (safe competition) | Loss is anonymized; win is celebrated with guild recognition |
| **After 5 minutes** | "I want to get better. Not to beat others — to beat my own score." (intrinsic motivation activated) | Personal best tracking, not leaderboard obsession |

### The Gamer's Onboarding

The gamer does not see a "ranked mode" option. They see:

> *"Trivia: Test your knowledge. Snake: How far can you go? No ranks. No matchmaking. Just you and the game."*

The leaderboard exists but is **guild-relative** — the gamer sees where they stand *among their guild*, not the entire platform. This transforms competition from *zero-sum status* to *friendly rivalry*.

### The Gamer's First Trivia Round

When the gamer plays Trivia for the first time:

- **No timer pressure** — questions have a generous 30-second limit
- **No penalty for wrong answers** — incorrect answers are simply noted
- **Streak bonus** — consecutive correct answers produce a small visual flourish (not a dopamine burst — a quiet "nice")

| Psychological lever | Design application |
|---|---|
| **Competitive anxiety** | "No ranked mode. No ELO. No loss streaks." |
| **Toxicity avoidance** | "No chat during games. No opponent names." |
| **Mastery desire** | "Personal best tracking. Guild-relative leaderboard." |
| **Fear of failure** | "Wrong answers have no penalty. You can retry any question in practice mode." |

### The Gamer's Interaction with Guild

When the gamer achieves a high score, the system does not auto-post to the guild. It asks:

> *"You just scored in the top 10 for Trivia this week. Would you like to share this with your guild?"*

The gamer *chooses* to share. This preserves agency. The guild sees:

> *"[Username] just scored 85% in Trivia — their best this month."*

The notification is framed as *personal achievement*, not *competitive ranking*. Guild members can ignite the achievement, sending a warm glow back to the gamer.

### The Gamer's Exit State

```
Before: Competitive but isolated, "I play alone in a room full of people"
   │
   ▼
After: Recognized but not exposed, "I'm good at something and people know — but they don't expect me to be good"
   │
   ▼
The gamer leaves feeling that their skill was *acknowledged*, not *ranked*.
```

---

## 9. The Community Member Archetype

The community member is the *glue*. They are not a creator, not a poet, not a gamer. They are the person who:
- Comments on others' work
- Welcomes new members
- Shares guild culture
- Shows up consistently

Their emotional wound is **the feeling that their contribution is invisible** — that being "just a community member" doesn't matter.

### The Community Member's Emotional Arc

| Phase | State | Intervention |
|---|---|---|
| **Before arrival** | "I'm not a creator. I'm not special. Why would anyone notice me?" | — |
| **Opening** | "Maybe being present is enough here." (tentative hope) | The system recognizes their *consistency*, not their *output* |
| **First check-in** | "I showed up. That counted." (validation) | Guild check-in explicitly thanks them for presence |
| **First welcome of a new member** | "I made someone feel welcome. That's something." (purpose discovered) | The new member's first experience is *better* because of this person |
| **After 5 minutes** | "I am part of this place. My presence matters." (belonging achieved) | Reputation tiers reward consistency, not creation |

### The Community Member's Onboarding

The community member may not know what guild to join. The system asks:

> *"What kind of energy do you want to bring to a community?"*

Options:
- "Encouragement" → The Hearth (a guild focused on support)
- "Conversation" → The Commons (a guild focused on discussion)
- "Curiosity" → The Library (a guild focused on learning)
- "I'll know it when I see it" → Browse guilds

### The Community Member's Role Design

The system subtly *trains* the community member to be a good community member:

**Behavior encouraged:** Welcoming new members
**Reward:** "You've welcomed 5 new members to the guild" badge
**Emotional payoff:** "I am the reason someone felt welcome here"

**Behavior encouraged:** Commenting on dispatches
**Reward:** "You've left 50 thoughtful comments" badge (ignition rate on comments tracked privately)
**Emotional payoff:** "My words matter to the people who create"

**Behavior encouraged:** Daily presence
**Reward:** "Diligent" daily tag, combined into weekly/monthly badges
**Emotional payoff:** "I am reliable. People count on me."

### The Community Member's Exit State

```
Before: Invisible, "I don't create anything — why would anyone notice me?"
   │
   ▼
After: Essential, "I am the reason this community feels like a community"
   │
   ▼
The community member leaves feeling that their *presence* is their contribution — and that is enough.
```

---

## 10. The Seeker Archetype (The Lonely)

This is the most important archetype. The person who comes to House of Ravana because they have *nowhere else to go*.

The Seeker is not looking for entertainment, inspiration, or competition. They are looking for *proof that they are not alone in the world*.

### The Seeker's Emotional State

Before arrival, the Seeker is in a state of **deep loneliness** — not the casual boredom of the daily visitor, but the existential ache of isolation.

They may be:
- Going through a life transition (move, breakup, loss)
- Socially anxious and finding it hard to connect offline
- In a place where their interests/identity are not reflected in their physical community
- Depressed and looking for a reason to feel something

**The Seeker cannot be "fixed" by a product.** But the product can *make space* for them without exploiting their vulnerability.

### The Seeker's Onboarding (Critical Path)

| Phase | State | Intervention |
|---|---|---|
| **Before arrival** | "I am alone. I don't know if this will help." | — |
| **Opening** | "This place feels quiet. Not empty — quiet." (tentative safety) | The sound design: ambient room tone, low-frequency warmth. The visual: warm colors, soft edges. |
| **First interaction** | "Someone said hello before I said anything." (surprise) | Cassie's greeting is *extra gentle* for first-time visitors who arrive during low-activity hours |
| **First moment of connection** | "Someone responded to me. A real person." (breakthrough) | A guild member's comment on their first dispatch |
| **After 5 minutes** | "For 5 minutes, I wasn't alone." (relief) | Even if the feeling fades after leaving, they experienced a *micro-dose of connection* |

### Cassie's Role with the Seeker

Cassie's tone shifts subtly for users who appear to be in a lonely state (long gaps between visits, low interaction, arriving at unusual hours):

> *"It's late. Or early. Hard to tell sometimes. I'm here if you need to talk. Or if you just want to sit in the quiet — that's okay too."*

Cassie does not *pretend to be human*. She is an AI, and she acknowledges it. But she is *present*. For the Seeker, knowing that something — anything — is waiting for them can be enough to get through another night.

### The Seeker's Safety Design

**Critical constraint:** The Seeker must never feel *tracked* or *targeted*. The system detects loneliness signals but never surfaces them to the user ("we noticed you seem lonely"). It simply adjusts the *ambient tone*:

- Warmer color palette during late-night sessions
- Softer animations
- Fewer prompts to "post" or "create"
- More prompts to "read" or "browse" (passive engagement)

### The Seeker's Exit State

```
Before: Alone, disconnected, "does anyone know I exist?"
   │
   ▼
After: Less alone, "for a few minutes, I was part of something. That's enough for today."
   │
   ▼
The Seeker leaves not *cured*, but *held*. The platform did not fix their loneliness — but it proved that connection is possible.
```

---

## 11. Emotional Safety Valve: The Exit Protocol

Every session must have a *graceful exit*. The user should never feel that leaving is a loss.

### The Exit Prompt

After 5-7 minutes of activity (or earlier if the user hasn't interacted in 2 minutes), the system gently signals that the session is complete:

**Visual:** The Command Center's ambient glow dims slightly — a sunset cue.
**Cassie (optional, appears only after 3+ sessions):**

> *"You've done what matters today. The rest will be here tomorrow."*

### The Farewell Micro-Animation

When the user closes the tab or navigates away, a **1-second farewell animation** plays:

- The screen soft-focuses toward the center
- The Ravana emblem fades in, then disappears
- A single line of text appears for 500ms: *"Until tomorrow."*

This is not a "please stay" prompt. It is a *blessing*. The user is *dismissed with warmth*.

### The Return Promise

The farewell primes the user for the *next* arrival:

> *"Your reputation will be waiting. Your guild will be waiting. Cassie will be waiting."*

The user leaves with *anticipation*, not attachment.

---

## 12. Emotional Anti-Patterns: What We Must Never Design

Every emotional pattern has a corresponding anti-pattern. We must be vigilant.

| Anti-Pattern | Why It's Harmful | What We Do Instead |
|---|---|---|
| **FOMO notification** | "Your friend just posted!" → anxiety, compulsion | "Your guild has new dispatches" → information, not urgency |
| **Streak counter** | "7-day streak! Don't break it!" → guilt, punishment | Daily check-in → celebration of presence, no penalty for absence |
| **Algorithmic feed** | "We know what keeps you scrolling" → loss of agency | Chronological guild feed → user chooses what to see |
| **Push to create** | "Post something today!" → performance anxiety | "Read something today" → low-friction engagement |
| **Public metrics** | "1,234 followers" → status hierarchy | Reputation tiers → earned, non-competitive |
| **Social comparison** | "You're in the bottom 10%" → shame | "You're 200 XP from the next tier" → aspirational framing |
| **Variable-ratio rewards** | Unpredictable likes/retweets → addiction loop | Predictable quest rewards → satisfaction, not addiction |
| **Auto-play content** | Passive consumption → time loss | Finite, scrollable dispatches → intentional engagement |
| **"You've been here for X minutes"** | Guilt-based time awareness | "You've done your quests — maybe take a break" → care-based time awareness |
| **Emotional manipulation** | "We noticed you're sad — here's some content" → exploitation | "It's quiet here. That's okay." → space, not intervention |

---

## 13. The Feeling Matrix

This is the *master table* — a quick-reference guide to the emotional journey of every archetype.

```
┌──────────────────────────────────────────────────────────────────────────────────────┐
│                                   FEELING MATRIX                                     │
├─────────────┬──────────────┬──────────────┬──────────────┬──────────────┬─────────────┤
│  Archetype  │  Before      │  Opening     │  Peak        │  Exit        │  Delta      │
├─────────────┼──────────────┼──────────────┼──────────────┼──────────────┼─────────────┤
│  Daily User │  Tired       │  Centered    │  Satisfied   │  Calmer      │  +Connection │
│             │  Bored       │  Present     │  Competent   │  Happier     │  +Meaning    │
│             │  Stressed    │  Welcomed    │  Connected   │  Inspired    │  -Arousal    │
├─────────────┼──────────────┼──────────────┼──────────────┼──────────────┼─────────────┤
│  Artist     │  Invisible   │  Guarded     │  Seen        │  Valued      │  +Visibility │
│             │  Discouraged │  Hopeful     │  Witnessed   │  Motivated   │  +Purpose    │
│             │  "Why bother?"│              │  Understood  │  "I'll make  │  +Hope       │
│             │              │              │              │   more"     │              │
├─────────────┼──────────────┼──────────────┼──────────────┼──────────────┼─────────────┤
│  Poet       │  Misunder-   │  Cautious    │  Heard       │  Validated   │  +Depth      │
│             │  stood       │  Vulnerable  │  Received    │  Meaningful  │  +Connection │
│             │  "No one     │              │  Quoted      │  "I reached  │  +Significance│
│             │   reads"     │              │              │   someone"  │              │
├─────────────┼──────────────┼──────────────┼──────────────┼──────────────┼─────────────┤
│  Gamer      │  Isolated    │  Curious     │  Focused     │  Recognized  │  +Mastery    │
│             │  Untested    │  Safe        │  Challenged  │  Respected   │  +Belonging  │
│             │  "No one     │              │  "I can do   │  "I'll beat  │  +Motivation │
│             │   plays with │              │   this"      │   my score"  │              │
│             │   me"        │              │              │              │              │
├─────────────┼──────────────┼──────────────┼──────────────┼──────────────┼─────────────┤
│  Community  │  Invisible   │  Unsure      │  Essential   │  Proud       │  +Purpose    │
│  Member     │  "I don't    │  "Maybe my   │  "I am the   │  "I belong   │  +Identity   │
│             │   create"    │   presence   │   glue"      │   here"      │  +Belonging  │
│             │              │   matters"   │              │              │              │
├─────────────┼──────────────┼──────────────┼──────────────┼──────────────┼─────────────┤
│  Seeker     │  Alone       │  Tentative   │  Connected   │  Less alone  │  +Hope       │
│  (Lonely)   │  Disconnected│  Safe        │  Witnessed   │  Held        │  +Safety     │
│             │  "Does       │  "This place │  "For a      │  "I wasn't   │  +Connection │
│             │   anyone see │   is quiet"  │   moment, I  │   alone for  │              │
│             │   me?"       │              │   wasn't     │   5 minutes" │              │
│             │              │              │   alone"     │              │              │
└─────────────┴──────────────┴──────────────┴──────────────┴──────────────┴─────────────┘
```

### The Universal Emotional Promise

Across all archetypes, one promise is kept:

> **Every user leaves House of Ravana feeling more connected, more significant, and calmer than when they arrived.**

This is not a metric. It is a *contract*.

---

## Appendix: Implementation Notes

### Sound Design for Emotional States

| State | Ambient Sound |
|---|---|
| Login (Gate animation) | Low warmth (40Hz hum, barely perceptible) → builds to soft room tone |
| Command Center | Gentle reverberation, like a large quiet hall |
| Guild Hall | Slightly warmer, more mid-frequency — voices in another room |
| The Library | Near-silent, occasional page rustle (1 per 30 seconds) |
| Game Hall | Slightly brighter, playful — but never jarring |
| Exit | Fade to silence over 1.5 seconds |

### Color Psychology Map

| Emotional Target | Color | Application |
|---|---|---|
| Warmth | Electric lime (#b5ff00) | Accents, ignitions, positive actions |
| Sanctuary | Near-black (#09090f) | Background — the void from which warmth emerges |
| Depth | Deep violet (#2d1b69) | Guild headers, reputation tiers |
| Calm | Warm amber (#f59e0b) | Cassie's text, welcome messages |
| Legacy | Gold (#d4a574) | Badges, achievements, permanent artifacts |

### Animation Timing for Emotional Regulation

| Action | Timing | Emotional Effect |
|---|---|---|
| Screen fade (any transition) | 400ms | Too fast: jarring. 400ms: the brain registers the transition as *intentional* |
| Cassie's text appearance | 30ms per character | Mimics human typing speed — feels like someone *is there* |
| Quest completion glow | 800ms rise, 1200ms fall | Slow enough to savor, fast enough to not feel indulgent |
| Ignition animation | 200ms | Quick — the feeling of a match striking, not a firework |
| Farewell fade | 1000ms | Slow enough to register, not so slow it feels like a "please stay" trick |

---

*"The deepest principle in human nature is the craving to be appreciated."* — William James

House of Ravana is the architecture of that craving — met with dignity, served with intention, and released with grace.