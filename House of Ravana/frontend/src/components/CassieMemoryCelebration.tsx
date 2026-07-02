/**
 * CassieMemoryCelebration - Allows Cassie to naturally celebrate memories and anniversaries.
 * Part of the Living Memory System that makes the sanctuary feel alive and remembering.
 */

import React from "react";
import type { LivingMemory, Anniversary, Milestone } from "@/types";
import { getMemories, getAnniversaries, getMilestones } from "@/lib/memoryApi";
import "./CassieMemoryCelebration.css";

interface CassieMemoryCelebrationProps {
  userId: string;
  userName: string;
}

export function CassieMemoryCelebration({ userId, userName }: CassieMemoryCelebrationProps) {
  const [recentMemories, setRecentMemories] = React.useState<LivingMemory[]>([]);
  const [upcomingAnniversaries, setUpcomingAnniversaries] = React.useState<Anniversary[]>([]);
  const [recentMilestones, setRecentMilestones] = React.useState<Milestone[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [celebration, setCelebration] = React.useState<string | null>(null);

  React.useEffect(() => {
    loadCelebrationData();
  }, [userId]);

  async function loadCelebrationData() {
    try {
      setLoading(true);
      
      const [memoriesResult, anniversariesResult, milestonesResult] = await Promise.all([
        getMemories(userId, { limit: 5 }),
        getAnniversaries(userId, true),
        getMilestones(userId, { limit: 5 }),
      ]);

      setRecentMemories(memoriesResult.memories);
      setUpcomingAnniversaries(anniversariesResult.anniversaries);
      setRecentMilestones(milestonesResult.milestones);

      // Generate a natural celebration message
      const celebrationMsg = generateCelebration(
        memoriesResult.memories,
        anniversariesResult.anniversaries,
        milestonesResult.milestones,
        userName
      );
      
      setCelebration(celebrationMsg);
    } catch (err) {
      console.error("Failed to load celebration data:", err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return null; // Don't show anything while loading
  }

  if (!celebration) {
    return null;
  }

  return (
    <div className="cassie-celebration">
      <div className="celebration-avatar">✨</div>
      <div className="celebration-content">
        <div className="celebration-header">
          <span className="cassie-name">Cassie</span>
          <span className="cassie-title">Court Chronicler</span>
        </div>
        <div className="celebration-message">{celebration}</div>
      </div>
    </div>
  );
}

function generateCelebration(
  memories: LivingMemory[],
  anniversaries: Anniversary[],
  milestones: Milestone[],
  userName: string
): string {
  const messages: string[] = [];

  // Check for upcoming anniversaries (within 7 days)
  const today = new Date();
  const weekFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
  
  const upcomingAnniversaries = anniversaries.filter(a => {
    const annivDate = new Date(a.original_date);
    const thisYear = new Date(today.getFullYear(), annivDate.getMonth(), annivDate.getDate());
    return thisYear >= today && thisYear <= weekFromNow;
  });

  if (upcomingAnniversaries.length > 0) {
    const anniv = upcomingAnniversaries[0];
    const daysUntil = Math.ceil((new Date(today.getFullYear(), new Date(anniv.original_date).getMonth(), new Date(anniv.original_date).getDate()).getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    messages.push(
      `In ${daysUntil} day${daysUntil > 1 ? 's' : ''}, you'll celebrate ${anniv.title}. ${getAnniversaryWish(anniv.anniversary_type)}`
    );
  }

  // Check for recent first memories
  const firstMemories = memories.filter(m => 
    m.memory_type.startsWith('first_') && m.celebrated === false
  );

  if (firstMemories.length > 0) {
    const firstMemory = firstMemories[0];
    messages.push(
      `I remember when you ${formatMemoryType(firstMemory.memory_type)}. What a beautiful moment that was.`
    );
  }

  // Check for recent milestones
  if (milestones.length > 0) {
    const recentMilestone = milestones[0];
    messages.push(
      `Congratulations on ${recentMilestone.title.toLowerCase()}. Your journey continues to inspire.`
    );
  }

  // Check for meaningful patterns
  if (memories.length >= 10) {
    messages.push(
      `You've collected ${memories.length} precious memories now. Each one a chapter in your story.`
    );
  }

  // Default warm message
  if (messages.length === 0) {
    messages.push(
      `Welcome back, ${userName}. The House remembers your last visit, and we're glad you're here.`
    );
  }

  return messages.join(" ");
}

function getAnniversaryWish(type: string): string {
  switch (type) {
    case "house_anniversary":
      return "Another year of growth within these walls. 🎂";
    case "guild_anniversary":
      return "Your guild family celebrates with you. 🏛️";
    case "friendship_anniversary":
      return "A bond that grows stronger with time. 🤝";
    case "project_anniversary":
      return "Your creation continues to touch lives. 🌱";
    default:
      return "A moment worth celebrating. ✨";
  }
}

function formatMemoryType(type: string): string {
  return type
    .replace('first_', '')
    .replace('_', ' ')
    .toLowerCase();
}

export function useMemoryCelebration(userId: string, userName: string) {
  const [celebration, setCelebration] = React.useState<string | null>(null);

  React.useEffect(() => {
    // This hook can be used to trigger celebrations at specific moments
    // For example, when a user completes their first quest
    const checkForNewCelebrations = async () => {
      const memories = await getMemories(userId, { limit: 10 });
      const uncelebrated = memories.memories.filter(m => !m.celebrated);
      
      if (uncelebrated.length > 0) {
        const newCelebration = generateCelebration(
          uncelebrated,
          [],
          [],
          userName
        );
        setCelebration(newCelebration);
      }
    };

    checkForNewCelebrations();
  }, [userId, userName]);

  return celebration;
}