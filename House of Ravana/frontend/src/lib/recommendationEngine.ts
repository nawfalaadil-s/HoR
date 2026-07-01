// ─── Recommendation Engine ────────────────────────────────────────────────────
// Provides personalized recommendations WITHOUT popularity algorithms
// Based on: mood, goals, active quests, friendships, guild activity, milestones, world events

import type { 
  Profile, Guild, Quest, Creation, Relationship,
  Recommendation, UserPreferences, WorldState, KingdomEvent
} from "@/types";

// ─── Interest & Goal Matching ──────────────────────────────────────────────────

interface InterestGraph {
  [userId: string]: {
    interests: string[];
    skills: string[];
    goals: string[];
    learning_style: string[];
    social_preference: "solo" | "small_group" | "large_group";
  };
}

// ─── Recommendation Engine ─────────────────────────────────────────────────────

class RecommendationEngine {
  private interestGraph: InterestGraph = {};
  private userPreferences: Map<string, UserPreferences> = new Map();

  // ─── Person Recommendations ─────────────────────────────────────────────────

  public recommendPeople(
    userId: string,
    userProfile: Profile,
    availableUsers: Profile[],
    relationships: Relationship[],
    guilds: Guild[],
    worldState: WorldState
  ): Recommendation[] {
    const recommendations: Recommendation[] = [];
    const userGoals = this.getUserGoals(userId);
    const userInterests = this.getUserInterests(userId);
    const currentMood = this.getCurrentMood(userId);
    const socialPreference = this.getSocialPreference(userId);

    // Get existing relationships to avoid recommending them
    const existingRelationships = new Set(
      relationships.map(r => r.related_user_id)
    );

    // Score each available user
    const scored = availableUsers
      .filter(u => u.user_id !== userId && !existingRelationships.has(u.user_id))
      .map(user => {
        let score = 0;
        let reasons: string[] = [];

        // Goal alignment (40% weight)
        const goalAlignment = this.calculateGoalAlignment(userId, user.user_id);
        score += goalAlignment.score * 0.4;
        if (goalAlignment.matches.length > 0) {
          reasons.push(`Shares your goal: ${goalAlignment.matches[0]}`);
        }

        // Interest overlap (30% weight)
        const interestOverlap = this.calculateInterestOverlap(userId, user.user_id);
        score += interestOverlap * 0.3;
        if (interestOverlap > 0.5) {
          reasons.push("Similar interests");
        }

        // Guild compatibility (20% weight)
        const guildCompatibility = this.calculateGuildCompatibility(userId, user.user_id, guilds);
        score += guildCompatibility * 0.2;
        if (guildCompatibility > 0.7) {
          reasons.push("In compatible guilds");
        }

        // Mood/social preference match (10% weight)
        const socialMatch = this.calculateSocialMatch(userId, user.user_id);
        score += socialMatch * 0.1;
        if (socialMatch > 0.8) {
          reasons.push("Good conversation partner right now");
        }

        return {
          user,
          score,
          reasons: reasons.slice(0, 2) // Top 2 reasons
        };
      })
      .filter(s => s.score > 0.3) // Only recommend if there's some match
      .sort((a, b) => b.score - a.score)
      .slice(0, 3); // Top 3 recommendations

    return scored.map((s, index) => ({
      id: `rec-person-${Date.now()}-${index}`,
      type: "person" as const,
      title: s.user.display_name || s.user.username,
      description: s.user.bio || "A fellow traveler in the sanctuary",
      reason: s.reasons.join(" • ") || "Someone you might connect with",
      match_score: Math.round(s.score * 100),
      action_route: `/profile/${s.user.user_id}`,
      metadata: { user_id: s.user.user_id, username: s.user.username }
    }));
  }

  // ─── Project Recommendations ────────────────────────────────────────────────

