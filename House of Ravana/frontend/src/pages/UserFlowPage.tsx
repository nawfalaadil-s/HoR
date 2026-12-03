import { useNavigate, Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage, SUPPORTED_LANGUAGES } from "@/contexts/LanguageContext";
import type { TranslationKey } from "@/i18n/en";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState, useCallback } from "react";
import { toast } from "sonner";
import {
  useAllAchievements,
  useBookmarkedPosts,
  useCreateCreation,
  useFriendsList,
  useLeaderboard,
  useLikedPosts,
} from "@/hooks";
import { PrivacySecuritySettings } from "@/components/PrivacySecuritySettings";
import {
  Send,
  Globe,
  Shield,
  Lock,
  Accessibility,
  HelpCircle,
  AlertTriangle,
  FileText,
  Info,
  ScrollText,
  Image,
  LogOut,
  MessageCircle,
  UserMinus,
  Users,
  Heart,
  Bookmark,
  Trophy,
  Award,
} from "lucide-react";
import type { Post } from "@/types";
import type { ElementType } from "react";

export type Section =
  | "messages" | "create" | "friends" | "groups" | "events" | "invite"
  | "my-creations" | "my-posts" | "drafts" | "saved" | "liked" | "bookmarks" | "albums" | "games"
  | "achievements" | "leaderboards" | "activity" | "recent" | "settings" | "language"
  | "privacy" | "security" | "accessibility" | "help" | "report" | "terms"
  | "privacy-policy" | "about";

// ─── Static data ──────────────────────────────────────────────────────────────
const SETTINGS_ITEMS: { key: TranslationKey; icon: ElementType; to: string }[] = [
  { key: "editProfile",   icon: ScrollText,    to: "/settings/profile" },
  { key: "theme",         icon: Image,         to: "/theme" },
  { key: "language",      icon: Globe,         to: "/language" },
  { key: "privacy",       icon: Shield,        to: "/privacy" },
  { key: "security",      icon: Lock,          to: "/security" },
  { key: "accessibility", icon: Accessibility, to: "/accessibility" },
  { key: "help",          icon: HelpCircle,    to: "/help" },
  { key: "report",        icon: AlertTriangle, to: "/report" },
  { key: "about",         icon: Info,          to: "/about" },
  { key: "terms",         icon: FileText,      to: "/terms" },
  { key: "privacyPolicy", icon: Shield,        to: "/privacy-policy" },
];

const INFO_CONTENT: Record<string, { title: string; body: string }> = {
  accessibility: { title: "Accessibility",     body: "House of Ravana supports keyboard navigation, high contrast, reduced motion, and system font scaling from Accessibility settings." },
  help:          { title: "Help",              body: "Common questions:\n\n• Reset password: use 'Forgot Password' on the login page.\n• Export or delete account: Settings → Privacy or Settings → Security.\n• Report abuse: use the Report page." },
  report:        { title: "Report an Issue",   body: "Email: support@houseofravana.app\n\nInclude:\n1. What happened\n2. Username or creation URL\n3. Screenshots if possible\n\nWe respond within 48 hours." },
  terms:         { title: "Terms of Service",  body: "By using House of Ravana you agree to use it lawfully. You own your content. We may suspend accounts violating guidelines." },
  "privacy-policy": { title: "Privacy Policy", body: "We collect only what's needed to run the platform. We never sell your data or show ads. Data is protected in transit over HTTPS/TLS and at rest in Supabase/PostgreSQL. Cassie AI prompts are processed via OpenAI (gpt-4o-mini) with opt-in history storage." },
  about:         { title: "About House of Ravana",      body: "House of Ravana is a community-first social platform built in India.\n\nNo ads. No behavioral tracking. No data selling.\n\nFeatures: multilingual support, AI companion Cassie, guilds, gamification, and PWA." },
};

