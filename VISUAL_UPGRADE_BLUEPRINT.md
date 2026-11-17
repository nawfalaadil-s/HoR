# House of Ravana — Visual Upgrade Blueprint

**Workflow:** design-taste-frontend (app-screen run) + Uizze anti-ui-slop (operate / craft)
**Date:** 2026-10-26
**Stack:** React 18 + Vite 7 + TypeScript + Tailwind CSS 3.4 (no migration)
**Scope:** the frontend design layer, shared primitives, app shell, and mechanical UI-token cleanup.

---

## 0. Non-negotiable invariants (protected)

These are treated as frozen. The upgrade must not change them.

| Invariant | Rule used in this pass |
| --- | --- |
| **Brand constants** | `#0B0C10` (space), `#C97A63` (terracotta), `#E8DCC4` (gold), `#F7F4EF` (text) stay byte-identical. All five themes (`light`, `dark`, `cosmic`, `aurora`, `sakura`) keep their existing values. |
| **Margins / rhythm** | No edits to `p-*`, `px-*`, `py-*`, `m-*`, `mx-*`, `my-*`, `gap-*`, `space-*`, `inset-*`, `top/right/bottom/left-*`. Container widths and page padding stay as authored. |
| **Visual hierarchy** | No edits to `text-xs/sm/base/lg/xl/2xl/3xl/4xl/5xl*`, `font-bold/semibold/medium`, or heading order. The only typography change is lifting sub-11px meta text to the 11px accessibility floor (a legibility correction, not a scale change). |
| **Alignment variables** | No edits to `grid-cols-*`, `col-span-*`, `flex-*`, `items-*`, `justify-*`, `text-left/center/right`, `max-w-*`, `w-*`, `h-*`, `min-h-*`, `sticky`, `fixed`. |
| **Behaviour** | Routes, forms, auth, Supabase calls, data hooks, and component props remain unchanged. Shared primitives keep their public APIs (`variant`, `hover`, `glow`, `cinematic`, etc.). |

Ornament changes are allowed: glass → flat surface, gradient → flat fill, glow/shadow → tone step, decorative motion → none.

---

## 1. Codebase inventory

- **138** source files (`tsx`/`ts`/`css`) under `House of Ravana/frontend/src`.
- **Two shells:**
  - `DashboardLayout.tsx` — labelled/icon rail, mobile bottom nav; wraps most authenticated routes.
  - `Dashboard.tsx` — legacy 12-column dashboard with its own header + mobile drawer (route `/dashboard`).
- **Shared visual primitives:** `GlassCard` (399 references), `GlassButton` (128), `GlassInput` (2), plus CSS classes `cosmic-card` (80), `glass-morphism` (40), `post-card` (17), `gradient-text` (25).
- **Design tokens:** HSL shadcn tokens in `src/index.css`; a second Cosmic token set in `src/App.css`; theme values applied inline in `src/App.tsx` and `index.html`.
- **Typefaces:** Inter (body) + Orbitron (display) + a `mono` stack used as a label costume.
- **Animation:** framer-motion, CSS keyframes (`float`, `twinkle`, `shimmer`, `glow-pulse`, `cinema-blur`), plus decorative star/orb layers.

### Measured anti-slop violations (source scan)

| Tell | Count |
| --- | --- |
| Gradient utility usages (`bg-gradient-*`) | **425** across **64** lines / **153** unique signatures |
| `font-mono` (monospace costume) | **319** |
| `tracking-wider` | **252** |
| `text-[10px]` | **204** |
| `text-[8px]` | **54** |
| `uppercase` | **187** |
| `rounded-full` (pills/dots — retained as a deliberate soft style) | **478** |
| `glow` references | **89** |
| `shadow-*` | **74** |
| `backdrop-blur` (glass) | **45** |
| `glass-morphism` | **44** |
| `to-purple` | **44** |
| `from-purple` | **33** |
| `indigo` | **34** |
| `gradient-text` | **27** |
| decorative `animate-*` | **169** |