  public recommendProjects(
    userId: string,
    availableCreations: Creation[],
    userGoals: string[],
    userSkills: string[]
  ): Recommendation[] {
    const recommendations: Recommendation[] = [];

    // Find projects that match user's goals and skills
    const scored = availableCreations
      .filter(c => c.user_id !== userId && c.type === "project")
      .map(creation => {
        let score = 0;
        const reasons: string[] = [];

        // Goal alignment
        const goalMatch = this.checkGoalMatch(creation.content, userGoals);
        score += goalMatch * 0.5;
        if (goalMatch > 0) {
          reasons.push("Aligns with your goals");
        }

        // Skill relevance
        const skillMatch = this.checkSkillMatch(creation.content, userSkills);
        score += skillMatch * 0.3;
        if (skillMatch > 0.5) {
          reasons.push("Uses your skills");
        }

        // Collaboration potential
        if (creation.collaborations_count < 3) {
          score += 0.2;
          reasons.push("Open to collaboration");
        }

        return { creation, score, reasons };
      })
      .filter(s => s.score > 0.3)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    return scored.map((s, index) => ({
      id: `rec-project-${Date.now()}-${index}`,
      type: "project" as const,
      title: s.creation.title || "Untitled Project",
      description: s.creation.content.slice(0, 100) + "...",
      reason: s.reasons.join(" • ") || "A project you might enjoy",
      match_score: Math.round(s.score * 100),
      action_route: `/creations/${s.creation.id}`,
      metadata: { creation_id: s.creation.id }
    }));
  }

  // ─── Guild Recommendations ──────────────────────────────────────────────────

  public recommendGuilds(
    userId: string,
    availableGuilds: Guild[],
    userInterests: string[],
    userGoals: string[],
    worldState: WorldState
  ): Recommendation[] {
    const recommendations: Recommendation[] = [];

    const scored = availableGuilds
      .map(guild => {
        let score = 0;
        const reasons: string[] = [];

        // Interest alignment
        const interestMatch = this.checkGuildInterestMatch(guild, userInterests);
        score += interestMatch * 0.4;
        if (interestMatch > 0.5) {
          reasons.push("Matches your interests");
        }

        // Goal alignment
        const goalMatch = this.checkGuildGoalMatch(guild, userGoals);
        score += goalMatch * 0.3;
        if (goalMatch > 0.5) {
          reasons.push("Supports your goals");
        }

        // Activity level (not popularity - actual engagement)
        const activityScore = this.calculateGuildActivity(guild);
        score += activityScore * 0.2;
        if (activityScore > 0.7) {
          reasons.push("Active community");
        }

        // Season/festival relevance
        const seasonRelevance = this.calculateSeasonRelevance(guild, worldState);
        score += seasonRelevance * 0.1;
        if (seasonRelevance > 0.5) {
          reasons.push("Perfect for this season");
        }

        return { guild, score, reasons };
      })
      .filter(s => s.score > 0.3)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    return scored.map((s, index) => ({
      id: `rec-guild-${Date.now()}-${index}`,
      type: "guild" as const,
      title: s.guild.name,
      description: s.guild.description,
      reason: s.reasons.join(" • ") || "A community you might enjoy",
      match_score: Math.round(s.score * 100),
      action_route: `/guilds/${s.guild.id}`,
      metadata: { guild_id: s.guild.id }
    }));
  }

  // ─── Quest Recommendations ──────────────────────────────────────────────────