// ─── Sub-components ───────────────────────────────────────────────────────────
function CreateSection() {
  const [content, setContent] = useState("");
  const [isDraft, setIsDraft]  = useState(false);
  const { mutate, isPending }  = useCreateCreation();
  const navigate               = useNavigate();

  const submit = useCallback(() => {
    if (!content.trim()) return;
    mutate({ content: content.trim(), is_draft: isDraft }, {
      onSuccess: () => navigate(isDraft ? "/drafts" : "/home"),
    });
  }, [content, isDraft, mutate, navigate]);

  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-5">Create</h1>
      <div className="post-card p-5 space-y-4">
        <textarea value={content} onChange={e => setContent(e.target.value)}
          placeholder="What's on your mind?" rows={6} aria-label="Creation content"
          className="w-full bg-transparent text-sm resize-none focus:outline-none placeholder:text-muted-foreground" />
        <div className="flex items-center justify-between pt-3 border-t border-border/40">
          <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer">
            <input type="checkbox" checked={isDraft} onChange={e => setIsDraft(e.target.checked)} />
            Save as draft
          </label>
          <button onClick={submit} disabled={!content.trim() || isPending}
            className="flex items-center gap-2 px-5 py-2 rounded-full bg-primary text-black font-semibold text-sm disabled:opacity-50 hover:bg-primary/90 transition-colors">
            <Send size={14} /> {isDraft ? "Save Draft" : "Publish"}
          </button>
        </div>
      </div>
    </div>
  );
}

