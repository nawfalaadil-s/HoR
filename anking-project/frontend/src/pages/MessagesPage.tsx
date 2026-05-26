import { useState, useEffect, useRef, useCallback, type KeyboardEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Send, MessageCircle } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";
import type { Message, Conversation } from "@/types";

interface ConvParticipant {
  conversation_id: string;
  conversations: Conversation | null;
}

export default function MessagesPage() {
  const { user } = useAuth();
  const [activeConv, setActiveConv] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef  = useRef<HTMLInputElement>(null);

  const { data: conversations, refetch: refetchConvs } = useQuery({
    queryKey: ["conversations", user?.id],
    staleTime: 30_000,
    queryFn: async (): Promise<ConvParticipant[]> => {
      if (!user?.id) return [];
      const { data, error } = await supabase
        .from("conversation_participants")
        .select("conversation_id, conversations(id, updated_at, created_at)")
        .eq("user_id", user.id)
        .order("conversations(updated_at)", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ConvParticipant[];
    },
    enabled: !!user,
  });

  const { data: messages, refetch: refetchMsgs } = useQuery({
    queryKey: ["messages", activeConv],
    staleTime: 10_000,
    queryFn: async (): Promise<Message[]> => {
      if (!activeConv) return [];
      const { data, error } = await supabase
        .from("messages")
        .select("*, profiles(username, avatar_url)")
        .eq("conversation_id", activeConv)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Message[];
    },
    enabled: !!activeConv,
  });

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

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(async () => {
    if (!draft.trim() || !activeConv || !user?.id || sending) return;
    const content = draft.trim();
    setDraft("");
    setSending(true);
    try {
      await supabase.from("messages").insert({
        conversation_id: activeConv, sender_id: user.id, content,
      });
      await refetchMsgs();
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }, [draft, activeConv, user?.id, sending, refetchMsgs]);

  const handleKey = useCallback((e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  }, [sendMessage]);

  if (!conversations?.length) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20 text-muted-foreground">
        <MessageCircle size={48} className="mb-4 opacity-20" />
        <h2 className="font-semibold mb-1">No conversations yet</h2>
        <p className="text-sm">Find people to message from their profile.</p>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100dvh-64px)] md:h-screen">
      {/* Sidebar */}
      <div className={`w-full md:w-72 border-r border-border/50 flex flex-col ${activeConv ? "hidden md:flex" : "flex"}`}>
        <div className="p-4 border-b border-border/50">
          <h1 className="font-bold text-lg">Messages</h1>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.map(c => (
            <button key={c.conversation_id} onClick={() => setActiveConv(c.conversation_id)}
              className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-muted transition-colors text-left ${activeConv === c.conversation_id ? "bg-primary/10 border-r-2 border-primary" : ""}`}>
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-muted-foreground">
                <MessageCircle size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">Conversation</p>
                <p className="text-xs text-muted-foreground">
                  {c.conversations ? formatRelativeTime(c.conversations.updated_at) : ""}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Chat pane */}
      {activeConv ? (
        <div className="flex-1 flex flex-col">
          <div className="px-4 py-3 border-b border-border/50 flex items-center gap-2">
            <button className="md:hidden mr-1 text-muted-foreground" onClick={() => setActiveConv(null)} aria-label="Back">←</button>
            <h2 className="font-semibold text-sm">Conversation</h2>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3" role="log" aria-live="polite">
            {messages?.map(m => (
              <div key={m.id} className={`flex gap-2 ${m.sender_id === user?.id ? "justify-end" : "justify-start"}`}>
                {m.sender_id !== user?.id && (
                  <div className="w-6 h-6 rounded-full bg-muted shrink-0 overflow-hidden mt-1">
                    {m.profiles?.avatar_url && <img src={m.profiles.avatar_url} className="w-full h-full object-cover" alt="" />}
                  </div>
                )}
                <div className={`max-w-[70%] px-3 py-2 rounded-2xl text-sm ${m.sender_id === user?.id ? "msg-bubble-mine" : "msg-bubble-theirs"}`}>
                  {m.content}
                </div>
              </div>
            ))}
            <div ref={bottomRef} aria-hidden="true" />
          </div>
          <div className="px-4 py-3 border-t border-border/50 flex gap-2">
            <input ref={inputRef} value={draft} onChange={e => setDraft(e.target.value)}
              onKeyDown={handleKey} placeholder="Type a message…" aria-label="Message"
              className="flex-1 bg-muted border border-border/50 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-primary/50 transition-colors" />
            <button onClick={sendMessage} disabled={!draft.trim() || sending} aria-label="Send"
              className="p-2.5 rounded-xl bg-primary text-black disabled:opacity-40 transition-colors hover:bg-primary/90">
              <Send size={18} />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 hidden md:flex items-center justify-center text-muted-foreground text-sm">
          Select a conversation to start chatting
        </div>
      )}
    </div>
  );
}