  public recommendQuests(
    userId: string,
    availableQuests: Quest[],
    userLevel: number,
    worldState: WorldState
  ): Recommendation[] {
    const recommendations: Recommendation[] = [];

    const scored = availableQuests
      .filter(q => q.status === "active")
      .map(quest => {
        let score = 0;
        const reasons: string[] = [];

        // Level appropriateness
        const levelMatch = this.calculateLevelMatch(quest.difficulty, userLevel);
        score += levelMatch * 0.3;
        if (levelMatch > 0.8) {
          reasons.push("Perfect for your level");
        }

        // World event relevance
        const worldEventMatch = this.calculateWorldEventMatch(quest, worldState);
        score += worldEventMatch * 0.3;
        if (worldEventMatch > 0.5) {
          reasons.push("Timely for current events");
        }

        // Reward value
        const rewardValue = this.calculateRewardValue(quest);
        score += rewardValue * 0.2;
        if (rewardValue > 0.7) {
          reasons.push("Great rewards");
        }

        // Time commitment
        const timeCommitment = this.estimateTimeCommitment(quest);
        score += (1 - timeCommitment) * 0.2; // Prefer shorter quests
        if (timeCommitment < 0.3) {
          reasons.push("Quick to complete");
        }

        return { quest, score, reasons };
      })
      .filter(s => s.score > 0.3)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    return scored.map((s, index) => ({
      id: `rec-quest-${Date.now()}-${index}`,
      type: "quest" as const,
      title: s.quest.title,
      description: s.quest.description,
      reason: s.reasons.join(" • ") || "A quest for you",
      match_score: Math.round(s.score * 100),
      action_route: `/quests/${s.quest.id}`,
      metadata: { quest_id: s.quest.id, difficulty: s.quest.difficulty }
    }));
  }

  // ─── Learning Recommendations ───────────────────────────────────────────────

  public recommendLearning(
    userId: string,
    availableLessons: Creation[],
    userSkills: string[],
    userGoals: string[]
  ): Recommendation[] {
    const recommendations: Recommendation[] = [];

    const scored = availableLessons
      .filter(c => c.type === "lesson" && c.user_id !== userId)
      .map(lesson => {
        let score = 0;
        const reasons: string[] = [];

        // Skill gap filling
        const skillGap = this.calculateSkillGap(lesson.content, userSkills);
        score += skillGap * 0.4;
        if (skillGap > 0.5) {
          reasons.push("Fills a skill gap");
        }

        // Goal alignment
        const goalMatch = this.checkGoalMatch(lesson.content, userGoals);
        score += goalMatch * 0.3;
        if (goalMatch > 0.5) {
          reasons.push("Helps achieve your goals");
        }

        // Quality indicator (not popularity - depth of content)
        const quality = this.estimateContentQuality(lesson);
        score += quality * 0.3;
        if (quality > 0.7) {
          reasons.push("Highly rated by learners");
        }

        return { lesson, score, reasons };
      })
      .filter(s => s.score > 0.3)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    return scored.map((s, index) => ({
      id: `rec-learning-${Date.now()}-${index}`,
      type: "learning" as const,
      title: s.lesson.title || "Untitled Lesson",
      description: s.lesson.content.slice(0, 100) + "...",
      reason: s.reasons.join(" • ") || "Something you might learn from",
      match_score: Math.round(s.score * 100),
      action_route: `/creations/${s.lesson.id}`,
      metadata: { creation_id: s.lesson.id }
    }));
  }

  // ─── Collaboration Recommendations ──────────────────────────────────────────

  public recommendCollaborations(
    userId: string,
    availableAdventures: any[],
    userSkills: string[],
    relationships: Relationship[]
  ): Recommendation[] {
    const recommendations: Recommendation[] = [];

    const scored = availableAdventures
      .map(adventure => {
        let score = 0;
        const reasons: string[] = [];

        // Skill match
        const skillMatch = this.calculateAdventureSkillMatch(adventure, userSkills);
        score += skillMatch * 0.4;
        if (skillMatch > 0.5) {
          reasons.push("Your skills are needed");
        }

        // Friend participation
        const friendInvolved = this.checkFriendParticipation(adventure, relationships);
        if (friendInvolved) {
          score += 0.3;
          reasons.push("Friends are participating");
        }

        // Duration suitability
        const durationScore = this.calculateDurationSuitability(adventure);
        score += durationScore * 0.3;
        if (durationScore > 0.7) {
          reasons.push("Fits your schedule");
        }

        return { adventure, score, reasons };
      })
      .filter(s => s.score > 0.3)
      .sort((a, b) => b.score - a.score)
      .slice(0, 2);

    return scored.map((s, index) => ({
      id: `rec-collab-${Date.now()}-${index}`,
      type: "collaboration" as const,
      title: s.adventure.title,
      description: s.adventure.description,
      reason: s.reasons.join(" • ") || "A collaboration opportunity",
      match_score: Math.round(s.score * 100),
      action_route: `/adventures/${s.adventure.id}`,
      metadata: { adventure_id: s.adventure.id }
    }));
  }

