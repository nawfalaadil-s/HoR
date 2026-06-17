# PRELAUNCH_CHECKLIST — House of Ravana

**Role:** QA Lead  
**Scope:** Critical launch checks only — Mobile, Desktop, Auth, Profile, Posts, Comments, Notifications, Cassie AI, Admin.

---

## Mobile

- [ ] Landing page renders on iOS Safari and Android Chrome — no horizontal scroll
- [ ] Bottom nav visible with icons: Home, Explore, Create, Notifications, Profile
- [ ] Safe area padding respected (iOS notch/home indicator)
- [ ] All buttons minimum 44x44px touch targets
- [ ] Post composer works — text input and submit on mobile
- [ ] Image upload works on mobile
- [ ] Cassie chat bubble visible, tappable, UI renders correctly
- [ ] Dashboard loads with full-width feed, no sidebar overlap
- [ ] Forms usable (login, signup, edit profile, comment input)
- [ ] Pages load < 3s on 3G

## Desktop

- [ ] Landing page renders at 1920x1080 and 1366x768 — no horizontal scroll
- [ ] Navigation visible with hover states on all interactive elements
- [ ] Dashboard renders: left sidebar, center feed, right sidebar
- [ ] Profile renders: cover banner, avatar, stats, posts, achievement vault
- [ ] Post feed loads chronologically, skeleton loaders show during fetch
- [ ] Admin dashboard renders: stat cards, charts, platform posture rings
- [ ] Session timeout works: 13 min warning modal → auto-logout
- [ ] Pages load < 3s

## Auth

- [ ] Sign up: email, username, password fields validate correctly
- [ ] Sign up: duplicate email/username shows appropriate error
- [ ] Sign up: loading spinner, success toast, redirect to login
- [ ] Email confirmation: link works, user can login after confirming
- [ ] Login: correct credentials → redirect to home
- [ ] Login: wrong credentials → error message
- [ ] Login: "Remember me" persists session across browser close
- [ ] Password reset: email sent, link works, new password works
- [ ] Logout clears session, redirects to landing
- [ ] Protected routes redirect to login when not authenticated

## Profile

- [ ] Own profile loads: cover, avatar, name, bio, stats accurate
- [ ] "Edit Profile" navigates to settings, save updates profile
- [ ] Avatar upload: picker opens, accepts images, success toast, persists
- [ ] Other user profile loads: correct stats, posts, follow button works
- [ ] Follow/unfollow toggles, loading state shows during action
- [ ] Cannot follow self
- [ ] Empty state shown when no posts exist

## Posts

- [ ] Create post: textarea, submit enabled when content filled
- [ ] Create post: success toast, post appears in feed immediately
- [ ] Post feed loads newest-first with correct author, timestamp, content
- [ ] Like button toggles, count updates immediately
- [ ] Comment button opens thread, comment input works
- [ ] Report button opens modal, submission works
- [ ] Bookmark button toggles
- [ ] Edit post pre-fills existing content, save updates
- [ ] Delete post: confirmation modal, post removed from feed and profile
- [ ] Skeleton loaders while posts load, empty state when none

## Comments

- [ ] Comment thread loads when tapping comment button
- [ ] Comments display chronologically with author, avatar, timestamp
- [ ] Submit comment: appears immediately, count updates on post
- [ ] Reply to comment: indented under parent, submit works
- [ ] Like button on comments toggles, count updates
- [ ] Report on comments opens modal, submission works
- [ ] Edit comment pre-fills content, save updates
- [ ] Delete comment: confirmation, removed from thread, count updates
- [ ] Empty state when no comments

## Notifications

- [ ] Notifications list loads: type, actor, message, timestamp
- [ ] Unread notifications visually distinct from read
- [ ] "Mark all as read" works, badge count clears
- [ ] Click notification navigates to correct destination (profile/post)
- [ ] Badge count updates in nav on new notification arrival
- [ ] Empty state when no notifications
- [ ] Notification types: follow, comment, mention, like, friend_request

## Cassie AI

- [ ] Cassie page loads: chat interface, input field, send button
- [ ] Typing indicator shows while generating response
- [ ] Responses are relevant and contextual
- [ ] Conversation history persists after page refresh
- [ ] Cassie bubble visible on all pages, bottom-right position
- [ ] Click to expand, close/minimize works
- [ ] Bubble does not overlap with bottom nav on mobile
- [ ] Cassie does not break character ("as an AI" language)
- [ ] Error handling for failed API calls (show retry/error message)

## Admin

- [ ] Admin login: only admin users access, non-admin redirected
- [ ] Dashboard loads: live signals, stat cards, charts, AI insights
- [ ] Correspondents tab: user list, search, ban/unban, pagination
- [ ] Dispatches tab: posts list, remove, pagination
- [ ] Reports tab: status filters (pending/reviewing/actioned), action buttons
- [ ] Mod Log tab: entries with timestamp, moderator, action, color-coded badges
- [ ] Pressroom tab: system telegraph, moderation directives
- [ ] Session timeout: warning at 13 min, "Stay Logged In" resets, auto-logout
- [ ] All mobile card views display on small screens with 44px+ touch targets

---

## Sign-Off

**QA Lead:** _________________  
**Date:** _________________  
**Status:** ☐ Ready for Launch ☐ Not Ready

**Critical issues:** ___  
**Notes:** _________________