/**
 * Cassie Page - AI Companion with Living Memory
 * @route /cassie
 * Enhanced with the Living Experience Engine for memory and companion insights.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useNavigate } from "react-router-dom";
import { useLivingDashboard, useCassieMemories } from "@/hooks/useLivingEngine";
import { MessageCircle, Sparkles, BookOpen, ArrowRight, ShieldCheck } from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";

function CassieMemoriesSection({ memories }: { memories: any[] }) {
  if (!memories || memories.length === 0) return null;

  return (
    <div className="cosmic-card p-6 mb-6">
      <div className="flex items-center gap-2 mb-4">
        <BookOpen size={20} className="text-cosmic-gold" />
        <h2 className="text-lg font-orbitron font-bold text-cosmic-text">YOUR MEMORIES WITH CASSIE</h2>
      </div>

      <div className="space-y-3">
        {memories.slice(0, 5).map((memory) => (
          <div 
            key={memory.id}
            className="p-4 rounded-xl bg-card border border-border hover:border-border transition-all duration-300"
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="text-sm font-semibold text-cosmic-text mb-1">{memory.title}</h3>
                <p className="text-xs text-muted-foreground">{memory.description}</p>
              </div>
              <span className="px-2 py-1 rounded-full text-xs font-sans tabular-nums bg-cosmic-gold/10 text-cosmic-gold border border-border">
                {memory.type_display}
              </span>
            </div>
            <div className="text-xs text-muted-foreground font-sans tabular-nums mt-2">
              {new Date(memory.occurred_at).toLocaleDateString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CassiePage() {
  const navigate = useNavigate();
  const { data: dashboard, isLoading, isError, refetch } = useLivingDashboard();
  const memories = useCassieMemories(dashboard?.dashboard);

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg">
        <div className="stars-container">
          <div className="star" /><div className="star" /><div className="star" />
        </div>

        <main className="max-w-4xl mx-auto px-4 py-8 relative z-10">
          {/* Header */}
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-cosmic-terracotta flex items-center justify-center">
              <MessageCircle size={24} className="text-cosmic-space" />
            </div>
            <div>
              <h1 className="text-3xl font-orbitron font-bold    text-cosmic-text ">
                CASSIE
              </h1>
              <p className="text-xs text-muted-foreground font-sans tabular-nums">
                Your AI companion in the kingdom
              </p>
            </div>
          </div>

          {isLoading && (
            <div className="cosmic-card p-6 mb-6 text-sm text-muted-foreground">
              Loading your memories with Cassie...
            </div>
          )}

          {isError && (
            <div className="cosmic-card p-5 mb-6 border border-red-500/30 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-red-400">Could not load stored Cassie memories.</p>
              <button
                type="button"
                onClick={() => void refetch()}
                className="px-4 py-2 rounded-xl bg-card border border-border text-xs text-cosmic-text hover:border-cosmic-gold"
              >
                Retry
              </button>
            </div>
          )}

          {/* Cassie Memories */}
          {!isLoading && <CassieMemoriesSection memories={memories || []} />}

          {/* Chat entry + honest AI disclosures */}
          <div className="cosmic-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Sparkles size={20} className="text-cosmic-gold" />
              <h2 className="text-lg font-orbitron font-bold text-cosmic-text">CHAT WITH CASSIE</h2>
            </div>
            <p className="text-sm text-muted-foreground">
              Cassie is powered by OpenAI (gpt-4o-mini) to help you navigate quests, creations, and kingdom features. Persistent chat memory is opt-in and controlled in Privacy settings.
            </p>
            <div className="p-3 rounded-xl bg-card border border-border text-xs text-muted-foreground flex items-start gap-2">
              <ShieldCheck size={16} className="text-cosmic-gold shrink-0 mt-0.5" />
              <span>
                AI Safety Notice: Cassie is an automated AI companion, not a medical professional or therapist. For crisis help in India, dial Tele-MANAS (14416) or emergency 112.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => navigate("/cassie-guide")}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cosmic-terracotta text-cosmic-space font-semibold text-sm hover:opacity-90 transition-opacity"
              >
                Open Cassie Chat
                <ArrowRight size={15} />
              </button>
              <button
                type="button"
                onClick={() => navigate("/privacy")}
                className="px-4 py-2.5 rounded-xl border border-border text-xs text-cosmic-text hover:border-cosmic-gold/50 transition-colors"
              >
                Manage Cassie Memory & Retention
              </button>
            </div>
          </div>
        </main>
      </div>
    </MotionWrapper>
  );
}