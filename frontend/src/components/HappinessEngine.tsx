// Developer: Nawfal Aadil S (Co-Founder)
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useHappiness } from "@/context/HappinessContext";
import type { Mood, Intent } from "@/types/happiness";
import { MOOD_INTENT_MAP, INTENT_DETAILS } from "@/types/happiness";
import {
  Sparkles, Heart, Zap, Brain, Sun, Moon, ArrowRight,
  ChevronRight, Smile, RefreshCw
} from "lucide-react";

// ─── Mood Selection Grid ───────────────────────────────────────────────────────
function MoodSelector({ onSelect }: { onSelect: (mood: Mood) => void }) {
  const moods = Object.entries(MOOD_INTENT_MAP) as [Mood, typeof MOOD_INTENT_MAP[Mood]][];

  return (
    <div className="space-y-4">
      <div className="text-center">
        <div className="w-12 h-12 rounded-2xl bg-cosmic-gold/20
          border border-border flex items-center justify-center mx-auto mb-3">
          <Sparkles size={24} className="text-cosmic-gold" />
        </div>
        <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-1">
          How do you feel today?
        </h3>
        <p className="text-xs text-muted-foreground">
          Your sanctuary adapts to how you feel. Be honest — there's no wrong answer.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {moods.map(([mood, data], i) => {
          const MoodIcon = data.icon;
          return (
            <motion.button
              key={mood}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => onSelect(mood)}
              className="relative p-3 rounded-xl bg-cosmic-space/20 border border-border
                hover:border-border hover:bg-card transition-colors duration-300
                text-left group"
            >
              <MoodIcon size={20} className="text-cosmic-gold mb-1 block" aria-hidden="true" />
              <div className="text-xs font-semibold text-cosmic-text group-hover:text-cosmic-gold transition-colors">
                {data.label.split(" ")[0]}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
                {data.description}
              </p>
              <div className="absolute inset-0 rounded-xl bg-cosmic-gold/0
                group-hover:bg-cosmic-gold/5 transition-colors duration-300" />
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Intent Selection ──────────────────────────────────────────────────────────
function IntentSelector({ 
  mood, 
  onSelect, 
  onBack 
}: { 
  mood: Mood; 
  onSelect: (intent: Intent) => void;
  onBack: () => void;
}) {
  const moodData = MOOD_INTENT_MAP[mood];
  const MoodIcon = moodData.icon;
  const navigate = useNavigate();

  return (
    <div className="space-y-4">
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <MoodIcon size={24} className="text-cosmic-gold" aria-hidden="true" />
          <span className="text-lg font-orbitron font-bold text-cosmic-text">{moodData.label.split(" ")[0]}</span>
        </div>
        <p className="text-sm text-cosmic-text/70 mb-1">{moodData.description}</p>
        <p className="text-xs text-muted-foreground">What would help you right now?</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {moodData.intents.map((intent, i) => {
          const details = INTENT_DETAILS[intent];
          const IntentIcon = details.icon;
          return (
            <motion.button
              key={intent}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              onClick={() => {
                onSelect(intent);
                navigate(details.route);
              }}
              className="flex items-center gap-3 p-3 rounded-xl bg-cosmic-space/20 border border-border
                hover:border-border hover:bg-card transition-colors duration-300 text-left group"
            >
              <div className="w-10 h-10 rounded-xl bg-cosmic-gold/10
                border border-border flex items-center justify-center shrink-0">
                <IntentIcon size={18} className="text-cosmic-gold" aria-hidden="true" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-cosmic-text group-hover:text-cosmic-gold transition-colors">
                  {details.label}
                </div>
                <p className="text-xs text-muted-foreground">{details.description}</p>
              </div>
              <ChevronRight size={14} className="text-muted-foreground group-hover:text-cosmic-gold transition-colors shrink-0" />
            </motion.button>
          );
        })}
      </div>

      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-cosmic-text/70
          transition-colors mx-auto"
      >
        <RefreshCw size={12} />
        Choose a different feeling
      </button>
    </div>
  );
}

// ─── Mood Confirmation & Adaptive View ─────────────────────────────────────────
function MoodConfirmation({ 
  mood, 
  intent, 
  onChangeMood, 
  onChangeIntent 
}: { 
  mood: Mood; 
  intent: Intent | null; 
  onChangeMood: () => void;
  onChangeIntent: () => void;
}) {
  const { moodResponse } = useHappiness();
  const navigate = useNavigate();
  const moodData = MOOD_INTENT_MAP[mood];
  const MoodIcon = moodData.icon;

  if (!moodResponse) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative rounded-2xl ${moodResponse.adaptiveTheme.gradient}
        border border-border p-5 overflow-hidden`}
    >
      <div className="relative z-10">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-cosmic-space/20 border border-border
              flex items-center justify-center">
              <MoodIcon size={24} className={moodResponse.adaptiveTheme.accent} aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-base font-orbitron font-bold text-cosmic-text">
                {moodResponse.greeting}
              </h3>
              <p className="text-xs text-muted-foreground">
                Feeling {moodData.label.split(" ")[0].toLowerCase()}
                {intent && ` · Want to ${INTENT_DETAILS[intent].label.split(" ")[0].toLowerCase()}`}
              </p>
            </div>
          </div>
          <button
            onClick={onChangeMood}
            className="p-1.5 rounded-lg bg-cosmic-space/20 border border-border
              text-muted-foreground hover:text-cosmic-text/70 transition-colors"
            title="Change how you feel"
          >
            <RefreshCw size={14} />
          </button>
        </div>

        <p className="text-sm text-cosmic-text/70 mb-4">
          {moodResponse.suggestion}
        </p>

        {/* Recommended Actions */}
        <div className="space-y-1.5">
          <p className="text-xs font-sans text-muted-foreground   mb-2">
            Suggested for you
          </p>
          {moodResponse.recommendedActions.map((action, i) => {
            const lower = action.toLowerCase();
            const targetRoute = lower.includes("cassie") || lower.includes("talk") || lower.includes("chat")
              ? "/cassie-guide"
              : lower.includes("creat") || lower.includes("write") || lower.includes("share")
                ? "/creations"
                : lower.includes("guild") || lower.includes("friend") || lower.includes("connect") || lower.includes("help")
                  ? "/guilds"
                  : lower.includes("game") || lower.includes("play")
                    ? "/games"
                    : lower.includes("reflect") || lower.includes("breathe") || lower.includes("rest")
                      ? "/time-well-spent"
                      : "/explore";
            return (
            <motion.button
              key={action}
              type="button"
              onClick={() => navigate(targetRoute)}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + i * 0.05 }}
              className="w-full flex items-center gap-2.5 p-2.5 rounded-lg bg-cosmic-space/20 
                border border-border hover:border-border hover:bg-card
                transition-colors text-left group"
            >
              <div className="w-6 h-6 rounded-full bg-cosmic-gold/20
                flex items-center justify-center shrink-0">
                <ArrowRight size={10} className={`${moodResponse.adaptiveTheme.accent}`} />
              </div>
              <span className="text-xs text-cosmic-text/70 group-hover:text-cosmic-text transition-colors">
                {action}
              </span>
            </motion.button>
            );
          })}
        </div>

        {/* Quick Links */}
        <div className="flex items-center gap-2 mt-4 pt-3 border-t border-border">
          {intent && (
            <button
              onClick={() => navigate(INTENT_DETAILS[intent].route)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cosmic-gold/10 
                border border-border text-cosmic-gold text-xs font-sans
                hover:bg-cosmic-gold/20 transition-colors"
            >
              Go to {INTENT_DETAILS[intent].label.split(" ")[0]}
              <ArrowRight size={10} />
            </button>
          )}
          <button
            onClick={onChangeIntent}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cosmic-space/20 
              border border-border text-muted-foreground text-xs font-sans
              hover:border-border transition-colors"
          >
            Change intention
          </button>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Happiness Engine ─────────────────────────────────────────────────────
export default function HappinessEngine() {
  const { moodState, setMood, setIntent, clearMood, hasActiveMood } = useHappiness();
  const [step, setStep] = useState<"mood" | "intent" | "done">("mood");

  // Reset to mood selection when no mood
  useEffect(() => {
    if (!hasActiveMood) {
      setStep("mood");
    }
  }, [hasActiveMood]);

  const handleMoodSelect = (mood: Mood) => {
    setMood(mood);
    setStep("intent");
  };

  const handleIntentSelect = (intent: Intent) => {
    setIntent(intent);
    setStep("done");
  };

  const handleBackToMood = () => {
    clearMood();
    setStep("mood");
  };

  const handleBackToIntent = () => {
    setIntent(null);
    setStep("intent");
  };

  const handleReset = () => {
    clearMood();
    setStep("mood");
  };

  return (
    <div className="w-full">
      <AnimatePresence mode="wait">
        {step === "mood" && (
          <motion.div
            key="mood"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <MoodSelector onSelect={handleMoodSelect} />
          </motion.div>
        )}

        {step === "intent" && moodState.currentMood && (
          <motion.div
            key="intent"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <IntentSelector
              mood={moodState.currentMood}
              onSelect={handleIntentSelect}
              onBack={handleBackToMood}
            />
          </motion.div>
        )}

        {step === "done" && moodState.currentMood && (
          <motion.div
            key="done"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <MoodConfirmation
              mood={moodState.currentMood}
              intent={moodState.currentIntent}
              onChangeMood={handleReset}
              onChangeIntent={handleBackToIntent}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}