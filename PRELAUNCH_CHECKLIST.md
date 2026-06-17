# PRELAUNCH_CHECKLIST — House of Ravana

**Role:** QA Lead  
**Date:** June 2026  
**Purpose:** Comprehensive pre-launch verification across all platforms and features.  
**Instructions:** Check each item as verified. Mark failures with notes and assign to engineering.

---

## How to Use This Checklist

1. **Test in order** — Start with Mobile, then Desktop, then feature areas
2. **Use real data** — Test with actual user accounts, not test data
3. **Test edge cases** — Empty states, error states, slow networks
4. **Document failures** — Note any issues with screenshots and reproduction steps
5. **Sign off** — Each section requires QA sign-off before launch

---

## Legend

- [ ] Not started
- [x] Passed
- [~] Partial / needs re-test
- [!] Failed — see notes

---

## 1. MOBILE

### Responsive Design
- [ ] Landing page renders correctly on iOS (Safari)
- [ ] Landing page renders correctly on Android (Chrome)
- [ ] All text is readable (minimum 14px body text)
- [ ] No horizontal scroll on any page
- [ ] Images scale correctly (no overflow)
- [ ] Buttons are minimum 44x44px (Apple HIG) / 48x48px (Material Design)
- [ ] Touch targets have adequate spacing (no accidental taps)
- [ ] Forms are easy to fill on mobile (inputs are tappable, labels visible)

### Mobile Navigation
- [ ] Hamburger menu works (if implemented)
- [ ] Bottom navigation bar visible on mobile (<768px)
- [ ] Bottom nav icons: Home, Explore, Create, Notifications, Profile
- [ ] Create button is raised FAB with negative margin
- [ ] Active icon highlights correctly
- [ ] Safe area padding respected (iOS notch, home indicator)
- [ ] No content hidden behind notch or home indicator

### Mobile: Authentication
- [ ] Login page renders correctly on mobile
- [ ] Sign up form is easy to fill on mobile
- [ ] Email confirmation link works on mobile
- [ ] Password reset flow works on mobile
- [ ] Social login buttons (if implemented) are tappable

### Mobile: Dashboard / Home
- [ ] Dashboard loads on mobile
- [ ] Left sidebar hidden on mobile
- [ ] Right sidebar hidden on mobile
- [ ] Center feed takes full width
- [ ] Header greeting hidden on mobile (or simplified)
- [ ] All content accessible via bottom nav
- [ ] Create post composer works on mobile
- [ ] Image upload works on mobile
- [ ] Post cards display full width
- [ ] Like/comment/report/bookmark buttons are tappable
- [ ] Images in posts scale correctly
- [ ] Skeleton loaders display correctly

### Mobile: Profile
- [ ] Profile page renders correctly on mobile
- [ ] Cover banner and avatar display
- [ ] Profile info stacks vertically
- [ ] Stats display in 3 columns (or 2 on very small screens)
- [ ] Achievement grid stacks on small screens
- [ ] Posts list scrolls vertically
- [ ] Settings buttons stack vertically
- [ ] Edit profile form is usable on mobile
- [ ] Avatar upload works on mobile

### Mobile: Posts & Comments
- [ ] Create post flow works on mobile
- [ ] Post editor is usable (textarea is tappable, expands)
- [ ] Submit button is accessible
- [ ] Post feed loads correctly
- [ ] Post cards display correctly
- [ ] Like button toggles with animation
- [ ] Comment button opens comment thread
- [ ] Comment input is usable on mobile
- [ ] Submit comment works
- [ ] Report button opens report modal
- [ ] Bookmark button toggles correctly

### Mobile: Notifications
- [ ] Notifications page renders correctly
- [ ] Notification list is scrollable
- [ ] Unread notifications have visual distinction
- [ ] "Mark all as read" button is tappable
- [ ] Clicking notification navigates correctly
- [ ] Badge count in bottom nav updates
- [ ] Real-time notifications appear (if implemented)

