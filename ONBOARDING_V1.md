# ONBOARDING_V1 — House of Ravana

**Role:** Product Design  
**Date:** June 2026  
**Goal:** Explain House of Ravana in under 2 minutes. Get users to their first meaningful action.  
**Target:** New users complete onboarding and feel oriented, not overwhelmed.

---

## Design Principles

1. **Under 2 minutes total.** No long forms, no tutorial slides, no "watch this video."
2. **One clear action per step.** Don't ask for 10 things at once.
3. **Show, don't tell.** Let users experience the platform, not read about it.
4. **Warm, not corporate.** Cassie's voice should feel like a guide, not a salesperson.
5. **No dead ends.** Every screen has a clear next step.
6. **Skip option always available.** Let users jump in if they're impatient.

---

## Onboarding Flow Overview

```
Step 1: Welcome (15 seconds)
    ↓
Step 2: Create Profile (30 seconds)
    ↓
Step 3: Follow Interests (20 seconds)
    ↓
Step 4: Make First Post (30 seconds)
    ↓
Step 5: Discover Community (15 seconds)
    ↓
HOME — Ready to explore
```

**Total time: ~2 minutes**  
**Total screens: 5 + home**

---

## Step 1: Welcome

**Goal:** Orient the user. Explain what House of Ravana is. Set expectations.

**Screen layout:**
- Full-screen modal or dedicated page
- Warm background (no cold dark theme here — use warm cream/stone)
- Cassie's avatar (warm, friendly illustration)
- Short welcome message
- One CTA: "Let's set you up"

**Copy:**

> **Welcome to House of Ravana**
>
> This is a creative home for makers, thinkers, and storytellers.
>
> No algorithms. No ads. No data sold.
> Just real connection and permanent reputation for what you create.
>
> You'll be ready to explore in under 2 minutes.

**Cassie's voice (optional, shown below main copy):**
> "Welcome. I'm Cassie, your guide through the House. I'll help you get settled. There's no rush — take your time."

**Buttons:**
- Primary: "Let's set you up →" (proceeds to Step 2)
- Secondary: "Skip and explore" (jumps to home)

**What the user learns:**
- This is a creative community, not a social network
- Privacy-first (no ads, no data sold)
- Reputation is earned, not bought
- Cassie is their guide

**What the user does:**
- Clicks one button

**Time on screen: 15 seconds**

---

## Step 2: Create Profile

**Goal:** Get basic identity set up. Make it feel like creating a home, not filling a form.

**Screen layout:**
- Centered card on warm background
- Avatar placeholder (circle with camera icon)
- Two fields: Display name, Bio (optional)
- Progress indicator: "Step 2 of 5"

**Copy:**

> **Make this space yours**
>
> Choose a name and add a line about yourself.
> This is how others will know you in the House.

**Fields:**

| Field | Placeholder | Validation | Required |
|-------|-------------|------------|----------|
| Display Name | "What should we call you?" | 2-50 chars | Yes |
| Bio | "A line about yourself (optional)" | 0-160 chars | No |

**Avatar:**
- Circular placeholder with camera icon
- "Add a photo" button (optional, can skip)
- If skipped: generated initials avatar

**Buttons:**
- Primary: "Continue →" (enabled when name is filled)
- Secondary: "Skip for now" (proceeds with generated avatar and no bio)

**Cassie's voice (contextual tip):**
> "Your display name is how others will greet you. Choose something that feels like you."

**What the user learns:**
- Their profile is their identity in the House
- They can customize it later

**What the user does:**
- Enters display name (required)
- Optionally adds bio and avatar

**Time on screen: 30 seconds**

---

## Step 3: Follow Interests

**Goal:** Help users find their people. Connect them to relevant circles (formerly "guilds") from the start.

**Screen layout:**
- Heading: "What draws you in?"
- Subheading: "Pick a few things you love. We'll suggest circles where you'll fit right in."
- Grid of interest chips (multi-select)
- 12-16 interest options
- Progress indicator: "Step 3 of 5"

