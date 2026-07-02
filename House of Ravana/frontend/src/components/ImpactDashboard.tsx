/**
 * ImpactDashboard - Displays a member's real-world impact metrics.
 * Part of the Real World Impact System that tracks meaningful impact.
 */

import React from "react";
import type { ImpactMetrics, RealWorldImpact } from "@/types";
import { getImpactMetrics, getImpacts } from "@/lib/memoryApi";
import "./ImpactDashboard.css";

interface ImpactDashboardProps {
  userId: string;
}

const IMPACT_CATEGORY_LABELS: Record<string, string> = {
  friendship_formed: "Friendships Formed",
  community_built: "Communities Built",
  people_helped: "People Helped",
  project_completed: "Projects Completed",
  volunteer_work: "Volunteer Work",
  learning_shared: "Learning Shared",
  collaboration: "Collaborations",
  life_improved: "Lives Improved",
  mentorship: "Mentorship Given",
  creative_contribution: "Creative Contributions",
};

const IMPACT_LEVEL_LABELS: Record<string, { label: string; emoji: string; description: string }> = {
  seed: {
    label: "Seed",
    emoji: "🌱",
    description: "Just beginning to grow",
  },
  sprout: {
    label: "Sprout",
    emoji: "🌿",
    description: "Starting to make an impact",
  },
  tree: {
    label: "Tree",
    emoji: "🌳",
    description: "Providing shade and support",
  },
  forest: {
    label: "Forest",
    emoji: "🌲",
    description: "Creating ecosystems of change",
  },
  sanctuary: {
    label: "Sanctuary",
    emoji: "🏛️",
    description: "A beacon of positive impact",
  },
};

export function ImpactDashboard({ userId }: ImpactDashboardProps) {
  const [metrics, setMetrics] = React.useState<ImpactMetrics | null>(null);
  const [recentImpacts, setRecentImpacts] = React.useState<RealWorldImpact[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    loadImpactData();
  }, [userId]);

  async function loadImpactData() {
    try {
      setLoading(true);
      setError(null);
      
      const [metricsResult, impactsResult] = await Promise.all([
        getImpactMetrics(userId),
        getImpacts(userId, { limit: 10 }),
      ]);

      setMetrics(metricsResult.impact_metrics);
      setRecentImpacts(impactsResult.impacts);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load impact data");
    } finally {
      setLoading(false);
    }
  }

  function formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  }

  if (loading) {
    return (
      <div className="impact-dashboard">
        <div className="loading-state">Loading your impact...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="impact-dashboard">
        <div className="error-state">{error}</div>
      </div>
    );
  }

  if (!metrics) {
    return (
      <div className="impact-dashboard">
        <div className="empty-state">
          <p>No impact data yet. Start making a difference!</p>
        </div>
      </div>
    );
  }

  const levelInfo = IMPACT_LEVEL_LABELS[metrics.impact_level] || IMPACT_LEVEL_LABELS.seed;

  return (
    <div className="impact-dashboard">
      <div className="impact-header">
        <h2>Your Real-World Impact</h2>
        <p className="impact-subtitle">
          Success is measured by positive impact, not popularity
        </p>
      </div>

      <div className="impact-level-card">
        <div className="level-emoji">{levelInfo.emoji}</div>
        <div className="level-info">
          <h3>{levelInfo.label}</h3>
          <p>{levelInfo.description}</p>
        </div>
        <div className="level-score">
          <span className="score-value">{metrics.total_impact_score}</span>
          <span className="score-label">Impact Score</span>
        </div>
      </div>

      <div className="impact-metrics-grid">
        {Object.entries(IMPACT_CATEGORY_LABELS).map(([key, label]) => {
          const value = metrics[key as keyof ImpactMetrics] as number;
          return (
            <div key={key} className="impact-metric-card">
              <div className="metric-icon">
                {getCategoryIcon(key)}
              </div>
              <div className="metric-value">{value}</div>
              <div className="metric-label">{label}</div>
            </div>
          );
        })}
      </div>

      {recentImpacts.length > 0 && (
        <div className="recent-impacts">
          <h3>Recent Impact</h3>
          <div className="impacts-list">
            {recentImpacts.map((impact) => (
              <div key={impact.id} className="impact-item">
                <div className="impact-item-header">
                  <span className="impact-category">
                    {getCategoryIcon(impact.category)}
                  </span>
                  <span className="impact-date">{formatDate(impact.occurred_at)}</span>
                </div>
                <h4>{impact.title}</h4>
                <p>{impact.description}</p>
                <div className="impact-item-footer">
                  <span className="impact-score">+{impact.impact_score} points</span>
                  {impact.verified && (
                    <span className="verified-badge">✓ Verified</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function getCategoryIcon(category: string): string {
  const icons: Record<string, string> = {
    friendship_formed: "🤝",
    community_built: "🏛️",
    people_helped: "🙌",
    project_completed: "✅",
    volunteer_work: "💚",
    learning_shared: "📚",
    collaboration: "🤝",
    life_improved: "✨",
    mentorship: "🎓",
    creative_contribution: "🎨",
  };
  return icons[category] || "💫";
}