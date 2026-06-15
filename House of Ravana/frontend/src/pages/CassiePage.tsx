import { useState, useRef, useEffect, useCallback, type KeyboardEvent } from "react";
import { AnimatedGIF } from "@/components/AnimatedGIF";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { Send, RefreshCw, Sparkles } from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────
interface Msg { role: "user" | "assistant"; content: string; }

// ─── Constants ───────────────────────────────────────────────────────────────
const CASSIE_API = import.meta.env.VITE_CASSIE_API_URL as string || "/api/cassie/chat";

const STARTERS: readonly string[] = [
  "How does House of Ravana protect my privacy? 🔒",
  "What can I do here? 🌟",
  "How do I earn achievements? 🏆",
  "Tell me something interesting! 😄",
];

const SESSION_STORAGE_KEY = "cassie_session_id";

// ─── Component ───────────────────────────────────────────────────────────────
export default function CassiePage() {
  const { profile } = useAuth();
  const greeting = `Hey ${profile?.display_name || profile?.username || "there"}! 👋 I'm **Cassie**, your House of Ravana companion. What's on your mind? ✨`;

  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: greeting },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  // Persist session_id across refreshes so history stays linked
  const sessionId = useRef<string>(
    (() => {
      try {
        return sessionStorage.getItem(SESSION_STORAGE_KEY) || crypto.randomUUID();
      } catch {
        return crypto.randomUUID();
      }
    })()
  );
  // Store session_id on first use
  useEffect(() => {
    try { sessionStorage.setItem(SESSION_STORAGE_KEY, sessionId.current); } catch { /* ignore */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef  = useRef<HTMLTextAreaElement>(null);

  // Load persisted history from backend on mount — gracefully no-ops if endpoint unavailable
  useEffect(() => {
    if (!profile?.user_id) return;
    const params = new URLSearchParams({ user_id: profile.user_id, session_id: sessionId.current });
    fetch(`${CASSIE_API}?${params}`)
      .then(r => (r.ok ? r.json() : null))
      .then((data: { history?: Msg[] } | null) => {
        if (data?.history?.length) {
          setMessages([{ role: "assistant", content: greeting }, ...data.history]);
        }
      })
      .catch(() => null); // backend may not support GET — silent fail
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile?.user_id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const reset = useCallback(() => {
    const newSession = crypto.randomUUID();
    sessionId.current = newSession;
    try { sessionStorage.setItem(SESSION_STORAGE_KEY, newSession); } catch { /* ignore */ }
    setMessages([{ role: "assistant", content: `Fresh start! ✨ What can I help you with?` }]);
    setInput("");
    inputRef.current?.focus();
  }, []);

  const send = useCallback(async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || busy) return;
    setInput("");

    const userMsg: Msg = { role: "user", content };
    setMessages(prev => [...prev, userMsg, { role: "assistant", content: "" }]);
    setBusy(true);

    try {
      // Get current Supabase session for auth token
      const { data: { session } } = await supabase.auth.getSession();
      const headers: Record<string, string> = { "Content-Type": "application/json" };
      if (session?.access_token) {
        headers["Authorization"] = `Bearer ${session.access_token}`;
      }

      const res = await fetch(CASSIE_API, {
        method: "POST",
        headers,
        body: JSON.stringify({
          user_id:    profile?.user_id ?? "anonymous",
          session_id: sessionId.current,
          message:    content,
        }),
      });

      const data = await res.json() as { reply?: string; error?: string; session_id?: string };

      if (res.status === 429) {
        setMessages(prev => {
          const next = [...prev];
          next[next.length - 1] = { role: "assistant", content: "⏳ Slow down! You're sending too many messages. Wait a moment and try again." };
          return next;
        });
        return;
      }

      const reply = data.reply || "Cassie is thinking. Ask again?";
      setMessages(prev => {
        const next = [...prev];
        next[next.length - 1] = { role: "assistant", content: reply };
        return next;
      });
    } catch {
      setMessages(prev => {
        const next = [...prev];
        next[next.length - 1] = { role: "assistant", content: "Cassie is thinking. Ask again? 🙏" };
        return next;
      });
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }, [input, busy, profile?.user_id]);

  const handleKey = useCallback((e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void send(); }
  }, [send]);

  // ─── Inline bold renderer ───────────────────────────────────────────────
  const renderContent = (text: string) =>
    text.split(/(\*\*[^*]+\*\*)/).map((part, i) =>
      part.startsWith("**") && part.endsWith("**")
        ? <strong key={i}>{part.slice(2, -2)}</strong>
        : part
    );

  return (
    <div className="flex flex-col h-[calc(100dvh-64px)] md:h-screen max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border/50 bg-background/80 backdrop-blur sticky top-0 z-10">
        <div className="relative">
          <AnimatedGIF src="https://media.giphy.com/media/l0HlRnQ2ESbR84azy/giphy.gif" alt="Cassie" className="w-10 h-10 rounded-full border border-primary/40 cinematic-lighting" cinematic />
          <span className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-background ${busy ? "bg-yellow-400" : "bg-emerald-400"}`} />
        </div>
        <div>
          <h1 className="font-bold text-sm flex items-center gap-1.5">
            Cassie <Sparkles size={13} className="text-primary" />
          </h1>
          <p className="text-xs text-muted-foreground">
            {busy ? "Typing…" : "AI Companion · Online"}
          </p>
        </div>
        <button
          onClick={reset}
          className="ml-auto p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          title="New conversation"
          aria-label="Start new conversation"
        >
          <RefreshCw size={15} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4" role="log" aria-live="polite" aria-label="Conversation">
        {/* Starter chips — only on first message */}
        {messages.length === 1 && (
          <div className="flex flex-wrap gap-2 justify-center mt-2" role="list" aria-label="Suggested prompts">
            {STARTERS.map(s => (
              <button
                key={s}
                role="listitem"
                onClick={() => send(s)}
                className="px-3 py-1.5 rounded-full border border-border/60 bg-muted text-sm hover:border-primary/50 hover:bg-primary/10 transition-colors text-left"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {messages.map((msg, i) => (
          <div
            key={i}
            className={`flex gap-3 animate-fade-in ${msg.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {msg.role === "assistant" && (
              <AnimatedGIF
                src="https://media.giphy.com/media/l0HlRnQ2ESbR84azy/giphy.gif"
                alt="Cassie"
                className="w-7 h-7 rounded-full border border-primary/30 shrink-0 mt-1 cinematic-lighting"
                cinematic
              />
            )}
            <div
              className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === "user" ? "msg-bubble-mine" : "msg-bubble-theirs"
              }`}
            >
              {msg.content
                ? renderContent(msg.content)
                : <span className="flex gap-1 items-center h-4">
                    <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:0ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:150ms]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground animate-bounce [animation-delay:300ms]" />
                  </span>
              }
            </div>
          </div>
        ))}
        <div ref={bottomRef} aria-hidden="true" />
      </div>

      {/* Input */}
      <div className="px-4 py-3 border-t border-border/50 bg-background/80 backdrop-blur">
        <div className="flex gap-2 items-end">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask Cassie anything…"
            rows={1}
            aria-label="Message input"
            disabled={busy}
            className="flex-1 bg-muted border border-border/50 rounded-xl px-4 py-2.5 text-sm resize-none focus:outline-none focus:border-primary/50 transition-colors max-h-32 disabled:opacity-60"
            style={{ overflowY: "auto" }}
          />
          <button
            onClick={() => send()}
            disabled={!input.trim() || busy}
            aria-label="Send message"
            className="p-2.5 rounded-xl bg-primary text-black hover:bg-primary/90 disabled:opacity-40 transition-all hover:scale-105 disabled:scale-100 shrink-0"
          >
            <Send size={18} />
          </button>
        </div>
        <p className="text-center text-muted-foreground text-[10px] mt-2">
          Cassie can make mistakes — verify important information.
        </p>
      </div>
    </div>
  );
}