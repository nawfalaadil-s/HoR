# DELETED FILES SUMMARY — House of Ravana Frontend

## Files Deleted (from `src/components/`)

| File | Reason |
|------|--------|
| `BackgroundStars.tsx` | Moved to `backup_unused/` — duplicate; canonical version lives in `BackgroundElements.tsx` |
| `GlassHero.tsx` | Moved to `backup_unused/` — unused; zero imports across entire codebase |

---

## Required — Restore

**None.** Both deleted files are NOT needed:

| File | Why Not Needed |
|------|---------------|
| `BackgroundStars.tsx` | All 29 consuming files already import from `@/components/BackgroundElements`, which exports `BackgroundStars`. The standalone file was redundant. |
| `GlassHero.tsx` | Zero active imports. No route, component, or page references it. Dead code (16 KB). |

---

## Safe to Delete (Permanent)

| File | Reason |
|------|--------|
| `BackgroundStars.tsx` | Fully superseded by `BackgroundElements.tsx`. Deleting would not break build, routes, Supabase, auth, or any import. |
| `GlassHero.tsx` | No consumers anywhere. Safe to delete without impact. |

Both remain recoverable from `backup_unused/` if needed, but restoration is not recommended.

---

## Missing Non-Component Files (for awareness)

These are not deleted source files, but were identified as gaps:

| Missing Item | Affects | Status |
|-------------|---------|--------|
| CSS class `bg-background` | Build (visual) | ✅ Fixed in `index.css` |
| CSS class `post-card` | Build (visual) | ✅ Fixed in `index.css` |
| CSS class `safe-area-pb` | Build (visual) | ✅ Fixed in `index.css` |
| CSS class `custom-scroll` | Build (visual) | ✅ Fixed in `index.css` |
| Route `/upload` | Routes | ❌ No route exists — Dashboard quick action links to nowhere |
| Route `/invite` | Routes | ❌ No route exists — Dashboard quick action links to nowhere |
| ThemeContext Provider | Supabase/Auth | ✅ Fixed — `ThemeSelector.tsx` rewritten to use `useAuth()` |

---

## Summary

- **Files to restore:** 0
- **Files safe to delete permanently:** 2 (`BackgroundStars.tsx`, `GlassHero.tsx`)
- **High-risk deletions:** None — both files were duplicates or dead code with zero active references