### Mobile: Cassie AI
- [ ] Cassie bubble is visible on all pages
- [ ] Cassie bubble is tappable
- [ ] Chat interface opens correctly
- [ ] Chat interface is usable on mobile (input is tappable)
- [ ] Send button works
- [ ] AI responses display correctly
- [ ] Typing indicator shows
- [ ] Close/minimize button works
- [ ] Chat history persists on mobile

### Mobile: Admin (if applicable)
- [ ] Admin dashboard renders on mobile
- [ ] Hero banner is scrollable
- [ ] Stat cards display in 2 columns
- [ ] Tab bar scrolls horizontally if needed
- [ ] "Session Active" indicator visible
- [ ] All data tables show mobile card views
- [ ] Mobile cards have proper spacing
- [ ] Touch targets are 44px minimum
- [ ] Pagination controls are accessible

### Mobile: Performance
- [ ] Landing page loads < 3s on 3G
- [ ] Dashboard loads < 3s on 3G
- [ ] Profile loads < 2s on 3G
- [ ] No jank during scroll
- [ ] Images lazy load
- [ ] No memory leaks (test by navigating between 10+ pages)

---

## 2. DESKTOP

### Responsive Design
- [ ] Landing page renders correctly on desktop (1920x1080)
- [ ] Landing page renders correctly on laptop (1366x768)
- [ ] No horizontal scroll on any page
- [ ] Content is centered and readable
- [ ] Max-width containers work correctly (max-w-7xl, etc.)
- [ ] Grid layouts work at all breakpoints
- [ ] Navigation is visible and functional
- [ ] Hover states work on all interactive elements

### Desktop: Authentication
- [ ] Login page renders correctly on desktop
- [ ] Sign up form is centered and readable
- [ ] Email confirmation flow works
- [ ] Password reset flow works
- [ ] Social login buttons (if implemented) are visible and clickable

### Desktop: Dashboard / Home
- [ ] Dashboard loads on desktop
- [ ] Left sidebar is visible
- [ ] Right sidebar is visible
- [ ] Center feed is appropriately sized
- [ ] Navigation items are clickable
- [ ] Stats display correctly
- [ ] Quick Actions work
- [ ] Cassie widget is visible
- [ ] Activity stats display correctly
- [ ] Trending topics display correctly
- [ ] Notifications panel works
- [ ] Daily quote displays

### Desktop: Profile
- [ ] Profile page renders correctly on desktop
- [ ] Cover banner displays
- [ ] Avatar displays
- [ ] Stats display correctly
- [ ] Achievement vault displays
- [ ] Ravana AI Guide displays
- [ ] Posts display in dispatches section
- [ ] Edit profile button works
- [ ] Settings buttons work

### Desktop: Posts & Comments
- [ ] Create post flow works on desktop
- [ ] Post editor is usable
- [ ] Submit button works
- [ ] Post feed loads correctly
- [ ] Post cards display correctly
- [ ] Like button toggles with animation
- [ ] Comment button opens comment thread
- [ ] Comment input is usable
- [ ] Submit comment works
- [ ] Report button opens report modal
- [ ] Bookmark button toggles correctly
- [ ] "Planetary ring" decoration appears on hover (if implemented)

### Desktop: Notifications
- [ ] Notifications page renders correctly
- [ ] Notification list displays
- [ ] Unread notifications have visual distinction
- [ ] "Mark all as read" button works
- [ ] Clicking notification navigates correctly
- [ ] Real-time updates work (if implemented)

### Desktop: Cassie AI
- [ ] Cassie page renders correctly
- [ ] Chat interface is usable
- [ ] Message history displays
- [ ] Input field is usable
- [ ] Send button works
- [ ] AI responses display
- [ ] Typing indicator shows
- [ ] Cassie bubble is visible on all pages
- [ ] Click to expand chat works
- [ ] Close/minimize works

