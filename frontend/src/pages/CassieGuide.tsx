import { useState, useEffect, useRef, useCallback, type KeyboardEvent } from "react";
import { useAuth } from "@/context/AuthContext";
import { useMobileChrome } from "@/context/MobileChromeContext";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  Send,
  Users,
  Target,
  BookOpen,
  Heart,
  Compass,
  Star,
  Trash2,
  ShieldAlert,
  RotateCcw,
  Copy,
  Check,
  Info,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { toast } from "sonner";
import { MotionWrapper } from "@/components/MotionWrapper";
import { GlassCard } from "@/components/GlassCard";
import { sendCassieMessage, fetchCassieHistory, deleteCassieHistory } from "@/services/cassieApi";
import { useLivingDashboard, useUserQuests } from "@/hooks/useLivingEngine";
import type { Journey } from "@/types";

// ─── Cassie Message Types ─────────────────────────────────────────────────────
interface CassieMessage {
  id: string;
  type: "user" | "cassie";
  content: string;
  timestamp: Date;
  suggestions?: string[];
  isError?: boolean;
  retryText?: string;
}

type LivingDashboardQuest = {
  id: string;
  template?: { title?: string; xp_reward?: number };
  status?: string;
  progress_percentage?: number;
};

type LivingDashboardPayload = {
  dashboard?: {
    journey?: Journey | null;
    active_quests?: LivingDashboardQuest[];
  };
};

const SESSION_STORAGE_KEY = "cassie_session_id";

