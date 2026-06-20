# ONBOARDING_V1 — House of Ravana

**Goal:** New users understand House of Ravana in under 2 minutes.  
**Flow:** Welcome → Create Profile → Choose Interests → First Post → Explore Community → Finish

---

## Step 1: Welcome

**Action:** Read and tap "Let's go"

**Screen:**
> **Welcome to House of Ravana**
>
> A creative home for makers, thinkers, and storytellers.
> No algorithms. No ads. No data sold.
>
> *"I'm Cassie, your guide. Let's get you settled."*

**Button:** `"Let's go →"` / `"Skip and explore"`

**Time:** 15s

---

## Step 2: Create Profile

**Action:** Enter display name

**Screen:**
> **Make this space yours**
>
> | Field | Placeholder | Required |
> |-------|-------------|----------|
> | Display name | What should we call you? | Yes |
> | Bio | A line about yourself | No |
>
> Avatar: Tap to add photo (optional)

**Button:** `"Continue →"` (enabled when name filled) / `"Skip"`

**Time:** 30s

---

## Step 3: Choose Interests

**Action:** Tap 3+ interests

**Screen:**
> **What draws you in?**
>
> Pick a few things you love. We'll find your people.
>
> `Writing` `Art` `Music` `Code` `Philosophy` `Science` `Games` `Trivia`
> `Books` `Community` `Mentorship` `Mindfulness` `Ideas` `Design` `Photography`
>
> (3 selected — min 3, max 8)

**Button:** `"Find my circles →"` (enabled at 3+) / `"Skip"`

**Time:** 20s

---

## Step 4: First Post

**Action:** Write one sentence

**Screen:**
> **Plant something small**
>
> Your first post doesn't have to be perfect.
>
> `[ Write something... ]`
>
> Tap a prompt to start:
> - "Just joined House of Ravana. Excited to be here!"
> - "What are you working on today?"
> - "Share something you made recently:"

**Button:** `"Plant it →"` (enabled when text entered) / `"Skip"`

**On submit:** Toast "Planted! Your circles will see this." → auto-advance

**Time:** 30s

---

## Step 5: Explore Community

**Action:** View circle previews, optionally join

**Screen:**
> **Your circles are waiting**
>
> | Circle | Members | Activity |
> |--------|---------|----------|
> | Maker's Circle | 142 | Priya shared a watercolor · 12 ignitions |
> | Thinkers' Lodge | 89 | Discussion on AI ethics · 23 responses |
> | Game Hall | 256 | Weekly tournament starts tomorrow |
> | The Hearth | 310 | New member introductions every Monday |
>
> Tap a card to learn more. Join any that feel right.

**Button:** `"Enter the House →"` / `"Join a circle first"`

**Time:** 15s

---

## Step 6: Finish → Home

**Action:** Arrive at home. Cassie greets you.

**Cassie's greeting:**
> *"Welcome home, [Name]. You've joined [X] circles. [Y] new posts since you arrived. Your first quest: Say hello in one of your circles."*

**First quest:** `"Say hello in one of your circles"` — Reward: 50 XP + "First Step" badge

**Legacy Mantle:** Rising Voice · 0 XP · 0 badges · "Your journey starts now"

---

## Edge Cases

| Scenario | Behavior |
|----------|----------|
| User skips all steps | Lands on home with default avatar, no bio, no posts. Cassie: "Take your time exploring." |
| User completes all steps | Full profile, first post planted, circles joined. Cassie: "Your circles are waiting." |
| User returns later | Onboarding not shown again. Profile completion available as optional quest. |
| Account not confirmed | Cassie missive: "We saved your spot. Come back when you're ready." |

---

## Summary

| Step | Action | Time | Skip? |
|------|--------|------|-------|
| 1. Welcome | Read + tap "Let's go" | 15s | Yes |
| 2. Profile | Enter display name | 30s | Yes |
| 3. Interests | Tap 3+ interests | 20s | Yes |
| 4. First post | Write one sentence | 30s | Yes |
| 5. Explore | Browse circles | 15s | Yes |
| **Total** | | **~2 min** | |

---

*"The opposite of addiction is not sobriety. The opposite of addiction is connection."*