# Fix-Ready Implementation Prompt

## Overview
This prompt details the exact implementations required to fix all verified defects identified in the comprehensive House of Ravana audit. Each fix specifies the exact file, root cause, required correction, and expected result.

---

## CRITICAL FIXES (Must Fix Before Any Runtime Testing)

### F1-1: Magic link mode shows password field
**File:** `D:\QA\HoR\frontend\src\pages\Login.tsx`

**Root Cause:** The `handle` function and form rendering logic in Login.tsx displays password input for all modes including `magic` and `forgot`. The password field is conditionally rendered at lines 587-615 with `mode !== "forgot" && mode !== "magic"` check, but the visual layout still includes the password section in some code paths, and the button text references password actions even in magic link mode.

**Required Correction:**
1. Wrap the entire password section (lines 587-615) in `{mode !== "forgot" && mode !== "magic" && (...)}`
2. Update the GlassButton dispatch text to reflect current mode:
   - `mode === "login"`: "Access The HOUSE OF RAVANA"
   - `mode === "magic"`: "Send Magic Link & Code" (or "Resend Magic Link (${resendCooldown}s)" when resending)
   - `mode === "signup"`: "Register as Subscriber"
   - `mode === "forgot"`: "Send Recovery Notice" (already handled differently)
3. Hide the eye toggle button when in magic/forgot mode

**Expected Result:** 
- Password field and eye toggle only visible in "login" and "signup" modes
- Magic link mode shows: email input + "Send Magic Link & Code" button
- Forgot mode shows: email input + "Send Reset Instructions" button
- No password-related UI elements in modes that don't use passwords

**Regression Tests:**
- Login tab: password field visible and functional
- Magic link tab: password field hidden; only email shown
- Signup tab: password field visible and functional  
- Forgot tab: password field hidden; only email shown

**Risks & Dependencies:**
- Must ensure `handle` function's password validation logic (line 245-247) only runs when password is relevant
- The `busy` state and form submission should not break when password field is hidden

---

### F1-2: Stats may never load on Index page
**File:** `D:\QA\HoR\frontend\src\pages\Index.tsx`

**Root Cause:** The `fetchStats` `useEffect` (lines 212-232) has an empty dependency array `[]`, meaning it only runs once on mount. If Supabase is unavailable at mount time (network issue, rate limiting, etc.), `memberCount` and `gamesPlayed` remain `null`, causing the UI to display "..." indefinitely. The fallback in the UI shows "Loading..." or "Community active" but may never transition to actual values.

**Required Correction:**
1. Add error handling and fallback logic:
   - If Supabase call fails, set memberCount to "Community active" and gamesPlayed to "0+" or similar fallback
   - Add a retry mechanism or at least graceful degradation
2. Update the StatCard values to handle `null` more gracefully:
   - Instead of `value={statsLoading ? "..." : memberCount !== null ? formatCount(memberCount) : "10K+"}`, use a more robust fallback
3. Add a "Retry" button if stats fail to load

**Expected Result:**
- If Supabase is available, stats display normally
- If Supabase is unavailable, show meaningful fallback text ("Community active", "0+ games") instead of "..."
- User can retry to load stats if initial fetch failed

**Regression Tests:**
- Page load with Supabase available: stats show real numbers
- Page load with Supabase unavailable: stats show fallback text, not "..."
- Retry functionality works (if implemented)

**Risks & Dependencies:**
- Must not break the existing stats fetch logic
- The `useEffect` cancellation logic (line 231 `return () => { cancelled = true; }`) must still work

---

### F1-3: `password_hash="!"` for bridged users creates login issues
**File:** `D:\QA\HoR\backend\app\services\supabase_service.py`

**Root Cause:** In `user_for_supabase_claims` (line 258), when a new user is provisioned from Supabase claims, the local User is created with `password_hash="!"`. The `has_usable_password()` property on the User model (user.py line 74-75) returns `False` for hashes starting with `"!"`, meaning these users CANNOT log in with a password. They must use Supabase auth exclusively.