function getOrCreateSessionId(): string {
  const createId = () =>
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `session-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  try {
    const stored = localStorage.getItem(SESSION_STORAGE_KEY);
    if (stored) return stored;
    const id = createId();
    localStorage.setItem(SESSION_STORAGE_KEY, id);
    return id;
  } catch {
    return createId();
  }
}

// ─── Contextual Suggestions ───────────────────────────────────────────────────
function getContextualSuggestions(journey: Journey | null, hasActiveQuest: boolean): string[] {
  const suggestions: string[] = [];

  if (!journey) {
    return [
      "Start your journey by creating something meaningful",
      "Discover people who share your interests",
      "Explore available quests",
    ];
  }

  if (hasActiveQuest) {
    suggestions.push("Continue working on your active quest");
    suggestions.push("Check your quest progress");
  }

  if (journey.friendships_count < 3) {
    suggestions.push("Meet new people in the sanctuary");
    suggestions.push("Join a guild to find companions");
  }

  if (journey.projects_created < 2) {
    suggestions.push("Start a new project or creation");
    suggestions.push("Share an idea with the community");
  }

  if (journey.quests_completed > 0 && journey.quests_completed % 5 === 0) {
    suggestions.push("Celebrate your recent achievements!");
    suggestions.push("Help someone who's just starting out");
  }

  if (journey.collaborations_count === 0) {
    suggestions.push("Find someone to collaborate with");
    suggestions.push("Propose a collaboration project");
  }

  if (suggestions.length === 0) {
    suggestions.push("Explore new opportunities");
    suggestions.push("Share your knowledge through a lesson");
    suggestions.push("Mentor someone on their journey");
  }

  return suggestions.slice(0, 3);
}

// ─── Cassie Message Bubble ────────────────────────────────────────────────────
function CassieMessageBubble({
  message,
  onRetry,
  isTyping,
}: {
  message: CassieMessage;
  onRetry?: (text: string) => void;
  isTyping: boolean;
}) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  const handleSuggestionClick = (suggestion: string) => {
    const lower = suggestion.toLowerCase();
    if (lower.includes("quest")) {
      navigate("/kingdom/quest-grounds");
    } else if (lower.includes("guild")) {
      navigate("/guilds");
    } else if (lower.includes("collaborat") || lower.includes("project") || lower.includes("creation")) {
      navigate("/create");
    } else if (lower.includes("people") || lower.includes("discover")) {
      navigate("/explore");
    } else if (lower.includes("help") || lower.includes("mentor")) {
      navigate("/friends");
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(message.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Unable to copy message");
    }
  };

  if (message.type === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] sm:max-w-[78%] px-4 py-3 rounded-2xl rounded-br-md bg-cosmic-terracotta text-cosmic-space">
          <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{message.content}</p>
          <p className="text-[11px] text-cosmic-space/70 mt-1 text-right tabular-nums">
            {message.timestamp.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div className="max-w-[90%] sm:max-w-[82%] flex items-start gap-2.5">
        <div className="w-8 h-8 rounded-full bg-cosmic-gold flex items-center justify-center shrink-0 mt-0.5 border border-[#9D7FEA]/30">
          <Sparkles size={15} className="text-cosmic-space" aria-hidden="true" />
        </div>
        <div className="flex-1 min-w-0 px-4 py-3 rounded-2xl rounded-bl-md bg-card border border-border">
          <p
            className={
              message.isError
                ? "text-sm text-cosmic-terracotta leading-relaxed whitespace-pre-wrap break-words"
                : "text-sm text-cosmic-text/90 leading-relaxed whitespace-pre-wrap break-words"
            }
          >
            {message.content}
          </p>

          {message.suggestions && message.suggestions.length > 0 && (
            <div className="space-y-1.5 mt-3">
              <p className="text-[11px] text-muted-foreground">Suggestions:</p>
              {message.suggestions.map((suggestion, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSuggestionClick(suggestion)}
                  className="w-full min-h-[40px] text-left px-3 py-2 rounded-xl bg-cosmic-gold/10 border border-border text-xs text-cosmic-gold hover:bg-cosmic-gold/20 transition-colors"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center justify-between gap-3 mt-2 pt-1.5 border-t border-border/40">
            <span className="text-[11px] text-muted-foreground tabular-nums">
              {message.timestamp.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
            </span>
            <div className="flex items-center gap-1.5">
              {message.isError && message.retryText && onRetry && (
                <button
                  type="button"
                  disabled={isTyping}
                  onClick={() => onRetry(message.retryText!)}
                  aria-label="Retry failed message"
                  className="inline-flex items-center gap-1 min-h-[32px] px-2.5 py-1 rounded-lg bg-cosmic-terracotta/15 border border-cosmic-terracotta/40 text-xs text-cosmic-terracotta hover:bg-cosmic-terracotta/25 disabled:opacity-50"
                >
                  <RotateCcw size={12} aria-hidden="true" />
                  Retry
                </button>
              )}
              {!message.isError && (
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  aria-label="Copy Cassie response"
                  className="inline-flex items-center gap-1 min-h-[32px] px-2 py-1 rounded-lg text-[11px] text-muted-foreground hover:text-cosmic-gold"
                >
                  {copied ? <Check size={12} aria-hidden="true" /> : <Copy size={12} aria-hidden="true" />}
                  {copied ? "Copied" : "Copy"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Quick Action Buttons ─────────────────────────────────────────────────────
function QuickActions({ onAction, disabled }: { onAction: (action: string) => void; disabled: boolean }) {
  const actions = [
    { icon: Target, label: "Quests", action: "quests" },
    { icon: Users, label: "Friends", action: "friends" },
    { icon: BookOpen, label: "Create", action: "create" },
    { icon: Compass, label: "Explore", action: "explore" },
  ];

  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar">
      {actions.map(({ icon: Icon, label, action }) => (
        <button
          key={action}
          type="button"
          disabled={disabled}
          onClick={() => onAction(action)}
          className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-full bg-card border border-border text-muted-foreground hover:border-cosmic-gold/40 hover:text-cosmic-gold transition-colors shrink-0 disabled:opacity-50"
        >
          <Icon size={13} aria-hidden="true" />
          <span className="text-xs whitespace-nowrap">{label}</span>
        </button>
      ))}
    </div>
  );
}

// ─── Journey Insights Panel ───────────────────────────────────────────────────
function JourneyInsights({ journey }: { journey: Journey | null }) {
  const insights: string[] = [];

  if (!journey) {
    return null;
  }

  if (journey.quests_completed === 0) {
    insights.push("Ready for your first quest?");
  } else if (journey.quests_completed < 5) {
    insights.push("Great start! Keep completing quests to grow");
  } else {
    insights.push("You're becoming a seasoned traveler");
  }

  if (insights.length === 0) return null;

  return (
    <GlassCard className="p-4 bg-cosmic-gold/5 border-border">
      <div className="flex items-start gap-3">
        <Star size={16} className="text-cosmic-gold shrink-0 mt-0.5" />
        <div>
          <p className="text-xs font-semibold text-cosmic-text mb-1">Journey Insights</p>
          <p className="text-xs text-cosmic-text/70">{insights[0]}</p>
        </div>
      </div>
    </GlassCard>
  );
}

// ─── Main Cassie Guide Page ───────────────────────────────────────────────────
export default function CassieGuide() {
  const { profile, user } = useAuth();
  const { setIsKeyboardOpen } = useMobileChrome();
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const sessionIdRef = useRef<string>(getOrCreateSessionId());

  const [messages, setMessages] = useState<CassieMessage[]>([
    {
      id: "1",
      type: "cassie",
      content: `Hello, ${profile?.display_name || profile?.username || "Traveler"}! I'm Cassie, your guide in this sanctuary. I'm here to help you navigate your journey, discover opportunities, and connect with others. How can I assist you today?`,
      timestamp: new Date(),
      suggestions: [
        "Show me my current quests",
        "Help me find friends",
        "What should I create today?",
        "Tell me about kingdom events",
      ],
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [memoryConsent, setMemoryConsent] = useState<boolean>(false);
  const [retentionDays, setRetentionDays] = useState<number>(30);
  const [clearing, setClearing] = useState(false);
  const [showSafetyInfo, setShowSafetyInfo] = useState(false);

  const { data: livingData } = useLivingDashboard();
  const { data: questsData } = useUserQuests("active");
  const typedDashboard = (livingData as LivingDashboardPayload | undefined)?.dashboard;
  const journey: Journey | null = typedDashboard?.journey ?? null;
  const activeQuest = typedDashboard?.active_quests?.[0] ?? questsData?.quests?.[0] ?? null;

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView?.({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping, scrollToBottom]);

  // Auto-resize composer textarea up to 120px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [inputValue]);

  // Mobile soft keyboard handling via visualViewport
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const initialHeight = viewport.height;
    const onResize = () => {
      const keyboardVisible = initialHeight - viewport.height > 140;
      setIsKeyboardOpen(keyboardVisible);
      if (keyboardVisible) {
        setTimeout(() => scrollToBottom(), 100);
      }
    };
    viewport.addEventListener("resize", onResize);
    return () => {
      viewport.removeEventListener("resize", onResize);
      setIsKeyboardOpen(false);
    };
  }, [setIsKeyboardOpen, scrollToBottom]);

  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      if (!user?.id) return;
      setLoadingHistory(true);
      try {
        const res = await fetchCassieHistory(user.id, sessionIdRef.current);
        if (cancelled) return;
        setMemoryConsent(Boolean(res.memory_consent));
        if (res.retention_days) setRetentionDays(res.retention_days);
        if (res.history.length === 0) return;
        setMessages((prev) => [
          ...prev,
          ...res.history.map((turn, idx) => ({
            id: `history-${idx}-${turn.role}`,
            type: turn.role === "user" ? ("user" as const) : ("cassie" as const),
            content: turn.content,
            timestamp: new Date(),
          })),
        ]);
      } catch {
        return;
      } finally {
        if (!cancelled) setLoadingHistory(false);
      }
    }

    loadHistory();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const handleClearChat = async () => {
    if (clearing) return;
    setClearing(true);
    try {
      await deleteCassieHistory(sessionIdRef.current);
      setMessages([
        {
          id: `cleared-${Date.now()}`,
          type: "cassie",
          content: "Conversation cleared. How can I help you next?",
          timestamp: new Date(),
        },
      ]);
      toast.success("Conversation cleared");
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-clear-err`,
          type: "cassie",
          content: "Could not clear remote conversation history right now. Please try again.",
          timestamp: new Date(),
          isError: true,
        },
      ]);
    } finally {
      setClearing(false);
    }
  };

  const sendToCassie = async (text: string, isRetry = false) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    if (!isRetry) {
      const userMessage: CassieMessage = {
        id: `${Date.now()}-user`,
        type: "user",
        content: trimmed,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, userMessage]);
    } else {
      // Remove previous error bubble before retrying
      setMessages((prev) => prev.filter((m) => !(m.isError && m.retryText === trimmed)));
    }

    setIsTyping(true);

    try {
      const data = await sendCassieMessage(trimmed, sessionIdRef.current);
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-cassie`,
          type: "cassie",
          content: data.reply,
          timestamp: new Date(),
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-error`,
          type: "cassie",
          content: error instanceof Error ? error.message : "Cassie is unavailable right now.",
          timestamp: new Date(),
          isError: true,
          retryText: trimmed,
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSendMessage = () => {
    const text = inputValue;
    if (!text.trim() || isTyping) return;
    setInputValue("");
    void sendToCassie(text);
  };

  const handleComposerKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleQuickAction = (action: string) => {
    const actionMessages: Record<string, string> = {
      quests: "Tell me about quests",
      friends: "Help me find friends",
      create: "What can I create?",
      explore: "What's happening in the kingdom?",
    };

    void sendToCassie(actionMessages[action] || action);
  };

  const handleSuggestionClick = (suggestion: string) => {
    void sendToCassie(suggestion);
  };

  return (
    <MotionWrapper>
      <div className="min-h-[calc(100dvh-8.5rem)] md:min-h-screen cosmic-bg">
        <div className="stars-container">
          <div className="star" />
          <div className="star" />
          <div className="star" />
        </div>

        <main className="max-w-5xl mx-auto px-0 sm:px-4 py-2 sm:py-6 relative z-10 flex flex-col h-[calc(100dvh-8.5rem)] md:h-auto">
          {/* Header */}
          <div className="px-2 sm:px-0 mb-2 sm:mb-5 shrink-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-cosmic-gold flex items-center justify-center border border-[#9D7FEA]/40 shrink-0">
                  <Sparkles size={19} className="text-cosmic-space" aria-hidden="true" />
                </div>
                <div>
                  <h1 className="text-lg sm:text-2xl font-bold font-orbitron text-cosmic-text leading-tight">
                    CASSIE
                  </h1>
                  <p className="text-[11px] text-muted-foreground font-sans tabular-nums">
                    OpenAI (gpt-4o-mini) ·{" "}
                    {memoryConsent ? `Memory saved (${retentionDays}d)` : "Session-only"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowSafetyInfo((v) => !v)}
                  aria-expanded={showSafetyInfo}
                  aria-label="AI safety and disclosure"
                  className="inline-flex items-center gap-1 min-h-[40px] px-2.5 py-1.5 rounded-xl bg-card border border-border text-xs text-muted-foreground hover:text-cosmic-gold transition-colors"
                >
                  <Info size={14} aria-hidden="true" />
                  <span className="hidden sm:inline">Disclosure</span>
                  {showSafetyInfo ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/privacy")}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-card border border-border text-xs text-muted-foreground hover:text-cosmic-gold transition-colors"
                >
                  Memory
                </button>
                <button
                  type="button"
                  onClick={() => void handleClearChat()}
                  disabled={clearing}
                  aria-label="Clear Cassie conversation"
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl bg-card border border-border text-xs text-muted-foreground hover:text-cosmic-terracotta transition-colors disabled:opacity-50"
                >
                  <Trash2 size={13} aria-hidden="true" />
                  <span className="hidden sm:inline">{clearing ? "Clearing..." : "Clear Chat"}</span>
                </button>
              </div>
            </div>

            {showSafetyInfo && (
              <div className="mt-2.5 p-3 rounded-xl bg-card border border-border text-[11px] text-muted-foreground flex items-start gap-2">
                <ShieldAlert size={14} className="text-cosmic-gold shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Prompts are processed via OpenAI (gpt-4o-mini). Cassie is an AI companion, not a medical professional or licensed therapist. For urgent distress in India, call Tele-MANAS (14416), Kiran (1800-599-0019), or emergency 112.
                </span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
            {/* Conversational Chat Area */}
            <div className="lg:col-span-2 flex flex-col min-h-0 h-full">
              <GlassCard className="p-0 overflow-hidden flex flex-col flex-1 min-h-[340px] md:h-[640px]">
                {/* Messages */}
                <div
                  role="log"
                  aria-live="polite"
                  aria-label="Cassie conversation messages"
                  className="flex-1 overflow-y-auto px-3 sm:px-4 py-4 space-y-4 custom-scroll"
                >
                  {loadingHistory && (
                    <div className="flex items-center justify-center py-2">
                      <span className="text-xs text-muted-foreground">Loading recent history...</span>
                    </div>
                  )}

                  {messages.map((message) => (
                    <CassieMessageBubble
                      key={message.id}
                      message={message}
                      isTyping={isTyping}
                      onRetry={(retryText) => void sendToCassie(retryText, true)}
                    />
                  ))}

                  {isTyping && (
                    <div className="flex justify-start" aria-label="Cassie is typing">
                      <div className="flex items-start gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-cosmic-gold flex items-center justify-center shrink-0">
                          <Sparkles size={15} className="text-cosmic-space" aria-hidden="true" />
                        </div>
                        <div className="px-4 py-3 rounded-2xl rounded-bl-md bg-card border border-border">
                          <div className="flex items-center gap-1.5">
                            <span className="w-2 h-2 rounded-full bg-cosmic-gold animate-bounce" style={{ animationDelay: "0ms" }} />
                            <span className="w-2 h-2 rounded-full bg-[#9D7FEA] animate-bounce" style={{ animationDelay: "150ms" }} />
                            <span className="w-2 h-2 rounded-full bg-cosmic-terracotta animate-bounce" style={{ animationDelay: "300ms" }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Quick Actions */}
                <div className="px-3 sm:px-4 py-2 border-t border-border/70 bg-background/40 shrink-0">
                  <QuickActions onAction={handleQuickAction} disabled={isTyping} />
                </div>

                {/* Safe-Area-Aware Auto-Resizing Composer */}
                <div className="px-3 sm:px-4 py-2.5 border-t border-border bg-card/90 safe-area-pb shrink-0">
                  <div className="flex items-end gap-2">
                    <textarea
                      ref={textareaRef}
                      rows={1}
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={handleComposerKeyDown}
                      onFocus={() => setTimeout(() => scrollToBottom(), 180)}
                      placeholder="Ask Cassie anything..."
                      aria-label="Message Cassie"
                      className="flex-1 min-h-[44px] max-h-[120px] px-3.5 py-2.5 rounded-xl bg-background border border-border text-cosmic-text text-sm placeholder:text-muted-foreground focus:outline-none focus:border-cosmic-gold/60 resize-none leading-snug"
                    />
                    <button
                      type="button"
                      onClick={handleSendMessage}
                      disabled={!inputValue.trim() || isTyping}
                      aria-label="Send message to Cassie"
                      className="flex items-center justify-center w-11 h-11 rounded-xl bg-cosmic-terracotta text-cosmic-space transition-opacity disabled:opacity-45 shrink-0 touch-manipulation"
                    >
                      <Send size={18} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </GlassCard>
            </div>

            {/* Sidebar (Desktop; hidden on compact mobile view to keep chat full-screen) */}
            <div className="hidden lg:block space-y-4">
              <JourneyInsights journey={journey} />

              <GlassCard className="p-4">
                <h3 className="text-xs font-orbitron font-bold text-cosmic-text mb-3">
                  SUGGESTED FOR YOU
                </h3>
                <div className="space-y-2">
                  {getContextualSuggestions(journey, !!activeQuest).map((suggestion, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full text-left px-3 py-2.5 rounded-lg bg-card border border-border text-xs text-cosmic-text/70 hover:border-cosmic-gold/40 hover:text-cosmic-gold transition-colors"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </GlassCard>

              <GlassCard className="p-4">
                <h3 className="text-xs font-orbitron font-bold text-cosmic-text mb-3">
                  WHAT CASSIE CAN DO
                </h3>
                <div className="space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <Target size={14} className="text-cosmic-gold shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-cosmic-text">Quest Guidance</p>
                      <p className="text-[11px] text-muted-foreground">Find and complete quests</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Users size={14} className="text-cosmic-terracotta shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-cosmic-text">Connection Helper</p>
                      <p className="text-[11px] text-muted-foreground">Find friends and collaborators</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <BookOpen size={14} className="text-[#9D7FEA] shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-cosmic-text">Creation Partner</p>
                      <p className="text-[11px] text-muted-foreground">Brainstorm and plan projects</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Heart size={14} className="text-cosmic-terracotta shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-cosmic-text">Supportive Listener</p>
                      <p className="text-[11px] text-muted-foreground">Always here to help</p>
                    </div>
                  </div>
                </div>
              </GlassCard>
            </div>
          </div>
        </main>
      </div>
    </MotionWrapper>
  );
}
