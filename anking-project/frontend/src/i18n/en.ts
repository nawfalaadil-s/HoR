export const en = {
  // Nav
  home: "Home", explore: "Explore", notifications: "Notifications",
  messages: "Messages", profile: "Profile", settings: "Settings",
  friends: "Friends", games: "Games", search: "Search",
  // Actions
  follow: "Follow", unfollow: "Unfollow", like: "Like", comment: "Comment",
  share: "Share", save: "Save", create: "Create", post: "Post",
  send: "Send", cancel: "Cancel", confirm: "Confirm", delete: "Delete",
  edit: "Edit", update: "Update", submit: "Submit", back: "Back",
  // Auth
  signIn: "Sign In", signUp: "Sign Up", signOut: "Sign Out",
  email: "Email", password: "Password", username: "Username",
  forgotPassword: "Forgot Password?", resetPassword: "Reset Password",
  // Feed
  whatsOnYourMind: "What's on your mind?", noPostsYet: "No posts yet.",
  loadMore: "Load more", newPost: "New Post",
  // Cassie
  cassie: "Cassie", askCassie: "Ask Cassie anything…",
  cassieGreeting: "Hi! I'm Cassie, your AI assistant. How can I help you today?",
  // Misc
  loading: "Loading…", error: "Something went wrong.",
  noResults: "No results found.", comingSoon: "Coming soon!",
  savedPosts: "Saved Posts", likedPosts: "Liked Posts",
  bookmarks: "Bookmarks", albums: "Albums", drafts: "Drafts",
  achievements: "Achievements", leaderboard: "Leaderboard",
  activity: "Activity", recent: "Recent", privacy: "Privacy",
  security: "Security", language: "Language", theme: "Theme",
  help: "Help", report: "Report", about: "About",
  terms: "Terms of Service", privacyPolicy: "Privacy Policy",
  followers: "Followers", following: "Following", posts: "Posts",
  groups: "Groups", events: "Events", invite: "Invite Friends",
} as const;

export type TranslationKey = keyof typeof en;