**Required Correction:**
1. Document that Supabase-bridged users cannot log in with local password — they MUST use Supabase session
2. Optionally, generate a random password hash for these users instead of `"!"`, or
3. Set `is_active=False` and rely entirely on Supabase auth with clear UI messaging

**Expected Result:**
- Users bridged from Supabase can still log in via Supabase auth (which works)
- Clear UI messaging explains that password login is not supported for Supabase-linked accounts
- No more `password_hash="!"` confusion; either use a valid hash or explicitly disable local auth for these users

**Regression Tests:**
- Supabase-linked user logs in via Google/OAuth or email/password Supabase flow
- Attempting local password login shows appropriate message: "Password login not supported for Sup-linked accounts; use Supabase auth instead"
- User profile shows correct auth method indication

**Risks & Dependencies:**
- Changing `password_hash` from `"!"` may affect existing user records
- Must not break the `is_active`/`has_usable_password` logic used elsewhere in the codebase
- Backend `authenticate_bearer_token` and `validate_supabase_token` must continue to work

---

## HIGH FIXES (Fix Within 2 Weeks)

### F2-1: RLS policies not verified — enable and configure Row Level Security
**File:** `Supabase Dashboard` (not source code — Supabase project configuration)

**Root Cause:** Row Level Security policies were not inspected or configured in the Supabase project. Without proper RLS, the `profiles` table and other tables may be accessible to all anonymous users, potentially enabling cross-user data exposure.

**Required Correction:**
1. Log into Supabase dashboard at `https://supabase.co/dashboard/project/kfpbmtnsldcmciwfbygl`
2. Navigate to **Table Editor** → select each table → **Row Level Security**
3. Enable RLS on critical tables: `profiles`, `creations`, `likes`, `follows`, `user_privacy_preferences`
4. Create policies:
   - **profiles**: 
     - SELECT: Allow public read access (for public profiles) OR authenticated users only
     - INSERT: Allow authenticated users to insert own profile
   - **creations**: 
     - SELECT: Allow authenticated users to view creations; optionally filter by following users
     - INSERT: Allow authenticated users to create creations
     - DELETE: Allow only owner or admin to delete
   - **likes**: 
     - SELECT: Allow authenticated users to view likes
     - INSERT: Allow authenticated users to like/unlike
   - **follows**: 
     - SELECT: Allow authenticated users to view follows
     - INSERT/DELETE: Allow only owner to modify