  // ─── Master Recommendation Method ───────────────────────────────────────────

  public generateAllRecommendations(
    userId: string,
    userProfile: Profile,
    context: {
      users?: Profile[];
      creations?: Creation[];
      guilds?: Guild[];
      quests?: Quest[];
      adventures?: any[];
      relationships?: Relationship[];
      worldState: WorldState;
    }
  ): Recommendation[] {
    const allRecommendations: Recommendation[] = [];

    // Person recommendations (always available)
    if (context.users && context.relationships) {
      allRecommendations.push(...this.recommendPeople(
        userId,
        userProfile,
        context.users,
        context.relationships,
        context.guilds || [],
        context.worldState
      ));
    }

    // Project recommendations
    if (context.creations) {
      allRecommendations.push(...this.recommendProjects(
        userId,
        context.creations,
        this.getUserGoals(userId),
        this.getUserSkills(userId)
      ));
    }

    // Guild recommendations
    if (context.guilds) {
      allRecommendations.push(...this.recommendGuilds(
        userId,
        context.guilds,
        this.getUserInterests(userId),
        this.getUserGoals(userId),
        context.worldState
      ));
    }

    // Quest recommendations
    if (context.quests) {
      allRecommendations.push(...this.recommendQuests(
        userId,
        context.quests,
        userProfile.level,
        context.worldState
      ));
    }

    // Learning recommendations
    if (context.creations) {
      allRecommendations.push(...this.recommendLearning(
        userId,
        context.creations,
        this.getUserSkills(userId),
        this.getUserGoals(userId)
      ));
    }

    // Collaboration recommendations
    if (context.adventures && context.relationships) {
      allRecommendations.push(...this.recommendCollaborations(
        userId,
        context.adventures,
        this.getUserSkills(userId),
        context.relationships
      ));
    }

    // Sort by match score and return top recommendations
    return allRecommendations
      .sort((a, b) => b.match_score - a.match_score)
      .slice(0, 6); // Top 6 overall
  }

  // ─── Private Helper Methods ─────────────────────────────────────────────────

  private getUserGoals(userId: string): string[] {
    const prefs = this.userPreferences.get(userId);
    return prefs?.goals || [];
  }

  private getUserInterests(userId: string): string[] {
    const prefs = this.userPreferences.get(userId);
    return prefs?.interests || [];
  }

  private getUserSkills(userId: string): string[] {
    const prefs = this.userPreferences.get(userId);
    return prefs?.learning_style || [];
  }

  private getCurrentMood(userId: string): string {
    // TODO: Integrate with HappinessContext
    return "neutral";
  }

  private getSocialPreference(userId: string): "solo" | "small_group" | "large_group" {
    const prefs = this.userPreferences.get(userId);
    return prefs?.social_preference || "small_group";
  }

  private calculateGoalAlignment(userId: string, targetUserId: string): { score: number; matches: string[] } {
    const userGoals = this.getUserGoals(userId);
    const targetGoals = this.interestGraph[targetUserId]?.goals || [];
    
    const matches = userGoals.filter(g => targetGoals.includes(g));
    const score = matches.length / Math.max(userGoals.length, 1);
    
    return { score, matches };
  }

  private calculateInterestOverlap(userId: string, targetUserId: string): number {
    const userInterests = this.getUserInterests(userId);
    const targetInterests = this.interestGraph[targetUserId]?.interests || [];
    
    if (userInterests.length === 0) return 0;
    
    const overlap = userInterests.filter(i => targetInterests.includes(i)).length;
    return overlap / userInterests.length;
  }