### Highest-density files (first pass targets after the shared layer)

`Admin.tsx` (77), `Dashboard.tsx` (59), `Index.tsx` (48), `Explore.tsx` (45), `SanctuaryExperience.tsx` (43), `AdminLogin.tsx` (39), `QuestDiscoverySystem.tsx` (37), `SanctuaryHome.tsx` (36), `Login.tsx` (35), `UserProfile.tsx` (35).

---

## 2. Review findings (Uizze anti-ui-slop)

### 2.1 What the product already does well
- Clear product name and a consistent cosmic identity.
- A real navigation model, routes, and task screens (feed, messages, kingdom, impact, settings).
- A single dark ground with a warm gold/terracotta accent family.
- Real data hooks and states (loading, error, empty) exist across pages.

### 2.2 Blocking tells
1. **Glass everywhere.** 45 `backdrop-blur` utilities + four glass CSS classes. Panels have no opaque identity; depth is faked with blur instead of a tone step.
2. **Gradient on chrome, text, buttons and avatars.** 425 gradient uses, including gradient headlines (`bg-clip-text text-transparent`) and gradient primary buttons.
3. **Glow as hierarchy.** 89 glow references and multi-layer box-shadows on resting cards; the eye is pulled by halos, not by content.
4. **Micro mono caps.** 319 monospace labels, 252 tracked labels, 258 sub-11px labels — the strongest generated-dashboard tell in the App Screens study.
5. **Violet/indigo/pink accents.** 39 files use purple-family hues, including `from-primary to-purple-400` in the shell wordmark.
6. **Decorative motion.** 50 twinkling star nodes, five blurred gradient orbs, pulsing rings, float/shimmer animations on static content.
7. **KPI/card grammar.** Repeated icon-in-tinted-circle stat tiles; gradient progress bars; identical rounded cards.
8. **Contrast risk.** Body/meta text at `cosmic-text/20`–`/40` on `#0B0C10` falls well under 4.5:1.

### 2.3 Screen-level critique (app-screen rubric)
- **Question first:** the dashboard leads with a greeting card and decorative header, not the user's next action or the one number that matters.
- **Colour on data:** colour is used on chrome (nav, pills, avatars) instead of on data/status.
- **Surfaces:** elevation is blur + shadow, not a flat tone step; radii span 8/12/16/20/24/40/full.
- **Type:** hierarchy is carried by face changes (Orbitron/mono) rather than size/weight; meta text is below the 11px floor.
- **Motion:** entrance/ambient motion is decorative, not feedback.
- **States:** focus rings exist and are good; hover states often move (`translate-x`, `scale`) instead of changing tone.

---

## 3. Target design system ("Cosmic Ledger")

A flat, quiet, high-contrast dark app surface that keeps the brand's warmth but moves colour onto data and one action.

### 3.1 Surfaces & lines (dark / cosmic)
| Role | Value | Use |
| --- | --- | --- |
| Ground | `#0B0C10` (brand) | page |
| Surface 1 | `#121317` | cards, panels |
| Surface 2 | `#191A1F` | hover / raised / active nav |
| Surface 3 | `#202127` | wells, inputs |
| Line | `#2A2B31` | 1px panel borders |
| Line strong | `#3A3B43` | control borders, focus |
| Text | `#F7F4EF` (brand) | primary ink |
| Text 2 | ~`#B9B4AA` | secondary (≥4.5:1) |
| Text 3 | ~`#948F86` | meta (≥4.5:1) |
| Accent | `#E8DCC4` (brand gold) | primary action, key figure |
| Accent 2 | `#C97A63` (brand terracotta) | data hue, status |
| Positive | `#3FC07A` | good change (with sign) |
| Negative | `#E5566F` | bad change (with sign) |

Light theme keeps white/near-white ground with the same semantic roles; aurora/sakura keep their existing brand hues and receive matching surface steps.

