# Retention System Design — House of Ravana

## Philosophy

**No streaks that punish. No notifications that manipulate. No "you haven't been here in 3 days" guilt.**

Retention in House of Ravana is driven by **earned momentum** — the user returns because their reputation grows, their guild expects them, their legacy expands. The system rewards presence without penalizing absence.

---

## 1. Daily Return Reasons

### 1.1 Daily Quests (3 at a time)

Each day, the system generates **3 short, achievable quests** drawn from the user's actual activity patterns. These reset at midnight.

| Quest Example | XP Reward | Why It Works |
|---|---|---|
| "Respond to 1 dispatch in your guild" | 25 XP | Low friction, community connection |
| "Play 1 round of Trivia" | 15 XP | 2-minute commitment, proven habit loop |
| "Ignite 3 dispatches today" | 10 XP | Encourages appreciation of others' work |
| "Read 1 missive" | 5 XP | Minimal barrier, information habit |
| "Ask Cassie one question" | 10 XP | AI engagement deepens product understanding |
| "Check your reputation tier" | 5 XP | Self-reflection, status awareness |

**Design rules:**
- All 3 quests are completable in under 5 minutes total
- No quest requires publishing content (reduces burnout)
- Quests are personalised based on user behaviour
- Failing to complete a quest has **zero penalty**
- Completing all 3 grants a small bonus (10 bonus XP + "diligent" tag on the day)

### 1.2 Daily Login XP

The user earns XP simply by logging in and viewing the Command Center. This is not a streak — it's a **presence reward**.

| Day Type | XP |
|---|---|
| First login ever | 50 XP |
| Regular login | 10 XP |
| Return after 7+ days away | 25 XP (welcome-back boost) |

**Why this works:** It decouples XP from compulsive behaviour. The user is never punished for missing a day, but every login feels appreciated.

### 1.3 Guild Check-in

If the user has joined a guild, the **first visit to the guild channel** each day triggers a "Check-in" event:
- Notifies 3 most recent guild dispatches
- Shows 1 guild member's achievement from yesterday
- Awards 5 XP for checking in

**Why this works:** The guild becomes the first social touchpoint, not the feed. It shifts the mental model from "what's new" to "who's here."

### 1.4 Cassie's Daily Briefing

Every day, the first time the user opens Cassie (or the Command Center), she delivers a **contextual briefing**:
- "You have 2 unread missives"
- "Your Snake score is 200 points from the top 10"
- "The Innovators' Atelier had 4 new dispatches overnight"
- "You're 65 XP from reaching Trusted Vanguard"

**Why this works:** The briefing is information, not a manipulation. It gives the user a reason to engage based on *their own data*, not an algorithmic suggestion.

---

## 2. Weekly Return Reasons

### 2.1 Weekly Quests (5 at a time)

| Quest Example | XP Reward |
|---|---|
| "Ignite 20 dispatches" | 100 XP |
| "Publish 3 dispatches" | 150 XP |
| "Play 10 games" | 100 XP |
| "Gain 3 new allies" | 200 XP |
| "Help 5 guild members" | 250 XP |
| "Earn 500 XP total this week" | 100 XP (bonus) |

**Design rules:**
- Quests are visible at the start of the week (Monday)
- Progress persists across sessions
- Completing all 5 grants a **weekly badge** ("Diligent" — common rarity)
- Weekly badges stack — earn 4 in a month for a rare variant

### 2.2 Guild Challenges

Each week, the guild leader (or an automated system) sets a **guild-wide challenge**:
- "Most ignitions this week" → top contributor gets a guild-specific badge
- "Highest total XP" → guild banner displayed on leaderboard
- "Best trivia score" → featured in the guild hall

**Why this works:** Guild challenges create a *collective* reason to return. The user isn't just returning for themselves — they're returning for their guild. This is the opposite of addictive social media (which isolates the user in a personalised feed).

### 2.3 Weekly Leaderboard Reset

The **weekly leaderboard** resets every Monday. This creates a natural cadence:
- Users who were close to the top return to try again
- Users who fell off return because the slate is clean
- The weekly top 10 earn a temporary badge visible on their profile

**Why this works:** Weekly resets create *anticipation*, not anxiety. Unlike daily streaks (which induce panic if missed), a weekly reset is a gentle refresh.

### 2.4 Reputation Tier Review

Cassie prompts the user once per week: "Review your reputation progress." This opens a **reputation summary**:
- XP earned this week
- Tiers progressed
- Badges earned
- Comparison to last week

**Why this works:** The user sees their own growth. This is the core retention loop of the product — visible, earned progress.

---

## 3. Monthly Return Reasons

### 3.1 Monthly Achievement

Each month, the system selects **1 monthly achievement** that requires sustained participation:
- "Community Pillar (Month)" — earn 2,000 XP in a month
- "Guild Pillar" — be in the top 5 of your guild's monthly leaderboard
- "Curator's Choice" — one of your dispatches was selected by the editorial team

