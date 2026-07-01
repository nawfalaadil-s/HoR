import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState, useCallback } from "react";
import { useCreateCreation } from "@/hooks";
import { Send, Globe, Shield, Lock, Accessibility, HelpCircle, AlertTriangle, FileText, Info, ScrollText, Image, LogOut } from "lucide-react";
import type { Post } from "@/types";
import type { ElementType } from "react";

export type Section =
  | "messages" | "create" | "friends" | "groups" | "events" | "invite"
  | "my-creations" | "my-posts" | "drafts" | "saved" | "liked" | "bookmarks" | "albums" | "games"
  | "achievements" | "leaderboards" | "activity" | "recent" | "settings" | "language"
  | "privacy" | "security" | "accessibility" | "help" | "report" | "terms"
  | "privacy-policy" | "about";

// ─── Static data ──────────────────────────────────────────────────────────────
const SETTINGS_ITEMS: { label: string; icon: ElementType; to: string }[] = [
  { label: "Edit Profile",     icon: ScrollText,    to: "/settings/profile" },
  { label: "Theme",            icon: Image,         to: "/theme" },
  { label: "Language",         icon: Globe,         to: "/language" },
  { label: "Privacy",          icon: Shield,        to: "/privacy" },
  { label: "Security",         icon: Lock,          to: "/security" },
  { label: "Accessibility",    icon: Accessibility, to: "/accessibility" },
  { label: "Help",             icon: HelpCircle,    to: "/help" },
  { label: "Report an Issue",  icon: AlertTriangle, to: "/report" },
  { label: "About",            icon: Info,          to: "/about" },
  { label: "Terms of Service", icon: FileText,      to: "/terms" },
  { label: "Privacy Policy",   icon: Shield,        to: "/privacy-policy" },
];

const INFO_CONTENT: Record<string, { title: string; body: string }> = {
  privacy:       { title: "Privacy Settings",  body: "Your account is private by default. Only your followers can see your creations." },
  security:      { title: "Security",          body: "Keep your account safe:\n• Use a strong, unique password\n• Never share your credentials\n• Log out on shared devices\n\nTo delete your account, contact support@houseofravana.app" },
  accessibility: { title: "Accessibility",     body: "House of Ravana supports screen readers, keyboard navigation, high contrast, and system font scaling." },
  help:          { title: "Help",              body: "Common questions:\n\n• Reset password: use 'Forgot Password' on the login page.\n• Delete account: Settings → Security → contact support.\n• Report abuse: use the Report page." },
  report:        { title: "Report an Issue",   body: "Email: support@houseofravana.app\n\nInclude:\n1. What happened\n2. Username or creation URL\n3. Screenshots if possible\n\nWe respond within 48 hours." },
  terms:         { title: "Terms of Service",  body: "By using House of Ravana you agree to use it lawfully. You own your content. We may suspend accounts violating guidelines." },
  "privacy-policy": { title: "Privacy Policy", body: "We collect only what's needed to run the platform. We never sell your data or show ads. Data is encrypted via Supabase." },
  about:         { title: "About House of Ravana",      body: "House of Ravana is a privacy-first social platform built in India 🇮🇳.\n\nNo ads. No tracking. No data selling.\n\nFeatures: multilingual support, AI companion Cassie, gamification, and PWA." },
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
  const { data: posts } = useQuery({
    queryKey: [queryKey, userId],
    staleTime: 60_000,
    queryFn: async (): Promise<Post[]> => {
      if (!userId) return [];
      let q = supabase.from("posts").select("*").eq("user_id", userId);
      if (isDraft !== undefined) q = q.eq("is_draft", isDraft);
      const { data, error } = await q.order("created_at", { ascending: false });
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
          <div key={p.id} className="post-card p-4 text-sm">
            <p>{p.content}</p>
            <p className="text-xs text-muted-foreground mt-2">{new Date(p.created_at).toLocaleDateString()}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function SettingsSection() {
  const navigate = useNavigate();
  const { signOut } = useAuth();
  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-5">Settings</h1>
      <div className="post-card overflow-hidden divide-y divide-border/40">
        {SETTINGS_ITEMS.map(({ label, icon: Icon, to }) => (
          <button key={to} onClick={() => navigate(to)}
            className="w-full flex items-center gap-3 px-4 py-3 hover:bg-muted transition-colors text-sm">
            <Icon size={16} className="text-muted-foreground shrink-0" />
            {label}
          </button>
        ))}
        <button onClick={signOut}
          className="w-full flex items-center gap-3 px-4 py-3 hover:bg-red-400/10 transition-colors text-sm text-red-400">
          <LogOut size={16} className="shrink-0" /> Sign Out
        </button>
      </div>
    </div>
  );
}

function LanguageSection() {
  const { lang, setLang } = useLanguage();
  const LANGS = [
    { code: "en" as const, label: "English", native: "English" },
    { code: "hi" as const, label: "Hindi",   native: "हिन्दी" },
  ];
  return (
    <div className="max-w-lg mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-5">Language</h1>
      <div className="post-card overflow-hidden divide-y divide-border/40">
        {LANGS.map(l => (
          <button key={l.code} onClick={() => setLang(l.code)}
            className={`w-full flex items-center justify-between px-4 py-3 hover:bg-muted transition-colors text-sm ${lang === l.code ? "text-primary" : ""}`}>
            <span>{l.native}</span>
            {lang === l.code && <span className="text-primary text-xs">✓ Active</span>}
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

function Soon({ title }: { title: string }) {
  return (
    <div className="max-w-lg mx-auto px-4 py-6 text-center">
      <div className="text-5xl mb-4">🚧</div>
      <h1 className="text-xl font-bold mb-2">{title}</h1>
      <p className="text-muted-foreground text-sm">This feature is coming soon!</p>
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
    case "create":    return <CreateSection />;
    case "my-creations":
    case "my-posts":  return <PostList queryKey="my-posts" userId={userId} isDraft={false} title="My Creations" emptyMsg="You haven't created anything yet." />;
    case "drafts":    return <PostList queryKey="drafts"   userId={userId} isDraft={true}  title="Drafts"   emptyMsg="No drafts saved." />;
    case "settings":  return <SettingsSection />;
    case "language":  return <LanguageSection />;
    case "friends":   return <Soon title="Friends" />;
    case "groups":    return <Soon title="Groups" />;
    case "events":    return <Soon title="Events" />;
    case "invite":    return <Soon title="Invite Friends" />;
    case "saved":     return <Soon title="Saved" />;
    case "liked":     return <Soon title="Liked Creations" />;
    case "bookmarks": return <Soon title="Bookmarks" />;
    case "albums":    return <Soon title="Albums" />;
    case "achievements":  return <Soon title="Achievements" />;
    case "leaderboards":  return <Soon title="Leaderboards" />;
    case "activity":  return <Soon title="Activity" />;
    case "recent":    return <Soon title="Recent" />;
    default:          return <Soon title="Coming Soon" />;
  }
}