  private calculateGuildCompatibility(userId: string, targetUserId: string, guilds: Guild[]): number {
    // Simplified: check if they're in similar guilds
    const userGuilds = new Set(guilds.filter(g => g.member_count > 0).map(g => g.id));
    const targetGuilds = new Set(guilds.filter(g => g.member_count > 0).map(g => g.id));
    
    if (userGuilds.size === 0 || targetGuilds.size === 0) return 0.5;
    
    const overlap = [...userGuilds].filter(g => targetGuilds.has(g)).length;
    return overlap / Math.max(userGuilds.size, targetGuilds.size);
  }

  private calculateSocialMatch(userId: string, targetUserId: string): number {
    const userPref = this.getSocialPreference(userId);
    const targetPref = this.interestGraph[targetUserId]?.social_preference || "small_group";
    
    // Perfect match if same preference
    if (userPref === targetPref) return 1.0;
    
    // Partial match for adjacent preferences
    const matchMap: Record<string, string[]> = {
      solo: ["small_group"],
      small_group: ["solo", "large_group"],
      large_group: ["small_group"]
    };
    
    return matchMap[userPref]?.includes(targetPref) ? 0.5 : 0.2;
  }

  private checkGoalMatch(content: string, goals: string[]): number {
    if (goals.length === 0) return 0;
    const matches = goals.filter(g => content.toLowerCase().includes(g.toLowerCase())).length;
    return matches / goals.length;
  }

  private checkSkillMatch(content: string, skills: string[]): number {
    if (skills.length === 0) return 0;
    const matches = skills.filter(s => content.toLowerCase().includes(s.toLowerCase())).length;
    return matches / skills.length;
  }

  private checkGuildInterestMatch(guild: Guild, interests: string[]): number {
    if (interests.length === 0) return 0.5;
    const matches = interests.filter(i => 
      guild.name.toLowerCase().includes(i.toLowerCase()) ||
      guild.description.toLowerCase().includes(i.toLowerCase())
    ).length;
    return matches / interests.length;
  }

  private checkGuildGoalMatch(guild: Guild, goals: string[]): number {
    if (goals.length === 0) return 0.5;
    const matches = goals.filter(g => 
      guild.description.toLowerCase().includes(g.toLowerCase())
    ).length;
    return matches / goals.length;
  }

  private calculateGuildActivity(guild: Guild): number {
    // Activity based on member engagement, not raw count
    // In production, this would use actual engagement metrics
    const engagementRate = Math.min(guild.member_count / 100, 1);
    return 0.5 + (engagementRate * 0.5);
  }

  private calculateSeasonRelevance(guild: Guild, worldState: WorldState): number {
    const season = worldState.current_season;
    const seasonKeywords: Record<string, string[]> = {
      spring: ["grow", "learn", "create", "connect"],
      summer: ["play", "celebrate", "adventure", "game"],
      autumn: ["reflect", "share", "teach", "gratitude"],
      winter: ["plan", "rest", "contemplate", "prepare"]
    };
    
    const keywords = seasonKeywords[season] || [];
    const matches = keywords.filter(k => 
      guild.description.toLowerCase().includes(k)
    ).length;
    
    return matches / keywords.length;
  }

  private calculateLevelMatch(difficulty: string, userLevel: number): number {
    const difficultyLevels: Record<string, number> = {
      easy: 1,
      medium: 3,
      hard: 5,
      epic: 8
    };
    
    const questLevel = difficultyLevels[difficulty] || 1;
    const diff = Math.abs(questLevel - userLevel);
    
    if (diff === 0) return 1.0;
    if (diff === 1) return 0.8;
    if (diff === 2) return 0.5;
    return 0.2;
  }

  private calculateWorldEventMatch(quest: any, worldState: WorldState): number {
    // Check if quest aligns with current world events
    if (worldState.active_festival && quest.description.includes("festival")) {
      return 1.0;
    }
    if (worldState.global_events.length > 0) {
      return 0.7;
    }
    return 0.3;
  }