### Desktop: Admin (if applicable)
- [ ] Admin dashboard renders correctly
- [ ] Hero banner displays
- [ ] Live Signals counter shows correct totals
- [ ] Stat cards display correctly
- [ ] Charts render with data
- [ ] Platform Posture ring metrics display
- [ ] AI Insights card displays
- [ ] All tabs are accessible: Correspondents, Dispatches, Reports, Mod Log, Pressroom
- [ ] Search/filter works in Correspondents tab
- [ ] Pagination works in all tabs
- [ ] Ban/Unban buttons work
- [ ] Remove Post button works
- [ ] Report status filters work
- [ ] Mod Log entries display correctly
- [ ] Session timeout works (13 min warning, auto-logout)

### Desktop: Performance
- [ ] Landing page loads < 3s
- [ ] Dashboard loads < 3s
- [ ] Admin dashboard loads < 3s
- [ ] Profile loads < 2s
- [ ] No jank during scroll
- [ ] Images lazy load
- [ ] No memory leaks

---

## 3. AUTH

### Sign Up
- [ ] Sign up page loads correctly
- [ ] Email field accepts valid emails
- [ ] Email validation works (reject invalid emails)
- [ ] Username field accepts valid usernames (3-30 chars, alphanumeric + underscore)
- [ ] Username validation works (reject invalid usernames)
- [ ] Password field accepts passwords
- [ ] Password strength indicator shows (if implemented)
- [ ] Password confirmation field works
- [ ] Passwords match validation works
- [ ] Submit button is disabled when form is invalid
- [ ] Submit button is enabled when form is valid
- [ ] Loading spinner shows during submission
- [ ] Success message displays after signup
- [ ] Email confirmation email is sent
- [ ] Error messages display for duplicate email/username
- [ ] Error messages display for weak password

### Email Confirmation
- [ ] Confirmation email arrives within 5 minutes
- [ ] Confirmation link works
- [ ] Confirmation page displays success message
- [ ] User is redirected to login after confirmation
- [ ] User can login after confirming email
- [ ] Resend confirmation email works
- [ ] Expired confirmation link shows appropriate error

### Login
- [ ] Login page loads correctly
- [ ] Email field accepts valid emails
- [ ] Password field accepts passwords
- [ ] "Remember me" checkbox works (persists session)
- [ ] Submit button is disabled when fields are empty
- [ ] Submit button is enabled when fields are filled
- [ ] Loading spinner shows during submission
- [ ] Success redirects to home/dashboard
- [ ] Error message displays for invalid credentials
- [ ] Error message displays for unconfirmed email
- [ ] "Forgot password" link works

### Password Reset
- [ ] "Forgot password" link navigates to reset page
- [ ] Email field accepts valid emails
- [ ] Reset email is sent
- [ ] Reset link works
- [ ] Reset password form displays
- [ ] New password field accepts passwords
- [ ] Confirm password field works
- [ ] Password match validation works
- [ ] Submit button works
- [ ] Success message displays
- [ ] User can login with new password
- [ ] Reset link expires after use
- [ ] Expired reset link shows appropriate error

### Session Management
- [ ] User stays logged in after closing browser (if "Remember me" checked)
- [ ] User is logged out after closing browser (if "Remember me" unchecked)
- [ ] Session persists across page refreshes
- [ ] Session persists across tab opens
- [ ] Logout clears session
- [ ] Logout redirects to landing page
- [ ] Protected routes redirect to login when not authenticated
- [ ] User can access public pages without login

### Social Login (if implemented)
- [ ] Google sign-in button works
- [ ] Apple sign-in button works
- [ ] GitHub sign-in button works
- [ ] Social login redirects correctly
- [ ] Social login creates account if first time
- [ ] Social login links to existing account if already registered
- [ ] Error handling works for failed social login

---

## 4. PROFILE

