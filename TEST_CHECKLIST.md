# Test Checklist — House of Ravana

**Purpose:** Comprehensive manual testing checklist for all user flows, pages, and features.  
**Do NOT modify code during testing.** Report issues found.

---

## Authentication & User Flows

### Sign Up / Login
- [ ] Navigate to landing page (`/`)
- [ ] Click "Get Started" → redirected to `/login`
- [ ] Sign up with email/password
- [ ] Verify email confirmation flow works
- [ ] Login with credentials
- [ ] "Remember me" checkbox persists session
- [ ] Forgot password link works (`/forgot-password`)
- [ ] Reset password flow works (`/reset-password`)
- [ ] Logout clears session and redirects to landing

### Guest vs Authenticated
- [ ] Landing page shows public content when logged out
- [ ] Landing page redirects to home feed when logged in
- [ ] Protected routes redirect to login when not authenticated
- [ ] `/help`, `/terms`, `/privacy-policy`, `/about` accessible to guests

---

## Profile Flows

### Own Profile (`/profile`)
- [ ] View own profile with cover banner, avatar, stats
- [ ] Stats show correct: Posts, Followers, Following counts
- [ ] "Edit Profile" button navigates to `/settings/profile`
- [ ] "Privacy Settings" button navigates to `/security`
- [ ] "Theme Settings" button navigates to `/theme`
- [ ] Online status indicator shows correctly (green/gray)
- [ ] Achievement Vault displays reputation, streak, trust, rank
- [ ] Ravana AI Guide shows personalized recommendations
- [ ] Own posts display in "Your Dispatches" section
- [ ] Empty state shown when no posts exist
- [ ] "Write Your First Post" button navigates to `/create`

### Other User Profile (`/profile/:userId`)
- [ ] View another user's profile
- [ ] "Follow" / "Following" button works correctly
- [ ] Follow button shows loading state during action
- [ ] Editor badge displays for `is_admin` users
- [ ] Verified badge displays for `is_verified` users
- [ ] Stats (Posts, Followers, Following) are accurate
- [ ] User's posts display in dispatches section
- [ ] Online status indicator shows correctly

### Profile Settings (`/settings/profile`)
- [ ] Display name field pre-fills with current value
- [ ] Bio field pre-fills with current value
- [ ] Website field pre-fills with current value
- [ ] Avatar preview shows current avatar or initials
- [ ] "Change Photo" button opens file picker
- [ ] Avatar upload shows progress and success toast
- [ ] "Save Changes" button updates profile
- [ ] Form validation works (empty fields handled)
- [ ] Loading spinner shows during save

---

## Dashboard & Home Flows

### Dashboard (`/dashboard`)
- [ ] Header shows "House of Ravana" branding
- [ ] User avatar displays with online status indicator
- [ ] Greeting shows based on time of day
- [ ] Left sidebar shows: Navigation, Your Stats, Quick Actions, Cassie Widget
- [ ] Navigation items: Home, Explore, Messages, Community, Games, Notifications, Cassie AI
- [ ] Settings and Sign Out in navigation
- [ ] Your Stats shows: Posts, Followers, Following (animated count-up)
- [ ] Quick Actions: Write Post, Upload Photo, Add Music, Invite Friends
- [ ] Cassie AI widget shows "Always online" status
- [ ] Center feed shows "Today's Dispatches" (up to 5 posts)
- [ ] "Read more dispatches" link navigates to `/home`
- [ ] Compose CTA at bottom of feed
- [ ] Right sidebar shows: Activity Stats, Trending Topics, Notifications, Daily Quote
- [ ] Activity Stats: Engagement, New Followers, Comments, Saves
- [ ] Notifications panel shows last 5 with "Mark all read" button
- [ ] Trending topics show hashtag, post count, trend percentage
- [ ] Footer shows version info and date

### Home Feed (`/home`)
- [ ] Header shows "COSMIC FEED" with animated icon
- [ ] Create post composer at top
- [ ] Post cards display: author avatar, name, handle, timestamp, content, image
- [ ] Like button toggles with animation and count
- [ ] Comment button shows count
- [ ] Report button opens report modal
- [ ] Bookmark button toggles with visual feedback
- [ ] "Planetary ring" decoration appears on hover
- [ ] Skeleton loaders show while posts load
- [ ] Empty state shown when no posts exist
- [ ] Posts sorted by newest first
- [ ] Removed posts show tombstone with warning icon

### Create Post (`/create`)
- [ ] Textarea for post content
- [ ] Image upload button (if implemented)
- [ ] "POST" button disabled when content empty
- [ ] Post submits and redirects to feed
- [ ] Success toast displays
- [ ] Draft saving (if implemented)

---

## Notification Flows