**Interest options (categorized):**

| Category | Options |
|----------|---------|
| **Create** | Writing, Art & Design, Music, Photography, Video, Code |
| **Think** | Philosophy, Science, Technology, Books, History |
| **Play** | Games, Trivia, Puzzles, Strategy |
| **Connect** | Community, Mentorship, Feedback, Collaboration |
| **Rest** | Mindfulness, Journaling, Learning, Ideas |

**Interaction:**
- Tap to select (highlighted state)
- Show count: "3 selected" (minimum 3, maximum 8)
- "Select at least 3" validation message if user tries to continue with fewer

**Buttons:**
- Primary: "Find my circles →" (enabled when 3+ selected)
- Secondary: "Skip for now" (proceeds without interest selection)

**Cassie's voice (after selection):**
> "Great choices. I'll find circles where people share your interests."

**What the user learns:**
- Circles are where community happens
- The platform matches them to relevant communities

**What the user does:**
- Selects 3-8 interests
- Clicks continue

**Time on screen: 20 seconds**

---

## Step 4: Make First Post

**Goal:** Get the user to create something. Break the "blank page" anxiety. Show that creation is low-friction.

**Screen layout:**
- Heading: "Plant something small"
- Subheading: "Your first post doesn't have to be perfect. It just has to be yours."
- Simple text area (no formatting toolbar, no character count pressure)
- Prompt suggestions (optional, tap to use)
- Progress indicator: "Step 4 of 5"

**Prompt suggestions (tap to pre-fill):**
- "Just joined House of Ravana. Excited to be here!"
- "What are you working on today?"
- "A thought I can't stop thinking about:"
- "Share something you made recently:"

**Text area:**
- Placeholder: "Write something... anything."
- No character limit displayed (soft limit of 500 chars)
- No formatting toolbar
- No "Post" button until text is entered

**Buttons:**
- Primary: "Plant in your circle →" (enabled when text is entered)
- Secondary: "Skip for now" (proceeds without posting)

**Cassie's voice (encouragement):**
> "There's no 'right' way to post. A sentence, a question, a photo — it all counts. Your circle will see it."

**After posting:**
- Success toast: "Planted! Your circle will see this."
- Brief celebration animation (subtle, not overwhelming)
- Auto-advance to Step 5 after 2 seconds

**What the user learns:**
- Creation is called "planting" (not "posting")
- Posts go to their circle (not a global feed)
- Low pressure, no perfection required

**What the user does:**
- Writes a short post (or skips)

**Time on screen: 30 seconds**

---

## Step 5: Discover Community

**Goal:** Show the user that the platform is alive. Give them a taste of what's happening in their circles.

**Screen layout:**
- Heading: "Your circles are waiting"
- Subheading: "Here's what's happening in communities you might love."
- 3-4 circle cards (preview mode)
- Each card shows: circle name, member count, recent activity snippet
- Progress indicator: "Step 5 of 5"

**Circle cards (preview, not joinable yet):**

| Card | Members | Activity Snippet |
|------|---------|------------------|
| **Maker's Circle** | 142 | "Priya shared a watercolor study · 12 ignitions" |
| **Thinkers' Lodge** | 89 | "Raj started a discussion on AI ethics · 23 responses" |
| **Game Hall** | 256 | "Weekly trivia tournament starts tomorrow" |
| **The Hearth** | 310 | "New member introductions every Monday" |

**Interaction:**
- Cards are tappable (shows more info in a bottom sheet)
- "Join" button on each card (but not required)
- User can join 0, 1, or multiple circles

**Buttons:**
- Primary: "Enter the House →" (proceeds to home)
- Secondary: "Join a circle first" (stays on screen to join circles)

**Cassie's voice (closing):**
> "You're all set. Your circles will be here when you're ready. There's no rush — the House is always open."

**What the user learns:**
- Circles are active, alive communities
- They can join circles that match their interests
- The platform feels inhabited, not empty

