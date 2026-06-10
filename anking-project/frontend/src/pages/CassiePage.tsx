import { useState, useRef, useEffect, useCallback, type KeyboardEvent } from "react";
import { AnimatedGIF } from "@/components/AnimatedGIF";
import { useAuth } from "@/contexts/AuthContext";
import { Send, RefreshCw, Sparkles } from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────
interface Msg { role: "user" | "assistant"; content: string; }

// ─── Constants (module-level — never recreated) ───────────────────────────────
const MODEL = "claude-sonnet-4-20250514";
const MAX_TOKENS = 1024;
const MAX_HISTORY = 20; // trim oldest pairs to stay within context window

const SYSTEM = `You are Cassie, a warm, smart, and upbeat AI companion built into AnKing — a privacy-first social platform for India.

Your personality:
• Friendly and encouraging, never condescending
• Concise: prefer short paragraphs over long walls of text
• Use occasional emojis but don't overdo it
• Code-switch lightly between English and Hindi if the user does

You help users with:
• Navigating AnKing features (posts, followers, messages, games, achievements)
• Privacy and safety questions about the platform
• General knowledge and conversational support
• Creative prompts, brainstorming, and writing help

Keep responses under 200 words unless the user asks for detail. Never make up platform statistics.`;

const STARTERS: readonly string[] = [
  "How does AnKing protect my privacy? 🔒",
  "What can I do here? 🌟",
  "How do I earn achievements? 🏆",
  "Tell me something interesting! 😄",
];

// ─── Component ───────────────────────────────────────────────────────────────
export default function CassiePage() {
  const { profile } = useAuth();
  const greeting = `Hey ${profile?.display_name || profile?.username || "there"}! 👋 I'm **Cassie**, your AnKing companion. What's on your mind? ✨`;

  const [messages, setMessages] = useState<Msg[]>([
    { role: "assistant", content: greeting },
  ]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef  = useRef<HTMLTextAreaElement>(null);

  // Read API key from env
  const apiKey = import.meta.env.VITE_ANTHROPIC_API_KEY as string || "";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const reset = useCallback(() => {
    setMessages([{ role: "assistant", content: `Fresh start! ✨ What can I help you with?` }]);
    setInput("");
    inputRef.current?.focus();
  }, []);

  const send = useCallback(async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || busy) return;
    setInput("");

    // Check API key
    if (!apiKey) {
      setMessages(prev => [
        ...prev,
        { role: "assistant" as const, content: "⚠️ Cassie AI is not configured yet. The admin needs to add an **Anthropic API key** to the frontend `.env` file (`VITE_ANTHROPIC_API_KEY`)." },
      ]);
      return;
    }

    const history = [...messages, { role: "user" as const, content }];
    setMessages(history);
    // Append empty placeholder for streaming
    setMessages(prev => [...prev, { role: "assistant", content: "" }]);
    setBusy(true);

    try {
      const trimmed = history.slice(-MAX_HISTORY);
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: MAX_TOKENS,
          stream: true,
          system: SYSTEM,
          messages: trimmed.map(m => ({ role: m.role, content: m.content })),
        }),
      });

      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        throw new Error(`API error ${res.status}: ${errBody.slice(0, 200)}`);
      }
      if (!res.body) throw new Error("No response body");

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const raw = line.slice(6).trim();
          if (raw === "[DONE]") break;
          try {
            const event = JSON.parse(raw) as {
              type: string;
              delta?: { type: string; text?: string };
            };
            if (event.type === "content_block_delta" && event.delta?.type === "text_delta" && event.delta.text) {
              setMessages(prev => {
                const next = [...prev];
                next[next.length - 1] = {
                  role: "assistant",
                  content: next[next.length - 1].content + event.delta!.text!,
                };
                return next;
              });
            }
          } catch {
            // skip malformed SSE lines
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setMessages(prev => {
        const next = [...prev];
        next[next.length - 1] = {
          role: "assistant",
          content: `Sorry, I hit an error: ${msg}. Please try again 🙏`,
        };
        return next;
      });
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }, [input, busy, messages, apiKey]);

  const handleKey = useCallback((e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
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
            {busy ? "Typing…" : apiKey ? "AI Companion · Online" : "AI · Not configured"}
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