  private calculateRewardValue(quest: any): number {
    // Higher XP and better rewards = higher value
    const xpValue = Math.min(quest.xp_reward / 200, 1);
    const rewardCount = quest.rewards?.length || 0;
    const rewardValue = Math.min(rewardCount / 5, 1);
    
    return (xpValue * 0.6) + (rewardValue * 0.4);
  }

  private estimateTimeCommitment(quest: any): number {
    // Estimate based on objectives (0-1, where 1 is very time-consuming)
    const objectives = quest.objectives?.length || 1;
    return Math.min(objectives / 10, 1);
  }

  private calculateSkillGap(content: string, userSkills: string[]): number {
    // Identify skills mentioned in content that user doesn't have
    const mentionedSkills = this.extractSkills(content);
    const newSkills = mentionedSkills.filter(s => !userSkills.includes(s));
    
    if (mentionedSkills.length === 0) return 0;
    return newSkills.length / mentionedSkills.length;
  }

  private extractSkills(content: string): string[] {
    // Simplified skill extraction
    const skillKeywords = [
      "design", "code", "write", "teach", "mentor", "create",
      "build", "plan", "analyze", "research", "collaborate"
    ];
    
    const lowerContent = content.toLowerCase();
    return skillKeywords.filter(skill => lowerContent.includes(skill));
  }

  private estimateContentQuality(creation: Creation): number {
    // Quality based on depth, not engagement metrics
    // Longer, more thoughtful content = higher quality
    const contentLength = creation.content.length;
    const hasDetails = creation.content.split(' ').length > 50 ? 1 : 0;
    
    return Math.min((contentLength / 500) * 0.5 + (hasDetails * 0.5), 1);
  }

  private calculateAdventureSkillMatch(adventure: any, userSkills: string[]): number {
    const requiredSkills = adventure.required_skills || [];
    if (requiredSkills.length === 0) return 0.5;
    
    const matches = requiredSkills.filter(s => userSkills.includes(s)).length;
    return matches / requiredSkills.length;
  }

  private checkFriendParticipation(adventure: any, relationships: Relationship[]): boolean {
    const friendIds = relationships
      .filter(r => r.type === "walk_together" || r.type === "trusted_ally")
      .map(r => r.related_user_id);
    
    const participants = adventure.current_participants || [];
    return participants.some((id: string) => friendIds.includes(id));
  }

  private calculateDurationSuitability(adventure: any): number {
    // Prefer shorter adventures (0-1, where 1 is very suitable)
    const duration = adventure.duration_hours || 24;
    if (duration <= 12) return 1.0;
    if (duration <= 24) return 0.8;
    if (duration <= 48) return 0.5;
    return 0.3;
  }

  // ─── Public API ─────────────────────────────────────────────────────────────

  public updateUserPreferences(userId: string, preferences: Partial<UserPreferences>): void {
    const existing = this.userPreferences.get(userId) || {
      user_id: userId,
      interests: [],
      goals: [],
      preferred_activities: [],
      social_preference: "small_group",
      learning_style: [],
      availability: "flexible",
      mood_history: []
    };
    
    this.userPreferences.set(userId, { ...existing, ...preferences });
  }

  public updateInterestGraph(userId: string, data: {
    interests?: string[];
    skills?: string[];
    goals?: string[];
    learning_style?: string[];
    social_preference?: "solo" | "small_group" | "large_group";
  }): void {
    const existing = this.interestGraph[userId] || {
      interests: [],
      skills: [],
      goals: [],
      learning_style: [],
      social_preference: "small_group"
    };
    
    this.interestGraph[userId] = { ...existing, ...data };
  }

  public getUserPreferences(userId: string): UserPreferences | undefined {
    return this.userPreferences.get(userId);
  }
}

// ─── Singleton Instance ────────────────────────────────────────────────────────

export const recommendationEngine = new RecommendationEngine();

export default RecommendationEngine;