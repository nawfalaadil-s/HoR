# HOUSE OF RAVANA — DASHBOARD MOTION REMEDIATION REPORT

- **Project root:** `D:\HG\HoR`
- **Scope:** Admin Dashboard (`/admin`) and User Dashboard (`/dashboard`) motion findings F-01–F-05 from `HOUSE_OF_RAVANA_DASHBOARD_MOTION_CODE_REVIEW.md`
- **Date:** 2026-12-20
- **Mode:** Targeted remediation only. No redesign, no repeat audit, no other phase started.
- **Source authority:** `HOUSE_OF_RAVANA_DASHBOARD_MOTION_CODE_REVIEW.md` was used as the baseline.

## 1. Required status labels

- **F-01: DONE**
- **F-02: DONE**
- **F-03: DONE**
- **F-04: DONE**
- **F-05: DONE**

F-05 is complete for **static code verification only**. Browser runtime verification is **BLOCKED** by the existing application configuration gate at `frontend/src/App.tsx:37`; no bypass was attempted.

---

## 2. Files modified by this remediation

1. `frontend/src/styles/dashboard-motion.css`
2. `frontend/src/components/admin/AdminAnalyticsOverview.tsx`

### Authorized but not modified

- `frontend/src/pages/Admin.tsx` — inspected for F-05; no code change was supported by the evidence.
- `frontend/src/pages/Dashboard.tsx` — inspected for F-05; no code change was supported by the evidence.

These two files were already modified in the working tree before this remediation task. This task did not alter them.

---

## 3. Exact changes

### F-01: Gold color syntax — DONE

**Evidence before change**

- `dashboard-motion.css` used `hsl(var(--cosmic-gold))` for:
  - the admin active-tab underline (`background`)
  - the dashboard focus outline (`outline`)
- `frontend/src/styles/index.css:20` defines `--cosmic-gold: #E8DCC4` as a hexadecimal brand constant.
- `hsl()` around a hex token is invalid, so those declarations were discarded. The global `:focus-visible` fallback at `index.css:291-295` still produced a focus ring, but the gold tab underline was not rendered by the intended rule.

**Change made**

- Replaced both invalid declarations with `var(--cosmic-gold)`.
- No palette value was redefined and no new gold value was introduced.

**Final source evidence**

- `.hor-admin .admin-tab::after { background: var(--cosmic-gold); }` — `dashboard-motion.css:76`
- `.hor-admin :where(...):focus-visible, .hor-user :where(...):focus-visible { outline: 2px solid var(--cosmic-gold); }` — `dashboard-motion.css:176-180`

### F-02: Reduced-motion handling — DONE

**Evidence before change**

The existing reduced-motion block did not cover:

- admin tab active movement (`.admin-tab:active`)
- admin tab underline transition (`.admin-tab::after`)
- user navigation active/hover movement (`.user-nav-item`)
- user action button active movement (`.user-action-btn:active`)
- user mobile navigation active movement (`.user-mobile-nav-btn:active`)
- ring hover filter and its child background transition (`.admin-ring`)
- KPI icon hover scaling (`group-hover:scale-105` in `AdminAnalyticsOverview.tsx`)

**Change made in `dashboard-motion.css`**

The `@media (prefers-reduced-motion: reduce)` block was extended so that:

- unnecessary animations remain disabled (`animation: none !important`)
- nonessential transitions are disabled (`transition: none !important`) for KPI/health cards, admin tabs and tab underline, rings and the ring child transition, user panels, user nav items, stat cards, action buttons, mobile nav buttons, notifications and feed items
- unnecessary transforms are disabled (`transform: none !important`) for card hover states, admin tab active state, user nav movement, user action hover/active states, mobile nav active state, notification hover, and the KPI icon `group-hover:scale-105`
- ring hover filter is removed (`filter: none !important`)

Visible focus and active-state feedback were preserved:

- focus outlines remain `var(--cosmic-gold)`
- tab active state remains communicated through `data-active="true"` on `::after`
- color/background/state changes were not disabled
- no functionality was disabled

Specificity was handled with `!important` inside the reduced-motion media query. The escaped Tailwind selectors used were `.group-hover\:scale-105` and `.transition-\[background\]`.

**Related source inspected but not changed**

- `MotionWrapper.tsx` documents that app screens perform no entrance motion.
- `GlassCard.tsx` documents that `glow`/`cinematic` are compatibility props only.
- `index.css:401-415` marks legacy decorative classes inert.
- These established that no new decorative motion should be added to satisfy F-04.

### F-03: KPI count-up behaviour — DONE

**Evidence before change**

`useCountUp` in `AdminAnalyticsOverview.tsx`:

- initialized state with `useState(0)`
- always animated from `from = 0`
- restarted the visible value at zero whenever `target` changed
- correctly cancelled its RAF on cleanup, but had no stale-callback guard
- already respected reduced motion and SSR through optional chaining on `matchMedia`

**Change made**

`frontend/src/components/admin/AdminAnalyticsOverview.tsx`:

- imported `useRef`
- changed state initialization from `0` to `target`
- added `fromRef`, initialized to `target`
- when reduced motion, `duration <= 0`, or SSR applies, the ref and state are set directly to `target`
- when the value is unchanged (`from === target`), no animation starts
- when the target changes, the animation starts from the last displayed value stored in `fromRef`, not from zero
- each tick writes the displayed value back to `fromRef`; the final tick sets the exact `target`
- added a `cancelled` guard so a stale callback cannot call `setValue`
- cleanup sets `cancelled = true` and calls `window.cancelAnimationFrame(raf)`
- kept the existing `easeOutCubic` timing and `duration = 700`

No KPI formula, value, formatting, loading state, or metric source was changed. No metric was fabricated or altered.

### F-04: Motion class cleanup — DONE

Grep across `frontend/src` confirmed the following appeared only inside `dashboard-motion.css`, with no TSX usage:

| Item | Decision | Reason |
|---|---|---|
| `.admin-hero` | Removed dead rule and reduced-motion reference | No element uses this class; adding it would introduce new decorative entrance motion, which is prohibited. |
| `.admin-action-btn` | Removed dead rules and reduced-motion references | No element uses this class. Existing admin buttons are styled elsewhere. |
| `.admin-row` | Removed dead rules and reduced-motion reference | No element uses this class. |
| `.hor-reveal` | Removed dead rule and reduced-motion references | No element uses this class. |
| `.hor-reveal-fade` | Removed dead rule and reduced-motion references | No element uses this class. |
| `.hor-reveal-scale` | Removed dead rule and reduced-motion references | No element uses this class. |
| `--dm-ease-soft` | Removed declaration | Unused after dead-rule removal. |
| `--dm-distance-sm` | Removed declaration | Unused after dead-rule removal. |
| `.hor-stagger` / `.hor-stagger-item` | Retained | These are used by existing dashboard elements and are layout/stagger helpers, not hidden-content entrance motion. |
| `@keyframes hor-rise`, `hor-fade`, `hor-scale-in`, `hor-drawer-in`, `hor-overlay-in`, `hor-bar-grow` | Retained | Still referenced by retained active motion rules. |

No dead class was applied to TSX merely to “use” it. No unrelated styling was changed.

### F-05: Modal and drawer interaction — DONE (static verification; runtime BLOCKED)

No code change was made because the source did not support one.

**Admin modals — `frontend/src/pages/Admin.tsx`**

- Confirm modal: `role="dialog"`, `aria-modal="true"`, `aria-label="Confirm admin action"` at line 904.
- Session-warning modal: `role="dialog"`, `aria-modal="true"`, `aria-label="Session expiring soon"` at line 948.
- Explicit close actions are present.
- Confirm modal Escape handler is registered and cleaned up at lines 280-284.
- Session-warning modal has explicit actions; no Escape handler was added because this was not a motion defect and would be an unrelated behavior change.