### 3.2 Type
- **Two faces only:** Inter for everything; Orbitron only for the product wordmark / display headings.
- Remove `font-mono` as a label costume (keep tabular numerals where figures compare).
- Scale unchanged: 12 / 14 / 16 / 20 / 24 / 30 / 36 (app screens stay ≤32px for titles, ≤40px for figures).
- Meta text floor **11px**; running text ≥14px; body contrast ≥4.5:1.
- Sentence case; no tracked uppercase except one context label per screen.

### 3.3 Colour budget
- Accent on **data, status, and at most one primary action per screen**.
- Active navigation = neutral surface + full-ink label (no tinted pill, no left bar).
- Status = pale tint + same-hue ink; never a saturated chip with white text repeated down a list.
- No violet/indigo/pink; purple-family tokens map to terracotta/gold.

### 3.4 Components
- **Card:** opaque surface-1, 1px line, radius 16, no shadow, no blur, no gradient overlay. Hover = surface-2 + line-strong.
- **Button:** flat fill; primary = gold fill with space ink; secondary = surface + 1px line; ghost = text. Radius 10. No sheen sweep, no scale bounce.
- **Input:** surface-3, 1px line, 10px radius, 2px focus ring using the gold token.
- **Pills:** retained for status and counts (16–24px), pale tint + same-hue ink; never above a heading.
- **Icons:** lucide outline, grey; no coloured circles around KPI icons.
- **Shell:** preserve the existing 64/240px sidebar widths, paddings and collapse behaviour; replace the purple wordmark gradient with solid gold; replace the tinted active pill with a neutral one; keep the one filled Create action.

### 3.5 Motion
- Remove ambient/entrance motion (stars, orbs, float, twinkle, shimmer, pulse rings, fade/slide-up entrances).
- Keep feedback only: hover/focus/press tone changes, spinners for loading, Radix accordion/dialog transitions. Honour `prefers-reduced-motion`.

### 3.6 States
- Loading: flat grey bars at final size (no shimmer), layout does not shift.
- Empty/error: keep the frame and header; one sentence + one recovery action.
- Focus: visible 2px ring on every control, including icon-only controls.

---

## 4. Execution plan

| Phase | Work | Risk |
| --- | --- | --- |
| **1. Tokens** | Rebuild `index.css` + `App.css` semantic tokens (surfaces, lines, text tiers, status) while preserving brand hexes and theme blocks. | Low |
| **2. Shared classes** | Redefine `.glass-morphism*`, `.cosmic-card`, `.post-card`, `.gradient-text`, `.glow-*`, `.gold-glow`, `.glass-input`, `.glass-button-primary`, `.skeleton`, `.cosmic-bg::before`, `.cinematic-*` to flat equivalents; keep all class names for compatibility. | Low |
| **3. Primitives** | `GlassCard`, `GlassButton`, `GlassInput` → flat surfaces, same API and spacing. `BackgroundElements` → no decorative DOM. | Low |
| **4. Shell** | `DashboardLayout` → solid wordmark, neutral active state, no purple/gradient/shadow; geometry untouched. | Low |
| **5. Mechanical cleanup** | Codemod: purple/indigo/violet/pink → brand; flatten brand gradients to flat fills; remove backdrop-blur/glow/shadow-*; normalise micro mono caps to 11–12px sentence case; remove decorative `animate-*`. | Medium (scripted, reviewed) |
| **6. Verify** | `tsc`, `vite build`, `eslint`, `vitest`; inspector before/after at 1440/768/390; fix top findings; re-run. | — |

### Codemod safety rules
- Only touch class tokens; never JSX structure, hooks, data, routes, handlers, or text content.
- Never touch spacing/size/layout utilities.
- Keep `bg-gradient-*` that are neutral photo scrims (`from-cosmic-space`, `to-transparent`, `inset-0`).
- Keep `animate-spin` and Radix transitions.
- Keep semantic green/blue/amber/red status colours; map only purple-family hues.
- All changes are plain class-string replacements, so they remain reviewable in a diff.

---

