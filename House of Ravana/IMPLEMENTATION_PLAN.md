# IMPLEMENTATION_PLAN.md — House of Ravana (Keep Architecture, Improve Originality)

This plan obeys constraints:
- Do **not** redesign the entire application.
- Keep current architecture and page routing.
- Improve existing UX, originality, consistency, immersion.

## High-Level Sequence (safe, incremental)
1) Instrument & frame the experience (microcopy + layout hierarchy)
2) Home: reshape the feed unit (Dispatch Capsule) and reduce infinite-scroll “loop”
3) Explore: replace mental model (Pathfinding + Resonance Sigils)
4) Dashboard: strengthen “Kingdom Console” modules
5) Cassie: reframe as guide companion (module-based responses)
6) Gaming + rewards: ensure they reinforce the single progression system (presentational integration)
7) Visual safeguards: check components for common social UI patterns
8) Tests + build

---

## Step 0 — Inventory & Acceptance Checks (no major redesign)
### Files to review (during implementation)
- `frontend/src/pages/Home.tsx`
- `frontend/src/pages/Explore.tsx`
- `frontend/src/pages/Dashboard.tsx`
- `frontend/src/components/DashboardLayout.tsx`
- `frontend/src/pages/Notifications.tsx`
- `frontend/src/pages/CassiePage.tsx`
- `frontend/src/pages/GamesPage.tsx`
- `frontend/src/hooks/index.ts` (ensure UI wording doesn’t force social semantics)
- `frontend/src/pages/FriendRequests.tsx` and any community pages

### Acceptance Criteria
- Home no longer reads as “scrollable post feed”.
- Explore no longer reads as “hashtags/categories discovery”.
- Cassie reads as a guide (not free-form chatbot).
- Dashboard reads as a command center (modules aligned to progression).

---

## Step 1 — First Impression: tighten Landing → Dashboard → Return
### Target files
- `frontend/src/pages/Index.tsx` (landing)
- `frontend/src/pages/Home.tsx` (first post experience)

### Changes
- Replace any feed-like language in headings/CTAs.
- Add a “First Rite Panel” after join/login that leads naturally to:
  - choose a circle path → view first dispatch preview → enter kingdom console.

---

## Step 2 — Home Experience Rework (most important)
### Target file
- `frontend/src/pages/Home.tsx`

### Goal
- Keep infinite pagination and hooks, but change the on-screen unit:
  - From “post card + like/comment/save row”
  - To “Dispatch Capsule + single ritual action + Council Panel (drawer/collapse)”.

### Concrete implementation approach
1) Introduce new local components inside `Home.tsx` (or in `/components` if already used):
   - `DispatchCapsule` (wraps existing post rendering)
   - `CouncilPanel` (collapsible section for secondary actions)
2) Replace the action row UI:
   - Remove multi-icon row as the always-visible element.
   - Add one primary button on the capsule (e.g. “Offer Reverence”).
   - On hover or via “Open Council”, show secondary controls (replies/bookmark/report).
3) Reduce infinite-scroll “addiction” feel:
   - Keep sentinel, but:
     - insert “Quest cards” after every 2–3 capsules
     - only auto-append next chapter after completion of an action (or after user closes a council panel)
4) Micro-animations:
   - On primary action, show a short “seal animation” (existing animation utilities like `animate-fade-in` can be reused).

### Non-goals
- No backend schema changes.
- No changes to hooks names required for now.

---

## Step 3 — Explore: Pathfinding + Resonance Sigils
### Target file
- `frontend/src/pages/Explore.tsx`

### Goal
- Replace left-column “Categories” + “Trending Hashtags” mental model.

### Concrete approach
1) Rename UI sections (and redesign hierarchy):
   - “Categories” → “Guild Rooms” (still uses a local array)
   - “Trending Hashtags” → “Resonance Sigils” (keep trending data but present as curated cards)
2) Search placeholder + behavior:
   - “Pathfinding” input placeholder and guidance text.
3) Change card layout:
   - Each section card includes:
     - purpose statement (“why this room matters”)
     - what actions unlock (follow/join/play quality engagement)

---

## Step 4 — Dashboard: Kingdom Console modules
### Target files
- `frontend/src/pages/Dashboard.tsx`
- `frontend/src/components/DashboardLayout.tsx`

### Goal
- Turn the page into modules that guide meaningful actions.

### Concrete approach
- Identify existing widgets in Dashboard.tsx.
- Recompose them into:
  - Reputation Loom (tier + next)
  - Active Quests (actionable cards)
  - Council Mentions (notifications summary with House phrasing)
  - Scheduled Ritual (daily action)

---

## Step 5 — Notifications: House phrasing + action guidance
### Target file
- `frontend/src/pages/Notifications.tsx`

### Concrete approach
- Remap display strings per notification type to House language.
- Ensure each notification includes a “What to do next” button.

---

## Step 6 — Cassie: Guide companion modules (not chatbot)
### Target file
- `frontend/src/pages/CassiePage.tsx`

### Concrete approach
1) Replace open chat emphasis:
   - Keep input, but:
   - introduce “Guide modes” (Mentor, Quest, Explain, Plan)
2) Render responses in modules:
   - Mentor Note
   - Kingdom Explanation
   - Next Quest
   - Suggested Prompt Chips
3) Constrain free-form responses:
   - require a choice from chips or a mode

---

## Step 7 — Games: progression integration
### Target file
- `frontend/src/pages/GamesPage.tsx`

### Concrete approach
- Ensure each game screen shows:
  - what reputation/progress it advances
  - what unlock it grants (rooms/quests)

---

## Step 8 — Rewards: unify XP/level/streak/reputation presentation
### Target files
- any component/hook that displays XP/level/achievements (search in src)

### Concrete approach
- Replace fragmented “stats widgets” with:
  - “Next Rite” ladder
  - “Proof of Trial” summary

---

## Step 9 — Visual Safeguards (non-code + quick verification)
### Checks
- Ensure no screen uses:
  - typical social feed density and action bar pattern
  - generic “following” suggestion cards that mimic major apps
  - “like/comment/save count row” as the primary UI

---

## Step 10 — Quality Gate
### Run
- Unit tests
- TypeScript check
- Build

### Acceptance Criteria
- A user can traverse: Landing → Join → Kingdom Console (Dashboard) → Pathfinding (Explore) → Play → Earn → Return.
- No screen feels like a known social platform.