**User mobile drawer — `frontend/src/pages/Dashboard.tsx`**

- Drawer state: `mobileMenuOpen` at line 309.
- Escape handler with cleanup: lines 326-333.
- Focusable overlay close button with `aria-label="Close menu overlay"`: line 517.
- Drawer uses `role="dialog"`, `aria-modal="true"`, `aria-label="Dashboard navigation"`: line 518.
- Explicit close button with `aria-label="Close menu"`: line 521.
- Navigation actions close the drawer: lines 529 and 544.
- Toggle button exposes `aria-expanded`: line 464.

**Motion evidence**

- No `pointer-events` gating was found in the overlay/drawer/modal implementations.
- Admin overlay entry is opacity-only and short; panel entry is 240 ms.
- User overlay entry is 180 ms; drawer entry is 260 ms with a small translate.
- Entry animations do not move hit targets into place from a materially different final geometry.
- Reduced-motion rules set `animation: none !important` on modal overlays/panels and mobile overlay/drawer, so reduced-motion users do not wait for entry animations.
- No focus trap or focus-move behaviour was introduced or removed. The pre-existing focus-management model was left unchanged.

**Runtime limitation**

Browser runtime verification was not performed because `frontend/src/App.tsx:37` returns the configuration error screen when Supabase is not configured. This gate was not bypassed.

---

## 4. Verification results

### 4.1 TypeScript

Command:

```powershell
cd D:\HG\HoR\frontend; npx.cmd tsc --noEmit
```

Result: **`TSC_OK`**

### 4.2 ESLint

Command:

```powershell
cd D:\HG\HoR\frontend; npx.cmd eslint src/pages/Admin.tsx src/pages/Dashboard.tsx src/components/admin/AdminAnalyticsOverview.tsx
```

Result: **`ESLINT_OK`**

### 4.3 Source / CSS inspection

- `grep` confirmed no remaining `hsl(var(--cosmic-gold))`.
- `grep` confirmed no remaining references to `admin-hero`, `admin-action-btn`, `admin-row`, `hor-reveal`, `hor-reveal-fade`, `hor-reveal-scale`, `--dm-ease-soft`, or `--dm-distance-sm`.
- Final `dashboard-motion.css` was read in full after the last edit; the reduced-motion block is present at lines 182-227.
- Final `useCountUp` implementation was read and inspected at lines 17-61.
- `git diff` was reviewed for the two modified source files.
- No config, environment, credential, or Supabase file was inspected.

### 4.4 Automated tests

Full-suite command:

```powershell
cd D:\HG\HoR\frontend; node node_modules/vitest/vitest.mjs run
```

Result:

- `Test Files 5 failed | 7 passed (12)`
- `Tests 8 failed | 58 passed (66)`
- Duration: `77.22 s`
- Suite is **not green**.

Exact failing files/tests in the full run:

1. `src/test/App.test.tsx` — `App Routing > should render landing page at root` — `TestingLibraryElementError`; error screen showed `window.matchMedia is not a function`.
2. `src/test/App.test.tsx` — `App Routing > should have navigation links` — `TestingLibraryElementError: Unable to find role="link"`; same matchMedia error screen.
3. `src/test/auditFixes.test.tsx` — `Draggable & Customizable Dashboard Widgets > renders customizable widgets and persists visibility, resize, and reorder actions` — `Test timed out in 15000ms`.
4. `src/test/customizationStudio.test.tsx` — `Dynamic Customization Studio > renders 3-panel Customization Studio, switches theme, edits hex color, applies layout preset, and supports Undo/Reset` — `Test timed out in 15000ms`.
5. `src/test/loginMagicLink.test.tsx` — `Login Magic Link & Email OTP > renders Google login without Apple and supports passwordless Magic Link / OTP` — missing expected text at `src/test/loginMagicLink.test.tsx:46`.
6. `src/test/phase1.test.tsx` — `Phase 1 landing page fixes > shows verified live counts and no invented game statistics` — `TypeError: window.matchMedia is not a function` at `src/pages/Index.tsx:194`.
7. `src/test/phase1.test.tsx` — `Phase 1 landing page fixes > shows an honest unavailable fallback and offers retry` — same matchMedia error.
8. `src/test/phase1.test.tsx` — `Phase 1 landing page fixes > links FAQ triggers to stable panels and updates expanded state` — same matchMedia error.