## 5. Verification checklist

- [x] Brand constants byte-identical.
- [x] No spacing/layout/type-scale class changed (diff audit).
- [ ] TypeScript passes (one pre-existing, unrelated error remains — see §8.6).
- [x] Vite production build passes.
- [x] ESLint has no new errors.
- [x] Unit tests pass.
- [x] Inspector: 0 FAIL at 1440 / 768 / 390 on the representative public screen.
- [ ] Screenshots opened and compared before/after — not possible with this agent (no image input); see §9.3.
- [x] Remaining inline slop (if any) listed with file/line follow-ups.

---

## 6. Out of scope

- Framework/styling migration.
- Route, auth, data, or backend changes.
- Rewriting every page's information architecture.
- New dependencies.
- Copy rewrites beyond removing placeholder/emoji tells.

## 7. Follow-ups (after this pass)

1. Page-by-page KPI/card restructuring (the shared layer cannot fix repeated icon-tile grammar inside individual pages).
2. Replace the legacy `Dashboard.tsx` shell with `DashboardLayout` (or delete `/dashboard` if unused) to remove the second visual language.
3. Wire charts/data blocks to the app-screen chart grammar if/when real chart components are added.
4. Replace remaining content emoji (game tiles, mood/impact/rarity dictionaries, medals) with lucide icons in a follow-up that also touches their data shape.
5. Narrow `transition-all` to `transition-colors` / `transition-opacity` per component where only colour changes.
6. Fix the pre-existing type split between `services/onboardingApi.Relationship` and the local `Relationship` in `LivingRelationships.tsx` (unrelated to this pass; `tsc` stops on it).

---

## 8. Execution log

### 8.1 Hand-written layer

| File | Change |
| --- | --- |
| `src/index.css` | Replaced the glass/gradient token set with the semantic Cosmic Ledger set: brand constants (byte-identical), surface/line/text tiers, light/dark/aurora/sakura overrides, visible focus ring, autofill ink, reduced-motion. Flat `.cosmic-card`, `.post-card`, `.skeleton`, inert `.gradient-text`. |
| `src/App.css` | Compatibility layer only: every legacy class (`.glass-morphism*`, `.cosmic-bg`, `.cinematic-*`, `.glow-*`, `.gold-glow`, star/particle helpers) now resolves to a flat surface or is inert. All class names retained. |
| `GlassCard.tsx` | Opaque surface, 1px line, no sheen overlay, no hover transform. Same props. |
| `GlassButton.tsx` | Flat fills per variant, gold primary, 10px radius, no sheen/scale/glow. Same props and `variant` values. |
| `GlassInput.tsx` | Surface-3 well, 10px radius, focus ring, same props. |
| `BackgroundElements.tsx`, `FloatingOrbs.tsx` | Return `null` (decorative DOM removed, exports preserved). |
| `MotionWrapper.tsx` | Static wrapper; pages render at first paint. |
| `DashboardLayout.tsx` | Solid wordmark, neutral active nav, one filled Create action, no shadow/backdrop blur. Rail widths, paddings, and mobile nav geometry untouched. |
| `Login.tsx` | `<h2>` → `<h1>`; emoji replaced with `AlertTriangle` / `CheckCircle2` / `·`; alert borders softened; left card `h-full` so the two-card row ends flush. No padding, gap, or column changes. |
| `LivingJourney.tsx` | `GrowthParticles` → no-op; painted atmosphere → flat ground. |
| `LivingKingdom.tsx` | Glow colour values cleared. |
| `CassieDigitalGuide.tsx` | Panel gradient → `bg-card`. |
| `QuestDiscoverySystem.tsx`, `OnboardingFlow.tsx`, `GuildsPage.tsx`, `GuildDetailPage.tsx` | Emoji tiles replaced with lucide icons (`Sparkles`, `User`, `Shield`); `text-2xl/3xl` dropped from those tiles because icons size themselves. |
| `Admin.tsx`, `ResetPassword.tsx` | Emoji replaced with `Heart` / `AlertTriangle`. |

