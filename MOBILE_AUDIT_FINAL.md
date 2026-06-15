# Mobile Experience Audit — House of Ravana

**Date:** 2026-06-15  
**Scope:** Dashboard, Admin, Profile, Settings, Navigation  
**Verdict:** Only remaining issues listed below.

---

## 1. Dashboard

| # | Issue | Location | Severity |
|---|-------|----------|----------|
| D1 | **Left sidebar (navigation, stats, quick actions, Cassie widget) is completely hidden on mobile** — `hidden lg:block` on the entire `<aside>` means mobile users lose access to Navigation, Your Stats, Quick Actions, and Cassie AI widget. No mobile-equivalent drawer or hamburger menu exists on this page. | `Dashboard.tsx` line 360 | **High** |
| D2 | **Right sidebar (Activity Stats, Trending, Notifications, Quote) is completely hidden on mobile** — `lg:col-span-3` with no `block` on smaller screens. Mobile users cannot see activity stats, trending topics, notifications preview, or daily quote. | `Dashboard.tsx` line 581 | **High** |
| D3 | **Header greeting ("Good Morning, {name}") hidden on mobile** — `hidden sm:block` on line 332 hides the personalized greeting and date on screens <640px. | `Dashboard.tsx` line 332 | Low |
| D4 | **3-column grid layout (`lg:grid-cols-12`) collapses to single column with no reflow strategy** — the center feed becomes full-width but the sidebars simply vanish rather than being repositioned (e.g., stacked below feed or in a drawer). | `Dashboard.tsx` line 357 | **High** |

---

## 2. Admin

| # | Issue | Location | Severity |
|---|-------|----------|----------|
| A1 | **Hero banner image (`min-h-[390px]`) is too tall for mobile screens** — no responsive height reduction. On a typical 375px-tall phone screen, this single banner consumes the entire viewport. | `Admin.tsx` line 292 | Medium |
| A2 | **4-column stat cards (`grid-cols-2 md:grid-cols-4`) — 2-column is acceptable but cards may be cramped** — padding (`p-5`) and large text (`text-3xl`) may cause horizontal overflow on very narrow devices (<350px). | `Admin.tsx` line 352 | Low |
| A3 | **Growth/Activity/Engagement chart grid (`md:grid-cols-3`) collapses to 1 column on mobile** — MiniBarChart bars become very narrow and may be hard to read. | `Admin.tsx` line 385 | Low |
| A4 | **Ring metrics (`sm:grid-cols-3 xl:grid-cols-1`) — on mobile shows as 3 columns** which may be too cramped for the ring visualization. | `Admin.tsx` line 409 | Low |
| A5 | **Tab bar has no horizontal scroll or wrapping** — 5 tabs ("correspondents", "dispatches", "reports", "moderation_log", "pressroom") plus filter buttons can overflow horizontally on narrow screens. | `Admin.tsx` line 467-514 | **High** |
| A6 | **Search input and filter buttons in tab bar have no mobile-responsive layout** — `ml-auto` flex positioning causes overlap on small screens. | `Admin.tsx` line 487-513 | Medium |
| A7 | **Desktop table views are hidden on mobile (`hidden md:block`), but mobile card views have dense information** — action buttons (Ban, Remove, Review, Action, Dismiss) are small touch targets (<44px) and may be difficult to tap accurately. | `Admin.tsx` lines 529-934 | Medium |

---

## 3. Profile

| # | Issue | Location | Severity |
|---|-------|----------|----------|
| P1 | **Cover/banner area (`h-44`) combined with large avatar (`w-28 h-28`) and profile info creates a very long vertical stack on mobile** — user must scroll significantly to reach posts content. | `Profile.tsx` lines 304-386 | Low |
| P2 | **Achievement Vault grid (`grid sm:grid-cols-2`) is fine but the Ravana AI Guide card below it duplicates content already in Dashboard's Cassie widget** — on mobile where screen real estate is precious, this redundancy wastes space. | `Profile.tsx` lines 409-462 | Low |
| P3 | **Edit Profile / Privacy Settings / Theme Settings buttons in "Connect" section are full-width GlassButtons that stack vertically** — takes up significant vertical space on mobile. Could be consolidated into a single "Settings" link. | `Profile.tsx` lines 511-533 | Low |

---

## 4. Settings (ProfileSettings.tsx)