### Notifications Page (`/notifications`)
- [ ] Notifications list displays with proper styling
- [ ] Unread notifications have visual distinction (background/badge)
- [ ] Notification types: follow, comment, mention, like, friend_request
- [ ] Each notification shows: actor avatar, message, timestamp
- [ ] "Mark all as read" button works
- [ ] Click on notification navigates to relevant content
- [ ] Empty state shown when no notifications
- [ ] Real-time updates when new notifications arrive
- [ ] Badge count in navigation updates

### Notification Types
- [ ] **Follow**: "X started following you" → clicks to profile
- [ ] **Comment**: "X commented on your post" → clicks to post
- [ ] **Mention**: "X mentioned you" → clicks to post
- [ ] **Like**: "X liked your post" → clicks to post
- [ ] **Friend Request**: "X sent a friend request" → clicks to friend requests

---

## Admin Flows

### Admin Login (`/admin/login`)
- [ ] Separate login form for admin
- [ ] Only admin users can access
- [ ] Non-admin users redirected
- [ ] Error message for insufficient permissions

### Admin Dashboard (`/admin`)
- [ ] Hero banner displays with "Admin Dashboard" title
- [ ] Live Signals counter shows total (users + posts + notifs + reports)
- [ ] Stat cards: Correspondents, Dispatches, Unread Notifs, Pending Reports
- [ ] Growth/Activity/Engagement charts render with data
- [ ] Platform Posture ring metrics: Safety, Engagement, Velocity
- [ ] AI Insights card with animated GIF and recommendations

### Tab: Correspondents
- [ ] User list displays with avatar, name, handle
- [ ] Stats: Posts, Followers, Joined date
- [ ] Status badges: Editor, Correspondent, Banned
- [ ] Search input filters by username
- [ ] Pagination: Prev/Next buttons work
- [ ] "Ban" button opens confirmation modal
- [ ] "Unban" button works for banned users
- [ ] Current user cannot ban themselves
- [ ] Mobile card view displays on small screens
- [ ] Mobile buttons are 44px+ touch targets

### Tab: Dispatches
- [ ] Posts list with author, content preview, likes, status
- [ ] Status badges: Live, Draft, Removed
- [ ] "Remove" button opens confirmation modal
- [ ] Pagination works
- [ ] Mobile card view displays
- [ ] Mobile "Remove Post" button is 44px+ touch target

### Tab: Reports
- [ ] Reports filtered by status: pending, reviewing, actioned, dismissed
- [ ] Status filter buttons work
- [ ] Report shows: filed by, target (post/user), reason, description
- [ ] Action buttons: Review, Action, Dismiss (for pending)
- [ ] "Ban User" and "Remove Post" for reviewing status
- [ ] Badge count shows pending report count in tab
- [ ] Mobile card view displays

### Tab: Mod Log
- [ ] Moderation log entries with timestamp, moderator, action, target, reason
- [ ] Action badges color-coded: ban (terracotta), remove (orange), success (green)
- [ ] Mobile card view displays

### Tab: Pressroom
- [ ] System Telegraph shows recent system events
- [ ] Moderation Directives lists admin guidelines
- [ ] Information is accurate and up-to-date

### Session Timeout
- [ ] "Session Active" indicator visible with green pulsing dot
- [ ] "Auto-logout in X min" countdown updates in real-time
- [ ] After 13 minutes of inactivity, warning modal appears
- [ ] Warning modal shows remaining seconds
- [ ] "Stay Logged In" button resets timer
- [ ] "Log Out" button signs out immediately
- [ ] Auto-logout occurs when timer expires
- [ ] Any activity (click, scroll, type) resets the timer
- [ ] Tab switches reset the timer
- [ ] Search/filter changes reset the timer

### Admin Navigation
- [ ] "← Back to App" link navigates to `/home`
- [ ] Refresh button in header reloads data
- [ ] Date displays correctly

---

## Mobile Flows

### Mobile Bottom Navigation
- [ ] Bottom nav visible on mobile (<768px)
- [ ] Icons: Home, Explore, Create (FAB), Notifications, Profile
- [ ] Create button is raised FAB with negative margin
- [ ] Active icon highlights in primary color
- [ ] Safe area padding respected (notch devices)
- [ ] Icons have no labels (icon-only)

### Mobile: Dashboard
- [ ] Left sidebar hidden (no hamburger menu currently)
- [ ] Right sidebar hidden
- [ ] Center feed takes full width
- [ ] Header greeting hidden on mobile
- [ ] All content accessible via bottom nav

### Mobile: Admin
- [ ] Hero banner may be tall but scrollable
- [ ] Stat cards display in 2 columns
- [ ] Tab bar scrolls horizontally if needed
- [ ] "Session Active" indicator visible
- [ ] All data tables show mobile card views
- [ ] Mobile cards have proper spacing
- [ ] Touch targets are 44px minimum
- [ ] Pagination controls accessible

### Mobile: Profile
- [ ] Cover banner and avatar display
- [ ] Profile info stacks vertically
- [ ] Stats display in 3 columns
- [ ] Achievement grid stacks on small screens
- [ ] Posts list scrolls vertically
- [ ] Settings buttons stack vertically

