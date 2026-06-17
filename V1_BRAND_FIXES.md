# V1_BRAND_FIXES — House of Ravana

**Role:** UX Auditor  
**Date:** June 2026  
**Scope:** High-impact, low-effort brand perception fixes only. No full redesign.

---

## Problem Statement

House of Ravana currently reads as a **gaming website** — dark cosmic theme, Orbitron display font, "kingdom" / "legacy" / "reputation" framing, game-centric CTAs ("Enter the Kingdom", "Start Playing"). This creates a mismatch with the actual product vision: a **digital sanctuary for belonging, creativity, expression, community, and human connection**.

---

## Target Perception Shift

| Current Perception | Target Perception |
|---|---|
| Gaming platform | Creative sanctuary |
| Competitive / leaderboard-driven | Collaborative / community-driven |
| Gamified reputation | Earned identity |
| "Kingdom" / "Legacy" (power fantasy) | "House" / "Garden" (warmth, belonging) |
| Cosmic / sci-fi aesthetic | Warm, human, tactile |
| Achievement hunting | Meaningful contribution |

---

## Fixes by Category

### 1. Color & Visual Tone

| # | Fix | Impact | Effort |
|---|-----|--------|--------|
| C-1 | **Warm the dark theme.** Shift `#0B0C10` (near-black) to a warmer dark: `#1A1614` (warm charcoal) or `#1C1917` (stone-900). This immediately reduces the "gaming" feel. | High | Low |
| C-2 | **Reduce terracotta saturation.** Current `#C97A63` reads as "gaming accent." Shift to a softer, more organic tone: `#D4A574` (warm sand) or `#C4956A` (muted terracotta). | Medium | Low |
| C-3 | **Add a warm neutral accent.** Introduce a cream/warm white (`#F5F0E8` or `#FAF7F2`) for body text instead of cold white. This adds humanity. | Medium | Low |
| C-4 | **Tone down the gradient text.** The `gradient-text` effect (cream → gold → terracotta) is visually dominant and reads as "premium gaming UI." Use it sparingly — only on the logo and primary CTA, not on every heading. | High | Low |
| C-5 | **Reduce ambient orb intensity.** The large blurred orbs (`blur-[120px]`) create a "cosmic" atmosphere. Reduce opacity from `0.08` → `0.04` and shift color from terracotta to warm sand. | Low | Low |

### 2. Typography

| # | Fix | Impact | Effort |
|---|-----|--------|--------|
| T-1 | **Reduce Orbitron usage.** Orbitron is a sci-fi display font. Use it only for the logo/brand name. Switch all headings to a warm, humanist sans-serif (e.g., Inter, DM Sans, or the existing body font at heavier weights). | High | Low |
| T-2 | **Increase body text warmth.** Use a slightly warmer font stack for body text. If using Inter, add `font-feature-settings: "cv02", "cv03"` for warmer numerals. | Low | Low |
| T-3 | **Reduce all-caps usage.** The tagline "Create. Compete. Curate. Climb." and section labels are all-caps with wide tracking. This reads as "gaming UI." Switch to sentence case for taglines and reduce tracking on labels. | High | Low |
| T-4 | **Increase line height on body text.** Current body text feels tight. Increase from `leading-relaxed` (1.625) to `leading-loose` (1.75) for a more editorial, human feel. | Low | Low |

### 3. Copy & Messaging

| # | Fix | Impact | Effort |
|---|-----|--------|--------|
| W-1 | **Replace "kingdom" language.** "Enter the Kingdom", "Build Your Legacy", "Citizens" — this power-fantasy framing drives the gaming perception. Replace with: "Join the House", "Your Creative Home", "Members". | High | Low |
| W-2 | **Replace "legacy" with "journey" or "growth".** "Your Legacy Begins Here" → "Your Creative Journey Starts Here" or "Find Your People". | High | Low |
| W-3 | **Replace "reputation" with "standing" or "presence".** "Reputation System" → "Your Standing", "Build Your Reputation" → "Grow Your Presence". | Medium | Low |
| W-4 | **Replace "dispatches" with "posts" or "shares".** "Dispatches" reads as military/gaming. Use "posts", "shares", or "creations". | Medium | Low |
| W-5 | **Replace "guilds" with "circles" or "rooms".** "Guilds" is a gaming term. "Circles" or "Rooms" reads as community/creative space. | High | Low |
| W-6 | **Rewrite the tagline.** "Create. Compete. Curate. Climb." → "Create. Connect. Express. Belong." — removes competition, adds belonging. | High | Low |
| W-7 | **Rewrite the hero description.** Current: "A digital kingdom where every contribution builds permanent reputation." → "A creative home where your work is seen, your voice matters, and you belong." | High | Low |
| W-8 | **Replace "Court Chronicler" with "Your Companion" or "Your Guide".** Cassie's title reads as medieval/gaming. | Medium | Low |