function PostList({ queryKey, userId, isDraft, title, emptyMsg }: {
  queryKey: string; userId: string | undefined;
  isDraft?: boolean; title: string; emptyMsg: string;
}) {
  const navigate = useNavigate();
  const { data: posts } = useQuery({
    queryKey: [queryKey, userId],
    staleTime: 60_000,
    queryFn: async (): Promise<Post[]> => {
      if (!userId) return [];
      let q = supabase.from("posts").select("*").eq("user_id", userId);
      if (isDraft !== undefined) q = q.eq("is_draft", isDraft);
      const { data, error } = await q.order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return (data ?? []) as Post[];
    },
    enabled: !!userId,
  });

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-5">{title}</h1>
      {!posts?.length && <p className="text-center text-muted-foreground text-sm py-12">{emptyMsg}</p>}
      <div className="space-y-3">
        {posts?.map(p => (
          <button
            key={p.id}
            type="button"
            onClick={() => navigate(`/post/${p.id}`)}
            className="w-full text-left post-card p-4 text-sm hover:border-cosmic-gold/40 transition-colors"
          >
            <p>{p.content}</p>
            <p className="text-xs text-muted-foreground mt-2">{new Date(p.created_at).toLocaleDateString()}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

function SettingsSection() {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const { t } = useLanguage();
  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-5">{t("settings")}</h1>
      <div className="post-card overflow-hidden divide-y divide-border/40">
        {SETTINGS_ITEMS.map(({ key, icon: Icon, to }) => (
          <button key={to} onClick={() => navigate(to)}
            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted transition-colors text-sm">
            <Icon size={16} className="text-muted-foreground shrink-0" />
            {t(key)}
          </button>
        ))}
        <button onClick={signOut}
          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-red-400/10 transition-colors text-sm text-red-400">
          <LogOut size={16} className="shrink-0" /> {t("signOut")}
        </button>
      </div>
    </div>
  );
}

function LanguageSection() {
  const { lang, setLang, t } = useLanguage();
  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-5">{t("language")}</h1>
      <div className="post-card overflow-hidden divide-y divide-border/40">
        {SUPPORTED_LANGUAGES.map(l => (
          <button key={l.code} onClick={() => setLang(l.code)}
            className={`w-full flex items-center justify-between px-4 py-3 hover:bg-muted transition-colors text-sm ${lang === l.code ? "text-primary" : ""}`}>
            <span>{l.native} <span className="text-xs text-muted-foreground">({l.label})</span></span>
            {lang === l.code && <span className="text-primary text-xs">Active</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

function InfoSection({ title, body }: { title: string; body: string }) {
  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-5">{title}</h1>
      <div className="post-card p-5 text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{body}</div>
    </div>
  );
}

function FriendsSection() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: friends = [], isLoading } = useFriendsList();
  const [removingId, setRemovingId] = useState<string | null>(null);

  const handleMessageFriend = async (friendId: string) => {
    try {
      const { data: convId, error } = await supabase.rpc("create_direct_conversation", {
        p_other_user_id: friendId,
      });
      if (error) throw error;
      navigate(convId ? `/messages?conv=${encodeURIComponent(convId)}` : "/messages");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not open conversation.");
    }
  };

  const handleUnfriend = async (requestId: string) => {
    setRemovingId(requestId);
    try {
      const { error } = await supabase.from("friend_requests").delete().eq("id", requestId);
      if (error) throw error;
      toast.success("Friend removed");
      qc.invalidateQueries({ queryKey: ["friends-list"] });
      qc.invalidateQueries({ queryKey: ["friend-status"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not remove friend.");
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Users size={20} className="text-cosmic-gold" />
          <h1 className="text-xl font-bold">Friends</h1>
        </div>
        <button
          type="button"
          onClick={() => navigate("/friend-requests")}
          className="px-3 py-1.5 rounded-xl bg-card border border-border text-xs hover:text-cosmic-gold"
        >
          Manage Requests
        </button>
      </div>
      {isLoading && <p className="text-sm text-muted-foreground text-center py-8">Loading friends…</p>}
      {!isLoading && friends.length === 0 && (
        <div className="post-card p-8 text-center space-y-3">
          <p className="text-sm text-muted-foreground">No accepted friends yet.</p>
          <button
            type="button"
            onClick={() => navigate("/search")}
            className="px-4 py-2 rounded-xl bg-primary text-black text-xs font-semibold"
          >
            Search People
          </button>
        </div>
      )}
      <div className="space-y-2.5">
        {friends.map(({ requestId, friend }) => (
          <div key={requestId} className="post-card p-3.5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/profile/${friend.user_id}`)}
              className="flex items-center gap-3 flex-1 text-left"
            >
              <div className="w-10 h-10 rounded-full bg-primary/20 overflow-hidden shrink-0 flex items-center justify-center">
                {friend.avatar_url ? (
                  <img src={friend.avatar_url} alt={friend.username} className="w-full h-full object-cover" />
                ) : (
                  <span className="font-bold text-primary">{friend.username?.[0]?.toUpperCase() || "?"}</span>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold">{friend.display_name || friend.username}</p>
                <p className="text-xs text-muted-foreground">@{friend.username}</p>
              </div>
            </button>
            <button
              type="button"
              onClick={() => void handleMessageFriend(friend.user_id)}
              aria-label={`Message ${friend.username}`}
              className="p-2 rounded-xl bg-card border border-border text-muted-foreground hover:text-cosmic-gold"
            >
              <MessageCircle size={15} />
            </button>
            <button
              type="button"
              onClick={() => void handleUnfriend(requestId)}
              disabled={removingId === requestId}
              aria-label={`Remove ${friend.username}`}
              className="p-2 rounded-xl bg-card border border-border text-muted-foreground hover:text-red-400"
            >
              <UserMinus size={15} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function SavedPostsSection({ mode, userId }: { mode: "bookmarks" | "liked"; userId?: string }) {
  const navigate = useNavigate();
  const bookmarksQuery = useBookmarkedPosts(mode === "bookmarks" ? userId : undefined);
  const likedQuery = useLikedPosts(mode === "liked" ? userId : undefined);
  const query = mode === "bookmarks" ? bookmarksQuery : likedQuery;
  const posts = query.data ?? [];

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
      <div className="flex items-center gap-2">
        {mode === "bookmarks" ? (
          <Bookmark size={20} className="text-cosmic-gold" />
        ) : (
          <Heart size={20} className="text-cosmic-terracotta" />
        )}
        <h1 className="text-xl font-bold">{mode === "bookmarks" ? "Saved & Bookmarks" : "Liked Creations"}</h1>
      </div>
      {query.isLoading && <p className="text-sm text-muted-foreground py-8 text-center">Loading…</p>}
      {!query.isLoading && posts.length === 0 && (
        <p className="text-center text-muted-foreground text-sm py-12">
          {mode === "bookmarks" ? "No bookmarked posts yet." : "You haven't liked any creations yet."}
        </p>
      )}
      <div className="space-y-3">
        {posts.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => navigate(`/post/${p.id}`)}
            className="w-full text-left post-card p-4 text-sm hover:border-cosmic-gold/40 transition-colors"
          >
            <p className="line-clamp-3">{p.content}</p>
            <p className="text-xs text-muted-foreground mt-2">
              {p.profiles?.username ? `@${p.profiles.username} · ` : ""}
              {new Date(p.created_at).toLocaleDateString()}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}

function AchievementsSection({ userId }: { userId?: string }) {
  const { data: all = [], isLoading } = useAllAchievements();
  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
      <div className="flex items-center gap-2">
        <Award size={20} className="text-cosmic-gold" />
        <h1 className="text-xl font-bold">Achievements</h1>
      </div>
      {isLoading && <p className="text-sm text-muted-foreground py-8 text-center">Loading achievements…</p>}
      {!isLoading && all.length === 0 && (
        <p className="text-sm text-muted-foreground py-8 text-center">No catalog achievements found yet.</p>
      )}
      <div className="grid sm:grid-cols-2 gap-3">
        {all.map((a) => (
          <div key={a.id} className="post-card p-4 space-y-1">
            <p className="font-semibold text-sm">{a.name}</p>
            <p className="text-xs text-muted-foreground">{a.description}</p>
            <p className="text-[11px] text-cosmic-gold">{a.points} XP{userId ? "" : ""}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function LeaderboardsSection({ userId }: { userId?: string }) {
  const navigate = useNavigate();
  const { data, isLoading } = useLeaderboard(userId);
  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
      <div className="flex items-center gap-2">
        <Trophy size={20} className="text-cosmic-gold" />
        <h1 className="text-xl font-bold">Leaderboards</h1>
      </div>
      {isLoading && <p className="text-sm text-muted-foreground py-8 text-center">Loading leaderboard…</p>}
      {!isLoading && (!data?.top || data.top.length === 0) && (
        <p className="text-sm text-muted-foreground py-8 text-center">No leaderboard entries yet.</p>
      )}
      <div className="space-y-2">
        {data?.top.map((entry) => (
          <button
            key={entry.user_id}
            type="button"
            onClick={() => navigate(`/profile/${entry.user_id}`)}
            className="w-full post-card p-3.5 flex items-center justify-between text-left hover:border-cosmic-gold/40"
          >
            <span className="text-sm font-medium">
              #{entry.rank} {entry.profiles?.display_name || entry.profiles?.username || "Citizen"}
            </span>
            <span className="text-xs font-bold text-cosmic-gold">{entry.points.toLocaleString()} pts</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Soon({ title }: { title: string }) {
  return (
    <div className="max-w-lg mx-auto px-4 py-6 text-center">
      <h1 className="text-xl font-bold mb-2">{title}</h1>
      <p className="text-muted-foreground text-sm">This section is not yet available in this release.</p>
    </div>
  );
}

// ─── Main dispatcher ──────────────────────────────────────────────────────────
export default function UserFlowPage({ section }: { section: Section }) {
  const { user } = useAuth();
  const userId = user?.id;

  const infoSection = INFO_CONTENT[section];
  if (infoSection) return <InfoSection {...infoSection} />;

  switch (section) {
    case "create":        return <CreateSection />;
    case "my-creations":
    case "my-posts":      return <PostList queryKey="my-posts" userId={userId} isDraft={false} title="My Creations" emptyMsg="You haven't created anything yet." />;
    case "drafts":        return <PostList queryKey="drafts"   userId={userId} isDraft={true}  title="Drafts"   emptyMsg="No drafts saved." />;
    case "settings":      return <SettingsSection />;
    case "privacy":       return <PrivacySecuritySettings mode="privacy" />;
    case "security":      return <PrivacySecuritySettings mode="security" />;
    case "language":      return <LanguageSection />;
    case "friends":       return <FriendsSection />;
    case "groups":        return <Navigate to="/guilds" replace />;
    case "events":        return <Navigate to="/kingdom/great-hall" replace />;
    case "saved":
    case "bookmarks":     return <SavedPostsSection mode="bookmarks" userId={userId} />;
    case "liked":         return <SavedPostsSection mode="liked" userId={userId} />;
    case "achievements":  return <AchievementsSection userId={userId} />;
    case "leaderboards":  return <LeaderboardsSection userId={userId} />;
    case "activity":      return <Navigate to="/notifications" replace />;
    case "invite":        return <Soon title="Invite Friends" />;
    case "albums":        return <Soon title="Albums" />;
    case "recent":        return <Navigate to="/home" replace />;
    default:              return <Soon title="Section Unavailable" />;
  }
}