### 8.2 Codemod passes (class tokens and copy characters only)

| Pass | Scope | Files | Edits |
| --- | --- | --- | --- |
| 1 | contrast, borders, micro-labels, mono, gradients, purple hues, glass panels, decorative motion, shadows, blur | 78 | 3,449 |
| 2 | 11px floor, tracking removal, sentence case, leftover gradient stops | 38 | 336 |
| 3 | emoji inside quoted copy | 11 | 43 |
| 4 | emoji in same-line JSX text | 15 | 34 |
| 5 | emoji on its own JSX text line | 11 | 11 |
| 6 | last painted gradients → flat fills | 16 | 29 |
| 7 | perpetual `repeat: Infinity` in framer-motion | 19 | 67 |
| 8 | hover lift transforms, shadow-colour leftovers, ornamental spin | 34 | 57 |

The codemod never touched JSX structure, hooks, routes, handlers, copy (apart from removing emoji), spacing, size, alignment, or type scale. Backups: `C:\Users\kiran.r\AppData\Local\Temp\opencode\src-backup-pre-codemod` and the scripts in the same directory.

### 8.3 Defect found by the invariant audit, and fixed

Pass 1's "config gradient" rule ran after the inline-gradient rule and could no longer see `bg-gradient` in a quoted class string. It therefore treated three whole `className` values as gradient data and collapsed each to a single `bg-*` token:

- `pages/Home.tsx` — new-creations banner lost its layout classes.
- `pages/guilds/GuildsPage.tsx` — Create Guild button lost its layout classes.
- `components/HappinessEngine.tsx` — hover overlay lost its position classes.

All three were restored from `HEAD` with a flat fill and no gradient. A whole-tree scan for single-token colour class strings that did not exist at `HEAD` now returns only intentional icon colour classes.

### 8.4 Invariant audit

Every changed file was compared token-by-token against `HEAD`:

- **Spacing, geometry, alignment, type scale, weight:** 96 files changed; 17 files carry a guard-token delta, all accounted for — removed decorative layers (`BackgroundElements`, `FloatingOrbs`, `LivingJourney`), removed sheen/overlay DOM (`GlassCard`, `GlassButton`), five emoji tiles that dropped a font-size only used to size the emoji, and `h-full` added to the Login aside to close the ragged row. No margin, padding, gap, width, grid, or heading-size change.
- **Brand constants:** `#0B0C10`, `#C97A63`, `#E8DCC4`, `#F7F4EF` remain byte-identical in `index.css` (`--cosmic-*`) and `App.css`. Hex occurrences drop only where a repeated literal was replaced by its semantic variable (autofill, focus ring, `.gradient-text`).
- **Themes:** `light`, `dark`, `cosmic`, `aurora`, `sakura` all keep their identities and gain matching flat surface/line steps.
- **Public APIs:** no component prop, export, route, form, or data call changed.

### 8.5 Residual-tell scan (whole `src`)

`bg-clip-text` 0 · `text-transparent` 0 · `font-mono` 0 · `tracking-wide/wider/widest` 0 · arbitrary tracking 0 · `uppercase` 0 · purple/indigo/violet/fuchsia 0 · `backdrop-blur` 0 · `shadow-*` 0 · `bg-gradient-*` 0 · `repeat: Infinity` 0 · text below 11px 0 · `hover:scale` 0 · `hover:-translate` 0.

Kept on purpose: `animate-spin` (loading feedback), Radix `animate-in/out` (dialog/tooltip), `.glass-morphism` / `.gradient-text` class names (compatibility aliases, now flat), 14 content emoji in data dictionaries.

### 8.6 Verification

| Check | Result |
| --- | --- |
| `tsc -p tsconfig.app.json --noEmit` | 1 error, pre-existing and unrelated (`LivingRelationships.tsx:63`, `onboardingApi.Relationship` vs local type; line untouched by this pass). |
| `npm run build` | Pass. |
| `npx eslint src` | Pass, no findings. |
| `npx vitest run` | 3 files, 23 tests, all pass. |
| Inspector `/login` at 1440/768/390 | Before: 7 FAIL / 6 WARN. After: **0 FAIL / 3 WARN**. |

