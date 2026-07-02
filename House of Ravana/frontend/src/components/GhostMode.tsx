import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import {
  Moon, Sun, Shield, Heart, Sparkles, BookOpen, Users,
  Bell, X, CheckCircle2, Settings, Zap, Eye, EyeOff,
  Clock, Focus, Smile
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { MotionWrapper } from "@/components/MotionWrapper";

interface GhostModeSettings {
  hide_social_pressure: boolean;
  hide_comparison_metrics: boolean;
  reduce_distractions: boolean;
  silence_non_essential: boolean;
  highlight_quests: boolean;
  highlight_friends: boolean;
  highlight_cassie: boolean;
  highlight_journey: boolean;
}

export default function GhostMode() {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [isActive, setIsActive] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [sessionStart, setSessionStart] = useState<Date | null>(null);
  const [duration, setDuration] = useState(0);
  const [settings, setSettings] = useState<GhostModeSettings>({
    hide_social_pressure: true,
    hide_comparison_metrics: true,
    reduce_distractions: true,
    silence_non_essential: true,
    highlight_quests: true,
    highlight_friends: true,
    highlight_cassie: true,
    highlight_journey: true,
  });

  // Timer for session duration
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isActive && sessionStart) {
      interval = setInterval(() => {
        setDuration(Math.floor((Date.now() - sessionStart.getTime()) / 1000 / 60));
      }, 60000); // Update every minute
    }
    return () => clearInterval(interval);
  }, [isActive, sessionStart]);

  const toggleGhostMode = () => {
    if (isActive) {
      // Ending session
      setIsActive(false);
      setSessionStart(null);
      setDuration(0);
    } else {
      // Starting session
      setIsActive(true);
      setSessionStart(new Date());
      setDuration(0);
    }
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h ${mins}m`;
    }
    return `${mins}m`;
  };

  const updateSetting = (key: keyof GhostModeSettings) => {
    setSettings(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  if (isActive) {
    return (
      <MotionWrapper>
        <div className="fixed inset-0 z-50 bg-cosmic-space/95 backdrop-blur-xl">
          <BackgroundStars />
          <FloatingOrbs />
          
          <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
            <GlassCard className="p-8 max-w-2xl w-full" glow>
              {/* Active Ghost Mode Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="absolute inset-0 rounded-full bg-cosmic-gold/20 animate-ping" />
                    <div className="relative w-12 h-12 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
                      <Moon size={24} className="text-cosmic-space" />
                    </div>
                  </div>
                  <div>
                    <h2 className="text-xl font-orbitron font-bold text-cosmic-text">
                      Ghost Mode Active
                    </h2>
                    <p className="text-xs text-cosmic-text/40 font-mono">
                      {formatDuration(duration)} of focused peace
                    </p>
                  </div>
                </div>
                <button
                  onClick={toggleGhostMode}
                  className="p-3 rounded-xl bg-cosmic-terracotta/10 border border-cosmic-terracotta/20 text-cosmic-terracotta hover:bg-cosmic-terracotta/20 transition-all"
                  title="Exit Ghost Mode"
                >
                  <Sun size={20} />
                </button>
              </div>

              {/* What's Hidden */}
              <div className="mb-6">
                <h3 className="text-sm font-orbitron text-cosmic-gold uppercase tracking-wider mb-3">
                  What's Hidden
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {settings.hide_social_pressure && (
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-cosmic-space/30">
                      <EyeOff size={14} className="text-cosmic-text/40" />
                      <span className="text-xs text-cosmic-text/60">Social pressure</span>
                    </div>
                  )}
                  {settings.hide_comparison_metrics && (
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-cosmic-space/30">
                      <EyeOff size={14} className="text-cosmic-text/40" />
                      <span className="text-xs text-cosmic-text/60">Comparison metrics</span>
                    </div>
                  )}
                  {settings.reduce_distractions && (
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-cosmic-space/30">
                      <EyeOff size={14} className="text-cosmic-text/40" />
                      <span className="text-xs text-cosmic-text/60">Distractions</span>
                    </div>
                  )}
                  {settings.silence_non_essential && (
                    <div className="flex items-center gap-2 p-2 rounded-lg bg-cosmic-space/30">
                      <EyeOff size={14} className="text-cosmic-text/40" />
                      <span className="text-xs text-cosmic-text/60">Non-essential updates</span>
                    </div>
                  )}
                </div>
              </div>

              {/* What's Highlighted */}
              <div className="mb-6">
                <h3 className="text-sm font-orbitron text-cosmic-gold uppercase tracking-wider mb-3">
                  What's Highlighted
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {settings.highlight_quests && (
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-cosmic-gold/5 border border-cosmic-gold/20">
                      <Target size={16} className="text-cosmic-gold" />
                      <span className="text-sm text-cosmic-text">Your quests</span>
                    </div>
                  )}
                  {settings.highlight_friends && (
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-cosmic-terracotta/5 border border-cosmic-terracotta/20">
                      <Users size={16} className="text-cosmic-terracotta" />
                      <span className="text-sm text-cosmic-text">Close friends</span>
                    </div>
                  )}
                  {settings.highlight_cassie && (
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-blue-400/5 border border-blue-400/20">
                      <Sparkles size={16} className="text-blue-400" />
                      <span className="text-sm text-cosmic-text">Cassie's guidance</span>
                    </div>
                  )}
                  {settings.highlight_journey && (
                    <div className="flex items-center gap-2 p-3 rounded-lg bg-purple-400/5 border border-purple-400/20">
                      <BookOpen size={16} className="text-purple-400" />
                      <span className="text-sm text-cosmic-text">Your journey</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Peaceful Message */}
              <div className="text-center p-6 rounded-xl bg-cosmic-gold/5 border border-cosmic-gold/10">
                <Heart size={32} className="text-cosmic-gold/40 mx-auto mb-3" />
                <p className="text-sm text-cosmic-text/60 italic mb-2">
                  "In peace, we find clarity. In focus, we find purpose."
                </p>
                <p className="text-xs text-cosmic-text/40">
                  Take your time. Breathe deeply. This is your sanctuary.
                </p>
              </div>

              {/* Quick Actions */}
              <div className="mt-6 grid grid-cols-3 gap-2">
                <GlassButton
                  variant="secondary"
                  onClick={() => navigate("/quest-grounds")}
                  className="text-xs"
                >
                  <Target size={14} />
                  Quests
                </GlassButton>
                <GlassButton
                  variant="secondary"
                  onClick={() => navigate("/relationships")}
                  className="text-xs"
                >
                  <Users size={14} />
                  Friends
                </GlassButton>
                <GlassButton
                  variant="secondary"
                  onClick={() => navigate("/cassie")}
                  className="text-xs"
                >
                  <Sparkles size={14} />
                  Cassie
                </GlassButton>
              </div>
            </GlassCard>
          </div>
        </div>
      </MotionWrapper>
    );
  }

  // Normal mode - show toggle
  return (
    <div className="fixed bottom-24 right-6 z-40">
      {/* Settings Panel */}
      {showSettings && (
        <MotionWrapper>
          <GlassCard className="p-4 mb-3 w-80">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-orbitron text-cosmic-gold uppercase tracking-wider">
                Ghost Mode Settings
              </h3>
              <button
                onClick={() => setShowSettings(false)}
                className="p-1 rounded-lg hover:bg-cosmic-gold/10 transition-colors"
              >
                <X size={16} className="text-cosmic-text/60" />
              </button>
            </div>

            <div className="space-y-2">
              {Object.entries(settings).map(([key, value]) => (
                <div
                  key={key}
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-cosmic-gold/5"
                >
                  <span className="text-xs text-cosmic-text/70 capitalize">
                    {key.replace(/_/g, ' ')}
                  </span>
                  <button
                    onClick={() => updateSetting(key as keyof GhostModeSettings)}
                    className={`p-1.5 rounded-lg transition-all ${
                      value
                        ? 'bg-cosmic-gold/20 text-cosmic-gold'
                        : 'bg-cosmic-space/30 text-cosmic-text/40'
                    }`}
                  >
                    {value ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                </div>
              ))}
            </div>

            <div className="mt-3 pt-3 border-t border-cosmic-gold/10">
              <p className="text-[10px] text-cosmic-text/40 italic">
                Ghost Mode preserves your quest streaks and helps you focus on what matters.
              </p>
            </div>
          </GlassCard>
        </MotionWrapper>
      )}

      {/* Toggle Button */}
      <button
        onClick={() => setShowSettings(!showSettings)}
        className="mb-2 w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-cosmic-space/80 border border-cosmic-gold/20 text-cosmic-text/60 hover:text-cosmic-gold hover:border-cosmic-gold/40 transition-all backdrop-blur-xl"
        title="Ghost Mode Settings"
      >
        <Settings size={18} />
      </button>

      <button
        onClick={toggleGhostMode}
        className="w-full flex items-center justify-center gap-2 p-4 rounded-xl bg-gradient-to-br from-cosmic-terracotta/20 to-cosmic-gold/20 border border-cosmic-gold/30 text-cosmic-gold hover:border-cosmic-gold/50 transition-all backdrop-blur-xl"
        title="Enter Ghost Mode"
      >
        <Moon size={20} />
        <span className="text-sm font-orbitron">Ghost Mode</span>
      </button>
    </div>
  );
}