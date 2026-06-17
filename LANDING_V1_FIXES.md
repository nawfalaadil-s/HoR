# LANDING_V1_FIXES — House of Ravana

**Role:** UX Auditor  
**Date:** June 2026  
**Scope:** Landing page headline, subheadline, primary CTA, and trust signals only. No new sections.

---

## Goal

Users must understand **what House of Ravana is** within 5 seconds of landing on the page.

**Current problem:** The headline "Your Legacy Begins Here" is brand-dominant but product-obscure. Visitors see a cool brand name but don't know what the platform does.

**Target:** Clear value proposition + emotional hook + action path in the hero section alone.

---

## Current State Analysis

### Headline
- **Current:** "Your Legacy Begins Here"
- **Font:** Orbitron, gradient text, 88px on desktop
- **Problem:** Brand-forward, not product-forward. "Legacy" is abstract. No indication this is a social/community platform.

### Subheadline
- **Current:** "Create. Compete. Curate. Climb."
- **Problem:** All-caps, competitive framing ("Compete"), gaming-adjacent. Doesn't communicate belonging or community.

### Primary CTA
- **Current:** "Enter the Kingdom — Free"
- **Problem:** "Kingdom" reinforces gaming/fantasy framing. "Enter" is passive. Doesn't communicate what happens after clicking.

### Trust Signals
- **Current:** 4 stat cards (10K+ Citizens, 0 Ads Shown, 24/7 AI Companion, 100% Privacy First)
- **Problem:** "Citizens" feels gaming-adjacent. Stats are static/hardcoded. No real-time activity indicator. No human faces.

---

## Recommended Fixes

### 1. Headline

#### Option A (Recommended): Product-first, emotion-second
```
Your Creative Home
```
**Why:** Immediately communicates "this is a place for creators." "Home" signals belonging, safety, warmth. Short, memorable, brand-agnostic enough to work as a headline.

#### Option B: Question-based
```
Where your work is seen.
```
**Why:** Directly addresses the user's need (visibility, recognition). Feels human, not corporate.

#### Option C: Community-first
```
Create. Connect. Belong.
```
**Why:** Replaces "Compete. Curate. Climb." with the actual value props. Clear, concise, emotionally resonant.

**Implementation notes:**
- Keep Orbitron for the brand name "HOUSE OF RAVANA" above the headline (smaller, badge-style)
- Use the body font (Inter/DM Sans) for the headline itself — warmer, more human
- Reduce gradient text to just the brand name, not the headline
- Keep the size (`text-5xl md:text-7xl`) but reduce tracking slightly

---

### 2. Subheadline

#### Current (to replace):
```
Create. Compete. Curate. Climb.
```

#### Recommended:
```
A creative home for makers, thinkers, and storytellers.
```

**Why:** 
- "Creative home" reinforces the brand without gaming language
- "Makers, thinkers, storytellers" defines the audience clearly
- No all-caps, no wide tracking — reads as human, not UI

**Alternative options:**
- `Where creators build community, not audiences.`
- `Your work deserves to be seen. Your voice deserves to be heard.`
- `No algorithms. No ads. Just real connection.`

**Implementation notes:**
- Switch from all-caps to sentence case
- Reduce tracking from `tracking-[0.1em]` to `tracking-normal` or `tracking-tight`
- Keep the gold color but reduce opacity slightly (`text-cosmic-gold/80` instead of full)
- Place below the headline, above the description paragraph

---

### 3. Primary CTA

#### Current:
```
Enter the Kingdom — Free
```

#### Recommended:
```
Join the House — Free
```

**Why:** 
- "Join" is more active and social than "Enter"
- "The House" replaces "The Kingdom" — warmer, more intimate, less power-fantasy
- Still communicates the brand without gaming framing

**Alternative options:**
- `Start Creating — Free`
- `Find Your People — Free`
- `Build Your Presence — Free`

**Secondary CTA (current: "Understand the Vision"):**
- Keep as-is, or change to "See How It Works" for clarity

**Implementation notes:**
- Update all instances of "Enter the Kingdom" across the landing page
- Ensure the CTA button text matches the destination (currently navigates to `/login`)
- Consider adding a micro-copy line below the CTA: "No credit card required. Cancel anytime."

---

### 4. Trust Signals

