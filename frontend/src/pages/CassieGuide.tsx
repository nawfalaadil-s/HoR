/**
 * Cassie Guide Page
 * @route /cassie-guide
 * Interactive AI guide view displaying active quests, prompts, and sanctuary navigation.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { useNavigate } from "react-router-dom";
import { 
  Sparkles, Send, Users, Target,
  BookOpen, Heart, Compass,
  Star, Trash2, ShieldAlert
} from "lucide-react";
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
function CassieMessageBubble({ message }: { message: CassieMessage }) {
  const navigate = useNavigate();

  const handleSuggestionClick = (suggestion: string) => {
    const normalized = suggestion.toLowerCase();
    if (normalized.includes("quest")) {
      navigate("/kingdom/quest-grounds");
    } else if (normalized.includes("guild")) {
      navigate("/guilds");
    } else if (normalized.includes("collaborat") || normalized.includes("project") || normalized.includes("creation")) {
      navigate("/create");
    } else if (normalized.includes("people") || normalized.includes("discover") || normalized.includes("explore")) {
      navigate("/explore");
    } else if (normalized.includes("help") || normalized.includes("mentor") || normalized.includes("friend")) {
      navigate("/friends");
    } else if (normalized.includes("event")) {
      navigate("/events");
    } else if (normalized.includes("legacy") || normalized.includes("journey")) {
      navigate("/legacy");
    }
  };

  if (message.type === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] px-4 py-3 rounded-2xl bg-cosmic-terracotta text-cosmic-space">
          <p className="text-sm">{message.content}</p>
          <p className="text-[11px] text-cosmic-space/60 mt-1 text-right">
            {message.timestamp.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div className="max-w-[80%]">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-cosmic-gold flex items-center justify-center shrink-0">
            <Sparkles size={16} className="text-cosmic-space" />
          </div>
          <div className="flex-1 px-4 py-3 rounded-2xl bg-card border border-border">
            <p
              className={
                message.isError
                  ? "text-sm text-cosmic-terracotta"
                  : "text-sm text-cosmic-text/80 mb-2"
              }
            >
              {message.content}
            </p>
            {message.suggestions && message.suggestions.length > 0 && (
              <div className="space-y-2 mt-3">
                <p className="text-[11px] text-muted-foreground  ">
                  Suggestions:
                </p>
                {message.suggestions.map((suggestion, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSuggestionClick(suggestion)}
                    className="w-full text-left px-3 py-2 rounded-lg bg-cosmic-gold/10 border border-border text-xs text-cosmic-gold hover:bg-cosmic-gold/20 transition-all duration-300"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
            <p className="text-[11px] text-muted-foreground mt-2">
              {message.timestamp.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Quick Action Buttons ─────────────────────────────────────────────────────
function QuickActions({ onAction }: { onAction: (action: string) => void }) {
  const actions = [
    { icon: Target, label: "Check quests", action: "quests" },
    { icon: Users, label: "Find friends", action: "friends" },
    { icon: BookOpen, label: "Start creating", action: "create" },
    { icon: Compass, label: "Explore", action: "explore" },
  ];

  return (
    <div className="grid grid-cols-2 gap-2">
      {actions.map(({ icon: Icon, label, action }) => (
        <button
          key={action}
          onClick={() => onAction(action)}
          className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-card border border-border text-muted-foreground hover:border-border hover:text-cosmic-gold transition-all duration-300"
        >
          <Icon size={14} />
          <span className="text-xs">{label}</span>
        </button>
      ))}
    </div>
  );
}

// ─── Journey Insights Panel ───────────────────────────────────────────────────
function JourneyInsights({ journey, activeQuest }: { journey: Journey | null; activeQuest: any }) {
  const insights: string[] = [];

  if (!journey) {
    insights.push("Your journey is just beginning");
    return null;
  }

  if (journey.quests_completed === 0) {
    insights.push("Ready for your first quest?");
  } else if (journey.quests_completed < 5) {
    insights.push("Great start! Keep completing quests to grow");
  } else {
    insights.push("You're becoming a seasoned traveler");
  }

  if (journey.kindness_shown > 10) {
    insights.push("Your kindness inspires others");
  }

  if (journey.projects_created > 3) {
    insights.push("You're a prolific creator!");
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
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);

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
  const [memoryConsent, setMemoryConsent] = useState<boolean>(false);
  const [retentionDays, setRetentionDays] = useState<number>(30);
  const [clearing, setClearing] = useState(false);

  const { data: livingData } = useLivingDashboard();
  const { data: questsData } = useUserQuests("active");
  const typedDashboard = (livingData as LivingDashboardPayload | undefined)?.dashboard;
  const journey: Journey | null = typedDashboard?.journey ?? null;
  const activeQuest = typedDashboard?.active_quests?.[0] ?? questsData?.quests?.[0] ?? null;

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    let cancelled = false;

    async function loadHistory() {
      if (!user?.id) return;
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
      }
    }

    loadHistory();
    return () => { cancelled = true; };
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
    } catch {
      // Surface inline feedback without dropping user context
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

  const sendToCassie = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    const userMessage: CassieMessage = {
      id: Date.now().toString(),
      type: "user",
      content: trimmed,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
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
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSendMessage = () => {
    if (isTyping) return;
    const text = inputValue;
    if (!text.trim()) return;
    setInputValue("");
    void sendToCassie(text);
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
      <div className="min-h-screen cosmic-bg">
        {/* Animated stars background */}
        <div className="stars-container">
          <div className="star" /><div className="star" /><div className="star" /><div className="star" /><div className="star" />
          <div className="star" /><div className="star" /><div className="star" /><div className="star" /><div className="star" />
        </div>
        
        <main className="max-w-4xl mx-auto px-3 sm:px-4 py-4 sm:py-8 relative z-10">
          {/* Header */}
          <div className="mb-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-full bg-cosmic-gold flex items-center justify-center">
                  <Sparkles size={20} className="text-cosmic-space" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold font-orbitron text-cosmic-text ">
                    CASSIE
                  </h1>
                  <p className="text-[11px] text-muted-foreground font-sans tabular-nums">
                    AI companion powered by OpenAI (gpt-4o-mini) ·{" "}
                    {memoryConsent ? `Memory saved (${retentionDays}d)` : "Session-only (not stored)"}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate("/privacy")}
                  className="px-3 py-1.5 rounded-lg bg-card border border-border text-xs text-muted-foreground hover:text-cosmic-gold transition-colors"
                >
                  Memory Settings
                </button>
                <button
                  type="button"
                  onClick={() => void handleClearChat()}
                  disabled={clearing}
                  aria-label="Clear Cassie conversation"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border border-border text-xs text-muted-foreground hover:text-cosmic-terracotta transition-colors disabled:opacity-50"
                >
                  <Trash2 size={13} />
                  {clearing ? "Clearing..." : "Clear Chat"}
                </button>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-card/80 border border-border text-[11px] text-muted-foreground flex items-start gap-2">
              <ShieldAlert size={14} className="text-cosmic-gold shrink-0 mt-0.5" />
              <span>
                Prompts are processed via OpenAI (gpt-4o-mini). Cassie is an AI companion, not a medical professional or licensed therapist. For urgent distress in India, call Tele-MANAS (14416), Kiran (1800-599-0019), or emergency 112.
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chat Area */}
            <div className="lg:col-span-2">
              <GlassCard className="p-0 overflow-hidden flex flex-col h-[62dvh] min-h-[380px] sm:h-[600px]">
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.map((message) => (
                    <CassieMessageBubble key={message.id} message={message} />
                  ))}
                  
                  {isTyping && (
                    <div className="flex justify-start">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-cosmic-gold flex items-center justify-center shrink-0">
                          <Sparkles size={16} className="text-cosmic-space" />
                        </div>
                        <div className="px-4 py-3 rounded-2xl bg-card border border-border">
                          <div className="flex gap-1">
                            <div className="w-2 h-2 rounded-full bg-cosmic-gold " style={{ animationDelay: "0ms" }} />
                            <div className="w-2 h-2 rounded-full bg-cosmic-gold " style={{ animationDelay: "150ms" }} />
                            <div className="w-2 h-2 rounded-full bg-cosmic-gold " style={{ animationDelay: "300ms" }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div ref={messagesEndRef} />
                </div>

                {/* Quick Actions */}
                <div className="px-4 py-3 border-t border-border">
                  <QuickActions onAction={handleQuickAction} />
                </div>

                {/* Input */}
                <div className="p-4 border-t border-border">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                      placeholder="Ask Cassie anything..."
                      aria-label="Message Cassie"
                      className="flex-1 px-4 py-3 rounded-xl bg-card border border-border text-cosmic-text text-sm placeholder:text-muted-foreground focus:outline-none focus:border-border"
                    />
                    <button
                      onClick={handleSendMessage}
                      disabled={isTyping || !inputValue.trim()}
                      aria-label="Send message to Cassie"
                      className="p-3 rounded-xl bg-cosmic-terracotta text-cosmic-space   transition-all duration-300 disabled:opacity-50"
                    >
                      <Send size={18} />
                    </button>
                  </div>
                </div>
              </GlassCard>
            </div>

            {/* Sidebar */}
            <div className="space-y-4">
              {/* Journey Insights */}
              <JourneyInsights journey={journey} activeQuest={activeQuest} />

              {/* Quick Suggestions */}
              <GlassCard className="p-4">
 <h3 className="text-xs font-orbitron font-bold text-cosmic-text mb-3">
                  SUGGESTED FOR YOU
                </h3>
                <div className="space-y-2">
                  {getContextualSuggestions(journey, !!activeQuest).map((suggestion, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full text-left px-3 py-2.5 rounded-lg bg-card border border-border text-xs text-cosmic-text/70 hover:border-border hover:text-cosmic-gold transition-all duration-300"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </GlassCard>

              {/* Cassie's Capabilities */}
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
                    <BookOpen size={14} className="text-blue-400 shrink-0 mt-0.5" />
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