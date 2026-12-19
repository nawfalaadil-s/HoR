/**
 * Council Messages Page
 * @route /notifications
 * Displays daily briefings, notifications, announcements, and activity updates.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useNotifications } from "@/hooks";
import { formatRelativeTime } from "@/utils/utils";
import {
  ScrollText, CheckCheck, CheckCircle, Sparkles, Gift, MessageCircle,
  Bell, Star, ChevronRight
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { Notification } from "@/types";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { MotionWrapper } from "@/components/MotionWrapper";

const CATEGORY_CONFIG: Record<Notification["type"], {
  icon: any;
  label: string;
  color: string;
  bgColor: string;
  message: (actor: string) => string;
}> = {
  follow: {
    icon: Gift,
    label: "Invitation",
    color: "text-cosmic-gold",
    bgColor: "bg-cosmic-gold/10",
    message: (actor) => `${actor} wishes to walk alongside you on their journey`,
  },
  comment: {
    icon: MessageCircle,
    label: "Dialogue",
    color: "text-blue-400",
    bgColor: "bg-blue-400/10",
    message: (actor) => `${actor} seeks your wisdom on a creation`,
  },
  mention: {
    icon: Bell,
    label: "Summons",
    color: "text-cosmic-terracotta",
    bgColor: "bg-cosmic-terracotta/10",
    message: (actor) => `${actor} has called upon you`,
  },
  friend_request: {
    icon: Gift,
    label: "Bond Request",
    color: "text-cosmic-gold",
    bgColor: "bg-cosmic-gold/10",
    message: (actor) => `${actor} requests a bond of friendship`,
  },
  like: {
    icon: Star,
    label: "Recognition",
    color: "text-cosmic-terracotta",
    bgColor: "bg-cosmic-terracotta/10",
    message: (actor) => `${actor} recognized your creation`,
  },
};

export default function CouncilMessages() {
  const { data, isLoading, unreadCount, markAllRead } = useNotifications();
  const navigate = useNavigate();

  const categorizedMessages = data?.map((notification) => {
    const config = CATEGORY_CONFIG[notification.type] || CATEGORY_CONFIG.like;
    const actor = notification.actor?.display_name || notification.actor?.username || "A realm member";
    
    return {
      ...notification,
      message: config.message(actor),
      category: config.label,
      icon: config.icon,
      color: config.color,
      bgColor: config.bgColor,
    };
  }) || [];

  const unreadMessages = categorizedMessages.filter(m => !m.read);
  const readMessages = categorizedMessages.filter(m => m.read);

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg">
        <BackgroundStars />
        <FloatingOrbs />

        {/* Header */}
        <header className="relative z-20 mx-6 mt-6">
          <GlassCard className="px-6 py-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 " />
                  <div className="relative w-10 h-10 rounded-full bg-cosmic-terracotta flex items-center justify-center">
                    <ScrollText size={18} className="text-cosmic-space" />
                  </div>
                </div>
                <div>
                  <span className="font-orbitron font-bold text-xl gradient-text">
                    Council Messages
                  </span>
                  <p className="text-[11px] text-muted-foreground font-sans tabular-nums  flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
                    GUIDANCE • INVITATIONS • DIALOGUE
                    <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
                  </p>
                </div>
              </div>
              
              {unreadCount > 0 && (
                <button 
                  onClick={markAllRead}
 className="flex items-center gap-2 px-4 py-2 rounded-xl bg-cosmic-gold/10 border border-border text-cosmic-gold text-xs font-orbitron hover:bg-cosmic-gold/20 transition-all duration-300"
                >
                  <CheckCheck size={14} />
                  Mark All as Read
                </button>
              )}
            </div>
          </GlassCard>
        </header>

        {/* Main Content */}
        <main className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 py-8">
          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            <GlassCard className="p-4 text-center">
              <Sparkles size={16} className="text-cosmic-gold mx-auto mb-2" />
              <p className="font-orbitron text-lg font-bold text-cosmic-text">{unreadCount}</p>
              <p className="text-[11px] font-sans tabular-nums text-muted-foreground ">Unread</p>
            </GlassCard>
            <GlassCard className="p-4 text-center">
              <Bell size={16} className="text-cosmic-terracotta mx-auto mb-2" />
              <p className="font-orbitron text-lg font-bold text-cosmic-text">{categorizedMessages.length}</p>
              <p className="text-[11px] font-sans tabular-nums text-muted-foreground ">Total</p>
            </GlassCard>
            <GlassCard className="p-4 text-center">
              <CheckCircle size={16} className="text-green-400 mx-auto mb-2" />
              <p className="font-orbitron text-lg font-bold text-cosmic-text">{readMessages.length}</p>
              <p className="text-[11px] font-sans tabular-nums text-muted-foreground ">Read</p>
            </GlassCard>
          </div>

          {/* Unread Messages */}
          {unreadMessages.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full bg-cosmic-gold " />
 <h2 className="text-xs font-orbitron text-cosmic-gold ">
                  Requires Your Attention
                </h2>
              </div>
              
              <div className="space-y-2">
                {unreadMessages.map((msg) => {
                  const Icon = msg.icon;
                  return (
                    <div
                      key={msg.id}
                      onClick={() => msg.post_id ? navigate(`/post/${msg.post_id}`) : msg.actor_id ? navigate(`/profile/${msg.actor_id}`) : undefined}
                      className="p-4 rounded-xl bg-cosmic-gold/5 border border-border cursor-pointer hover:border-border transition-all duration-300"
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-10 h-10 rounded-full ${msg.bgColor} flex items-center justify-center shrink-0`}>
                          <Icon size={18} className={msg.color} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[11px] font-sans tabular-nums text-muted-foreground  ">
                              {msg.category}
                            </span>
                            <span className="text-[11px] text-muted-foreground">•</span>
                            <span className="text-[11px] text-muted-foreground font-sans tabular-nums">
                              {formatRelativeTime(msg.created_at)}
                            </span>
                          </div>
                          <p className="text-sm text-cosmic-text/80 leading-relaxed">
                            {msg.message}
                          </p>
                        </div>
                        <div className="w-2 h-2 rounded-full bg-cosmic-gold shrink-0 mt-1" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Read Messages */}
          {readMessages.length > 0 && (
            <div>
              <div className="flex items-center gap-2 mb-3">
 <h2 className="text-xs font-orbitron text-muted-foreground ">
                  Previous Messages
                </h2>
              </div>
              
              <div className="space-y-2">
                {readMessages.map((msg) => {
                  const Icon = msg.icon;
                  return (
                    <div
                      key={msg.id}
                      onClick={() => msg.post_id ? navigate(`/post/${msg.post_id}`) : msg.actor_id ? navigate(`/profile/${msg.actor_id}`) : undefined}
                      className="p-4 rounded-xl bg-card border border-border cursor-pointer hover:border-border hover:bg-cosmic-gold/5 transition-all duration-300"
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-10 h-10 rounded-full ${msg.bgColor} flex items-center justify-center shrink-0 opacity-60`}>
                          <Icon size={18} className={msg.color} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[11px] font-sans tabular-nums text-muted-foreground  ">
                              {msg.category}
                            </span>
                            <span className="text-[11px] text-muted-foreground">•</span>
                            <span className="text-[11px] text-muted-foreground font-sans tabular-nums">
                              {formatRelativeTime(msg.created_at)}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground leading-relaxed">
                            {msg.message}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Empty State */}
          {!isLoading && categorizedMessages.length === 0 && (
            <GlassCard className="p-12 text-center">
              <ScrollText size={48} className="text-cosmic-gold/20 mx-auto mb-4" />
              <h3 className="text-lg font-orbitron text-muted-foreground mb-2">
                No Messages Yet
              </h3>
              <p className="text-sm text-muted-foreground mb-6">
                The council will reach out when there are invitations, guidance, or dialogue awaiting you.
              </p>
              <GlassButton variant="secondary" onClick={() => navigate("/home")}>
                Return to Sanctuary
              </GlassButton>
            </GlassCard>
          )}

          {/* Loading State */}
          {isLoading && (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="p-4 rounded-xl bg-card border border-border">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-cosmic-gold/10 " />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 bg-cosmic-gold/10 rounded  w-3/4" />
                      <div className="h-2 bg-cosmic-gold/5 rounded  w-1/2" />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>

        {/* Footer */}
        <footer className="relative z-10 border-t border-border py-5 px-6 mt-8">
          <div className="max-w-3xl mx-auto flex flex-wrap justify-between items-center gap-4">
            <span className="font-sans tabular-nums text-[11px]  text-muted-foreground  flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
              Council Messages • Guidance & Invitations
              <span className="w-1 h-1 rounded-full bg-cosmic-gold " />
            </span>
          </div>
        </footer>
      </div>
    </MotionWrapper>
  );
}