| # | Issue | Location | Severity |
|---|-------|----------|----------|
| S1 | **Page uses generic `max-w-lg mx-auto px-4` layout** — works adequately but has no visual distinction from other pages. The form inputs use `bg-muted` / `border-border` classes that may not match the cosmic theme on mobile if theme context is lost. | `ProfileSettings.tsx` lines 86-141 | Low |
| S2 | **Avatar upload label text ("Change Photo") is small (`text-xs`) and may be hard to tap** — the entire label is clickable but the visual affordance is weak on mobile. | `ProfileSettings.tsx` line 101 | Low |
| S3 | **Only `/settings/profile` route is implemented** — `/settings/security`, `/settings` (general), `/theme`, `/language`, `/privacy`, `/accessibility` all go to `UserFlowPage` which is a generic placeholder. Mobile users have no dedicated security settings page, theme selector exists but is separate. | `App.tsx` lines 332-352 | Medium |

---

## 5. Navigation (DashboardLayout.tsx)

| # | Issue | Location | Severity |
|---|-------|----------|----------|
| N1 | **Mobile bottom nav is missing key routes** — only includes Home, Explore, Create, Notifications, Profile. Missing: Messages, Games, Friends, Cassie AI, Settings, Admin. Users must use the hamburger-less Desktop sidebar (which doesn't show on mobile) or manually navigate. | `DashboardLayout.tsx` lines 100-116 | **High** |
| N2 | **No hamburger menu or drawer for additional navigation** — the desktop sidebar (`hidden md:flex`) is completely absent on mobile. There is no menu button, no drawer, no way to access Messages, Games, Friends, Settings, or Admin from mobile. | `DashboardLayout.tsx` lines 46-92 | **High** |
| N3 | **Create button in bottom nav uses `special: true` with negative margin (`-mt-4`)** — the raised FAB-style button may be cut off by the safe area inset on devices with home indicators (iPhone X+). The `safe-area-pb` class is applied but the `-mt-4` positioning could still cause issues. | `DashboardLayout.tsx` line 104 | Low |
| N4 | **Bottom nav icons have no labels** — on mobile, icons alone (Home, Compass, Bell, User) may be ambiguous for new users. Only the Create button has visual distinction. | `DashboardLayout.tsx` lines 108-114 | Low |
| N5 | **Sign out is only accessible in desktop sidebar** — mobile users have no way to sign out since the sidebar is hidden and there's no sign-out option in the bottom nav or header. | `DashboardLayout.tsx` lines 84-90 | **High** |

---

## Summary: Remaining Mobile Issues by Severity

### Critical / High (Blocking mobile usability)
1. **Dashboard**: Left & right sidebars completely hidden — no mobile access to navigation, stats, quick actions, notifications, trending (D1, D2, D4)
2. **Navigation**: No hamburger menu/drawer — Messages, Games, Friends, Settings, Admin, Cassie AI inaccessible on mobile (N1, N2)
3. **Navigation**: No sign-out option on mobile (N5)
4. **Admin**: Tab bar overflows horizontally with no scroll/wrap (A5)

### Medium
5. **Admin**: Hero banner too tall for mobile (A1)
6. **Admin**: Search/filter layout breaks on small screens (A6)
7. **Admin**: Mobile card action buttons are small touch targets (A7)
8. **Settings**: Incomplete settings routes — security, general settings missing (S3)

### Low
9. **Dashboard**: Header greeting hidden on mobile (D3)
10. **Admin**: Stat cards may be cramped on very narrow devices (A2)
11. **Admin**: Chart grids collapse to narrow single column (A3, A4)
12. **Profile**: Long vertical scroll to reach posts (P1)
13. **Profile**: Redundant AI Guide card wastes mobile space (P2)
14. **Profile**: Settings buttons take excessive vertical space (P3)
15. **Settings**: Form styling may not match cosmic theme (S1)
16. **Settings**: Avatar upload tap target is weak (S2)
17. **Navigation**: Create FAB may conflict with safe area (N3)
18. **Navigation**: Bottom nav icons lack labels (N4)

---

## Recommendations (Priority Order)

1. **Add hamburger menu drawer** to `DashboardLayout.tsx` that opens on mobile and includes all navigation items (Messages, Games, Friends, Cassie AI, Settings, Admin, Sign Out)
2. **Reflow Dashboard sidebars** — on mobile, stack navigation, stats, quick actions, and notifications below the feed or in expandable sections
3. **Make Admin tab bar horizontally scrollable** with `overflow-x-auto` and `flex-nowrap`
4. **Reduce Admin hero banner height** on mobile with `min-h-[250px] md:min-h-[390px]`
5. **Add sign-out option** to mobile navigation (either in hamburger drawer or as a profile menu in the header)
6. **Increase touch target sizes** for Admin mobile card action buttons (minimum 44×44px)
7. **Add labels to bottom nav icons** or use a tooltip/long-press pattern for clarity