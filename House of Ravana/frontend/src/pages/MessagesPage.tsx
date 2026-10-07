import { useState, useEffect, useRef, useCallback, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Send, MessageCircle, Users, Search, MoreVertical, Phone, Video, Smile, Paperclip, ArrowLeft } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";
import type { Message, Profile } from "@/types";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";

// ─── Online Status Hook ───────────────────────────────────────────────────────
function useOnlineStatus(userId: string) {
  const [isOnline, setIsOnline] = useState(false);

  useEffect(() => {
    if (!userId) return;
    const channel = supabase.channel('online-users');
    const handlePresenceSync = () => {
      const state = channel.presenceState();
      setIsOnline(!!state[userId]);
    };
    channel.on('presence', { event: 'sync' }, handlePresenceSync);
    channel.subscribe();
    return () => {
      channel.untrack();
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return isOnline;
}

// ─── Conversation Item Component ─────────────────────────────────────────────
function ConversationItem({ 
  conversation, 
  isActive, 
  onClick, 
  otherParticipant 
}: { 
  conversation: { conversation_id: string; conversations?: { id?: string; updated_at?: string; created_at?: string } | null }; 
  isActive: boolean; 
  onClick: () => void; 
  otherParticipant: Profile | null;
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
          ? 'glass-card border-cosmic-gold/30 bg-cosmic-gold/5' 
          : 'hover:bg-cosmic-gold/5'
        }
        ${isHovered ? 'translate-x-1' : ''}
      `}
    >
      <div className="relative">
        <div className="w-12 h-12 rounded-full overflow-hidden border-2 border-cosmic-gold/30">
          {otherParticipant?.avatar_url ? (
            <img src={otherParticipant.avatar_url} className="w-full h-full object-cover" alt="" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30">
              <span className="font-orbitron text-lg font-bold text-cosmic-gold">
                {otherParticipant?.username?.[0]?.toUpperCase() || '?'}
              </span>
            </div>
          )}
        </div>
        {isOnline && (
          <div className="absolute -bottom-0.5 -right-0.5">
            <div className="w-3 h-3 rounded-full bg-green-500 border-2 border-cosmic-space animate-pulse" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-orbitron text-sm font-semibold text-cosmic-text">
          {otherParticipant?.display_name || otherParticipant?.username || 'User'}
        </p>
        <p className="text-cosmic-text/40 text-[10px] font-mono">
          {conversation?.conversations?.updated_at ? formatRelativeTime(conversation.conversations.updated_at) : 'New conversation'}
        </p>
      </div>
      {isOnline && (
        <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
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
        <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 mt-1 border border-cosmic-gold/20">
          {message.sender?.avatar_url ? (
            <img src={message.sender.avatar_url} className="w-full h-full object-cover" alt="" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20">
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
            ? 'bg-gradient-to-r from-cosmic-terracotta/30 to-cosmic-gold/30 text-cosmic-text border border-cosmic-gold/20' 
            : 'glass-morphism text-cosmic-text/80 border border-cosmic-gold/10'
          }
          ${isHovered ? 'scale-[1.02]' : 'scale-100'}
        `}
      >
        <p className="leading-relaxed">{message.content}</p>
        <p className={`text-[9px] font-mono mt-1 ${isOwn ? 'text-cosmic-text/40' : 'text-cosmic-text/30'}`}>
          {formatRelativeTime(message.created_at)}
        </p>
      </div>
      {isOwn && (
        <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 mt-1 border border-cosmic-gold/20 opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20">
            <span className="text-xs font-bold text-cosmic-gold">You</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function MessagesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activeConv, setActiveConv] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [otherParticipants, setOtherParticipants] = useState<Record<string, Profile>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch conversations
  const { data: conversations, refetch: refetchConvs, isLoading: convsLoading } = useQuery({
    queryKey: ["conversations", user?.id],
    staleTime: 30_000,
    queryFn: async () => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("conversation_participants")
        .select(`
          conversation_id,
          conversations:conversations(id, updated_at, created_at)
        `)
        .eq("user_id", user.id)
        .order("conversations(updated_at)", { ascending: false });
      if (error) throw error;
      return data || [];
    },
    enabled: !!user,
  });

  // Fetch messages for active conversation
  const { data: messages, refetch: refetchMsgs, isLoading: msgsLoading } = useQuery({
    queryKey: ["messages", activeConv],
    staleTime: 10_000,
    queryFn: async () => {
      if (!activeConv) return [];
      const { data, error } = await supabase
        .from("messages")
        .select("*, sender:profiles!sender_id(username, avatar_url, display_name)")
        .eq("conversation_id", activeConv)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Message[];
    },
    enabled: !!activeConv,
  });

  // Fetch other participants for each conversation
  useEffect(() => {
    const fetchOtherParticipants = async () => {
      if (!conversations?.length || !user?.id) return;
      
      const participants: Record<string, Profile> = {};
      for (const conv of conversations) {
        try {
          const { data, error } = await supabase
            .from("conversation_participants")
            .select("user_id, profile:profiles!user_id(*)")
            .eq("conversation_id", conv.conversation_id)
            .neq("user_id", user.id)
            .maybeSingle();
          
          if (!error && data?.profile) {
            participants[conv.conversation_id] = data.profile as unknown as Profile;
          }
        } catch (err) {
          console.error("Error fetching participant:", err);
        }
      }
      setOtherParticipants(participants);
    };
    
    fetchOtherParticipants();
  }, [conversations, user?.id]);

  // Realtime subscription for active conversation
  useEffect(() => {
    if (!activeConv) return;
    const channel = supabase
      .channel(`messages:${activeConv}`)
      .on("postgres_changes", {
        event: "INSERT", schema: "public", table: "messages",
        filter: `conversation_id=eq.${activeConv}`,
      }, () => refetchMsgs())
      .subscribe();
    
    return () => { supabase.removeChannel(channel); };
  }, [activeConv, refetchMsgs]);

  // Mark messages as read when conversation is opened
  useEffect(() => {
    const markAsRead = async () => {
      if (!activeConv || !user?.id) return;
      const { error } = await supabase
        .from("conversation_participants")
        .update({ last_read_at: new Date().toISOString() })
        .eq("conversation_id", activeConv)
        .eq("user_id", user.id);
      if (error) console.error("Error marking conversation as read:", error);
    };
    markAsRead();
  }, [activeConv, user?.id]);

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
      sendMessage(); 
    }
  }, [sendMessage]);

  const startNewConversation = async () => {
    navigate("/explore");
  };

  // Hooks must be called before any early returns
  const activeOtherParticipant = activeConv ? otherParticipants[activeConv] : null;
  const isActiveOnline = useOnlineStatus(activeOtherParticipant?.user_id || '');

  if (convsLoading) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl glass-morphism flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-cosmic-gold border-t-transparent rounded-full animate-spin" />
          </div>
        </div>
      </div>
    );
  }

  if (!conversations?.length) {
    return (
      <div className="min-h-screen cosmic-bg">
        <BackgroundStars />
        <FloatingOrbs />
        <div className="relative z-10 flex flex-col items-center justify-center h-screen py-20">
          <GlassCard className="p-8 text-center max-w-md mx-4">
            <div className="relative w-20 h-20 mx-auto mb-4">
              <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 animate-ping" />
              <div className="relative w-20 h-20 rounded-full bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20 flex items-center justify-center">
                <MessageCircle size={32} className="text-cosmic-gold" />
              </div>
            </div>
            <h2 className="font-orbitron text-xl font-bold text-cosmic-text mb-2">No conversations yet</h2>
            <p className="text-cosmic-text/50 text-sm mb-6">Find people to message from their profile or explore page.</p>
            <GlassButton variant="gradient" onClick={() => navigate('/explore')}>
              <Users size={14} />
              Find Friends
            </GlassButton>
          </GlassCard>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen cosmic-bg overflow-hidden">
      <BackgroundStars />
      <FloatingOrbs />

      <div className="relative z-10 h-[calc(100vh-80px)] max-w-7xl mx-auto px-4 py-4">
        <div className="flex h-full rounded-2xl overflow-hidden glass-card">
          
          {/* Sidebar - Conversations List */}
          <div className={`w-full md:w-80 flex flex-col border-r border-cosmic-gold/10 ${activeConv ? "hidden md:flex" : "flex"}`}>
            {/* Sidebar Header */}
            <div className="p-4 border-b border-cosmic-gold/10">
              <div className="flex items-center justify-between">
                <h1 className="font-orbitron text-lg font-bold gradient-text">Messages</h1>
                <GlassButton variant="secondary" className="p-2" onClick={startNewConversation}>
                  <MessageCircle size={16} />
                </GlassButton>
              </div>
              {/* Search Bar */}
              <div className="relative mt-3">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-cosmic-text/30" />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 rounded-xl glass-input text-sm"
                />
              </div>
            </div>
            
            {/* Conversations List */}
            <div className="flex-1 overflow-y-auto">
              {conversations?.map((conv) => (
                <ConversationItem
                  key={conv.conversation_id}
                  conversation={conv.conversations}
                  isActive={activeConv === conv.conversation_id}
                  onClick={() => setActiveConv(conv.conversation_id)}
                  otherParticipant={otherParticipants[conv.conversation_id] || null}
                />
              ))}
            </div>
          </div>

          {/* Chat Area */}
          {activeConv ? (
            <div className="flex-1 flex flex-col">
              {/* Chat Header */}
              <div className="px-4 py-3 border-b border-cosmic-gold/10 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button 
                    className="md:hidden text-cosmic-text/60 hover:text-cosmic-gold transition-colors" 
                    onClick={() => setActiveConv(null)} 
                    aria-label="Back"
                  >
                    <ArrowLeft size={20} />
                  </button>
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full overflow-hidden border border-cosmic-gold/30">
                      {activeOtherParticipant?.avatar_url ? (
                        <img src={activeOtherParticipant.avatar_url} className="w-full h-full object-cover" alt="" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20">
                          <span className="font-orbitron text-sm font-bold text-cosmic-gold">
                            {activeOtherParticipant?.username?.[0]?.toUpperCase() || '?'}
                          </span>
                        </div>
                      )}
                    </div>
                    {isActiveOnline && (
                      <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-500 border border-cosmic-space animate-pulse" />
                    )}
                  </div>
                  <div>
                    <h2 className="font-orbitron text-sm font-semibold text-cosmic-text">
                      {activeOtherParticipant?.display_name || activeOtherParticipant?.username || 'User'}
                    </h2>
                    <p className="text-[9px] font-mono text-cosmic-text/40">
                      {isActiveOnline ? 'Online' : 'Offline'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="p-2 rounded-xl glass-morphism hover:border-cosmic-gold/30 transition-all">
                    <Phone size={14} className="text-cosmic-text/60" />
                  </button>
                  <button className="p-2 rounded-xl glass-morphism hover:border-cosmic-gold/30 transition-all">
                    <Video size={14} className="text-cosmic-text/60" />
                  </button>
                  <button className="p-2 rounded-xl glass-morphism hover:border-cosmic-gold/30 transition-all">
                    <MoreVertical size={14} className="text-cosmic-text/60" />
                  </button>
                </div>
              </div>
              
              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
                {msgsLoading ? (
                  <div className="flex justify-center py-12">
                    <div className="w-6 h-6 border-2 border-cosmic-gold border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : messages?.length === 0 ? (
                  <div className="text-center py-12">
                    <MessageCircle size={32} className="text-cosmic-gold/30 mx-auto mb-3" />
                    <p className="text-cosmic-text/40 text-sm">No messages yet</p>
                    <p className="text-cosmic-text/30 text-xs mt-1">Send a message to start the conversation</p>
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
              <div className="px-4 py-3 border-t border-cosmic-gold/10">
                <div className="flex gap-2 items-center">
                  <button className="p-2 rounded-xl glass-morphism hover:border-cosmic-gold/30 transition-all">
                    <Paperclip size={14} className="text-cosmic-text/60" />
                  </button>
                  <input 
                    ref={inputRef} 
                    value={draft} 
                    onChange={e => setDraft(e.target.value)}
                    onKeyDown={handleKey} 
                    placeholder="Type a message..." 
                    aria-label="Message"
                    className="flex-1 bg-cosmic-space/30 border border-cosmic-gold/10 rounded-xl px-4 py-2.5 text-sm text-cosmic-text placeholder:text-cosmic-text/20 focus:outline-none focus:border-cosmic-gold/30 transition-all"
                  />
                  <button 
                    className="p-2 rounded-xl glass-morphism hover:border-cosmic-gold/30 transition-all"
                    title="Emoji picker coming soon"
                  >
                    <Smile size={14} className="text-cosmic-text/60" />
                  </button>
                  <button 
                    onClick={sendMessage} 
                    disabled={!draft.trim() || sending}
                    className="p-2.5 rounded-xl bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space disabled:opacity-50 transition-all hover:scale-105"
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
                  <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 animate-ping" />
                  <div className="relative w-24 h-24 rounded-full bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20 flex items-center justify-center">
                    <MessageCircle size={40} className="text-cosmic-gold" />
                  </div>
                </div>
                <h3 className="font-orbitron text-xl font-bold text-cosmic-text mb-2">Your Messages</h3>
                <p className="text-cosmic-text/50 text-sm">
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