#### Current Stat Cards:
| Current | Issue | Recommended |
|---------|-------|-------------|
| 10K+ Citizens | "Citizens" feels gaming-adjacent | 10K+ Creators & Thinkers |
| 0 Ads Shown | Good, keep | Keep as-is |
| 24/7 AI Companion | Good, keep | Keep as-is |
| 100% Privacy First | Good, keep | Keep as-is |

#### Recommended Changes:

**A. Replace "Citizens" with human language**
```
10K+ Creators & Thinkers
```
or
```
10K+ Members and growing
```

**B. Add a real-time activity indicator (P0)**
Add a live activity bar below the stat cards:
```
● 247 members online now
● 12 new posts today
● 89 ignitions given this hour
```
**Implementation:** Pull from backend via Supabase real-time subscription. Animate the numbers subtly.

**C. Add human faces to testimonials (P1)**
- Add circular avatars to the 3 testimonial cards
- Use generated avatars (DiceBear, UI Avatars) if real photos aren't available
- Add a "Verified Member" badge next to each name

**D. Add a "Featured In" or social proof badge (P2)**
If no press mentions exist, add:
- "Built in India 🇮🇳" badge
- "Open Source" badge (if applicable)
- "Privacy-First Platform" badge

**E. Make stats dynamic (P0)**
- Pull real member count from Supabase
- Pull real activity metrics (posts today, online now)
- Update on page load, not hardcoded

---

## Hero Section Restructure (Recommended)

### Current Flow:
1. Badge: "A reputation civilization, not a social network"
2. Headline: "Your Legacy Begins Here"
3. Tagline: "Create. Compete. Curate. Climb."
4. Description paragraph
5. CTAs
6. Stat cards

### Recommended Flow:
1. **Badge (smaller):** "A creative home, not a social network"
2. **Headline:** "Your Creative Home" (or "Where your work is seen")
3. **Tagline:** "A creative home for makers, thinkers, and storytellers."
4. **Description:** "No algorithms. No ads. No data sold. Just the honest signal of what you create and how you participate." (keep as-is, it's strong)
5. **CTAs:** "Join the House — Free" + "Understand the Vision"
6. **Stat cards:** Updated copy (see above)
7. **NEW: Live activity bar** (below stat cards): "247 members online now · 12 new posts today"

---

## Copy Changes Across the Page

| Current | Recommended | Section |
|---------|-------------|---------|
| "Enter the Kingdom" | "Join the House" | All CTAs |
| "Build Your Legacy" | "Grow Your Presence" | CTA buttons |
| "Citizens" | "Creators & Thinkers" or "Members" | Stat cards |
| "Start Building Your Reputation" | "Start Creating" | Reputation section CTA |
| "Join a Guild — Free" | "Join a Circle — Free" | Guilds section CTA |
| "Ready to build your legacy?" | "Ready to find your people?" | Final CTA section |

---

## What NOT to Change

- The overall dark theme (it can feel warm and intimate)
- The glass morphism design system
- The privacy-first messaging ("No ads. No data sold.")
- The reputation/achievement system (just rename in hero)
- The Cassie AI section (it's well-written)
- The FAQ section (it's comprehensive)
- The section order (it's logical)

---

## Implementation Priority

### P0 (Must Have — Before Next Release)
1. Update headline to "Your Creative Home" or "Where your work is seen"
2. Update tagline to sentence case, remove "Compete"
3. Update primary CTA to "Join the House — Free"
4. Replace "Citizens" with "Creators & Thinkers" in stat cards
5. Add live activity indicator (online now, posts today)

### P1 (High Impact — Within 2 Sprints)
6. Make stats dynamic (pull from backend)
7. Add human avatars to testimonials
8. Update all "Enter the Kingdom" CTAs across the page
9. Add micro-copy below CTAs ("No credit card required")

### P2 (Nice to Have — When Capacity Allows)
10. Add "Featured In" or social proof badge
11. A/B test headline variants
12. Add a "How It Works" section (if allowed to add sections later)

---

## Success Metrics

- **5-second comprehension:** User testing should show 80%+ of visitors can articulate "this is a platform for creators/community" within 5 seconds
- **CTA click-through rate:** Increase by 15-20% after copy changes
- **Bounce rate:** Decrease by 10% after headline/subheadline changes
- **Scroll depth:** Increase by 10% (indicates interest beyond the hero)

---

*"The opposite of addiction is not sobriety. The opposite of addiction is connection."*

The landing page should feel like opening a door to a warm room where creative people are at work — not like entering a competitive arena.