**What the user does:**
- Browses circle previews
- Optionally joins circles
- Clicks "Enter the House"

**Time on screen: 15 seconds**

---

## Post-Onboarding: Home Screen

**Goal:** Orient the user in their new home. Give them clear next actions.

**First-time home experience:**

### Greeting (Cassie's Briefing)
> "Welcome home, [Name].
>
> You've joined [X] circles. [Y] new dispatches since you arrived.
> Your first quest: Say hello in one of your circles."

### Hearth
- Shows activity level of joined circles
- Warm glow (not overwhelming)

### Quest Board (First Quest)
- **Quest 1:** "Say hello in one of your circles" (simple, low-pressure)
- Reward: 50 XP + "First Step" badge

### Writing Desk
- Floating button, always accessible
- "Plant something" prompt

### The Window
- 2 serendipitous dispatches from neighboring circles
- "A glimpse beyond your halls"

### Legacy Mantle
- Shows: Reputation tier (Rising Voice), 0 XP, 0 badges
- "Your journey starts now"

---

## Onboarding States & Edge Cases

### User Skips All Steps
- Lands on home with default avatar (initials)
- No bio, no interests selected, no post
- Cassie's briefing: "Welcome, [Name]. Take your time exploring. I'm here when you need me."
- Quest Board shows: "Complete your profile" (optional quest)

### User Completes All Steps
- Lands on home with full profile
- Cassie's briefing: "Welcome home, [Name]. You've planted your first seed. Your circles are waiting."
- Quest Board shows: "Explore your circles" (next quest)

### User Returns to Onboarding Later
- Onboarding is not shown again
- Profile completion quest appears on Quest Board
- Cassie can prompt: "Would you like to complete your profile now?"

### User Creates Account but Doesn't Complete Onboarding
- Email confirmation reminder (if not confirmed)
- Cassie missive (not push notification): "We saved your spot. Come back when you're ready."

---

## Copy Guidelines for Onboarding

### Tone
- Warm, inviting, human
- No corporate speak
- No pressure, no FOMO
- Cassie speaks like a friend, not a chatbot

### Do Say
- "Plant something small"
- "Your creative home"
- "Find your people"
- "Take your time"
- "There's no rush"

### Don't Say
- "Complete your profile to unlock features"
- "Join now before spots fill up"
- "Don't miss out"
- "Level up your account"
- "Earn your first badge"

---

## Technical Notes

### Onboarding State Management
- Store onboarding progress in user profile (`onboarding_completed: boolean`)
- Store selected interests in user profile (`interests: string[]`)
- Store first post content (if created) in posts table

### Skip Logic
- User can skip any step
- Skipped steps do not block progression
- Skipped steps can be completed later via profile settings

### Progress Indicator
- Show "Step X of 5" at top of each screen
- Allow user to go back to previous steps
- Auto-advance after successful post creation (Step 4)

### Analytics Events
- `onboarding_started`
- `onboarding_step_completed` (step number)
- `onboarding_step_skipped` (step number)
- `onboarding_completed`
- `onboarding_abandoned` (which step)

---

## Success Metrics

- **Completion rate:** 70%+ of users complete all 5 steps
- **Time to complete:** Median < 2 minutes
- **First post rate:** 40%+ of users create their first post during onboarding
- **Circle join rate:** 60%+ of users join at least one circle during onboarding
- **7-day return rate:** Users who complete onboarding have 2x higher 7-day return rate than those who skip

---

## What Onboarding Is NOT

- NOT a tutorial slideshow
- NOT a "watch this 2-minute video" experience
- NOT a 10-field signup form
- NOT a gamified "complete steps to earn XP" funnel
- NOT a "tour the features" walkthrough

**Onboarding is:** A warm welcome, a quick setup, and a gentle push toward the first meaningful action.

---

*"The opposite of addiction is not sobriety. The opposite of addiction is connection."*

House of Ravana's onboarding should feel like moving into a new home — unpacking a few boxes, meeting the neighbors, and putting your first photo on the fridge. Not like filling out a loan application.