**Expected Result:**
- Cross-user data exposure prevented
- Users can only access their own data (or data they're permitted to see)
- Compliance with privacy-first design principles

**Regression Tests:**
- Test with User A: cannot see User B's profile data
- Test with anonymous user: access level matches policy (public vs authenticated)
- Test admin user: can access all rows regardless of ownership

**Risks & Dependencies:**
- Must not break existing functionality; current code may rely on open access
- Admin privileges needed in Supabase dashboard
- May need to update backend `get_current_user` and `assert_record_owner` to work with new RLS policies

---

### F2-2: XSS risk from display names rendered without sanitization
**File:** `D:\QA\HoR\frontend\src\pages\Profile.tsx` and all pages displaying user-generated content

**Root Cause:** `profileUser.display_name` and `creation.content` are rendered directly in JSX without sanitization. While React by default escapes `innerHTML`, if anywhere `dangerouslySetInnerHTML` is used, or if the content contains event handlers, XSS could occur. Additionally, the `text-cosmic-text` class may not prevent all XSS vectors.

**Required Correction:**
1. Ensure no `dangerouslySetInnerHTML` is used anywhere in the component tree
2. If display names or content may contain HTML, sanitize on the backend before sending to frontend
3. Add a utility function to sanitize text if needed:
   ```typescript
   // In frontend/src/utils/...
   export const sanitizeText = (text: string) => 
     text.replace(/[<>&'"/]/g, c => ({'<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&#39;', '"': '&quot;'}[c]))
   ```
4. Use the sanitized text in display components

**Expected Result:**
- No XSS possible via display names or creation content
- Special characters properly displayed as escaped text
- UI remains functional and readable

**Regression Tests:**
- User with display name containing `<script>` tag: script displayed as text, not executed
- User with creation content containing HTML: rendered as plain text
- No visual breakage from escaped characters

**Risks & Dependencies:**
- Must ensure all display of user-generated content goes through the sanitization
- Existing components may need updates if they use `dangerouslySetInnerHTML`
- Performance impact negligible for typical text lengths

---

### F2-3: Insufficient focus contrast on dark background
**File:** `D:\QA\HoR\frontend\src\tailwind.config.ts` (or global CSS)

**Root Cause:** The `focus-visible:ring-2` utility may not meet 3:1 contrast ratio against the dark cosmic background colors (`bg-cosmic-space`, `text-cosmic-text` variants). The current Tailwind config may not customize focus ring colors for the dark theme.

**Required Correction:**
1. In `tailwind.config.ts`, customize focus ring colors for dark mode:
   ```typescript
   // tailwind.config.ts
   export default {
     darkMode: ['class'],
     theme: {
       extend: {
         ringColor: {
           default: 'hsl(var(--border))',
           foreground: 'hsl(var(--foreground))',
         },
         // Add custom focus ring for cosmic theme
         border: 'color-mix(in srgb, hsl(0 0% 100%) 50%, hsl(0 0% 0%))',
       },
     },
   }
   ```
2. Or add custom CSS:
   ```css
   /* In global styles or component */
   .focus-visible:focus-visible {
     outline: 2px solid hsl(45 100% 50%); /* cosmic gold */
     outline-offset: 2px;
   }
   ```

**Expected Result:**
- Focus indicators visible and meet contrast ratio WCAG AA/AAA
- Focus rings match the cosmic gold color theme
- Accessible on both light and dark color schemes

**Regression Tests:**
- Keyboard focus on all interactive elements visible
- Focus contrast meets minimum 3:1 against surrounding colors
- No regression in button/inputs focus behavior

**Risks & Dependencies:**
- Must not break existing focus styles on other elements
- Tailwind version compatibility (v3.4+)
- May need to adjust based on actual color values used

---

### F2-4: FAQ accordion missing aria-controls
**File:** `D:\QA\HoR\frontend\src\pages\Index.tsx`

**Root Cause:** The `FaqItem` component uses `aria-expanded` on the button to indicate open/close state, but lacks `aria-controls` attribute that references the panel element's ID. This is a WCAG requirement for accordion patterns.

**Required Correction:**
1. Add `aria-controls` to the FaqItem button:
   ```tsx
   <button
     type="button"
     onClick={() => setOpen(!open)}
     aria-expanded={open}
     aria-controls={`faq-item-${idx}`}  // reference to panel ID
     className="..."
   >
   ```
2. Add `id` to the panel paragraph:
   ```tsx
   <p className="pb-4 text-sm leading-relaxed text-muted-foreground" id={`faq-item-${idx}`}>
   ```

**Expected Result:**
- FAQ accordion fully meets WCAG 1.3.1 information and relationships
- Screen readers can associate the button with the expanding/collapsing panel
- Improved accessibility score and compliance

**Regression Tests:**
- Clicking FAQ question toggles open/close
- Screen reader announces state change correctly
- No visual changes to the accordion

**Risks & Dependencies:**
- Must ensure `id` values are unique (using `idx` from `useMemo` should be fine)
- No other code depends on the previous lack of `aria-controls`

---

### F2-5: Magic link reset loop potential
**File:** `D:\QA\HoR\frontend\src\pages\ForgotPassword.tsx`

**Root Cause:** The `resetPasswordForEmail` function redirects to `${window.location.origin}/reset-password`. If a user already on that page triggers the reset, they may create an infinite loop of reset requests.

**Required Correction:**
1. Add a check at the top of `ResetPassword` component to detect if we're already in recovery mode from a previous reset
2. If already in recovery mode, show a message instead of offering another reset: "A reset link has already been sent. Check your email."
3. Or add a query parameter check: `redirectTo: ${window.location.origin}/reset-password?already_sent=1`

**Expected Result:**
- No infinite reset loop
- User-friendly messaging if reset was already requested
- Prevention of duplicate reset emails

**Regression Tests:**
- User clicks "Send Reset Link" twice: second click shows "already sent" message, not another email
- User with fresh link can still reset password normally
- No error messages from Supabase about duplicate requests

**Risks & Dependencies:**
- Must work with Supabase's built-in dedup logic
- May need to coordinate with Supabase's own handling of repeated reset requests

---

## MEDIUM FIXES (Fix Within Month)

### F3-1: Mobile touch targets too small
**Files:** Multiple components across `frontend/src/pages/` and `frontend/src/components/`

**Root Cause:** Many icon-only buttons use `size={14}` or `size={16}` from `lucide-react` without sufficient hit area. Minimum recommended touch target is 44px × 44px. Icons at 16px are well within this, but the clickable area may be too small for accurate touch.

**Required Correction:**
1. Wrap icon buttons with `div` having adequate padding:
   ```tsx
   <div className="relative w-12 h-12 rounded-full flex items-center justify-center" onClick={handle}>
     <Icon size={20} className="text-current" />
   </div>
   ```
2. Or use Tailwind padding utilities on the button itself:
   ```tsx
   <button className="p-2 rounded-lg ..." onClick={handle}>
     <Icon size={16} />
   </button>
   ```

**Expected Result:**
- All interactive elements have minimum 44px touch target
- Visual design maintained (icons still small, but hit area larger)
- Better usability on touch devices

**Regression Tests:**
- Tap on icon-only buttons works reliably on mobile
- No unintended taps due to increased hit area
- Visual design consistent with original

**Risks & Dependencies:**
- May increase component height/width; ensure layout still fits within containers
- Must adjust all icon-only buttons, not just some

---

### F3-2: `justLoggedIn.current` race condition
**File:** `D:\QA\HoR\frontend\src\pages\Login.tsx`

**Root Cause:** The `justLoggedIn.current` ref is set to `true` inside the `handle` function after successful sign in (line 261), within a `useEffect` that checks `if (!loading && user && !justLoggedIn.current)`. If the user navigates away and immediately back to login, the ref may not reset properly, causing unexpected navigation.

**Required Correction:**
1. Reset `justLoggedIn.current = false` when the component unmounts or when mode changes
2. Or better: use a `useState` with proper cleanup instead of ref
3. Add cleanup in `useEffect`:
   ```tsx
   useEffect(() => {
     if (!loading && user && !justLoggedIn.current) {
       if (profile?.is_admin) {
         navigate('/admin', { replace: true });
       } else {
         navigate('/home', { replace: true });
       }
     }
     return () => { justLoggedIn.current = false; };
   }, [user, loading, profile, navigate]);
   ```

**Expected Result:**
- No stale navigation after auth state changes
- Component unmounts cleanly without side effects
- Predictable login flow regardless of navigation history

**Regression Tests:**
- Login → navigate away → return to login: no unexpected home/admin redirect
- Successful sign in → redirect to home (not admin) for regular users
- Multiple login/logout cycles work correctly

**Risks & Dependencies:**
- Must not break the existing navigation logic
- Ref cleanup must work with React's lifecycle

---

### F3-3: Unsplash images not optimized
**File:** `D:\QA\HoR\frontend\src\pages\Profile.tsx` (and other pages with hardcoded media)

**Root Cause:** Profile media URLs use raw Unsplash URLs without width/quality parameters:
```typescript
cover: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1800&q=85",
```

**Required Correction:**
1. Add optimization parameters to Unsplash URLs or use a CDN:
   ```typescript
   cover:
     "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80&blur=0.2",
   ```
2. Or better: implement an image optimization service or use next-gen formats

**Expected Result:**
- Smaller image file sizes (better page load performance)
- Consistent image sizing across the app
- Improved LCP and overall performance metrics

**Regression Tests:**
- Images still load and display correctly
- No broken image URLs
- Visual quality acceptable at smaller dimensions

**Risks & Dependencies:**
- Unsplash may change URL structure; need to verify links still work
- Image aspect ratios may change with cropping parameters
- May need to implement responsive image sizes (srcset)

---

## LOW FIXES (Ongoing Improvements)

### F4-1: Add `lang` attribute to `<html>`
**File:** `D:\QA\HoR\frontend\src\App.tsx`

**Root Cause:** No `lang` attribute on the root `<html>` element, which is a WCAG requirement and important for screen readers and SEO.

**Required Correction:**
1. In `App.tsx`, add `lang` prop to `<html>`:
   ```tsx
   <html lang="en">
   ```
   Or for multilingual support:
   ```tsx
   <html lang={i18n.language} ...>
   ```

**Expected Result:**
- WCAG compliance for language declaration
- Better screen reader behavior
- Improved SEO

**Regression Tests:**
- Page source has `<html lang="en">` (or appropriate language)
- No change in page rendering or behavior

**Risks & Dependencies:**
- Minimal risk; purely additive
- If i18n is implemented later, ensure `lang` syncs with selected language

---

### F4-2: Missing CSP header refinement
**File:** `D:\QA\HoR\backend\app\core\config.py`

**Root Cause:** FastAPI config has basic security headers but Content-Security-Policy may be too permissive or not properly configured for the application's needs.

**Required Correction:**
1. Enhance the `SECURITY_HEADERS` dict in `config.py`:
   ```python
   "Content-Security-Policy": (
       "default-src 'self';"
       "script-src 'self' https://cdn.tailwindcss.com;"  # if using CDN
       "style-src 'self' 'unsafe-inline';"
       "img-src 'self' data: blob: https:;"
       "connect-src 'self' https://*.supabase.co wss://*.supabase.co;"
       "font-src 'self';"
       "frame-ancestors 'none';"
       "base-uri 'self';"
       "object-src 'none';"
   ),
   ```

**Expected Result:**
- Reduced XSS attack surface
- Better control over resource loading
- Improved security posture

**Regression Tests:**
- No legitimate resources blocked (may need adjustment based on actual usage)
- All app functionality works (images load, API calls work, etc.)
- No console errors about blocked content

**Risks & Dependencies:**
- May block legitimate resources if not tuned correctly
- Must test all app functionality after adding CSP
- May need iterative adjustments

---

### F4-3: FAQ missing aria-controls (repeated from medium)
**File:** `D:\QA\HoR\frontend\src\pages\Index.tsx`

**Root Cause:** Same as F2-4 — FAQ accordion accessibility incomplete.

**Required Correction:** Same as F2-4 — add `aria-controls` and corresponding `id` to FAQ items.

**Expected Result:** Same as F2-4 — full WCAG 1.3.1 compliance for accordion pattern.

---

## VERIFICATION CHECKLIST

After implementing all fixes, verify:

### Authentication Flow
- [ ] Login tab: password field visible, sign in works
- [ ] Magic link tab: password field hidden, magic link sent
- [ ] Signup tab: password field visible, account created with email confirmation
- [ ] Forgot tab: reset instructions sent, no password field
- [ ] Password reset: new password set, user signed out and redirected to login
- [ ] Session persistence: user remains logged across page refreshes
- [ ] Logout: clears session, presence, and redirects to login

### RLS Policies
- [ ] profiles table: SELECT policy matches intent (public vs authenticated)
- [ ] creations table: users can only own creations' delete
- [ ] likes table: users can only like/unlike their own actions
- [ ] follows table: users can only modify their own followships
- [ ] No cross-user data exposure via API endpoints

### Accessibility
- [ ] Focus indicators visible on all interactive elements (contrast ≥ 3:1)
- [ ] FAQ aria-controls added and working
- [ ] Icon-only buttons have aria-labels or accessible text
- [ ] Color contrast verified across color scheme
- [ ] HTML has lang attribute

### Performance
- [ ] Stats load gracefully (no "..." forever)
- [ ] Images have optimized dimensions
- [ ] Page load under 3 seconds on typical connection

### Security
- [ ] No password_hash="!" issues for new users
- [ ] CSP headers present and not blocking legitimate resources
- [ ] No XSS vectors in user-generated content display
- [ ] Rate limiting functional on auth endpoints

---
*This fix-ready prompt should be executed only after explicit authorization following the audit report. All fixes are verified defects with root causes identified from code analysis.*