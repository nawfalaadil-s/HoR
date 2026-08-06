/**
 * Cassie Page - AI Companion with Living Memory
 * Enhanced with Living Experience Engine
 */

import { useAuth } from "@/contexts/AuthContext";
import { useLivingDashboard, useCassieMemories } from "@/hooks/useLivingEngine";
import { MessageCircle, Sparkles, BookOpen } from "lucide-react";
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
            className="p-4 rounded-xl bg-cosmic-space/40 border border-cosmic-gold/10 hover:border-cosmic-gold/30 transition-all duration-300"
          >
            <div className="flex items-start justify-between mb-2">
              <div>
                <h3 className="text-sm font-semibold text-cosmic-text mb-1">{memory.title}</h3>
                <p className="text-xs text-cosmic-text/60">{memory.description}</p>
              </div>
              <span className="px-2 py-1 rounded-full text-xs font-mono bg-cosmic-gold/10 text-cosmic-gold border border-cosmic-gold/20">
                {memory.type_display}
              </span>
            </div>
            <div className="text-xs text-cosmic-text/40 font-mono mt-2">
              {new Date(memory.occurred_at).toLocaleDateString()}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CassiePage() {
  const { user } = useAuth();
  const { data: dashboard } = useLivingDashboard();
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
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center">
              <MessageCircle size={24} className="text-cosmic-space" />
            </div>
            <div>
              <h1 className="text-3xl font-orbitron font-bold bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent">
                CASSIE
              </h1>
              <p className="text-xs text-cosmic-text/40 font-mono">
                Your AI companion in the kingdom
              </p>
            </div>
          </div>

          {/* Cassie Memories */}
          <CassieMemoriesSection memories={memories || []} />

          {/* Chat placeholder - existing chat functionality */}
          <div className="cosmic-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles size={20} className="text-cosmic-gold" />
              <h2 className="text-lg font-orbitron font-bold text-cosmic-text">CHAT WITH CASSIE</h2>
            </div>
            <p className="text-sm text-cosmic-text/60 mb-4">
              Cassie is here to guide you, answer questions, and support your journey through the kingdom.
            </p>
            {/* Existing chat component would go here */}
          </div>
        </main>
      </div>
    </MotionWrapper>
  );
}