**Reward:** A **monthly badge** with the month name etched on it. These are collectible — a user who has 12 monthly badges has been here for a year. The badge is visible on the profile permanently.

**Why this works:** Monthly badges are the closest thing to a "legacy artifact" in a digital product. They can't be grinded in a day. They represent real commitment.

### 3.2 Guild Elections / Rotation

Each month, guilds can hold **leadership elections** or **role rotations**:
- Guild leader term limits create natural re-engagement ("I should run next month")
- New leadership means new challenges and cultural direction
- Members who haven't participated in a while receive a "Your guild needs you" missive (not a push notification — a missive they can read when they return)

**Why this works:** Governance is a retention mechanism. If a user feels responsible for a community, they will return. This is the same reason people show up to neighbourhood meetings — not because they're addicted, but because they're accountable.

### 3.3 Reputation Tier Check

Every 30 days, the system evaluates whether the user qualifies for a **reputation tier upgrade**:
- If they've crossed the threshold since the last check, they are promoted
- If they're close, Cassie tells them exactly what they need ("385 XP to Royal Architect — you're on track")
- If they're stagnant, Cassie suggests specific actions ("Try the Strategists' Keep — your commenting patterns match their culture")

**Why this works:** Monthly tier checks create a 30-day engagement cycle. The user thinks "I want to be a Royal Architect by next month" and paces their activity accordingly.

### 3.4 Legacy Snapshot

Once per month, the system generates a **Legacy Snapshot** — a one-page summary the user can share or keep:
- "This month, you earned 1,240 XP"
- "You unlocked the 'Speed Thinker' badge"
- "You were in the top 15% of the Trivia leaderboard"
- "Your best dispatch received 34 ignitions"

**Why this works:** The Legacy Snapshot is a shareable artifact. It acts as organic growth (user shares to friends) and as a personal milestone (user reflects on their month). It converts retention into *documentation*.

---

## 4. How These Fit Together

```
┌─────────────────────────────────────────────────────────────────┐
│                    RETENTION ENGINE                             │
├────────────┬──────────────────┬─────────────────┬───────────────┤
│  DAILY     │  WEEKLY          │  MONTHLY        │  ANTI-PATTERN │
├────────────┼──────────────────┼─────────────────┼───────────────┤
│ 3 quests   │ 5 quests         │ Monthly badge   │ No streaks    │
│ Login XP   │ Guild challenges │ Guild elections │ No guilt      │
│ Guild in   │ Leaderboard rst  │ Tier upgrade    │ No algorithmic│
│ Cassie bf  │ Tier review      │ Legacy Snapshot │ No FOMO       │
│ 5 min max  │ 30 min total     │ 1 hr reflection │ No punishment  │
└────────────┴──────────────────┴─────────────────┴───────────────┘
```

### The Loop

1. **User logs in daily** → completes 3 quick quests (5 min) → earns XP → sees progress toward weekly goals
2. **User returns weekly** → checks guild challenge → sees leaderboard position → completes weekly quests → earns weekly badge
3. **User stays monthly** → eligible for monthly badge → participates in guild governance → receives Legacy Snapshot → shares it → feels ownership

### What This Does NOT Include

| Anti-pattern | Why not |
|---|---|
| **Daily streaks** | Creates anxiety, rewards compulsive behaviour, punishes real life |
| **Push notifications for "x hours since last visit"** | Guilt-based re-engagement is extractive |
| **Algorithmic feed that changes if you don't return** | FOMO is addictive, not respectful |
| **Loss of progress on inactivity** | Punishment for absence reduces long-term trust |
| **"Friends also liked" notifications** | Privacy-invasive and manipulative |
| **Auto-playing content** | Attention-hijacking, not choice-based |

---

## 5. Implementation Priority

### Phase 1 (Now — existing hooks support it)
- Daily quests in Command Center (already have `useDashboardActivityStats`)
- Weekly quests in Command Center (already shown in Dashboard redesign)
- Login XP tracking (already in localStorage)
- Cassie briefing text (already have Cassie component)

### Phase 2 (Needs new hooks)
- Guild check-in system (needs `useGuildCheckin` hook)
- Weekly leaderboard reset tracking
- Monthly achievement badge (needs `useMonthlyAchievement` hook)
- Legacy Snapshot generation (needs `useLegacySnapshot` hook)

### Phase 3 (Needs backend support)
- Guild elections/governance
- Guild-wide challenges
- Reputation tier auto-promotion
- Shareable legacy snapshots (image generation)

---

## 6. Success Metrics

| Metric | Target (30 days) | How to measure |
|---|---|---|
| DAU | +40% | Login events |
| Weekly quest completion rate | >50% of DAU | Quest progress events |
| Monthly badge earn rate | >20% of MAU | Badge assignment events |
| Guild check-in rate | >30% of guild members | Check-in events |
| Legacy Snapshot shares | >10% of monthly actives | Share events |
| Average session length | 8–12 min (healthy) | Session tracking |
| 7-day retained users | >60% | Cohort analysis |