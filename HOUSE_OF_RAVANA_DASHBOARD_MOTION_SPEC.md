# HOUSE OF RAVANA — DASHBOARD MOTION SPEC

Date: 2026-05-20
Scope: `frontend/src/pages/Admin.tsx`, `frontend/src/pages/Dashboard.tsx`, `frontend/src/components/admin/AdminAnalyticsOverview.tsx`, dashboard-scoped motion CSS only.
No new dependencies. No backend/auth/Supabase/route/data-flow changes.

## 1) Motion direction

### Admin — "Royal Operations System"
- Personality: precise, authoritative, stable, high-signal.
- Motion feel: crisp ease-out, short distances, no bounce/elastic theatrics.
- Primary purpose: orientation (tab/content changes), status confidence (metrics/charts), action confirmation (modals).

### User — "Living Kingdom"
- Personality: warm, alive, personal, welcoming.
- Motion feel: slightly softer reveal, tactile lift/press, small stagger.
- Primary purpose: welcome/orientation, discoverability, tactile feedback, feed vitality.

### Shared rule
- Motion supports meaning; no decorative loops.
- Content is fully visible without motion.
- Existing functionality/flows unchanged.

## 2) Shared motion tokens (dashboard-scoped CSS vars)
Defined on `.hor-admin, .hor-user` in `frontend/src/styles/dashboard-motion.css`:
- `--dm-fast: 140ms` — hover/press/focus feedback.
- `--dm-base: 220ms` — standard component state transitions.
- `--dm-slow: 360ms` — panel/content reveals.
- `--dm-reveal: 520ms` — staged entry reveals.
- `--dm-ease: cubic-bezier(0.2, 0.8, 0.2, 1)` — standard.
- `--dm-ease-out: cubic-bezier(0.16, 1, 0.3, 1)` — reveals/enter.
- `--dm-ease-soft: cubic-bezier(0.33, 1, 0.68, 1)` — soft state.
- `--dm-distance: 10px` / `--dm-distance-sm: 6px` — max translate distance.

No global token files modified.

## 3) Signature interactions selected

### Admin
1. **Command hero reveal** (`.admin-hero`, rise 560ms): establishes hierarchy on load.
2. **KPI count-up** (JS `useCountUp`, 850ms easeOutCubic, reduced-motion aware): makes real metrics feel live without fake values.
3. **Tab indicator + tabpanel fade** (`.admin-tab[data-active]` underline scaleX, `.admin-tabpanel` fade 260ms): confirms location and content change.
4. **Health/overview card hover lift** (`.admin-health-card`, translateY -2px, 220ms): tactile affordance.
5. **Chart bar grow + ring sweep** (`.admin-bar-fill` scaleY, ring conic transition): data reveal with meaning.
6. **Modal overlay/panel entrance** (overlay fade 180ms, panel scale-in 240ms): confirms critical action context.
7. **Action button feedback** (`.admin-action-btn` hover lift/press return): immediate control response.

### User
1. **Welcome banner staged reveal** (`.user-welcome`, rise 620ms): personal entry moment.
2. **Navigation tactile feedback** (`.user-nav-item` active press/translate): responsive wayfinding.
3. **Stat card micro-lift** (`.user-stat-card`): playful but restrained.
4. **Feed stagger reveal** (`.hor-stagger` / `.hor-stagger-item`, 20ms increments): content orientation.
5. **Quick action tactile lift** (`.user-action-btn`): clear call-to-action affordance.
6. **Mobile drawer + overlay transition** (`.user-mobile-drawer` slide-in 260ms, overlay fade 180ms): spatial continuity.
7. **Bottom-nav tactile press** (`.user-mobile-nav-btn` scale 0.96 on active): thumb feedback.

## 4) Component-level animation map

| Area | Component/selector | Trigger | Motion | Duration/ease | Reduced motion |
|---|---|---|---|---:|---|
| Admin hero | `.admin-hero` | mount | opacity + translateY(10px)->0 | 560ms ease-out | no animation |
| Admin KPI cards | `.admin-kpi-card`, `KpiCard` | mount / hover | stagger rise; hover lift; count-up number | 520ms / 220ms / 850ms | no stagger/count-up animates; final value shown |
| Admin tabs | `.admin-tab` | active/hover/press | underline scaleX, color/bg | 140-220ms | no underline animation/transition |
| Admin tab content | `.admin-tabpanel` | tab change mount | fade in | 260ms ease | no animation |
| Admin overview cards | `.admin-health-card` | mount/hover | stagger rise; hover lift | 520ms / 220ms | no animation/transform |
| Admin bars | `.admin-bar-fill` | mount | scaleY grow | 700ms ease-out | no animation |
| Admin rings | `.admin-ring` + conic bg | mount/update | value count-up + bg transition | 800ms | final value shown, no transition |
| Admin modals | `.admin-modal-overlay/.admin-modal-panel` | conditional mount | fade / scale+rise | 180/240ms | no animation |
| Admin action buttons | `.admin-action-btn` | hover/press | translateY/opacity | 140ms | no transition |
| User welcome | `.user-welcome` | mount | rise | 620ms ease-out | no animation |
| User panels/cards | `.user-panel/.user-stat-card/.user-action-btn` | hover/press | lift/scale | 140-220ms | no transform |
| User nav | `.user-nav-item` | hover/active/press | translate/color | 140ms | no transform |
| User feed | `.user-feed-item.hor-stagger-item` | mount | stagger rise | 520ms staggered | no animation |
| User notifications | `.user-notification` | hover | bg + translateX 2px | 140ms | no transform |
| User mobile drawer | `.user-mobile-overlay/.user-mobile-drawer` | open | fade / slide from left | 180/260ms | no animation |
| User mobile nav | `.user-mobile-nav-btn` | press | scale 0.96 | 140ms | no transform |

## 5) Responsive behaviour
- Desktop: all selected motions enabled (except reduced-motion users).
- Tablet: same motions; hover-lift effects are harmless on touch (no hover-only functionality).
- Mobile: drawer/bottom-nav/press feedback prioritized; no large translate distances; stagger remains short.
- No horizontal overflow introduced (small translateY/X values only).

## 6) Accessibility alternatives
- `prefers-reduced-motion: reduce` disables dashboard motion animations/transitions/transforms in `dashboard-motion.css`.
- Existing global reduced-motion rules in `index.css` remain active.
- Count-up checks `prefers-reduced-motion` and renders final value immediately.
- No content hidden behind animation; keyframes end at visible state.
- Focus-visible outlines preserved/enhanced for tabs/buttons/inputs/textareas.
- Modal Escape handling already present; preserved.
- No flashing/strobing/looping/infinite decorative animation.

## 7) Performance constraints
- Only `transform`/`opacity` animated for frequent interactions; bar grow uses transform scaleY (compositor-friendly).
- Ring uses conic-gradient background transition (small, bounded count of elements); acceptable but noted for QA.
- No JS animation loops except temporary requestAnimationFrame during count-up (stops at target).
- No `will-change` spam.
- No scroll-jacking/parallax.
- No new dependency added; uses existing React + CSS (+ installed framer-motion not required).

## 8) Explicitly rejected
- Particle/orb backgrounds, cursor followers, neon glows, heavy glassmorphism, 3D tilt.
- Continuous floating/rotating icons.
- Fake live counters, fake achievements/progress, confetti.
- Full-page route transition choreography.
- Aggressive parallax/scroll hijack.
- Animating layout properties (`width/height/top/left/margin`) for interaction.