### 4. Imagery & Icons

| # | Fix | Impact | Effort |
|---|-----|--------|--------|
| I-1 | **Replace Crown icon with a warmer symbol.** The Crown (`👑`) is used as the logo, in CTAs, and in the footer. Replace with: a house/home icon, a flame/hearth icon, or a simple geometric mark (circle, leaf). | High | Low |
| I-2 | **Replace Trophy/Medal icons in reputation section.** These gamify the reputation system. Replace with: a handshake (community), a lightbulb (creativity), a heart (connection), or a simple star (achievement without competition). | Medium | Low |
| I-3 | **Add human imagery to testimonials.** Currently text-only. Add small circular avatars (even generated ones) to humanize the social proof. | Medium | Low |
| I-4 | **Replace "cosmic" decorative elements.** The cosmic/space theme (orbital rings, planetary references) reinforces the gaming/sci-fi feel. Replace with organic/natural motifs: leaves, waves, hearth flames, woven patterns. | Medium | Medium |

### 5. Spacing & Layout

| # | Fix | Impact | Effort |
|---|-----|--------|--------|
| S-1 | **Increase section padding.** Current `py-20` (5rem) feels tight and "app-like." Increase to `py-24` or `py-32` (6-8rem) for a more editorial, breathing-room feel. | Low | Low |
| S-2 | **Increase card border radius.** Current `rounded-2xl` (1rem) is standard. Increase to `rounded-3xl` (1.5rem) or `rounded-[1.75rem]` for a softer, more organic feel. | Low | Low |
| S-3 | **Add more whitespace between grid items.** Increase gap from `gap-4` → `gap-6` or `gap-8` in card grids. | Low | Low |

### 6. UI Details

| # | Fix | Impact | Effort |
|---|-----|--------|--------|
| U-1 | **Soften the glass morphism.** Current glass cards have sharp borders (`border-cosmic-gold/10`) and high contrast. Reduce border opacity to `border-cosmic-gold/5` and add a subtle warm tint to the background (`bg-white/[0.02]` → `bg-warm-white/[0.03]`). | Medium | Low |
| U-2 | **Remove the "luxury-hover" shimmer effect.** The shimmer sweep on hover (`luxury-hover` class) reads as "premium gaming UI." Replace with a subtle scale + warm glow on hover. | Low | Low |
| U-3 | **Add a warm loading state.** If skeleton loaders exist, ensure they use warm tones (warm gray) instead of cold gray. | Low | Low |
| U-4 | **Round the stat cards more.** Current `rounded-2xl` → `rounded-3xl` for softer feel. | Low | Low |

---

## Priority Implementation Order

### Phase 1: Copy & Messaging (Highest Impact, Lowest Effort)
1. W-1: Replace "kingdom" language
2. W-6: Rewrite the tagline
3. W-7: Rewrite the hero description
4. W-5: Replace "guilds" with "circles"
5. W-2: Replace "legacy" with "journey"

### Phase 2: Typography & Visual Tone
6. T-1: Reduce Orbitron usage
7. T-3: Reduce all-caps usage
8. C-1: Warm the dark theme
9. C-4: Tone down gradient text

### Phase 3: Icons & Imagery
10. I-1: Replace Crown icon
11. I-2: Replace Trophy/Medal icons
12. I-3: Add human imagery to testimonials

### Phase 4: Polish
13. C-2: Reduce terracotta saturation
14. S-1: Increase section padding
15. U-1: Soften glass morphism
16. I-4: Replace cosmic decorative elements

---

## Quick Wins (Do These First)

These 5 changes will have the biggest immediate impact on perception:

1. **Change the tagline** from "Create. Compete. Curate. Climb." to "Create. Connect. Express. Belong."
2. **Replace "Enter the Kingdom"** with "Join the House" on all CTAs.
3. **Replace the Crown icon** with a house/hearth symbol in the logo and CTAs.
4. **Warm the background color** from `#0B0C10` to `#1A1614`.
5. **Switch headings from Orbitron** to the body font at heavier weights.

---

## What NOT to Change

- The glass morphism design system (it works well for the "warm sanctuary" feel when toned down)
- The overall dark theme (it can feel warm and intimate, not just "gaming")
- The privacy-first messaging (this is a strong differentiator)
- The reputation/achievement system (it's core to the product — just rename the language)
- The Cassie AI character (just rename her title)

---

*"The opposite of addiction is not sobriety. The opposite of addiction is connection."*

House of Ravana should feel like walking into a warm room where people are creating, sharing, and connecting — not like entering a competitive arena.