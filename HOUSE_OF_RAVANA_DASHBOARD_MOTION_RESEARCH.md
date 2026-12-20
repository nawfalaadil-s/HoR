# HOUSE OF RAVANA — DASHBOARD MOTION RESEARCH

Date: 2026-05-20
Scope: Admin Dashboard (`/admin`) + User Dashboard (`/dashboard`) only.
Constraint honored: No Supabase access/config/bypass. No backend/auth/route/data-flow changes. No landing/login changes.

## Method (honest)
- **Directly observed (this session):** fetched public pages/docs via web tools and inspected source structure/content where returned (`linear.app`, `stripe.com/payments`, Webflow article page, Chrome motion guide, web.dev animations guide, web.dev reduced-motion guide, WCAG 2.2 recommendation page, Apple HIG motion URL fetch). Also inspected local HoR dashboard code (`Admin.tsx`, `Dashboard.tsx`, `AdminAnalyticsOverview.tsx`, `GlassCard.tsx`, `MotionWrapper.tsx`, `index.css`, `tailwind.config.ts`, `package.json`).
- **Not possible in this environment:** interactive pointer/scroll/touch inspection in a real browser, frame-by-frame motion profiling, or runtime dashboard QA (blocked by existing app Supabase-config gate; no bypass attempted).
- **Labeling rule used below:** each reference states *Observed evidence* (what was actually seen in fetched material/code), *Published/documented behavior* (source docs), and *Design interpretation* (how HoR can reinterpret).

## Existing HoR dashboard baseline (direct code observation)
- Stack: React 18.3.1, TypeScript 5.9.3, Vite 7, Tailwind 3.4.17, React Router 6.30.1, `framer-motion@^12.34.3` already installed (not meaningfully used by dashboards).
- `MotionWrapper` is a no-op wrapper (comment: "content is present at first paint... motion in this product is feedback only").
- `GlassCard` has subtle hover border/shadow transition (`duration-200`) and accepts `glow/cinematic` (mostly visual/static now).
- `AdminAnalyticsOverview` has bar/ring visuals; bars use `transition-all duration-700` but no mount choreography/count-up.
- Admin has tabbed sections, moderation queue actions, confirm modal, session-expiring modal, real DB metrics.
- User dashboard has welcome banner, setup checklist, featured dispatch, feed, stats, trending, notifications, quick actions, mobile drawer, mobile bottom nav.
- Global CSS already includes reduced-motion handling (`prefers-reduced-motion` and `html.a11y-reduced-motion` disable animations/transitions).
- Existing issues fixed previously (per reports/code): corrupted copy/labels, decorative background noise removed, modal a11y/Escape, mobile drawer a11y. Runtime still unverified due config gate.

## References (12)

### 1) Linear — https://linear.app
- **Observed evidence:** Fetched homepage copy/structure shows a product-led command/workflow narrative ("Plan / Build / Review", issue/project hierarchy, focused workbench/review flows), dense but calm information hierarchy, clear CTA priority. No animation timing values observable via static fetch.
- **Published/documented behavior:** Linear publicly positions speed/clarity/keyboard-first workflow (product messaging). (Not a motion spec.)
- **Design interpretation:** Admin should borrow *operational calm*: crisp hierarchy, immediate readability, fast state feedback, no celebratory motion. Appropriate for **Admin**. Risk: copying Linear's dark-minimal look too literally would erase HoR identity.

### 2) Stripe Payments — https://stripe.com/payments
- **Observed evidence:** Fetched page shows structured sectioning (online/global/in-person/payments performance), strong value hierarchy, data proof points, restrained professional tone, clear CTA grouping.
- **Published/documented behavior:** Stripe docs/design system emphasize clarity and trust in financial workflows (public product patterns).
- **Design interpretation:** Use clear metric grouping and confidence-building status presentation in Admin; avoid marketing-page theatrics. Appropriate for **Admin**. Risk: over-polished marketing transitions can slow task UIs.

### 3) Vercel Dashboard (login-gated) — https://vercel.com/dashboard
- **Observed evidence:** Direct dashboard fetch returned login gate; no interaction inspectable.
- **Published/documented behavior:** Vercel's public product language emphasizes speed and deployment feedback; dashboard patterns are commonly documented as fast state transitions.
- **Design interpretation:** Only as a cautionary reference: status changes should feel immediate and legible. Appropriate as principle for **Admin** (limited). Risk: cannot verify specifics; no visual copying.

### 4) Webflow Blog — "Examples of Website Animations" — https://webflow.com/blog/webpage-animation
- **Observed evidence:** Fetched article (2026) frames animations as enhancing storytelling/engagement and highlights intentional use-cases (not decorative overload).
- **Published/documented behavior:** Article recommends purposeful animation tied to user understanding/engagement.
- **Design interpretation:** Use motion to explain hierarchy/state changes (tab switch, modal confirm, feed refresh) rather than constant decoration. Appropriate for **Admin + User**. Risk: marketing-site animation patterns can be too loud for dashboards.

### 5) Chrome UI Motion Guidelines — https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/motion
- **Observed evidence:** Fetched guidance explicitly recommends `clip-path` for performant reveals, avoiding `width/height/top/left` for frequent animation, using transform/opacity, and respecting reduced motion/user preference patterns.
- **Published/documented behavior:** Prefer composited properties; use motion to support comprehension; avoid layout-thrashing animations.
- **Design interpretation:** Use transform/opacity/reveal animations for card entry, tab panels, modal/drawer; avoid animating layout metrics. Appropriate for **Admin + User**. Risk: overusing clip-path can harm readability if aggressive.

