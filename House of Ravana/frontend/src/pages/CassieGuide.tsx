import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { 
  Sparkles, Send, ChevronRight, Users, Target,
  BookOpen, Heart, Zap, Gift, Trophy, Compass,
  MessageCircle, Star, ArrowRight
} from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";
import { GlassCard } from "@/components/GlassCard";
import type { Journey, Quest, Relationship, Creation, Profile } from "@/types";

// ─── Cassie Message Types ─────────────────────────────────────────────────────
interface CassieMessage {
  id: string;
  type: "user" | "cassie";
  content: string;
  timestamp: Date;
  suggestions?: string[];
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
    // Parse suggestion and navigate accordingly
if (suggestion.includes("quest")) {
      navigate("/kingdom/quest-grounds");
    } else if (suggestion.includes("guild")) {
      navigate("/groups");
    } else if (suggestion.includes("collaborat")) {
      navigate("/create");
    } else if (suggestion.includes("project") || suggestion.includes("creation")) {
      navigate("/create");
    } else if (suggestion.includes("people") || suggestion.includes("discover")) {
      navigate("/explore");
    } else if (suggestion.includes("help") || suggestion.includes("mentor")) {
      navigate("/friends");
    }
  };

  if (message.type === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[80%] px-4 py-3 rounded-2xl bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space">
          <p className="text-sm">{message.content}</p>
          <p className="text-[10px] text-cosmic-space/60 mt-1 text-right">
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
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cosmic-gold to-cosmic-terracotta flex items-center justify-center shrink-0">
            <Sparkles size={16} className="text-cosmic-space" />
          </div>
          <div className="flex-1 px-4 py-3 rounded-2xl bg-cosmic-space/40 border border-cosmic-gold/20">
            <p className="text-sm text-cosmic-text/80 mb-2">{message.content}</p>
            {message.suggestions && message.suggestions.length > 0 && (
              <div className="space-y-2 mt-3">
                <p className="text-[10px] text-cosmic-text/60 uppercase tracking-wider">
                  Suggestions:
                </p>
                {message.suggestions.map((suggestion, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSuggestionClick(suggestion)}
                    className="w-full text-left px-3 py-2 rounded-lg bg-cosmic-gold/10 border border-cosmic-gold/20 text-xs text-cosmic-gold hover:bg-cosmic-gold/20 transition-all duration-300"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            )}
            <p className="text-[10px] text-cosmic-text/40 mt-2">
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
          className="flex items-center gap-2 px-3 py-2.5 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text/60 hover:border-cosmic-gold/30 hover:text-cosmic-gold transition-all duration-300"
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
    <GlassCard className="p-4 bg-gradient-to-br from-cosmic-gold/5 to-cosmic-terracotta/5 border-cosmic-gold/20">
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
  const { profile } = useAuth();
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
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

  // Placeholder data
  const [journey] = useState<Journey | null>(null);
  const [activeQuest] = useState<any>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const generateCassieResponse = (userMessage: string): CassieMessage => {
    const lowerMessage = userMessage.toLowerCase();
    let response = "";
    let suggestions: string[] = [];

    if (lowerMessage.includes("quest") || lowerMessage.includes("adventure")) {
      response = "I can see you're interested in quests! Quests are a great way to grow and earn XP. Would you like me to show you available quests or check your current progress?";
      suggestions = ["Show available quests", "Check my progress", "Quest tips"];
    } else if (lowerMessage.includes("friend") || lowerMessage.includes("people") || lowerMessage.includes("connect")) {
      response = "Building meaningful relationships is at the heart of our sanctuary. I can help you discover people with similar interests or suggest ways to strengthen existing connections.";
      suggestions = ["Discover new people", "View my relationships", "Join a guild"];
    } else if (lowerMessage.includes("create") || lowerMessage.includes("make") || lowerMessage.includes("build")) {
      response = "Creativity flourishes here! You can create ideas, artwork, projects, journals, lessons, and more. What type of creation calls to you today?";
      suggestions = ["Create an idea", "Start a project", "Share a story"];
    } else if (lowerMessage.includes("help") || lowerMessage.includes("support")) {
      response = "I'm here to help! Whether you need guidance on your journey, help finding resources, or someone to talk to, I'm all ears. What do you need?";
      suggestions = ["I need guidance", "Find resources", "Talk to someone"];
    } else if (lowerMessage.includes("event") || lowerMessage.includes("kingdom") || lowerMessage.includes("season")) {
      response = "Our kingdom hosts various events throughout the seasons! These are opportunities to collaborate, compete, and celebrate together. Would you like to know about upcoming events?";
      suggestions = ["View upcoming events", "Join current event", "Event history"];
    } else if (lowerMessage.includes("journey") || lowerMessage.includes("progress") || lowerMessage.includes("growth")) {
      response = "Your journey is unique and meaningful. Every step you take, every connection you make, and every creation you share contributes to your growth. Would you like to see your journey statistics?";
      suggestions = ["View my journey", "See milestones", "Check achievements"];
    } else {
      response = "That's interesting! I'm here to support you in many ways. I can help with quests, relationships, creations, events, or just be here to listen. What would you like to explore?";
      suggestions = [
        "Tell me about quests",
        "Help me connect with others",
        "What can I create?",
        "Show me kingdom events",
      ];
    }

    return {
      id: Date.now().toString(),
      type: "cassie",
      content: response,
      timestamp: new Date(),
      suggestions,
    };
  };

  const handleSendMessage = () => {
    if (!inputValue.trim()) return;

    const userMessage: CassieMessage = {
      id: Date.now().toString(),
      type: "user",
      content: inputValue.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue("");
    setIsTyping(true);

    // Simulate Cassie thinking
    setTimeout(() => {
      const cassieResponse = generateCassieResponse(userMessage.content);
      setMessages(prev => [...prev, cassieResponse]);
      setIsTyping(false);
    }, 1000 + Math.random() * 1000);
  };

  const handleQuickAction = (action: string) => {
    const actionMessages: Record<string, string> = {
      quests: "Tell me about quests",
      friends: "Help me find friends",
      create: "What can I create?",
      explore: "What's happening in the kingdom?",
    };

    const message: CassieMessage = {
      id: Date.now().toString(),
      type: "user",
      content: actionMessages[action] || action,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, message]);
    setIsTyping(true);

    setTimeout(() => {
      const cassieResponse = generateCassieResponse(message.content);
      setMessages(prev => [...prev, cassieResponse]);
      setIsTyping(false);
    }, 1000 + Math.random() * 1000);
  };

  const handleSuggestionClick = (suggestion: string) => {
    const message: CassieMessage = {
      id: Date.now().toString(),
      type: "user",
      content: suggestion,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, message]);
    setIsTyping(true);

    setTimeout(() => {
      const cassieResponse = generateCassieResponse(suggestion);
      setMessages(prev => [...prev, cassieResponse]);
      setIsTyping(false);
    }, 1000 + Math.random() * 1000);
  };

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg">
        {/* Animated stars background */}
        <div className="stars-container">
          <div className="star" /><div className="star" /><div className="star" /><div className="star" /><div className="star" />
          <div className="star" /><div className="star" /><div className="star" /><div className="star" /><div className="star" />
        </div>
        
        <main className="max-w-4xl mx-auto px-4 py-8 relative z-10">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-gold to-cosmic-terracotta flex items-center justify-center">
                <Sparkles size={20} className="text-cosmic-space" />
              </div>
              <div>
                <h1 className="text-2xl font-bold font-orbitron tracking-wider bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent">
                  CASSIE
                </h1>
                <p className="text-[10px] text-cosmic-text/40 font-mono">
                  Your trusted guide
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Chat Area */}
            <div className="lg:col-span-2">
              <GlassCard className="p-0 overflow-hidden flex flex-col h-[600px]">
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages.map((message) => (
                    <CassieMessageBubble key={message.id} message={message} />
                  ))}
                  
                  {isTyping && (
                    <div className="flex justify-start">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cosmic-gold to-cosmic-terracotta flex items-center justify-center shrink-0">
                          <Sparkles size={16} className="text-cosmic-space" />
                        </div>
                        <div className="px-4 py-3 rounded-2xl bg-cosmic-space/40 border border-cosmic-gold/20">
                          <div className="flex gap-1">
                            <div className="w-2 h-2 rounded-full bg-cosmic-gold animate-bounce" style={{ animationDelay: "0ms" }} />
                            <div className="w-2 h-2 rounded-full bg-cosmic-gold animate-bounce" style={{ animationDelay: "150ms" }} />
                            <div className="w-2 h-2 rounded-full bg-cosmic-gold animate-bounce" style={{ animationDelay: "300ms" }} />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  
                  <div ref={messagesEndRef} />
                </div>

                {/* Quick Actions */}
                <div className="px-4 py-3 border-t border-cosmic-gold/10">
                  <QuickActions onAction={handleQuickAction} />
                </div>

                {/* Input */}
                <div className="p-4 border-t border-cosmic-gold/10">
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
                      placeholder="Ask Cassie anything..."
                      className="flex-1 px-4 py-3 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text text-sm placeholder:text-cosmic-text/30 focus:outline-none focus:border-cosmic-gold/30"
                    />
                    <button
                      onClick={handleSendMessage}
                      disabled={!inputValue.trim()}
                      className="p-3 rounded-xl bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space hover:shadow-lg hover:shadow-cosmic-gold/20 transition-all duration-300 disabled:opacity-50"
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
                <h3 className="text-xs font-orbitron font-bold text-cosmic-text tracking-wider mb-3">
                  SUGGESTED FOR YOU
                </h3>
                <div className="space-y-2">
                  {getContextualSuggestions(journey, !!activeQuest).map((suggestion, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSuggestionClick(suggestion)}
                      className="w-full text-left px-3 py-2.5 rounded-lg bg-cosmic-space/30 border border-cosmic-gold/10 text-xs text-cosmic-text/70 hover:border-cosmic-gold/30 hover:text-cosmic-gold transition-all duration-300"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </GlassCard>

              {/* Cassie's Capabilities */}
              <GlassCard className="p-4">
                <h3 className="text-xs font-orbitron font-bold text-cosmic-text tracking-wider mb-3">
                  WHAT CASSIE CAN DO
                </h3>
                <div className="space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <Target size={14} className="text-cosmic-gold shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-cosmic-text">Quest Guidance</p>
                      <p className="text-[10px] text-cosmic-text/60">Find and complete quests</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Users size={14} className="text-cosmic-terracotta shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-cosmic-text">Connection Helper</p>
                      <p className="text-[10px] text-cosmic-text/60">Find friends and collaborators</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <BookOpen size={14} className="text-blue-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-cosmic-text">Creation Partner</p>
                      <p className="text-[10px] text-cosmic-text/60">Brainstorm and plan projects</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2.5">
                    <Heart size={14} className="text-pink-400 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-semibold text-cosmic-text">Supportive Listener</p>
                      <p className="text-[10px] text-cosmic-text/60">Always here to help</p>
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