### View Own Profile
- [ ] Profile page loads correctly
- [ ] Cover banner displays
- [ ] Avatar displays (or initials if no avatar)
- [ ] Display name displays correctly
- [ ] Username/handle displays correctly
- [ ] Bio displays (if set)
- [ ] Website link displays (if set) and is clickable
- [ ] Stats display: Posts, Followers, Following counts
- [ ] Stats are accurate (match actual data)
- [ ] Online status indicator shows correctly (green/gray)
- [ ] "Edit Profile" button navigates to settings
- [ ] "Privacy Settings" button navigates to security settings
- [ ] "Theme Settings" button navigates to theme selector
- [ ] Achievement Vault displays reputation tier
- [ ] Achievement Vault displays streak (if applicable)
- [ ] Achievement Vault displays trust score
- [ ] Achievement Vault displays rank
- [ ] Ravana AI Guide shows personalized recommendations
- [ ] Own posts display in "Your Dispatches" section
- [ ] Posts are sorted by newest first
- [ ] Empty state shown when no posts exist
- [ ] "Write Your First Post" button navigates to create page

### View Other User Profile
- [ ] Other user profile loads correctly
- [ ] Cover banner displays
- [ ] Avatar displays
- [ ] Display name displays
- [ ] Username/handle displays
- [ ] Bio displays (if public)
- [ ] Stats display: Posts, Followers, Following
- [ ] Stats are accurate
- [ ] "Follow" / "Following" button works correctly
- [ ] Follow button shows loading state during action
- [ ] Editor badge displays for admin users
- [ ] Verified badge displays for verified users
- [ ] User's posts display in dispatches section
- [ ] Online status indicator shows correctly
- [ ] Cannot follow self
- [ ] Cannot send friend request to self

### Edit Profile
- [ ] Edit profile page loads correctly
- [ ] Display name field pre-fills with current value
- [ ] Bio field pre-fills with current value
- [ ] Website field pre-fills with current value
- [ ] Avatar preview shows current avatar or initials
- [ ] "Change Photo" button opens file picker
- [ ] Avatar upload shows progress
- [ ] Avatar upload shows success toast
- [ ] Avatar upload shows error toast on failure
- [ ] "Save Changes" button updates profile
- [ ] Form validation works (empty fields handled)
- [ ] Loading spinner shows during save
- [ ] Success message displays after save
- [ ] Changes are reflected on profile page
- [ ] Cancel button returns to profile without saving

### Avatar Upload
- [ ] File picker opens
- [ ] Accepts image files (JPG, PNG, GIF)
- [ ] Rejects non-image files
- [ ] Rejects files > 5MB (or whatever limit is set)
- [ ] Upload progress shows
- [ ] Success toast displays
- [ ] Avatar updates immediately
- [ ] Avatar persists after page refresh
- [ ] Avatar displays correctly on all pages (nav, profile, posts, comments)

---

## 5. POSTS

### Create Post
- [ ] Create post page loads correctly
- [ ] Textarea is focused automatically
- [ ] Textarea accepts text input
- [ ] Character count displays (if implemented)
- [ ] "POST" button is disabled when content is empty
- [ ] "POST" button is enabled when content is filled
- [ ] Submit creates post
- [ ] Success toast displays
- [ ] Redirects to feed after posting
- [ ] Post appears in feed immediately
- [ ] Post appears on profile immediately
- [ ] Draft saving works (if implemented)
- [ ] Draft persists after page refresh

### View Posts
- [ ] Post feed loads correctly
- [ ] Posts display in chronological order (newest first)
- [ ] Post cards display: author avatar, name, handle, timestamp
- [ ] Post content displays correctly
- [ ] Post images display correctly
- [ ] Like button displays with count
- [ ] Comment button displays with count
- [ ] Report button is visible
- [ ] Bookmark button is visible
- [ ] Skeleton loaders show while posts load
- [ ] Empty state shown when no posts exist
- [ ] "Load more" or pagination works (if implemented)

### Post Interactions
- [ ] Like button toggles (like/unlike)
- [ ] Like count updates correctly
- [ ] Like animation plays
- [ ] Comment button opens comment thread
- [ ] Comment thread loads correctly
- [ ] Comment input is usable
- [ ] Submit comment works
- [ ] Comment appears immediately
- [ ] Comment count updates
- [ ] Report button opens report modal
- [ ] Report modal has required fields
- [ ] Report submission works
- [ ] Bookmark button toggles
- [ ] Bookmarked posts appear in bookmarks page
- [ ] Share button works (if implemented)

