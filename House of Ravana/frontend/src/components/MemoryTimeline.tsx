/**
 * MemoryTimeline - Displays a user's living memories in a beautiful timeline.
 * Part of the Living Memory System that remembers people.
 */

import React from "react";
import type { LivingMemory, MemoryType } from "@/types";
import { getMemories } from "@/lib/memoryApi";
import "./MemoryTimeline.css";

interface MemoryTimelineProps {
  userId: string;
  onMemoryClick?: (memory: LivingMemory) => void;
}

const MEMORY_TYPE_LABELS: Record<MemoryType, string> = {
  first_friend: "First Friend",
  first_guild: "First Guild",
  first_quest: "First Quest",
  first_project: "First Project",
  first_ignition: "First Ignition",
  first_response: "First Response",
  anniversary: "Anniversary",
  meaningful_conversation: "Meaningful Conversation",
  milestone: "Milestone",
  achievement: "Achievement",
};

const MEMORY_TYPE_ICONS: Record<MemoryType, string> = {
  first_friend: "🤝",
  first_guild: "🏛️",
  first_quest: "⚔️",
  first_project: "🌱",
  first_ignition: "✨",
  first_response: "💬",
  anniversary: "🎂",
  meaningful_conversation: "💭",
  milestone: "🏆",
  achievement: "⭐",
};

export function MemoryTimeline({ userId, onMemoryClick }: MemoryTimelineProps) {
  const [memories, setMemories] = React.useState<LivingMemory[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [filter, setFilter] = React.useState<MemoryType | "all">("all");

  React.useEffect(() => {
    loadMemories();
  }, [userId, filter]);

  async function loadMemories() {
    try {
      setLoading(true);
      setError(null);
      const result = await getMemories(userId, {
        memory_type: filter === "all" ? undefined : filter,
        limit: 50,
      });
      setMemories(result.memories);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load memories");
    } finally {
      setLoading(false);
    }
  }

  function formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  }

  if (loading) {
    return (
      <div className="memory-timeline">
        <div className="loading-state">Loading memories...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="memory-timeline">
        <div className="error-state">{error}</div>
      </div>
    );
  }

  return (
    <div className="memory-timeline">
      <div className="timeline-header">
        <h2>Your Living Memories</h2>
        <p className="timeline-subtitle">
          Moments that shaped your journey in the House
        </p>
      </div>

      <div className="memory-filters">
        <button
          className={`filter-btn ${filter === "all" ? "active" : ""}`}
          onClick={() => setFilter("all")}
        >
          All
        </button>
        {Object.entries(MEMORY_TYPE_LABELS).map(([type, label]) => (
          <button
            key={type}
            className={`filter-btn ${filter === type ? "active" : ""}`}
            onClick={() => setFilter(type as MemoryType)}
          >
            {MEMORY_TYPE_ICONS[type as MemoryType]} {label}
          </button>
        ))}
      </div>

      {memories.length === 0 ? (
        <div className="empty-state">
          <p>No memories yet. Your journey is just beginning...</p>
        </div>
      ) : (
        <div className="timeline">
          {memories.map((memory, index) => (
            <div
              key={memory.id}
              className="timeline-item"
              style={{ animationDelay: `${index * 0.05}s` }}
              onClick={() => onMemoryClick?.(memory)}
            >
              <div className="timeline-marker">
                <span className="memory-icon">
                  {MEMORY_TYPE_ICONS[memory.memory_type]}
                </span>
              </div>
              <div className="timeline-content">
                <div className="memory-header">
                  <span className="memory-type">
                    {MEMORY_TYPE_LABELS[memory.memory_type]}
                  </span>
                  <span className="memory-date">{formatDate(memory.occurred_at)}</span>
                </div>
                <h3 className="memory-title">{memory.title}</h3>
                <p className="memory-description">{memory.description}</p>
                {memory.celebrated && (
                  <div className="celebrated-badge">✨ Celebrated</div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}