import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useHappiness } from "@/contexts/HappinessContext";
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
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cosmic-gold/20 to-cosmic-terracotta/20 
          border border-cosmic-gold/30 flex items-center justify-center mx-auto mb-3">
          <Sparkles size={24} className="text-cosmic-gold" />
        </div>
        <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-1">
          How do you feel today?
        </h3>
        <p className="text-xs text-cosmic-text/50">
          Your sanctuary adapts to how you feel. Be honest — there's no wrong answer.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {moods.map(([mood, data], i) => (
          <motion.button
            key={mood}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.03 }}
            onClick={() => onSelect(mood)}
            className="relative p-3 rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 
              hover:border-cosmic-gold/30 hover:bg-cosmic-space/30 transition-all duration-300
              text-left group"
          >
            <span className="text-xl mb-1 block">{data.icon}</span>
            <div className="text-xs font-semibold text-cosmic-text group-hover:text-cosmic-gold transition-colors">
              {data.label.split(" ")[0]}
            </div>
            <p className="text-[10px] text-cosmic-text/40 mt-0.5 line-clamp-1">
              {data.description}
            </p>
            <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-cosmic-gold/0 to-cosmic-terracotta/0 
              group-hover:from-cosmic-gold/5 group-hover:to-cosmic-terracotta/5 transition-all duration-300" />
          </motion.button>
        ))}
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
  const navigate = useNavigate();

  return (
    <div className="space-y-4">
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 mb-2">
          <span className="text-2xl">{moodData.icon}</span>
          <span className="text-lg font-orbitron font-bold text-cosmic-text">{moodData.label.split(" ")[0]}</span>
        </div>
        <p className="text-sm text-cosmic-text/70 mb-1">{moodData.description}</p>
        <p className="text-xs text-cosmic-text/50">What would help you right now?</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {moodData.intents.map((intent, i) => {
          const details = INTENT_DETAILS[intent];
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
              className="flex items-center gap-3 p-3 rounded-xl bg-cosmic-space/20 border border-cosmic-gold/10 
                hover:border-cosmic-gold/30 hover:bg-cosmic-space/30 transition-all duration-300 text-left group"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cosmic-gold/10 to-cosmic-terracotta/10 
                border border-cosmic-gold/20 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                <span className="text-lg">{details.icon}</span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold text-cosmic-text group-hover:text-cosmic-gold transition-colors">
                  {details.label}
                </div>
                <p className="text-[10px] text-cosmic-text/40">{details.description}</p>
              </div>
              <ChevronRight size={14} className="text-cosmic-text/30 group-hover:text-cosmic-gold 
                group-hover:translate-x-1 transition-all shrink-0" />
            </motion.button>
          );
        })}
      </div>

      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-xs text-cosmic-text/40 hover:text-cosmic-text/70 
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

  if (!moodResponse) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative rounded-2xl bg-gradient-to-br ${moodResponse.adaptiveTheme.gradient} 
        border border-cosmic-gold/20 p-5 overflow-hidden`}
    >
      {/* Ambient glow */}
      <div className={`absolute -top-10 -right-10 w-32 h-32 rounded-full bg-gradient-to-br 
        from-cosmic-gold/10 to-cosmic-terracotta/10 blur-3xl`} />

      <div className="relative z-10">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-cosmic-space/20 border border-cosmic-gold/20 
              flex items-center justify-center text-2xl">
              {moodData.icon}
            </div>
            <div>
              <h3 className="text-base font-orbitron font-bold text-cosmic-text">
                {moodResponse.greeting}
              </h3>
              <p className="text-xs text-cosmic-text/60">
                Feeling {moodData.label.split(" ")[0].toLowerCase()}
                {intent && ` · Want to ${INTENT_DETAILS[intent].label.split(" ")[0].toLowerCase()}`}
              </p>
            </div>
          </div>
          <button
            onClick={onChangeMood}
            className="p-1.5 rounded-lg bg-cosmic-space/20 border border-cosmic-gold/10 
              text-cosmic-text/40 hover:text-cosmic-text/70 transition-all"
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
          <p className="text-[10px] font-orbitron text-cosmic-text/40 tracking-wider uppercase mb-2">
            Suggested for you
          </p>
          {moodResponse.recommendedActions.map((action, i) => (
            <motion.button
              key={action}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 + i * 0.05 }}
              className="w-full flex items-center gap-2.5 p-2.5 rounded-lg bg-cosmic-space/20 
                border border-cosmic-gold/10 hover:border-cosmic-gold/30 hover:bg-cosmic-space/30 
                transition-all text-left group"
            >
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-cosmic-gold/20 to-cosmic-terracotta/20 
                flex items-center justify-center shrink-0">
                <ArrowRight size={10} className={`${moodResponse.adaptiveTheme.accent}`} />
              </div>
              <span className="text-xs text-cosmic-text/70 group-hover:text-cosmic-text transition-colors">
                {action}
              </span>
            </motion.button>
          ))}
        </div>

        {/* Quick Links */}
        <div className="flex items-center gap-2 mt-4 pt-3 border-t border-cosmic-gold/10">
          {intent && (
            <button
              onClick={() => navigate(INTENT_DETAILS[intent].route)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cosmic-gold/10 
                border border-cosmic-gold/20 text-cosmic-gold text-[10px] font-orbitron 
                hover:bg-cosmic-gold/20 transition-all"
            >
              Go to {INTENT_DETAILS[intent].label.split(" ")[0]}
              <ArrowRight size={10} />
            </button>
          )}
          <button
            onClick={onChangeIntent}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cosmic-space/20 
              border border-cosmic-gold/10 text-cosmic-text/50 text-[10px] font-orbitron 
              hover:border-cosmic-gold/30 transition-all"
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