### Post Editing & Deletion
- [ ] Edit post button works (if user is author)
- [ ] Edit post form pre-fills with current content
- [ ] Save edit works
- [ ] Edited indicator shows on post
- [ ] Delete post button works (if user is author)
- [ ] Delete confirmation modal appears
- [ ] Delete removes post from feed
- [ ] Delete removes post from profile
- [ ] Deleted post shows tombstone with warning (if implemented)

### Post Feed
- [ ] Feed loads on home page
- [ ] Feed loads on dashboard
- [ ] Posts are sorted by newest first
- [ ] Infinite scroll works (if implemented)
- [ ] "Load more" button works (if implemented)
- [ ] Pagination works (if implemented)
- [ ] Filter by "Following" works (if implemented)
- [ ] Filter by "Trending" works (if implemented)

---

## 6. COMMENTS

### View Comments
- [ ] Comment thread loads when clicking comment button
- [ ] Comments display in chronological order
- [ ] Comment cards display: author avatar, name, handle, timestamp
- [ ] Comment content displays correctly
- [ ] Like button on comments works
- [ ] Reply button works
- [ ] Report button on comments works
- [ ] Skeleton loaders show while comments load
- [ ] Empty state shown when no comments exist

### Write Comments
- [ ] Comment input is focused automatically
- [ ] Comment input accepts text
- [ ] "Reply" button is disabled when input is empty
- [ ] "Reply" button is enabled when input is filled
- [ ] Submit creates comment
- [ ] Comment appears immediately
- [ ] Comment count updates on post
- [ ] Success toast displays
- [ ] Loading state shows during submission

### Comment Interactions
- [ ] Like button on comments toggles
- [ ] Like count updates correctly
- [ ] Reply button opens reply form
- [ ] Reply form is usable
- [ ] Submit reply works
- [ ] Reply appears indented under parent comment
- [ ] Report button on comments opens report modal
- [ ] Report submission works

### Comment Editing & Deletion
- [ ] Edit comment button works (if user is author)
- [ ] Edit comment form pre-fills with current content
- [ ] Save edit works
- [ ] Delete comment button works (if user is author)
- [ ] Delete confirmation modal appears
- [ ] Delete removes comment from thread
- [ ] Comment count updates on post

---

## 7. NOTIFICATIONS

### Notification Page
- [ ] Notifications page loads correctly
- [ ] Notification list displays
- [ ] Unread notifications have visual distinction (background color, badge)
- [ ] Read notifications have different styling
- [ ] Notification types display correctly: follow, comment, mention, like, friend_request
- [ ] Each notification shows: actor avatar, message, timestamp
- [ ] "Mark all as read" button works
- [ ] "Mark all as read" button updates badge count to 0
- [ ] Clicking notification navigates to relevant content
- [ ] Empty state shown when no notifications
- [ ] Real-time updates work (if implemented)

### Notification Types
- [ ] **Follow:** "X started following you" → clicks to user profile
- [ ] **Comment:** "X commented on your post" → clicks to post
- [ ] **Mention:** "X mentioned you" → clicks to post
- [ ] **Like:** "X liked your post" → clicks to post
- [ ] **Friend Request:** "X sent you a friend request" → clicks to friend requests

### Notification Badge
- [ ] Badge count displays in navigation
- [ ] Badge count updates when new notification arrives
- [ ] Badge count updates when notification is read
- [ ] Badge count clears when "Mark all as read" is clicked
- [ ] Badge shows "99+" when count exceeds 99

### Notification Settings (if implemented)
- [ ] User can toggle notification types on/off
- [ ] User can toggle email notifications
- [ ] User can toggle push notifications
- [ ] Settings persist after page refresh

---

## 8. CASSIE AI