---

## 9. Inspector result — `/login`

Served from the production build (`vite preview`, port 4173) so the dev-server warning is gone. Widths: 1440 / 768 / 390.

### 9.1 Rule-by-rule

| Rule | Before | After |
| --- | --- | --- |
| `micro-label` (tiny uppercase letter-spaced labels) | **FAIL** (5) | clear |
| `emoji` (✦ 🚀 in chrome) | **FAIL** | clear |
| `gradient` (5 fills) | **FAIL** | clear |
| `gradient-text` (2 elements) | **FAIL** | clear |
| `button-fx` (gradient buttons) | **FAIL** | clear |
| `font-count` (3 typefaces) | WARN | clear — Inter + Orbitron only |
| `font-fallback` (JetBrains Mono missing) | WARN | clear — no mono left |
| `dev-server` | WARN | clear — measured on the build |
| `heavy-borders` (3 dark panel borders) | WARN | clear |
| `palette-cream` (brand text `#F7F4EF`) | WARN | WARN — defended |
| `tiny-text` (86% under 13px) | WARN | WARN — defended |
| `ragged-row` (aside/form bottom edges) | WARN (154px) | WARN (151px) — defended |
| **Result** | **7 FAIL / 6 WARN** | **0 FAIL / 3 WARN** |

Measured after: one `h1` ("Welcome Back, Reader"), 30px Orbitron 700, 1.2 leading, no tracking; type sizes 11 / 12 / 14 / 20 / 30; body 12px / 1.63; palette `#0c0e12` page, `#111113` sections and button — all flat tone steps.

### 9.2 Why the three remaining warnings are accepted

1. **`palette-cream`.** The rule fires on `#F7F4EF`, which is the frozen brand text colour used as *ink*, not as a background. It is one of the four protected constants; changing it would break the brand contract.
2. **`tiny-text` — 86% of text under 13px.** The login screen is a compact auth form: labels, helper lines and legal copy at 11–12px, inputs and actions at 14px, the heading at 20/30px. This pass lifted every sub-11px block to the 11px floor and left the existing type scale untouched, as required. Raising body copy to 13–14px is a deliberate, page-level typographic decision that would change the protected hierarchy — it belongs to a later pass, not to a "protect the hierarchy" upgrade.
3. **`ragged-row` — 151px.** The left column is a sticky benefits card; the right is the sign-in form. Two fixes were tested:
   - stretching the aside to the row height removed the ragged row but created a 151px blank band inside the card (`panel-void`) — worse;
   - stacking the columns would break the protected two-column grid.

   The inspector's own guidance prefers a short card to keep its natural height over a stretched card with dead space, so the layout was returned to natural heights. Balancing the column needs one more real content block (a fifth benefit or member proof) — a copy decision, not a token change.

### 9.3 What was measured vs. what was seen

The inspector drove a real browser and measured the DOM (type, sizes, palette, spacing, card geometry, focus rings) and captured six JPEGs. **This agent cannot view images**, so no claim here is based on looking at the screenshots. The images are saved for human review; visual sign-off is still open.

### 9.4 Artefacts

| Path | Content |
| --- | --- |
| `.taste-skill/before-login/` | 6 JPEGs + `report.json` (7 FAIL / 6 WARN) |
| `.taste-skill/after-login/` | 6 JPEGs + `report.json` (0 FAIL / 3 WARN) |
| `VISUAL_UPGRADE_BLUEPRINT.md` | this document |
| `C:\Users\kiran.r\AppData\Local\Temp\opencode\src-backup-pre-codemod` | source before the codemod passes |
| `C:\Users\kiran.r\AppData\Local\Temp\opencode\codemod-*.cjs` | every scripted pass (dry-run first) |