**Comparison with baseline**

The prior motion review recorded:

- `Test Files 3 failed | 9 passed (12)`
- `Tests 6 failed | 60 passed (66)`

Baseline failures were:

- the two `App.test.tsx` failures
- the one `loginMagicLink.test.tsx` failure
- the three `phase1.test.tsx` failures

The two additional full-run failures were timeouts in `auditFixes.test.tsx` and `customizationStudio.test.tsx`. They were not present in the baseline. Neither test imports or renders the modified dashboard-motion files, `AdminAnalyticsOverview`, `Admin.tsx`, or `Dashboard.tsx`; they render `DashboardWidgets` and `ThemeSelector` with `PersonalizationProvider`.

Targeted rerun command:

```powershell
cd D:\HG\HoR\frontend; node node_modules/vitest/vitest.mjs run src/test/auditFixes.test.tsx src/test/customizationStudio.test.tsx
```

Result:

- `Test Files 2 passed (2)`
- `Tests 11 passed (11)`
- Duration: `35.20 s`

Therefore, the two extra full-suite failures were reproducible only under the full parallel suite load and passed in isolation. They are classified as load-related/flaky timeouts, not deterministic regressions from this remediation. The six baseline failures remain unchanged and unrelated to dashboard motion. No test references `useCountUp`, `dashboard-motion`, `hor-stagger`, or `AdminAnalyticsOverview`.

No dependencies were installed or upgraded. The `npm.ps1` wrapper failed in the constrained PowerShell environment, so the direct installed Vitest binary was used instead.

### 4.5 Browser runtime verification

Status: **BLOCKED**

- `frontend/src/App.tsx:37` short-circuits to `<SupabaseConfigError />` when the app configuration gate is not satisfied.
- No browser claim is made.
- No configuration gate bypass was attempted.
- No Supabase access was used to satisfy runtime verification.

---

## 5. Remaining issues

1. Browser runtime QA for modals/drawer and actual reduced-motion rendering remains **BLOCKED** by the existing config gate. Static verification only is claimed.
2. The full automated suite remains **not green**: six pre-existing failures remain, plus two full-suite timeouts that passed on isolated rerun.
3. No dedicated automated test was added for `useCountUp` or dashboard-motion classes. This matches the prior audit’s informational finding that dashboard-motion coverage is absent; adding such coverage was outside this task’s authorized scope.
4. No WCAG compliance claim is made from source inspection alone.
5. Carried-over, out-of-scope item from the earlier SEO task: authoritative domain confirmation is still required before any SEO/URL change. No SEO or URL change was made in this task.

---

## 6. Confirmations

- **Supabase was not accessed at any level.** No dashboard, CLI, client, API, database, auth, storage, query, mocking, bypass, or service interaction was performed.
- **No environment file or credential was inspected.**
- **The configuration gate at `frontend/src/App.tsx:37` was not bypassed.**
- **No dependency was installed, removed, or upgraded.**
- **No backend, authentication, routing, database, or API change was made.**
- **No redesign, unrelated cleanup, or destructive operation was performed.**
- **No commit, push, merge, or deployment occurred.** Repository `HEAD` remained `133cb8fd283a928e5b9412b5d757afa8ffbf6ea7`; changes remain local/uncommitted.
- **No other audit or phase was started.** Work stopped after F-01–F-05 and this verification report.