### Cassie Page (`/cassie`)
- [ ] Cassie page loads correctly
- [ ] Chat interface displays
- [ ] Message history shows (if any)
- [ ] Input field is focused automatically
- [ ] Input field accepts text
- [ ] Send button works
- [ ] AI responses display
- [ ] Typing indicator shows while "thinking"
- [ ] Responses are contextually relevant
- [ ] Cassie remembers conversation history
- [ ] Conversation persists after page refresh
- [ ] Clear conversation button works (if implemented)
- [ ] Error handling works for failed API calls

### Cassie Bubble (Floating)
- [ ] Floating bubble is visible on all pages
- [ ] Bubble is positioned correctly (bottom-right)
- [ ] Bubble does not overlap with bottom nav on mobile
- [ ] Click to expand chat works
- [ ] Chat interface opens smoothly
- [ ] Close button (X) works
- [ ] Minimize button works (returns to bubble)
- [ ] Bubble animates on show/hide
- [ ] Bubble does not block important content

### Cassie Features
- [ ] Cassie can answer questions about the platform
- [ ] Cassie can summarize user's activity
- [ ] Cassie can suggest achievements
- [ ] Cassie can recommend guilds/circles
- [ ] Cassie can explain reputation system
- [ ] Cassie does not break character (no "as an AI" language)
- [ ] Cassie does not upsell or recommend paid features unprompted
- [ ] Cassie responses are warm and helpful

### Cassie Performance
- [ ] Responses load within 3 seconds
- [ ] Typing indicator shows immediately
- [ ] No lag when sending messages
- [ ] Chat interface is responsive on mobile

---

## 9. ADMIN

### Admin Login
- [ ] Admin login page loads correctly
- [ ] Only admin users can access
- [ ] Non-admin users are redirected
- [ ] Error message displays for insufficient permissions
- [ ] Login form works with admin credentials
- [ ] Session timeout works (13 min warning, auto-logout)

### Admin Dashboard
- [ ] Dashboard loads correctly
- [ ] Hero banner displays with "Admin Dashboard" title
- [ ] Live Signals counter shows correct totals (users + posts + notifs + reports)
- [ ] Stat cards display: Correspondents, Dispatches, Unread Notifs, Pending Reports
- [ ] Growth/Activity/Engagement charts render with data
- [ ] Platform Posture ring metrics display: Safety, Engagement, Velocity
- [ ] AI Insights card displays with recommendations
- [ ] Date displays correctly
- [ ] "Session Active" indicator visible with green pulsing dot
- [ ] "Auto-logout in X min" countdown updates in real-time
- [ ] After 13 minutes of inactivity, warning modal appears
- [ ] Warning modal shows remaining seconds
- [ ] "Stay Logged In" button resets timer
- [ ] "Log Out" button signs out immediately
- [ ] Auto-logout occurs when timer expires
- [ ] Any activity resets the timer

### Admin: Correspondents Tab
- [ ] User list displays with avatar, name, handle
- [ ] Stats display: Posts, Followers, Joined date
- [ ] Status badges display: Editor, Correspondent, Banned
- [ ] Search input filters by username
- [ ] Pagination: Prev/Next buttons work
- [ ] "Ban" button opens confirmation modal
- [ ] "Unban" button works for banned users
- [ ] Current user cannot ban themselves
- [ ] Mobile card view displays on small screens
- [ ] Mobile buttons are 44px+ touch targets

### Admin: Dispatches Tab
- [ ] Posts list displays with author, content preview, likes, status
- [ ] Status badges display: Live, Draft, Removed
- [ ] "Remove" button opens confirmation modal
- [ ] Pagination works
- [ ] Mobile card view displays
- [ ] Mobile "Remove Post" button is 44px+ touch target

### Admin: Reports Tab
- [ ] Reports filtered by status: pending, reviewing, actioned, dismissed
- [ ] Status filter buttons work
- [ ] Report shows: filed by, target (post/user), reason, description
- [ ] Action buttons work: Review, Action, Dismiss (for pending)
- [ ] "Ban User" and "Remove Post" for reviewing status
- [ ] Badge count shows pending report count in tab
- [ ] Mobile card view displays

