/**
 * Messages Page
 * @route /messages
 * Provides real-time direct and group messaging between members.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect, useRef, useCallback, type KeyboardEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/services/supabaseClient";
import { useAuth } from "@/context/AuthContext";
import { PUBLIC_PROFILE_COLUMNS } from "@/utils/profileSelect";
import { Send, MessageCircle, Users, Search, Smile, ArrowLeft, Plus, X, ExternalLink } from "lucide-react";
import { formatRelativeTime } from "@/utils/utils";
import type { Message, Profile } from "@/types";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";

// ─── Online Status Hook ───────────────────────────────────────────────────────
let _msgChannelSeq = 0;

function useOnlineStatus(userId: string) {
  const { onlineUserIds } = useAuth();
  return onlineUserIds.includes(userId);
}

// ─── Conversation Item Component ─────────────────────────────────────────────
function ConversationItem({ 
  conversation, 
  isActive, 
  onClick, 
  otherParticipant,
  lastPreview,
  unreadCount,
}: { 
  conversation: { id?: string; updated_at?: string; created_at?: string } | null | undefined; 
  isActive: boolean; 
  onClick: () => void; 
  otherParticipant: Profile | null;
  lastPreview?: string;
  unreadCount?: number;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const isOnline = useOnlineStatus(otherParticipant?.user_id || '');

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`
        w-full flex items-center gap-3 px-4 py-3 transition-all duration-300 text-left
        ${isActive 
          ? 'glass-card border-border bg-cosmic-gold/5'
          : 'hover:bg-cosmic-gold/5'
        }
        ${isHovered ? 'translate-x-1' : ''}
      `}
    >
      <div className="relative">
        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-border">
          {otherParticipant?.avatar_url ? (
            <img src={otherParticipant.avatar_url} className="w-full h-full object-cover" alt={`${otherParticipant.display_name || otherParticipant.username}'s avatar`} loading="lazy" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-cosmic-terracotta/30">
              <span className="font-orbitron text-lg font-bold text-cosmic-gold">
                {otherParticipant?.username?.[0]?.toUpperCase() || '?'}
              </span>
            </div>
          )}
        </div>
        {isOnline && (
          <div className="absolute -bottom-0.5 -right-0.5">
            <div className="w-3 h-3 rounded-full bg-green-500 border-2 border-cosmic-space " />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <p className="font-orbitron text-sm font-semibold text-cosmic-text truncate">
            {otherParticipant?.display_name || otherParticipant?.username || 'User'}
          </p>
          {(unreadCount ?? 0) > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-cosmic-terracotta text-cosmic-space text-[10px] font-bold">
              {unreadCount}
            </span>
          )}
        </div>
        <p className="text-muted-foreground text-[11px] font-sans tabular-nums truncate">
          {lastPreview || (conversation?.updated_at ? formatRelativeTime(conversation.updated_at) : 'New conversation')}
        </p>
      </div>
      {isOnline && (
        <div className="w-1.5 h-1.5 rounded-full bg-green-500 " />
      )}
    </button>
  );
}

// ─── Message Bubble Component ─────────────────────────────────────────────────
function MessageBubble({ message, isOwn }: { message: Message; isOwn: boolean }) {
  const [isHovered, setIsHovered] = useState(false);
  
  return (
    <div 
      className={`flex gap-2 ${isOwn ? 'justify-end' : 'justify-start'} group`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {!isOwn && (
        <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 mt-1 border border-border">
          {message.sender?.avatar_url ? (
            <img src={message.sender.avatar_url} className="w-full h-full object-cover" alt="" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-cosmic-terracotta/20">
              <span className="text-xs font-bold text-cosmic-gold">
                {message.sender?.username?.[0]?.toUpperCase() || '?'}
              </span>
            </div>
          )}
        </div>
      )}
      <div 
        className={`
          max-w-[75%] px-4 py-2.5 rounded-2xl text-sm transition-all duration-300
          ${isOwn 
            ? 'bg-cosmic-terracotta/30 text-cosmic-text border border-border'
            : 'glass-morphism text-cosmic-text/80 border border-border'
          }
          ${isHovered ? 'scale-[1.02]' : 'scale-100'}
        `}
      >
        <p className="leading-relaxed">{message.content}</p>
        <p className={`text-[11px] font-sans tabular-nums mt-1 ${isOwn ? 'text-muted-foreground' : 'text-muted-foreground'}`}>
          {formatRelativeTime(message.created_at)}
        </p>
      </div>
      {isOwn && (
        <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 mt-1 border border-border opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-full h-full flex items-center justify-center bg-cosmic-terracotta/20">
            <span className="text-xs font-bold text-cosmic-gold">You</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────
const QUICK_EMOJIS = ["👍", "❤️", "✨", "🙏", "🎉", "🔥"];

export default function MessagesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialConv = searchParams.get("conv");
  const [activeConv, setActiveConv] = useState<string | null>(initialConv);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [otherParticipants, setOtherParticipants] = useState<Record<string, Profile>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewModal, setShowNewModal] = useState(false);
  const [userSearch, setUserSearch] = useState("");
  const [userResults, setUserResults] = useState<Profile[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [startingConv, setStartingConv] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const convParam = searchParams.get("conv");
    if (convParam && convParam !== activeConv) {
      setActiveConv(convParam);
    }
  }, [searchParams, activeConv]);

  // Fetch conversations
  const { data: conversations, refetch: refetchConvs, isLoading: convsLoading, isError: convsError } = useQuery({
    queryKey: ["conversations", user?.id],
    staleTime: 30_000,
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("conversation_participants")
        .select(`
          conversation_id,
          last_read_at,
          conversations:conversations(id, updated_at, created_at)
        `)
        .eq("user_id", user.id);
      if (error) throw error;
      return (data || []).sort((a, b) => {
        const aTime = (a.conversations as { updated_at?: string } | null)?.updated_at || "";
        const bTime = (b.conversations as { updated_at?: string } | null)?.updated_at || "";
        return bTime.localeCompare(aTime);
      });
    },
    enabled: !!user,
  });

  // Fetch messages for active conversation
  const { data: messages, refetch: refetchMsgs, isLoading: msgsLoading, isError: msgsError } = useQuery({
    queryKey: ["messages", activeConv],
    staleTime: 10_000,
    queryFn: async () => {
      if (!activeConv) return [];
      const { data, error } = await supabase
        .from("messages")
        .select("id, conversation_id, sender_id, content, created_at, sender:profiles!sender_id(username, avatar_url, display_name)")
        .eq("conversation_id", activeConv)
        .order("created_at", { ascending: true })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as unknown as Message[];
    },
    enabled: !!activeConv,
  });

  const conversationIdsKey = (conversations ?? []).map((c) => c.conversation_id).join(",");

  const { data: latestMessages } = useQuery({
    queryKey: ["latest-messages", user?.id, conversationIdsKey],
    staleTime: 10_000,
    queryFn: async () => {
      const conversationIds = (conversations ?? []).map((conv) => conv.conversation_id);
      if (!conversationIds.length) return [];
      const { data, error } = await supabase
        .from("messages")
        .select("conversation_id, sender_id, content, created_at")
        .in("conversation_id", conversationIds)
        .order("created_at", { ascending: false })
        .limit(Math.max(50, conversationIds.length * 4));
      if (error) throw error;
      return data || [];
    },
    enabled: !!conversations?.length,
  });

  // Batched lookup of other participants (eliminates N+1 and avoids SELECT *)
  useEffect(() => {
    let active = true;
    const fetchOtherParticipants = async () => {
      if (!conversations?.length || !user?.id) return;
      const conversationIds = conversations.map((c) => c.conversation_id);
      const { data, error } = await supabase
        .from("conversation_participants")
        .select(`conversation_id, user_id, profile:profiles!user_id(${PUBLIC_PROFILE_COLUMNS})`)
        .in("conversation_id", conversationIds)
        .neq("user_id", user.id);

      if (!active) return;
      if (error) {
        console.error("Error fetching participants:", error);
        return;
      }

      const participants: Record<string, Profile> = {};
      for (const row of data ?? []) {
        if (row.profile) {
          participants[row.conversation_id] = row.profile as unknown as Profile;
        }
      }
      setOtherParticipants(participants);
    };

    void fetchOtherParticipants();
    return () => { active = false; };
  }, [conversations, user?.id]);

  // Realtime subscription for active conversation
  useEffect(() => {
    if (!activeConv) return;
    const channel = supabase
      .channel(`messages:${activeConv}:${++_msgChannelSeq}`)
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "messages",
        filter: `conversation_id=eq.${activeConv}`,
      }, () => {
        void refetchMsgs();
        void refetchConvs();
      })
      .subscribe();
    
    return () => { supabase.removeChannel(channel); };
  }, [activeConv, refetchMsgs, refetchConvs]);

  // Mark messages as read when conversation is opened
  useEffect(() => {
    const markAsRead = async () => {
      if (!activeConv || !user?.id) return;
      const { error } = await supabase
        .from("conversation_participants")
        .update({ last_read_at: new Date().toISOString() })
        .eq("conversation_id", activeConv)
        .eq("user_id", user.id);
      if (!error) {
        void refetchConvs();
      }
    };
    void markAsRead();
  }, [activeConv, user?.id, refetchConvs]);

  // Scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(async () => {
    if (!draft.trim() || !activeConv || !user?.id || sending) return;
    const content = draft.trim();
    setSending(true);
    try {
      const { error } = await supabase.from("messages").insert({
        conversation_id: activeConv, sender_id: user.id, content,
      });
      if (error) throw error;
      setDraft("");
      setShowEmojiPicker(false);
      await refetchMsgs();
      await refetchConvs();
    } catch (error) {
      console.error("Error sending message:", error);
      setDraft(content);
      toast.error(error instanceof Error ? error.message : "Failed to send message. Please try again.");
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }, [draft, activeConv, user?.id, sending, refetchMsgs, refetchConvs]);

  const handleKey = useCallback((e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { 
      e.preventDefault(); 
      void sendMessage(); 
    }
  }, [sendMessage]);

  useEffect(() => {
    if (!showNewModal || !user?.id) return;
    const term = userSearch.trim();
    if (term.length < 2) {
      setUserResults([]);
      return;
    }
    let cancelled = false;
    setSearchingUsers(true);
    supabase
      .from("profiles")
      .select(PUBLIC_PROFILE_COLUMNS)
      .neq("user_id", user.id)
      .or(`username.ilike.%${term}%,display_name.ilike.%${term}%`)
      .limit(10)
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          setUserResults([]);
        } else {
          setUserResults((data ?? []) as Profile[]);
        }
        setSearchingUsers(false);
      });
    return () => { cancelled = true; };
  }, [showNewModal, userSearch, user?.id]);

  const handleSelectRecipient = async (targetUserId: string) => {
    if (startingConv) return;
    setStartingConv(true);
    try {
      const { data: convId, error } = await supabase.rpc("create_direct_conversation", {
        p_other_user_id: targetUserId,
      });
      if (error) throw error;
      setShowNewModal(false);
      setUserSearch("");
      setUserResults([]);
      await refetchConvs();
      if (convId) {
        setActiveConv(convId);
        setSearchParams({ conv: convId });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Cannot start conversation with this user.");
    } finally {
      setStartingConv(false);
    }
  };

  // Hooks must be called before any early returns
  const activeOtherParticipant = activeConv ? otherParticipants[activeConv] : null;
  const isActiveOnline = useOnlineStatus(activeOtherParticipant?.user_id || '');

  const lastReadByConv: Record<string, string | null> = {};
  for (const conv of conversations ?? []) {
    lastReadByConv[conv.conversation_id] = (conv as { last_read_at?: string | null }).last_read_at ?? null;
  }

  const latestMessageByConversation: Record<string, string> = {};
  const unreadByConversation: Record<string, number> = {};
  for (const message of latestMessages ?? []) {
    if (latestMessageByConversation[message.conversation_id] === undefined) {
      latestMessageByConversation[message.conversation_id] = message.content || '';
    }
    const lastRead = lastReadByConv[message.conversation_id];
    const isUnread =
      message.sender_id !== user?.id &&
      message.conversation_id !== activeConv &&
      (!lastRead || new Date(message.created_at) > new Date(lastRead));
    if (isUnread) {
      unreadByConversation[message.conversation_id] = (unreadByConversation[message.conversation_id] || 0) + 1;
    }
  }

  const search = searchQuery.trim().toLowerCase();
  const filteredConversations = conversations?.filter((conv) => {
    if (!search) return true;
    const participant = otherParticipants[conv.conversation_id];
    const name = `${participant?.display_name || ''} ${participant?.username || ''}`.toLowerCase();
    return name.includes(search) || (latestMessageByConversation[conv.conversation_id] || '').toLowerCase().includes(search);
  });

  const newConvModal = showNewModal ? (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-conv-title"
      className="fixed inset-0 z-50 bg-cosmic-space/80 flex items-center justify-center p-4"
    >
      <GlassCard className="w-full max-w-md p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 id="new-conv-title" className="font-orbitron text-base font-bold text-cosmic-text">
            New Direct Message
          </h2>
          <button
            type="button"
            onClick={() => setShowNewModal(false)}
            aria-label="Close new conversation dialog"
            className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground"
          >
            <X size={16} />
          </button>
        </div>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            autoFocus
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Search username or display name..."
            aria-label="Search recipient"
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-card border border-border text-sm text-cosmic-text"
          />
        </div>
        <div className="max-h-64 overflow-y-auto space-y-2">
          {searchingUsers && <p className="text-xs text-muted-foreground text-center py-4">Searching…</p>}
          {!searchingUsers && userSearch.trim().length >= 2 && userResults.length === 0 && (
            <p className="text-xs text-muted-foreground text-center py-4">No users matched.</p>
          )}
          {!searchingUsers && userSearch.trim().length < 2 && (
            <p className="text-xs text-muted-foreground text-center py-4">Type at least 2 characters to search users.</p>
          )}
          {userResults.map((u) => (
            <button
              key={u.user_id}
              type="button"
              disabled={startingConv}
              onClick={() => void handleSelectRecipient(u.user_id)}
              className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-card/70 border border-border hover:border-cosmic-gold/40 text-left transition-colors"
            >
              <div className="w-9 h-9 rounded-full overflow-hidden bg-cosmic-terracotta/25 flex items-center justify-center shrink-0">
                {u.avatar_url ? (
                  <img src={u.avatar_url} alt={u.username} className="w-full h-full object-cover" />
                ) : (
                  <span className="font-orbitron text-sm font-bold text-cosmic-gold">
                    {u.username?.[0]?.toUpperCase() || "?"}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-cosmic-text truncate">{u.display_name || u.username}</p>
                <p className="text-xs text-muted-foreground truncate">@{u.username}</p>
              </div>
              <span className="text-xs text-cosmic-gold">Message</span>
            </button>
          ))}
        </div>
      </GlassCard>
    </div>
  ) : null;

  if (convsLoading) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl glass-morphism flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin" />
          </div>
        </div>
      </div>
    );
  }

  if (convsError || msgsError) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center px-4">
        <GlassCard className="p-8 text-center max-w-md space-y-3">
          <MessageCircle size={28} className="mx-auto text-cosmic-terracotta" />
          <h2 className="font-orbitron text-lg font-bold text-cosmic-text">Unable to Load Messages</h2>
          <p className="text-xs text-muted-foreground">Check your connection and try again.</p>
          <GlassButton variant="secondary" onClick={() => void refetchConvs()}>
            Retry
          </GlassButton>
        </GlassCard>
      </div>
    );
  }

  if (!conversations?.length) {
    return (
      <div className="min-h-screen cosmic-bg">
        <BackgroundStars />
        <FloatingOrbs />
        {newConvModal}
        <div className="relative z-10 flex flex-col items-center justify-center h-screen py-20">
          <GlassCard className="p-8 text-center max-w-md mx-4">
            <div className="relative w-20 h-20 mx-auto mb-4">
              <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 " />
              <div className="relative w-20 h-20 rounded-full bg-cosmic-terracotta/20 flex items-center justify-center">
                <MessageCircle size={32} className="text-cosmic-gold" />
              </div>
            </div>
            <h2 className="font-orbitron text-xl font-bold text-cosmic-text mb-2">No conversations yet</h2>
            <p className="text-muted-foreground text-sm mb-6">Search for someone to start a direct message, or explore profiles.</p>
            <div className="flex flex-wrap justify-center gap-2">
              <GlassButton variant="gradient" onClick={() => setShowNewModal(true)}>
                <Plus size={14} />
                New Message
              </GlassButton>
              <GlassButton variant="secondary" onClick={() => navigate('/friends')}>
                <Users size={14} />
                Friends
              </GlassButton>
            </div>
          </GlassCard>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] cosmic-bg overflow-hidden">
      <BackgroundStars />
      <FloatingOrbs />
      {newConvModal}

      <div className="relative z-10 h-[calc(100dvh-136px)] md:h-[calc(100dvh-24px)] max-w-7xl mx-auto px-0 sm:px-4 py-0 sm:py-4">
        <div className="flex h-full rounded-none sm:rounded-2xl overflow-hidden glass-card">
          
          {/* Sidebar - Conversations List */}
          <div className={`w-full md:w-80 flex flex-col border-r border-border ${activeConv ? "hidden md:flex" : "flex"}`}>
            {/* Sidebar Header */}
            <div className="p-4 border-b border-border">
              <div className="flex items-center justify-between">
                <h1 className="font-orbitron text-lg font-bold gradient-text">Messages</h1>
                <GlassButton
                  variant="secondary"
                  className="p-2"
                  onClick={() => setShowNewModal(true)}
                  aria-label="Start new conversation"
                >
                  <Plus size={16} />
                </GlassButton>
              </div>
              {/* Search Bar */}
              <div className="relative mt-3">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  aria-label="Search conversations"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl glass-input text-sm"
                />
              </div>
            </div>
            
            {/* Conversations List */}
            <div className="flex-1 overflow-y-auto">
              {filteredConversations?.map((conv) => (
                <ConversationItem
                  key={conv.conversation_id}
                  conversation={conv.conversations as { id?: string; updated_at?: string; created_at?: string } | null}
                  isActive={activeConv === conv.conversation_id}
                  onClick={() => {
                    setActiveConv(conv.conversation_id);
                    setSearchParams({ conv: conv.conversation_id });
                  }}
                  otherParticipant={otherParticipants[conv.conversation_id] || null}
                  lastPreview={latestMessageByConversation[conv.conversation_id]}
                  unreadCount={unreadByConversation[conv.conversation_id] || 0}
                />
              ))}
            </div>
          </div>

          {/* Chat Area */}
          {activeConv ? (
            <div className="flex-1 flex flex-col">
              {/* Chat Header */}
              <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button
                    className="md:hidden flex items-center justify-center w-11 h-11 -ml-2 rounded-xl text-muted-foreground hover:text-cosmic-gold transition-colors"
                    onClick={() => {
                      setActiveConv(null);
                      setSearchParams({});
                    }}
                    aria-label="Back to conversations"
                  >
                    <ArrowLeft size={20} />
                  </button>
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full overflow-hidden border border-border">
                      {activeOtherParticipant?.avatar_url ? (
                        <img src={activeOtherParticipant.avatar_url} className="w-full h-full object-cover" alt={`${activeOtherParticipant.username}'s avatar`} />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-cosmic-terracotta/20">
                          <span className="font-orbitron text-sm font-bold text-cosmic-gold">
                            {activeOtherParticipant?.username?.[0]?.toUpperCase() || '?'}
                          </span>
                        </div>
                      )}
                    </div>
                    {isActiveOnline && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-500 border border-cosmic-space " />
                    )}
                  </div>
                  <div>
                    <h2 className="font-orbitron text-sm font-semibold text-cosmic-text">
                      {activeOtherParticipant?.display_name || activeOtherParticipant?.username || 'User'}
                    </h2>
                    <p className="text-[11px] font-sans tabular-nums text-muted-foreground">
                      {isActiveOnline ? 'Online' : 'Offline'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {activeOtherParticipant?.user_id && (
                    <button
                      type="button"
                      onClick={() => navigate(`/profile/${activeOtherParticipant.user_id}`)}
                      aria-label="View recipient profile"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-morphism text-xs text-muted-foreground hover:text-cosmic-gold transition-all"
                    >
                      <ExternalLink size={13} />
                      Profile
                    </button>
                  )}
                </div>
              </div>
              
              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
                {msgsLoading ? (
                  <div className="flex justify-center py-12">
                    <div className="w-6 h-6 border-2 border-border border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : messages?.length === 0 ? (
                  <div className="text-center py-12">
                    <MessageCircle size={32} className="text-cosmic-gold/30 mx-auto mb-3" />
                    <p className="text-muted-foreground text-sm">No messages yet</p>
                    <p className="text-muted-foreground text-xs mt-1">Send a message to start the conversation</p>
                  </div>
                ) : (
                  messages?.map((msg) => (
                    <MessageBubble 
                      key={msg.id} 
                      message={msg} 
                      isOwn={msg.sender_id === user?.id}
                    />
                  ))
                )}
                <div ref={bottomRef} />
              </div>
              
              {/* Input Area */}
              <div className="px-4 py-3 border-t border-border relative">
                {showEmojiPicker && (
                  <div className="absolute bottom-16 left-4 p-2 rounded-xl bg-card border border-border flex gap-1.5 shadow-lg">
                    {QUICK_EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => {
                          setDraft((prev) => `${prev}${emoji}`);
                          setShowEmojiPicker(false);
                          inputRef.current?.focus();
                        }}
                        className="px-2 py-1 rounded-lg hover:bg-muted text-base"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
                <div className="flex gap-2 items-center">
                  <button
                    type="button"
                    onClick={() => setShowEmojiPicker((v) => !v)}
                    aria-label="Insert emoji"
                    className="flex items-center justify-center w-11 h-11 rounded-xl glass-morphism hover:border-border transition-all shrink-0"
                  >
                    <Smile size={16} className="text-muted-foreground" />
                  </button>
                  <input 
                    ref={inputRef} 
                    value={draft} 
                    onChange={e => setDraft(e.target.value)}
                    onKeyDown={handleKey} 
                    placeholder="Type a message..." 
                    aria-label="Message"
                    className="flex-1 min-w-0 bg-card border border-border rounded-xl px-3.5 py-2.5 text-sm text-cosmic-text placeholder:text-muted-foreground focus:outline-none focus:border-border transition-all"
                  />
                  <button 
                    type="button"
                    onClick={() => void sendMessage()} 
                    disabled={!draft.trim() || sending}
                    aria-label="Send message"
                    className="flex items-center justify-center w-11 h-11 rounded-xl bg-cosmic-terracotta text-cosmic-space disabled:opacity-50 transition-all shrink-0"
                  >
                    <Send size={16} />
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 hidden md:flex flex-col items-center justify-center">
              <GlassCard className="p-8 text-center max-w-sm mx-4" glow>
                <div className="relative w-24 h-24 mx-auto mb-4">
                  <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 " />
                  <div className="relative w-24 h-24 rounded-full bg-cosmic-terracotta/20 flex items-center justify-center">
                    <MessageCircle size={40} className="text-cosmic-gold" />
                  </div>
                </div>
                <h3 className="font-orbitron text-xl font-bold text-cosmic-text mb-2">Your Messages</h3>
                <p className="text-muted-foreground text-sm">
                  Select a conversation to start chatting, or find new friends to message.
                </p>
              </GlassCard>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}