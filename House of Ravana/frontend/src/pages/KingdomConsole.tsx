import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import {
  useDashboardActivityStats, useFeedCreations, useNotifications,
  useUserAchievements, useAllAchievements, useLeaderboard
} from "@/hooks";
import {
  Crown, Shield, ScrollText, Target, Users, Trophy, Sparkles,
  ChevronRight, RefreshCw, Bell, BookOpen, Hammer, Heart,
  MessageCircle, Calendar, Zap, Globe, Gift, ArrowRight,
  CheckCircle2, Clock, Star, Menu, X, LogOut, Settings
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { MotionWrapper } from "@/components/MotionWrapper";

// ─── Animated counter ─────────────────────────────────────────────────────────
function useCountUp(target: number, duration = 1000): number {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!target) { setVal(0); return; }
    let current = 0;
    const step = Math.ceil(target / (duration / 16));
    const id = setInterval(() => {
      current = Math.min(current + step, target);
      setVal(current);
      if (current >= target) clearInterval(id);
    }, 16);
    return () => clearInterval(id);
  }, [target, duration]);
  return val;
}

// ─── Kingdom Status Card ──────────────────────────────────────────────────────
function KingdomStatusCard({ profile }: { profile: any }) {
  const navigate = useNavigate();
  
  const kingdomStats = [
    { icon: Crown, label: "Realm Rank", value: "Guardian", color: "text-cosmic-gold" },
    { icon: Users, label: "Allies", value: profile?.friends_count || 0, color: "text-cosmic-terracotta" },
    { icon: BookOpen, label: "Chronicles", value: profile?.posts_count || 0, color: "text-blue-400" },
    { icon: Trophy, label: "Triumphs", value: "12", color: "text-cosmic-gold" },
  ];

  return (
    <GlassCard className="p-5" glow>
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-cosmic-gold/10">
        <Crown size={16} className="text-cosmic-gold" />
        <span className="font-orbitron text-xs tracking-wider text-cosmic-gold uppercase">Kingdom Status</span>
      </div>
      
      <div className="grid grid-cols-2 gap-3 mb-4">
        {kingdomStats.map((stat, idx) => (
          <div key={idx} className="p-3 rounded-xl bg-white/[0.025] border border-cosmic-gold/10">
            <stat.icon size={14} className={`${stat.color} mb-2`} />
            <p className="font-orbitron text-lg font-bold text-cosmic-text">{stat.value}</p>
            <p className="text-[9px] font-mono text-cosmic-text/40 uppercase tracking-wider">{stat.label}</p>
          </div>
        ))}
      </div>

      <button 
        onClick={() => navigate("/kingdom")}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-cosmic-gold/10 border border-cosmic-gold/20 text-cosmic-gold text-xs font-orbitron tracking-wider hover:bg-cosmic-gold/20 transition-all duration-300"
      >
        Enter Kingdom
        <ArrowRight size={12} />
      </button>
    </GlassCard>
  );
}