### Admin: Mod Log Tab
- [ ] Moderation log entries display with timestamp, moderator, action, target, reason
- [ ] Action badges are color-coded: ban (terracotta), remove (orange), success (green)
- [ ] Mobile card view displays

### Admin: Pressroom Tab
- [ ] System Telegraph shows recent system events
- [ ] Moderation Directives lists admin guidelines
- [ ] Information is accurate and up-to-date

### Admin Navigation
- [ ] "← Back to App" link navigates to `/home`
- [ ] Refresh button in header reloads data
- [ ] Date displays correctly

### Admin: Security
- [ ] Admin routes are protected
- [ ] Non-admin users cannot access admin pages
- [ ] Admin session is separate from user session
- [ ] Admin logout works correctly

---

## 10. CROSS-BROWSER TESTING

### Chrome
- [ ] All pages render correctly
- [ ] All features work
- [ ] No console errors
- [ ] Performance is acceptable

### Firefox
- [ ] All pages render correctly
- [ ] All features work
- [ ] No console errors
- [ ] Performance is acceptable

### Safari (macOS)
- [ ] All pages render correctly
- [ ] All features work
- [ ] No console errors
- [ ] Performance is acceptable

### Safari (iOS)
- [ ] All pages render correctly
- [ ] All features work
- [ ] No console errors
- [ ] Performance is acceptable

### Edge
- [ ] All pages render correctly
- [ ] All features work
- [ ] No console errors
- [ ] Performance is acceptable

---

## 11. ACCESSIBILITY

### Keyboard Navigation
- [ ] Tab through all interactive elements works
- [ ] Enter/Space activate buttons
- [ ] Focus indicators are visible
- [ ] Skip to content link works (if implemented)
- [ ] Modal can be closed with Escape key
- [ ] Dropdowns can be navigated with arrow keys

### Screen Reader
- [ ] ARIA labels on icon-only buttons
- [ ] Alt text on images
- [ ] Form labels associated with inputs
- [ ] Heading hierarchy is correct (h1 → h2 → h3)
- [ ] Landmark roles are used (main, nav, etc.)
- [ ] Live regions announce dynamic content (notifications, new posts)

### Reduced Motion
- [ ] Animations respect `prefers-reduced-motion`
- [ ] No flashing content
- [ ] Smooth transitions still work

### Color Contrast
- [ ] Text meets WCAG AA contrast ratio (4.5:1 for normal text)
- [ ] Text meets WCAG AA contrast ratio (3:1 for large text)
- [ ] Interactive elements meet contrast requirements
- [ ] Error messages are distinguishable

---

## 12. PERFORMANCE

### Load Times
- [ ] Landing page loads < 3s on 4G
- [ ] Dashboard loads < 3s on 4G
- [ ] Admin dashboard loads < 3s on 4G
- [ ] Profile loads < 2s on 4G
- [ ] Post feed loads < 2s on 4G

### Interactions
- [ ] Button clicks respond immediately (< 100ms)
- [ ] Scroll is smooth (60fps)
- [ ] No layout shift during load (CLS < 0.1)
- [ ] Images lazy load
- [ ] Fonts load without FOIT (flash of invisible text)
- [ ] No console errors
- [ ] No console warnings

### Network
- [ ] Works on slow 3G connection
- [ ] Works offline (if PWA implemented)
- [ ] Retry logic works for failed requests
- [ ] Error messages display for network failures

---

## 13. SECURITY

### Authentication
- [ ] Passwords are hashed (not stored in plain text)
- [ ] JWT tokens are stored securely (httpOnly cookies, not localStorage)
- [ ] Session tokens expire appropriately
- [ ] CSRF protection is implemented
- [ ] XSS protection is implemented (input sanitization)

### Authorization
- [ ] Users can only edit their own posts
- [ ] Users can only delete their own posts
- [ ] Users can only edit their own profile
- [ ] Non-admin users cannot access admin pages
- [ ] Admin actions are logged