### 6) web.dev Animations Guide — https://web.dev/articles/animations-guide/
- **Observed evidence:** Fetched guide states "high-performance CSS animations" and emphasizes transform/opacity performance.
- **Published/documented behavior:** Animate compositor-friendly properties; avoid expensive properties.
- **Design interpretation:** All HoR dashboard motion tokens should map to opacity/translate/scale/shadow-color changes only where cheap. Appropriate for **Admin + User**. Risk: box-shadow animation can still be costly if overused.

### 7) web.dev Learn Accessibility: Motion — https://web.dev/learn/accessibility/motion
- **Observed evidence:** Fetched page discusses vestibular disorders, distraction/ADHD concerns, flashing/moving content harms.
- **Published/documented behavior:** Provide reduced-motion handling; avoid flashing/repetitive motion; do not make motion required.
- **Design interpretation:** No autoplay loops, no parallax/continuous floating, no flashing; keep reveals short and disable non-essential motion under `prefers-reduced-motion`. Appropriate for **Admin + User**. Risk: overly subtle motion may be missed but is safer.

### 8) Apple Human Interface Guidelines — Motion — https://developer.apple.com/design/human-interface-guidelines/motion
- **Observed evidence:** URL fetched but markdown extraction returned minimal content in this environment (no detailed text captured).
- **Published/documented behavior:** Apple HIG broadly frames motion as purposeful, brief, and not distracting (widely documented principle).
- **Design interpretation:** Treat motion as feedback/continuity, not spectacle; keep admin motion especially restrained. Appropriate for **Admin + User**. Risk: low direct evidence from fetch; use as secondary principle only.

### 9) WCAG 2.2 Recommendation — https://www.w3.org/TR/WCAG22/
- **Observed evidence:** Fetched W3C Recommendation page (WCAG 2.2, Dec 12 2024) confirmed as authoritative accessibility standard.
- **Published/documented behavior:** WCAG includes motion/animation-related criteria (e.g., animation from interactions, timing, focus appearance/visibility obligations in context of operability/perceivability).
- **Design interpretation:** Motion must not hide content/focus, must remain operable by keyboard/touch, and avoid motion-dependent meaning. Appropriate for **Admin + User**. Risk: decorative motion can create focus/contrast regressions.

### 10) Awwwards / Motion Web collection — https://www.awwwards.com/websites/motion
- **Observed evidence:** Search/fetch result indicated a curated motion-website collection (index-level evidence only; individual site interactions not interactively inspected here).
- **Published/documented behavior:** Awwwards curates motion-heavy experiences.
- **Design interpretation:** Use as *anti-pattern filter*: avoid awards-site spectacle in product dashboards. Select only micro-interaction lessons (staging, easing restraint). Appropriate for **User (very limited)**, mostly **Neither** for admin. Risk: high temptation to over-animate.

### 11) Godly.website — https://godly.website
- **Observed evidence:** Search results/pages indicate curated modern interactive website examples; no interactive inspection performed in this session.
- **Published/documented behavior:** Curated gallery of interaction-forward websites.
- **Design interpretation:** Borrow only "signature moment" thinking (one memorable welcome reveal) for User dashboard; reject continuous cursor/scroll gimmicks. Appropriate for **User (limited)**. Risk: gallery bias toward visual novelty.

### 12) GitHub repository/product UI pattern (reference via public ecosystem) — https://github.com
- **Observed evidence:** Public product known for dense operational interfaces; not interactively inspected in this session. (No fetched interaction details.)
- **Published/documented behavior:** Common GitHub UI pattern: fast, minimal transitions, clear status badges, focus on content/tasks.
- **Design interpretation:** Admin tables/queues/modals should prioritize instant comprehension and minimal transition delay. Appropriate for **Admin**. Risk: can become too plain; HoR needs a royal identity layer through typography/color/material cues, not animation.

## Synthesis (applied to HoR)

### Admin — "Royal Operations System" (selected)
- Mood: authority, precision, calm control, trust.
- Motion role: confirm state, orient tab changes, reveal hierarchy, make metrics legible.
- Signature interactions: command-hero reveal; KPI count-up on first render (reduced-motion aware); tab indicator + content fade; bar/ring data reveal; modal scale/fade; restrained row/action hover.
- Reject for admin: continuous background motion, confetti, dramatic page transitions, playful overshoot, scroll-jacking, cursor-follow effects.

### User — "Living Kingdom" (selected)
- Mood: identity, belonging, progress, warm momentum.
- Motion role: welcome/orientation, tactile navigation, feed/content liveliness without noise.
- Signature interactions: welcome banner staged reveal; stat/quick-action tactile lift; feed stagger reveal (small); mobile drawer slide + overlay fade; bottom-nav tactile press.
- Reject for user: fake XP/level animations, endless counters, confetti on static load, particle/orb effects, over-parallax.

## Performance/accessibility constraints carried into spec
- Animate `transform`/`opacity` primarily; avoid layout-affecting animations.
- No continuous loops/infinite decorative animation.
- No animation-dependent content visibility; content remains visible by default.
- Respect `prefers-reduced-motion` and existing `html.a11y-reduced-motion`.
- Keep interaction latency immediate (hover/press <= 180ms; reveals <= 620ms).
- Preserve keyboard focus, ESC/modal behavior, and existing data flows.