// ─── Daily Purpose Card ───────────────────────────────────────────────────────
function DailyPurposeCard({ quests, onQuestClick }: { quests: any[]; onQuestClick: (id: string) => void }) {
  const navigate = useNavigate();
  
  const dailyPurposes = quests?.slice(0, 3) || [
    { id: "1", title: "Share wisdom with the realm", difficulty: "easy", xp_reward: 50, progress: 0, max_progress: 1 },
    { id: "2", title: "Strengthen a friendship bond", difficulty: "medium", xp_reward: 100, progress: 0, max_progress: 1 },
    { id: "3", title: "Create something meaningful", difficulty: "hard", xp_reward: 200, progress: 0, max_progress: 1 },
  ];

  const difficultyColors = {
    easy: "border-green-400/30 bg-green-400/5",
    medium: "border-blue-400/30 bg-blue-400/5",
    hard: "border-purple-400/30 bg-purple-400/5",
    epic: "border-cosmic-gold/30 bg-cosmic-gold/5",
  };

  return (
    <GlassCard className="p-5" glow>
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-cosmic-gold/10">
        <Target size={16} className="text-cosmic-gold" />
        <span className="font-orbitron text-xs tracking-wider text-cosmic-gold uppercase">Today's Purpose</span>
      </div>
      
      <div className="space-y-2">
        {dailyPurposes.map((quest) => (
          <div
            key={quest.id}
            onClick={() => onQuestClick(quest.id)}
            className={`p-3 rounded-xl border cursor-pointer transition-all duration-300 hover:scale-[1.02] ${difficultyColors[quest.difficulty] || difficultyColors.easy}`}
          >
            <div className="flex items-start justify-between mb-2">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[9px] font-orbitron tracking-wider text-cosmic-gold uppercase">
                    {quest.difficulty}
                  </span>
                  <span className="text-[9px] text-cosmic-text/40">•</span>
                  <span className="text-[9px] text-cosmic-text/40 font-mono">+{quest.xp_reward} XP</span>
                </div>
                <h4 className="text-sm font-semibold text-cosmic-text">{quest.title}</h4>
              </div>
              <ChevronRight size={14} className="text-cosmic-text/30 mt-1" />
            </div>
            
            {quest.progress > 0 && (
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1 bg-cosmic-space/40 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold"
                    style={{ width: `${(quest.progress / quest.max_progress) * 100}%` }}
                  />
                </div>
                <span className="text-[10px] text-cosmic-text/40 font-mono">
                  {quest.progress}/{quest.max_progress}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      <button 
        onClick={() => navigate("/quest-grounds")}
        className="w-full mt-3 flex items-center justify-center gap-2 py-2 rounded-xl text-cosmic-text/50 text-xs hover:text-cosmic-gold hover:bg-cosmic-gold/5 transition-all"
      >
        View All Quests
        <ArrowRight size={12} />
      </button>
    </GlassCard>
  );
}

// ─── Council Messages Card ────────────────────────────────────────────────────
function CouncilMessagesCard({ notifications, onViewAll }: { notifications: any[]; onViewAll: () => void }) {
  const navigate = useNavigate();
  
  const councilMessages = notifications?.slice(0, 4).map((notif) => {
    const actor = notif.actor?.display_name || notif.actor?.username || "Council";
    let message = "";
    let category = "guidance";
    
    switch (notif.type) {
      case "follow":
        message = `${actor} wishes to walk alongside you`;
        category = "invitation";
        break;
      case "comment":
        message = `${actor} seeks your wisdom on a creation`;
        category = "dialogue";
        break;
      case "mention":
        message = `${actor} has called upon you`;
        category = "summons";
        break;
      case "friend_request":
        message = `${actor} requests a bond of friendship`;
        category = "invitation";
        break;
      default:
        message = `${actor} appreciated your creation`;
        category = "recognition";
    }
    
    return { ...notif, message, category, actor };
  }) || [];

  const categoryIcons: Record<string, any> = {
    guidance: Sparkles,
    invitation: Gift,
    dialogue: MessageCircle,
    summons: Bell,
    recognition: Star,
  };

  return (
    <GlassCard className="p-5">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-cosmic-gold/10">
        <div className="flex items-center gap-2">
          <ScrollText size={16} className="text-cosmic-gold" />
          <span className="font-orbitron text-xs tracking-wider text-cosmic-gold uppercase">Council Messages</span>
        </div>
        <button 
          onClick={onViewAll}
          className="text-cosmic-text/30 text-[8px] font-mono hover:text-cosmic-gold transition-colors"
        >
          View All
        </button>
      </div>
      
      <div className="space-y-2">
        {councilMessages.length === 0 ? (
          <p className="text-cosmic-text/40 text-xs text-center py-4">No messages from the council yet.</p>
        ) : (
          councilMessages.map((msg, idx) => {
            const Icon = categoryIcons[msg.category] || Bell;
            return (
              <div
                key={idx}
                onClick={() => navigate("/notifications")}
                className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.02] hover:bg-cosmic-gold/5 cursor-pointer transition-all duration-300 border border-transparent hover:border-cosmic-gold/10"
              >
                <div className="w-8 h-8 rounded-full bg-cosmic-gold/10 flex items-center justify-center shrink-0">
                  <Icon size={14} className="text-cosmic-gold" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-cosmic-text/80 leading-relaxed">{msg.message}</p>
                  <p className="text-[9px] text-cosmic-text/30 font-mono mt-1">
                    {new Date(msg.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </p>
                </div>
                {!msg.read && <div className="w-2 h-2 rounded-full bg-cosmic-gold shrink-0 mt-1" />}
              </div>
            );
          })
        )}
      </div>
    </GlassCard>
  );
}

// ─── Who Can I Help Card ──────────────────────────────────────────────────────
function WhoCanIHelpCard({ onNavigate }: { onNavigate: (path: string) => void }) {
  const navigate = useNavigate();
  
  const helpOpportunities = [
    { icon: Heart, title: "A friend needs encouragement", action: "Send Support", path: "/relationships" },
    { icon: BookOpen, title: "Someone seeks feedback on their creation", action: "Review Creation", path: "/explore" },
    { icon: Users, title: "New members await guidance", action: "Welcome Them", path: "/community-council" },
  ];

  return (
    <GlassCard className="p-5" glow>
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-cosmic-gold/10">
        <Heart size={16} className="text-cosmic-terracotta" />
        <span className="font-orbitron text-xs tracking-wider text-cosmic-terracotta uppercase">Who Can I Help Today?</span>
      </div>
      
      <div className="space-y-2">
        {helpOpportunities.map((opportunity, idx) => (
          <div
            key={idx}
            onClick={() => navigate(opportunity.path)}
            className="flex items-center gap-3 p-3 rounded-xl bg-cosmic-terracotta/5 border border-cosmic-terracotta/10 cursor-pointer hover:border-cosmic-terracotta/30 transition-all duration-300"
          >
            <div className="w-10 h-10 rounded-full bg-cosmic-terracotta/10 flex items-center justify-center shrink-0">
              <opportunity.icon size={18} className="text-cosmic-terracotta" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-cosmic-text mb-1">{opportunity.title}</p>
              <p className="text-[10px] text-cosmic-terracotta font-mono">{opportunity.action}</p>
            </div>
            <ChevronRight size={14} className="text-cosmic-terracotta/50" />
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

// ─── Growth Pathways Card ─────────────────────────────────────────────────────
function GrowthPathwaysCard({ onNavigate }: { onNavigate: (path: string) => void }) {
  const navigate = useNavigate();
  
  const pathways = [
    { icon: Trophy, title: "Complete Daily Quests", path: "/quest-grounds", color: "text-cosmic-gold" },
    { icon: BookOpen, title: "Build Your Legacy", path: "/creations", color: "text-blue-400" },
    { icon: Users, title: "Deepen Connections", path: "/relationships", color: "text-cosmic-terracotta" },
    { icon: Globe, title: "Explore the Kingdom", path: "/kingdom", color: "text-purple-400" },
  ];

  return (
    <GlassCard className="p-5">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-cosmic-gold/10">
        <Sparkles size={16} className="text-cosmic-gold" />
        <span className="font-orbitron text-xs tracking-wider text-cosmic-gold uppercase">How Can I Grow?</span>
      </div>
      
      <div className="grid grid-cols-2 gap-2">
        {pathways.map((pathway, idx) => (
          <button
            key={idx}
            onClick={() => navigate(pathway.path)}
            className="flex flex-col items-center gap-2 p-4 rounded-xl bg-white/[0.02] border border-cosmic-gold/10 hover:border-cosmic-gold/30 hover:bg-cosmic-gold/5 transition-all duration-300 group"
          >
            <pathway.icon size={20} className={`${pathway.color} group-hover:scale-110 transition-transform`} />
            <span className="text-[10px] font-mono text-cosmic-text/70 text-center leading-tight">{pathway.title}</span>
          </button>
        ))}
      </div>
    </GlassCard>
  );
}

// ─── Quick Actions Grid ───────────────────────────────────────────────────────
function QuickActionsCard({ onNavigate }: { onNavigate: (path: string) => void }) {
  const navigate = useNavigate();
  
  const actions = [
    { icon: BookOpen, label: "Create", path: "/create", color: "from-cosmic-terracotta to-cosmic-gold" },
    { icon: Users, label: "Connect", path: "/relationships", color: "from-cosmic-gold to-cosmic-terracotta" },
    { icon: Target, label: "Quest", path: "/quest-grounds", color: "from-cosmic-terracotta/70 to-cosmic-gold/70" },
    { icon: Globe, label: "Explore", path: "/kingdom", color: "from-cosmic-gold/70 to-cosmic-terracotta/70" },
  ];

  return (
    <GlassCard className="p-5">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-cosmic-gold/10">
        <Zap size={16} className="text-cosmic-gold" />
        <span className="font-orbitron text-xs tracking-wider text-cosmic-gold uppercase">Meaningful Actions</span>
      </div>
      
      <div className="grid grid-cols-2 gap-2">
        {actions.map((action, idx) => (
          <button
            key={idx}
            onClick={() => navigate(action.path)}
            className={`p-4 rounded-xl bg-gradient-to-br ${action.color} bg-opacity-10 border border-cosmic-gold/10 hover:border-cosmic-gold/30 transition-all text-left group`}
          >
            <action.icon size={20} className="text-cosmic-gold mb-2 group-hover:scale-110 transition-transform" />
            <p className="text-[10px] font-mono text-cosmic-text/70">{action.label}</p>
          </button>
        ))}
      </div>
    </GlassCard>
  );
}

// ─── MAIN COMPONENT ──────────────────────────────────────────────────────────
export default function KingdomConsole() {
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  
  const { data: creations } = useFeedCreations();
  const { data: activityStats } = useDashboardActivityStats(profile?.user_id);
  const { data: notificationRows = [], unreadCount } = useNotifications();
  const { data: userAchievements = [] } = useUserAchievements(profile?.user_id);
  const { data: allAchievements = [] } = useAllAchievements();
  const { data: leaderboard } = useLeaderboard(profile?.user_id);

  const [loginStreak, setLoginStreak] = useState(0);
  const [greeting, setGreeting] = useState("");

  useEffect(() => {
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good Morning");
    else if (hour < 17) setGreeting("Good Afternoon");
    else setGreeting("Good Evening");
  }, []);

  useEffect(() => {
    if (!profile?.user_id) return;
    const updateStreak = async () => {
      try {
        const { data, error } = await supabase.rpc("update_login_streak", { p_user_id: profile.user_id });
        if (!error && data !== null) setLoginStreak(data as number);
      } catch {
        // Silently fail
      }
    };
    updateStreak();
  }, [profile?.user_id]);

  const handleQuestClick = useCallback((questId: string) => {
    navigate(`/quest-grounds/${questId}`);
  }, [navigate]);

  const handleSignOut = useCallback(async () => {
    setMobileMenuOpen(false);
    await signOut();
    navigate("/login");
  }, [signOut, navigate]);

  const myXp = leaderboard?.myEntry?.points ?? 0;
  const myLevel = myXp > 0 ? Math.floor(myXp / 500) + 1 : 0;

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg overflow-x-hidden">
        <BackgroundStars />
        <FloatingOrbs />

        {/* Header */}
        <header className="relative z-20 mx-6 mt-6">
          <GlassCard className="px-6 py-3">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl text-cosmic-text/60 hover:text-cosmic-gold hover:bg-white/[0.03] transition-all"
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </button>
              
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 animate-ping" />
                  <div className="absolute inset-0 rounded-full border border-cosmic-gold/30 animate-spin-slow" />
                  <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                    <Crown size={16} className="text-cosmic-space" />
                  </div>
                </div>
                <div>
                  <span className="font-orbitron font-bold text-lg gradient-text">
                    KINGDOM CONSOLE
                  </span>
                  <p className="text-[8px] text-cosmic-text/40 font-mono tracking-wider flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
                    Level {myLevel} Guardian
                    <span className="w-1 h-1 rounded-full bg-cosmic-gold animate-pulse" />
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right hidden sm:block">
                  <p className="text-[10px] text-cosmic-text/60">{greeting}, {profile?.display_name || profile?.username}</p>
                  <p className="text-[8px] text-cosmic-text/30 font-mono">
                    {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                  </p>
                </div>
                <div className="relative group">
                  <div className="w-10 h-10 rounded-full glass-morphism overflow-hidden cursor-pointer group-hover:scale-105 transition-transform duration-300">
                    {profile?.avatar_url ? (
                      <img src={profile.avatar_url} className="w-full h-full object-cover" alt="avatar" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30">
                        <span className="font-orbitron font-bold text-cosmic-gold text-sm">
                          {profile?.username?.[0]?.toUpperCase()}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </GlassCard>
        </header>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50">
            <div className="absolute inset-0 bg-cosmic-space/80 backdrop-blur-sm" onClick={() => setMobileMenuOpen(false)} />
            <div className="absolute left-0 top-0 bottom-0 w-72 max-w-[80vw] bg-cosmic-space border-r border-cosmic-gold/10 p-4 overflow-y-auto">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-cosmic-gold/10">
                <span className="font-orbitron text-sm font-bold gradient-text">Menu</span>
                <button onClick={() => setMobileMenuOpen(false)} className="p-2 rounded-xl text-cosmic-text/60 hover:text-cosmic-gold transition-colors">
                  <X size={18} />
                </button>
              </div>
              <div className="space-y-1">
                {[
                  { icon: Crown, label: "Kingdom", path: "/kingdom" },
                  { icon: Home, label: "Sanctuary", path: "/home" },
                  { icon: User, label: "Journey", path: "/journey" },
                  { icon: Heart, label: "Relationships", path: "/relationships" },
                  { icon: BookOpen, label: "Creations", path: "/creations" },
                  { icon: Target, label: "Quests", path: "/quest-grounds" },
                  { icon: Bell, label: "Council Messages", path: "/notifications", badge: unreadCount },
                ].map((item) => (
                  <button
                    key={item.label}
                    onClick={() => { navigate(item.path); setMobileMenuOpen(false); }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-cosmic-text/60 hover:text-cosmic-text hover:bg-white/[0.03] transition-all min-h-[44px]"
                  >
                    <item.icon size={18} />
                    <span className="font-mono text-sm tracking-wide">{item.label}</span>
                    {"badge" in item && item.badge ? (
                      <span className="ml-auto text-[9px] px-1.5 py-0.5 rounded-full bg-cosmic-terracotta/30 text-cosmic-terracotta">
                        {item.badge}
                      </span>
                    ) : null}
                  </button>
                ))}
                <div className="pt-2 mt-2 border-t border-cosmic-gold/10">
                  <button
                    onClick={() => { navigate("/settings"); setMobileMenuOpen(false); }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-cosmic-text/60 hover:text-cosmic-text transition-all min-h-[44px]"
                  >
                    <Settings size={18} />
                    <span className="font-mono text-sm tracking-wide">Settings</span>
                  </button>
                  <button
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-cosmic-terracotta/80 hover:text-cosmic-terracotta hover:bg-cosmic-terracotta/10 transition-all min-h-[44px]"
                  >
                    <LogOut size={18} />
                    <span className="font-mono text-sm tracking-wide">Sign Out</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-28 lg:pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* LEFT COLUMN */}
            <aside className="lg:col-span-3 space-y-4">
              <KingdomStatusCard profile={profile} />
              
              <QuickActionsCard onNavigate={navigate} />
            </aside>

            {/* CENTER COLUMN */}
            <main className="lg:col-span-6 space-y-4">
              {/* Welcome Banner */}
              <GlassCard className="p-6" glow>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-orbitron text-2xl font-bold text-cosmic-text mb-2">
                      {greeting}, {profile?.display_name || profile?.username}
                    </h2>
                    <p className="text-cosmic-text/60 text-sm mb-4">
                      Your kingdom awaits. What will you accomplish today?
                    </p>
                    <div className="flex gap-2">
                      <GlassButton variant="gradient" onClick={() => navigate("/create")} className="text-xs py-1.5">
                        <BookOpen size={12} /> Create
                      </GlassButton>
                      <GlassButton variant="secondary" onClick={() => navigate("/quest-grounds")} className="text-xs py-1.5">
                        <Target size={12} /> View Quests
                      </GlassButton>
                    </div>
                  </div>
                </div>
              </GlassCard>

              {/* Daily Purpose */}
              <DailyPurposeCard quests={[]} onQuestClick={handleQuestClick} />

              {/* Who Can I Help */}
              <WhoCanIHelpCard onNavigate={navigate} />
            </main>

            {/* RIGHT COLUMN */}
            <aside className="lg:col-span-3 space-y-4">
              <CouncilMessagesCard 
                notifications={notificationRows} 
                onViewAll={() => navigate("/notifications")}
              />
              
              <GrowthPathwaysCard onNavigate={navigate} />

              {/* Daily Wisdom */}
              <GlassCard className="p-4 text-center">
                <Sparkles size={14} className="text-cosmic-gold mx-auto mb-2 opacity-60" />
                <p className="font-orbitron text-[9px] italic text-cosmic-text/60 leading-relaxed">
                  "The kingdom grows stronger with every act of kindness."
                </p>
                <p className="font-mono text-[7px] tracking-wider text-cosmic-gold/40 mt-2">
                  — House of Ravana Wisdom
                </p>
              </GlassCard>
            </aside>
          </div>
        </div>

        {/* Mobile Bottom Navigation */}
        <nav className="lg:hidden fixed inset-x-0 bottom-0 z-50 safe-area-pb">
          <div className="mx-3 mb-3 rounded-2xl border border-cosmic-gold/15 bg-[#0B0C10]/90 backdrop-blur-xl">
            <div className="flex items-center justify-around py-2">
              {[
                { icon: Crown, label: "Console", path: "/dashboard" },
                { icon: Home, label: "Sanctuary", path: "/home" },
                { icon: Target, label: "Quests", path: "/quest-grounds" },
                { icon: Bell, label: "Council", path: "/notifications", badge: unreadCount },
                { icon: User, label: "Journey", path: "/journey" },
              ].map((item) => (
                <button
                  key={item.label}
                  onClick={() => navigate(item.path)}
                  className={`relative flex flex-col items-center justify-center gap-0.5 w-14 h-14 rounded-xl transition-colors`}
                >
                  <item.icon size={20} className="text-cosmic-text/60" />
                  <span className="text-[8px] font-mono tracking-wider text-cosmic-text/60">{item.label}</span>
                  {"badge" in item && item.badge ? (
                    <span className="absolute -top-1 right-1 min-w-[14px] h-3.5 flex items-center justify-center rounded-full bg-cosmic-terracotta text-[7px] font-mono text-white px-1">{item.badge}</span>
                  ) : null}
                </button>
              ))}
            </div>
          </div>
        </nav>
      </div>
    </MotionWrapper>
  );
}