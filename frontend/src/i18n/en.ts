// Developer: Nawfal Aadil S (Co-Founder)
export interface Translations {
  // Nav
  home: string; explore: string; notifications: string;
  messages: string; profile: string; settings: string;
  friends: string; games: string; search: string; feed: string;
  // Actions
  follow: string; unfollow: string; like: string; comment: string;
  share: string; save: string; create: string; post: string;
  send: string; cancel: string; confirm: string; delete: string;
  edit: string; update: string; submit: string; back: string;
  // Auth
  signIn: string; signUp: string; signOut: string;
  email: string; password: string; username: string;
  forgotPassword: string; resetPassword: string;
  // Feed
  whatsOnYourMind: string; noPostsYet: string;
  loadMore: string; newPost: string;
  // Cassie
  cassie: string; askCassie: string;
  cassieGreeting: string;
  // Misc
  loading: string; error: string;
  noResults: string; comingSoon: string;
  savedPosts: string; likedPosts: string;
  bookmarks: string; albums: string; drafts: string;
  achievements: string; leaderboard: string;
  activity: string; recent: string; privacy: string;
  security: string; language: string; theme: string;
  help: string; report: string; about: string;
  terms: string; privacyPolicy: string;
  followers: string; following: string; posts: string;
  groups: string; events: string; invite: string;
  kingdom: string; sanctuary: string; journey: string;
  relationships: string; creations: string; impact: string;
  editProfile: string; accessibility: string; admin: string;
}

export const en: Translations = {
  // Nav
  home: "Home", explore: "Explore", notifications: "Notifications",
  messages: "Messages", profile: "Profile", settings: "Settings",
  friends: "Friends", games: "Games", search: "Search", feed: "Feed",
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
  kingdom: "Kingdom", sanctuary: "Sanctuary", journey: "Journey",
  relationships: "Relationships", creations: "Creations", impact: "Impact",
  editProfile: "Edit Profile", accessibility: "Accessibility", admin: "Admin",
};

export type TranslationKey = keyof Translations;
