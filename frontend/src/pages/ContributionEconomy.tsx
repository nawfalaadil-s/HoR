/**
 * Contribution Economy Page
 * @route /contribution-economy
 * Tracks member contributions, impact metrics, and skill progression.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect } from "react";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { getContributions, getContributionMetrics, getContributionTypes, getSkills, getUserSkills } from "@/services/memoryApi";
import type { Contribution, ContributionMetrics, ContributionType, Skill, UserSkill } from "@/types";
import { useAuth } from "@/context/AuthContext";

export default function ContributionEconomy() {
  const { user } = useAuth();
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [metrics, setMetrics] = useState<ContributionMetrics | null>(null);
  const [contributionTypes, setContributionTypes] = useState<ContributionType[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [userSkills, setUserSkills] = useState<UserSkill[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"contributions" | "skills" | "types">("contributions");

  useEffect(() => {
    void loadData();
  }, []);

  const loadData = async () => {
    setError(null);
    try {
      const [typesRes, skillsRes] = await Promise.all([
        getContributionTypes(),
        getSkills(),
      ]);
      setContributionTypes(typesRes.contribution_types);
      setSkills(skillsRes.skills);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load contribution catalog.");
    } finally {
      if (!user?.id) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    if (user?.id) {
      void loadUserData();
    } else {
      setLoading(false);
    }
  }, [user?.id, activeTab]);

  const loadUserData = async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    setError(null);
    try {
      if (activeTab === "contributions") {
        const [contributionsRes, metricsRes] = await Promise.all([
          getContributions(user.id, { limit: 50 }),
          getContributionMetrics(user.id),
        ]);
        setContributions(contributionsRes.contributions);
        setMetrics(metricsRes.contribution_metrics);
      } else if (activeTab === "skills") {
        const res = await getUserSkills(user.id);
        setUserSkills(res.user_skills);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load your contribution history.");
    } finally {
      setLoading(false);
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      helping: "text-blue-400",
      creating: "text-cosmic-terracotta",
      teaching: "text-green-400",
      organizing: "text-yellow-400",
      supporting: "text-cosmic-terracotta",
      innovating: "text-cosmic-gold",
    };
    return colors[category] || "text-cosmic-text/70";
  };

  const getDifficultyColor = (difficulty: string) => {
    const colors: Record<string, string> = {
      beginner: "text-green-400",
      intermediate: "text-yellow-400",
      advanced: "text-orange-400",
      expert: "text-red-400",
    };
    return colors[difficulty] || "text-cosmic-text/70";
  };

  if (loading) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center">
        <div className="text-cosmic-text">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen cosmic-bg p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-cosmic-text mb-2">Contribution Economy</h1>
          <p className="text-cosmic-text/70">
            Recognition for helping, creating, and teaching - not popularity
          </p>
        </div>

        {/* Metrics Overview */}
        {metrics && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <GlassCard>
              <div className="text-center">
                <div className="text-3xl font-bold text-cosmic-gold mb-1">
                  {metrics.total_points}
                </div>
                <div className="text-sm text-cosmic-text/70">Total Points</div>
              </div>
            </GlassCard>
            <GlassCard>
              <div className="text-center">
                <div className="text-3xl font-bold text-cosmic-gold mb-1">
                  {metrics.total_contributions}
                </div>
                <div className="text-sm text-cosmic-text/70">Contributions</div>
              </div>
            </GlassCard>
            <GlassCard>
              <div className="text-center">
                <div className="text-3xl font-bold text-cosmic-gold mb-1 capitalize">
                  {metrics.reputation_level}
                </div>
                <div className="text-sm text-cosmic-text/70">Reputation</div>
              </div>
            </GlassCard>
            <GlassCard>
              <div className="text-center">
                <div className="text-3xl font-bold text-cosmic-gold mb-1">
                  {metrics.helping_count + metrics.creating_count + metrics.teaching_count}
                </div>
                <div className="text-sm text-cosmic-text/70">Active Areas</div>
              </div>
            </GlassCard>
          </div>
        )}

        {/* Category Breakdown */}
        {metrics && (
          <GlassCard className="mb-8">
            <h3 className="text-xl font-semibold text-cosmic-text mb-4">Contribution Breakdown</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-400">{metrics.helping_count}</div>
                <div className="text-sm text-cosmic-text/70">Helping</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-cosmic-terracotta">{metrics.creating_count}</div>
                <div className="text-sm text-cosmic-text/70">Creating</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-400">{metrics.teaching_count}</div>
                <div className="text-sm text-cosmic-text/70">Teaching</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-400">{metrics.organizing_count}</div>
                <div className="text-sm text-cosmic-text/70">Organizing</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-cosmic-terracotta">{metrics.supporting_count}</div>
                <div className="text-sm text-cosmic-text/70">Supporting</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-cosmic-gold">{metrics.innovating_count}</div>
                <div className="text-sm text-cosmic-text/70">Innovating</div>
              </div>
            </div>
          </GlassCard>
        )}

        {/* Error Banner */}
        {error && (
          <GlassCard className="mb-6 border-red-500/30">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-red-400">{error}</p>
              <GlassButton onClick={() => { setLoading(true); void loadData(); void loadUserData(); }}>
                Retry
              </GlassButton>
            </div>
          </GlassCard>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-3 mb-6">
          <button
            onClick={() => setActiveTab("contributions")}
            className={`px-6 py-3 rounded-lg transition-all ${
              activeTab === "contributions"
                ? "bg-cosmic-gold/20 text-cosmic-gold border border-border"
                : "bg-card text-cosmic-text/70 hover:bg-card"
            }`}
          >
            My Contributions
          </button>
          <button
            onClick={() => setActiveTab("skills")}
            className={`px-6 py-3 rounded-lg transition-all ${
              activeTab === "skills"
                ? "bg-cosmic-gold/20 text-cosmic-gold border border-border"
                : "bg-card text-cosmic-text/70 hover:bg-card"
            }`}
          >
            Skills
          </button>
          <button
            onClick={() => setActiveTab("types")}
            className={`px-6 py-3 rounded-lg transition-all ${
              activeTab === "types"
                ? "bg-cosmic-gold/20 text-cosmic-gold border border-border"
                : "bg-card text-cosmic-text/70 hover:bg-card"
            }`}
          >
            Contribution Types
          </button>
        </div>

        {/* Contributions Tab */}
        {activeTab === "contributions" && (
          <div>
            <div className="space-y-4">
              {contributions.map((contribution) => (
                <GlassCard key={contribution.id}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="text-xl font-semibold text-cosmic-text mb-2">
                        {contribution.title}
                      </div>
                      <div className={`text-sm font-semibold mb-2 ${getCategoryColor(contribution.category)}`}>
                        {contribution.category.replace("_", " ").toUpperCase()}
                      </div>
                      <div className="text-sm text-cosmic-text/70 mb-2">
                        {contribution.description}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {new Date(contribution.occurred_at).toLocaleDateString()}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-cosmic-gold">
                        +{contribution.points_earned}
                      </div>
                      <div className="text-xs text-muted-foreground">points</div>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>

            {contributions.length === 0 && (
              <GlassCard>
                <div className="text-center text-cosmic-text/70 py-8">
                  No contributions yet. Start making a difference!
                </div>
              </GlassCard>
            )}
          </div>
        )}

        {/* Skills Tab */}
        {activeTab === "skills" && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {userSkills.map((userSkill) => (
                <GlassCard key={userSkill.id}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="text-lg font-semibold text-cosmic-text mb-1">
                        {userSkill.skill_name}
                      </div>
                      <div className="text-sm text-muted-foreground mb-2">
                        {userSkill.category}
                      </div>
                      <div className={`text-sm font-semibold ${getDifficultyColor(userSkill.difficulty)}`}>
                        {userSkill.difficulty.toUpperCase()}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm text-cosmic-gold capitalize">
                        {userSkill.proficiency_display}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {userSkill.teaching_sessions} taught
                      </div>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>

            {userSkills.length === 0 && (
              <GlassCard className="mb-6">
                <div className="text-center text-cosmic-text/70 py-8">
                  No skills learned yet. Explore available kingdom skills below to begin your journey!
                </div>
              </GlassCard>
            )}

            {skills.length > 0 && (
              <div className="mt-8">
                <h2 className="text-xl font-semibold text-cosmic-text mb-4">Available Kingdom Skills</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {skills.map((skill) => (
                    <GlassCard key={skill.id}>
                      <div className="flex justify-between items-start gap-3">
                        <div className="flex-1">
                          <div className="text-lg font-semibold text-cosmic-text mb-1">{skill.name}</div>
                          <div className="text-xs text-muted-foreground mb-2">{skill.category}</div>
                          <p className="text-sm text-cosmic-text/70">{skill.description}</p>
                        </div>
                        <span className={`text-xs font-semibold ${getDifficultyColor(skill.difficulty)}`}>
                          {skill.difficulty.toUpperCase()}
                        </span>
                      </div>
                    </GlassCard>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Contribution Types Tab */}
        {activeTab === "types" && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {contributionTypes.map((type) => (
                <GlassCard key={type.id}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="text-lg font-semibold text-cosmic-text mb-1">
                        {type.name}
                      </div>
                      <div className={`text-sm font-semibold mb-2 ${getCategoryColor(type.category)}`}>
                        {type.category_display}
                      </div>
                      <div className="text-sm text-cosmic-text/70">
                        {type.description}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-cosmic-gold">
                        +{type.base_points}
                      </div>
                      <div className="text-xs text-muted-foreground">base points</div>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}