### Mobile: Settings
- [ ] Form fields are full width
- [ ] Input fields are tappable
- [ ] Avatar upload works
- [ ] Save button is accessible

### Mobile: Home Feed
- [ ] Create post composer works
- [ ] Post cards display full width
- [ ] Like/comment/report/bookmark buttons are tappable
- [ ] Images scale correctly
- [ ] Skeleton loaders display

---

## Explore & Search

### Explore (`/explore`)
- [ ] Trending topics display
- [ ] Active users list
- [ ] Recent posts feed
- [ ] Search functionality

### Search (`/search?q=`)
- [ ] Search input accepts query
- [ ] Results show: users, posts, comments
- [ ] Empty state when no results
- [ ] Results update on query change

---

## Messages & Social

### Messages (`/messages`)
- [ ] Conversation list displays
- [ ] Message thread view works
- [ ] Send message functionality
- [ ] Real-time message updates

### Friends (`/friends`)
- [ ] Friend list displays
- [ ] Friend request list
- [ ] Accept/decline request buttons
- [ ] Send friend request

### Followers/Following (`/followers/:userId`, `/following/:userId`)
- [ ] List of followers/following displays
- [ ] User cards with avatar, name, handle
- [ ] Follow/unfollow buttons
- [ ] Empty states

---

## Games

### Games Page (`/games`)
- [ ] Available games listed
- [ ] Game cards display with icons
- [ ] Click to launch game

### Memory Match
- [ ] Card grid displays
- [ ] Card flip animation works
- [ ] Match detection works
- [ ] Score tracking
- [ ] Reset/restart button

### Snake Game
- [ ] Game canvas renders
- [ ] Snake moves with controls
- [ ] Food collection works
- [ ] Score updates
- [ ] Game over detection

### Trivia Game
- [ ] Questions display
- [ ] Multiple choice options
- [ ] Answer selection
- [ ] Score tracking
- [ ] Next question navigation

---

## Cassie AI

### Cassie Page (`/cassie`)
- [ ] Chat interface displays
- [ ] Message history shown
- [ ] Input field for messages
- [ ] Send button works
- [ ] AI responses display
- [ ] Typing indicator

### Cassie Bubble (floating)
- [ ] Floating bubble visible on all pages
- [ ] Click to expand chat
- [ ] Close button works
- [ ] Minimizes back to bubble

---

## Theme & Settings

### Theme Selector (`/theme`)
- [ ] Theme cards display: Cosmic, Light, Dark
- [ ] Preview of each theme
- [ ] Click to apply theme
- [ ] Theme persists across sessions
- [ ] Current theme highlighted

### General Settings (`/settings`)
- [ ] Settings categories listed
- [ ] Profile settings link
- [ ] Security settings link
- [ ] Language settings link
- [ ] Privacy settings link
- [ ] Accessibility settings link

### Security Settings (`/security`)
- [ ] Password change form
- [ ] Two-factor authentication (if implemented)
- [ ] Session management
- [ ] Login history

---

## Error States

### 404 Not Found
- [ ] Navigating to unknown route shows 404 page
- [ ] "Back to Home" button works
- [ ] Cosmic-themed error design

### Network Errors
- [ ] Offline state handled
- [ ] Retry buttons work
- [ ] Error messages display clearly

### Permission Errors
- [ ] Accessing admin without permission redirects
- [ ] Accessing protected routes without auth redirects
- [ ] Clear error messages

---

## Accessibility

### Keyboard Navigation
- [ ] Tab through all interactive elements
- [ ] Enter/Space activate buttons
- [ ] Focus indicators visible
- [ ] Skip to content link (if present)

### Screen Reader
- [ ] ARIA labels on icon-only buttons
- [ ] Alt text on images
- [ ] Form labels associated with inputs
- [ ] Heading hierarchy correct

### Reduced Motion
- [ ] Animations respect `prefers-reduced-motion`
- [ ] No flashing content
- [ ] Smooth transitions still work

---

## Performance

### Load Times
- [ ] Landing page loads < 3s
- [ ] Dashboard loads < 3s
- [ ] Admin dashboard loads < 3s
- [ ] Profile loads < 2s

### Interactions
- [ ] Button clicks respond immediately
- [ ] Scroll is smooth
- [ ] No layout shift during load
- [ ] Images lazy load

---

## Notes

- **Date Tested:** _______________
- **Tester:** _______________
- **Browser/Device:** _______________
- **Issues Found:** (list any failures above)

---

## Sign-off

- [ ] All user flows pass
- [ ] All profile flows pass
- [ ] All dashboard flows pass
- [ ] All notification flows pass
- [ ] All admin flows pass
- [ ] All mobile flows pass
- [ ] All accessibility checks pass
- [ ] All performance checks pass

**Ready for production:** ☐ Yes ☐ No

**Comments:**