### Data Protection
- [ ] Sensitive data is encrypted in transit (HTTPS)
- [ ] Sensitive data is encrypted at rest
- [ ] No sensitive data in URLs
- [ ] No sensitive data in localStorage
- [ ] API endpoints require authentication

### Input Validation
- [ ] All user inputs are validated on backend
- [ ] SQL injection is prevented
- [ ] XSS is prevented
- [ ] File uploads are validated (type, size)
- [ ] Rate limiting is implemented (prevent brute force)

---

## 14. DATA INTEGRITY

### User Data
- [ ] User profiles save correctly
- [ ] User settings persist after page refresh
- [ ] User preferences persist across sessions
- [ ] Avatar uploads persist
- [ ] Bio/website updates persist

### Post Data
- [ ] Posts save correctly
- [ ] Post edits persist
- [ ] Post deletions work
- [ ] Post likes persist
- [ ] Post bookmarks persist
- [ ] Post comments persist

### Notification Data
- [ ] Notifications are created correctly
- [ ] Notifications are marked as read correctly
- [ ] Notifications persist after page refresh
- [ ] Notification badge count is accurate

### Reputation Data
- [ ] XP is awarded correctly
- [ ] Reputation tiers update correctly
- [ ] Achievements unlock correctly
- [ ] Badges display correctly
- [ ] Progress predictions are accurate

---

## 15. EDGE CASES

### Empty States
- [ ] Empty feed displays correctly (no posts)
- [ ] Empty notifications displays correctly
- [ ] Empty comments displays correctly
- [ ] Empty bookmarks displays correctly
- [ ] Empty followers/following displays correctly
- [ ] Empty search results displays correctly

### Error States
- [ ] 404 page displays for unknown routes
- [ ] 500 error page displays for server errors
- [ ] Network error message displays
- [ ] Retry button works for failed requests
- [ ] Form validation errors display clearly
- [ ] Login errors display clearly
- [ ] Signup errors display clearly

### Boundary Conditions
- [ ] Very long usernames display correctly
- [ ] Very long posts display correctly
- [ ] Very long comments display correctly
- [ ] Very long bios display correctly
- [ ] Special characters in usernames work
- [ ] Special characters in posts work
- [ ] Emojis display correctly
- [ ] Images of various sizes upload correctly

### Concurrent Actions
- [ ] Multiple tabs open simultaneously work correctly
- [ ] Multiple rapid clicks don't create duplicate posts
- [ ] Multiple rapid clicks don't create duplicate comments
- [ ] Session timeout works during active use

---

## 16. LAUNCH READINESS

### Pre-Launch
- [ ] All P0 bugs are fixed
- [ ] All P1 bugs are fixed or have workarounds
- [ ] P2 bugs are documented and scheduled
- [ ] QA sign-off obtained for all sections
- [ ] Performance benchmarks met
- [ ] Security audit passed
- [ ] Accessibility audit passed
- [ ] Cross-browser testing passed
- [ ] Mobile testing passed
- [ ] Load testing passed (if applicable)

### Deployment
- [ ] Production environment is configured
- [ ] Database migrations are run
- [ ] Environment variables are set
- [ ] SSL certificate is valid
- [ ] CDN is configured (if applicable)
- [ ] Backup strategy is in place
- [ ] Monitoring is configured (error tracking, performance monitoring)
- [ ] Rollback plan is documented

### Post-Launch
- [ ] Launch announcement is ready
- [ ] Support team is briefed
- [ ] Documentation is updated
- [ ] Feedback mechanism is in place
- [ ] Hotfix process is defined

---

## Sign-Off

**QA Lead:** _________________  
**Date:** _________________  
**Status:** ☐ Ready for Launch ☐ Not Ready — Issues Found

**Issues Summary:**
- Critical: ___
- High: ___
- Medium: ___
- Low: ___

**Notes:**
_____________________________________________________________________________
_____________________________________________________________________________
_____________________________________________________________________________

---

*"The opposite of addiction is not sobriety. The opposite of addiction is connection."*

House of Ravana is ready when every user can arrive, create, connect, and leave feeling better than when they arrived.