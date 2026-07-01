// ─── Living World Engine ───────────────────────────────────────────────────────
// Manages seasons, festivals, world events, and dynamic world state

import type { 
  WorldState, Season, WorldTime, Festival, KingdomEvent,
  WorldQuest, HiddenDiscovery, CollaborativeAdventure, QuestObjective, FestivalActivity
} from "@/types";

// ─── Season Definitions ────────────────────────────────────────────────────────

const SEASON_THEMES: Record<Season, {
  colors: string[];
  mood: string;
  activities: string[];
  festivals: string[];
}> = {
  spring: {
    colors: ["#C97A63", "#E8DCC4", "#8FBC8F", "#F0E68C"],
    mood: "renewal",
    activities: ["planting", "gathering", "learning", "connecting"],
    festivals: ["Blossom Festival", "New Beginnings", "Growth Celebration"]
  },
  summer: {
    colors: ["#FFD700", "#FFA500", "#FF6347", "#E8DCC4"],
    mood: "celebration",
    activities: ["creating", "gaming", "celebrating", "adventuring"],
    festivals: ["Sun Festival", "Creativity Week", "Community Games"]
  },
  autumn: {
    colors: ["#D2691E", "#CD853F", "#DEB887", "#8B4513"],
    mood: "reflection",
    activities: ["journaling", "sharing", "mentoring", "thanking"],
    festivals: ["Harvest Festival", "Gratitude Week", "Wisdom Sharing"]
  },
  winter: {
    colors: ["#B0C4DE", "#F0F8FF", "#E8DCC4", "#C97A63"],
    mood: "contemplation",
    activities: ["planning", "learning", "connecting", "resting"],
    festivals: ["Winter Solstice", "Reflection Days", "New Year Celebration"]
  }
};

const WORLD_TIMES: Record<WorldTime, { 
  greeting: string; 
  atmosphere: string;
  icon: string 
}> = {
  dawn: { greeting: "The dawn breaks over the sanctuary", atmosphere: "peaceful", icon: "🌅" },
  morning: { greeting: "A new morning in the sanctuary", atmosphere: "energetic", icon: "☀️" },
  afternoon: { greeting: "The afternoon sun warms the realm", atmosphere: "productive", icon: "🌤️" },
  evening: { greeting: "Evening settles over the kingdom", atmosphere: "reflective", icon: "🌆" },
  night: { greeting: "The stars emerge over the sanctuary", atmosphere: "mysterious", icon: "🌙" },
  midnight: { greeting: "The realm rests in midnight peace", atmosphere: "tranquil", icon: "✨" }
};

// ─── World State Manager ───────────────────────────────────────────────────────

class WorldEngine {
  private currentState: WorldState;
  private listeners: Set<(state: WorldState) => void> = new Set();
  private updateInterval: ReturnType<typeof setInterval> | null = null;

  constructor() {
    this.currentState = this.initializeWorldState();
    this.startWorldClock();
  }

  private initializeWorldState(): WorldState {
    const now = new Date();
    const season = this.getCurrentSeason(now);
    const worldTime = this.getCurrentWorldTime(now);
    
    return {
      current_season: season,
      current_weather: this.generateWeather(season),
      world_time: worldTime,
      active_festival: this.getActiveFestival(season, now),
      global_events: this.generateGlobalEvents(season),
      world_mood: this.getWorldMood(season, worldTime)
    };
  }

  private getCurrentSeason(date: Date): Season {
    const month = date.getMonth();
    // Northern hemisphere seasons (adjustable)
    if (month >= 2 && month <= 4) return "spring";
    if (month >= 5 && month <= 7) return "summer";
    if (month >= 8 && month <= 10) return "autumn";
    return "winter";
  }

  private getCurrentWorldTime(date: Date): WorldTime {
    const hour = date.getHours();
    if (hour >= 5 && hour < 8) return "dawn";
    if (hour >= 8 && hour < 12) return "morning";
    if (hour >= 12 && hour < 17) return "afternoon";
    if (hour >= 17 && hour < 20) return "evening";
    if (hour >= 20 && hour < 23) return "night";
    return "midnight";
  }

  private generateWeather(season: Season): string {
    const weatherBySeason: Record<Season, string[]> = {
      spring: ["Gentle rain", "Sunny with breeze", "Partly cloudy", "Warm sunshine"],
      summer: ["Bright and clear", "Warm sunshine", "Slightly hazy", "Golden hour"],
      autumn: ["Crisp air", "Light drizzle", "Partly cloudy", "Cool breeze"],
      winter: ["Snow flurries", "Clear and cold", "Overcast", "Starry night"]
    };
    
    const options = weatherBySeason[season];
    return options[Math.floor(Math.random() * options.length)];
  }

  private getActiveFestival(season: Season, date: Date): Festival | null {
    // Check if there's an active festival (simplified logic)
    const seasonThemes = SEASON_THEMES[season];
    const festivalName = seasonThemes.festivals[0];
    
    // Create a festival that lasts for 7 days
    const startDate = new Date(date);
    startDate.setDate(startDate.getDate() - 3);
    const endDate = new Date(date);
    endDate.setDate(endDate.getDate() + 4);

    return {
      id: `festival-${Date.now()}`,
      name: festivalName,
      description: `A time of celebration and community in the ${season}`,
      season,
      start_date: startDate.toISOString(),
      end_date: endDate.toISOString(),
      activities: this.generateFestivalActivities(season),
      rewards: ["Special badge", "Unique title", "Festival rewards"],
      is_active: true
    };
  }

  private generateFestivalActivities(season: Season): FestivalActivity[] {
    return [
      {
        id: `activity-${Date.now()}-1`,
        name: "Community Gathering",
        description: "Join fellow members in celebration",
        type: "gathering",
        requirements: [],
        rewards: ["XP boost", "Festival badge"],
        participants: Math.floor(Math.random() * 50) + 10,
        max_participants: 100
      },
      {
        id: `activity-${Date.now()}-2`,
        name: "Seasonal Quest",
        description: "Complete special quests for the season",
        type: "quest",
        requirements: [],
        rewards: ["Rare badge", "Title"],
        participants: Math.floor(Math.random() * 30) + 5,
        max_participants: 50
      }
    ];
  }

  private generateGlobalEvents(season: Season): KingdomEvent[] {
    // Generate 1-2 global events based on season
    const events: KingdomEvent[] = [];
    
    if (Math.random() > 0.5) {
      events.push({
        id: `event-${Date.now()}-1`,
        title: `${season.charAt(0).toUpperCase() + season.slice(1)} Initiative`,
        description: `A kingdom-wide effort to strengthen our community this ${season}`,
        season,
        start_date: new Date().toISOString(),
        end_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        participants: Math.floor(Math.random() * 100) + 20,
        max_participants: 200,
        rewards: ["Community badge", "XP reward"],
        status: "active",
        created_at: new Date().toISOString()
      });
    }

    return events;
  }

  private getWorldMood(season: Season, worldTime: WorldTime): WorldState["world_mood"] {
    const seasonMoods: Record<Season, WorldState["world_mood"]> = {
      spring: "peaceful",
      summer: "celebratory",
      autumn: "contemplative",
      winter: "mysterious"
    };
    return seasonMoods[season];
  }

  // ─── Public API ──────────────────────────────────────────────────────────────

  public getState(): WorldState {
    return this.currentState;
  }

  public subscribe(listener: (state: WorldState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public refresh(): void {
    this.currentState = this.initializeWorldState();
    this.notifyListeners();
  }

  public getSeasonTheme(season?: Season) {
    const currentSeason = season || this.currentState.current_season;
    return SEASON_THEMES[currentSeason];
  }

  public getWorldTimeGreeting(worldTime?: WorldTime): string {
    const currentTime = worldTime || this.currentState.world_time;
    return WORLD_TIMES[currentTime].greeting;
  }

  public getWorldTimeInfo(worldTime?: WorldTime) {
    const currentTime = worldTime || this.currentState.world_time;
    return WORLD_TIMES[currentTime];
  }

  // ─── Quest Generation ────────────────────────────────────────────────────────

  public generateDailyQuests(userId: string): WorldQuest[] {
    const season = this.currentState.current_season;
    const seasonTheme = SEASON_THEMES[season];
    
    return [
      {
        id: `quest-${Date.now()}-1`,
        title: "Explore the Season",
        description: `Discover something new in this ${season} day`,
        type: "personal",
        difficulty: "easy",
        objectives: [
          {
            id: `obj-${Date.now()}`,
            description: "Visit a new location in the kingdom",
            type: "explore",
            target: 1,
            current: 0
          }
        ],
        rewards: [
          { type: "xp", value: 50, description: "Exploration XP" },
          { type: "badge", value: "explorer", description: "Seasonal Explorer Badge" }
        ],
        participants: [userId],
        max_participants: 1,
        deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        status: "available",
        created_at: new Date().toISOString()
      },
      {
        id: `quest-${Date.now()}-2`,
        title: "Community Connection",
        description: "Reach out to someone in your guild",
        type: "guild",
        difficulty: "easy",
        objectives: [
          {
            id: `obj-${Date.now()}-2`,
            description: "Respond to a guild member's creation",
            type: "connect",
            target: 1,
            current: 0
          }
        ],
        rewards: [
          { type: "xp", value: 30, description: "Community XP" },
          { type: "reputation", value: 10, description: "Guild reputation" }
        ],
        participants: [userId],
        max_participants: 1,
        deadline: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        status: "available",
        created_at: new Date().toISOString()
      }
    ];
  }

  public generateWorldQuest(): WorldQuest | null {
    const season = this.currentState.current_season;
    
    // 30% chance of a world quest being available
    if (Math.random() > 0.3) return null;

    const worldQuests: Record<Season, { title: string; description: string }> = {
      spring: {
        title: "The Great Planting",
        description: "Help the kingdom bloom by creating and sharing"
      },
      summer: {
        title: "Festival of Lights",
        description: "Light up the kingdom with your creations"
      },
      autumn: {
        title: "Harvest of Wisdom",
        description: "Share your knowledge with the community"
      },
      winter: {
        title: "Winter Tales",
        description: "Document and share stories from the year"
      }
    };

    const quest = worldQuests[season];
    
    return {
      id: `world-quest-${Date.now()}`,
      title: quest.title,
      description: quest.description,
      type: "world",
      difficulty: "hard",
      objectives: [
        {
          id: `obj-${Date.now()}`,
          description: `Create something inspired by ${season}`,
          type: "create",
          target: 3,
          current: 0
        },
        {
          id: `obj-${Date.now()}-2`,
          description: "Help 5 community members",
          type: "help",
          target: 5,
          current: 0
        }
      ],
      rewards: [
        { type: "xp", value: 200, description: "World quest XP" },
        { type: "title", value: `${season} champion`, description: "Seasonal title" },
        { type: "badge", value: "world_hero", description: "World Quest Hero Badge" }
      ],
      participants: [],
      max_participants: 50,
      deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      status: "available",
      created_at: new Date().toISOString()
    };
  }

  // ─── Discovery Generation ────────────────────────────────────────────────────

  public generateHiddenDiscovery(): HiddenDiscovery | null {
    // 20% chance of a hidden discovery being available
    if (Math.random() > 0.2) return null;

    const discoveries = [
      {
        title: "The Whispering Garden",
        description: "A hidden garden where members share their deepest thoughts",
        location: "Journey Garden",
        rarity: "rare" as const
      },
      {
        title: "The Ancient Library",
        description: "An archive of wisdom from past members",
        location: "Cassie's Library",
        rarity: "epic" as const
      },
      {
        title: "The Starry Observatory",
        description: "A place to contemplate and plan your journey",
        location: "Quest Grounds",
        rarity: "rare" as const
      }
    ];

    const discovery = discoveries[Math.floor(Math.random() * discoveries.length)];

    return {
      id: `discovery-${Date.now()}`,
      ...discovery,
      requirements: ["Complete 5 quests", "Visit 3 locations"],
      rewards: [
        { type: "xp", value: 100, description: "Discovery XP" },
        { type: "badge", value: "explorer", description: "Explorer Badge" }
      ],
      discovered_by: [],
      seasonal: true
    };
  }

  // ─── Collaborative Adventures ────────────────────────────────────────────────

  public generateCollaborativeAdventure(): CollaborativeAdventure | null {
    // 15% chance of a collaborative adventure
    if (Math.random() > 0.15) return null;

    const adventures = [
      {
        title: "Build a Community Project",
        description: "Work together to create something meaningful for the kingdom",
        duration_hours: 48
      },
      {
        title: "Seasonal Celebration",
        description: "Organize a community event for the current season",
        duration_hours: 24
      },
      {
        title: "Knowledge Sharing Marathon",
        description: "Share lessons and learn from each other for 24 hours",
        duration_hours: 24
      }
    ];

    const adventure = adventures[Math.floor(Math.random() * adventures.length)];

    return {
      id: `adventure-${Date.now()}`,
      title: adventure.title,
      description: adventure.description,
      participants_needed: 5,
      current_participants: [],
      duration_hours: adventure.duration_hours,
      phases: [
        {
          id: `phase-${Date.now()}`,
          name: "Planning",
          description: "Plan the adventure together",
          tasks: ["Share ideas", "Vote on approach", "Assign roles"],
          completed_by: []
        },
        {
          id: `phase-${Date.now()}-2`,
          name: "Execution",
          description: "Work together to complete the adventure",
          tasks: ["Complete tasks", "Help each other", "Share progress"],
          completed_by: []
        },
        {
          id: `phase-${Date.now()}-3`,
          name: "Celebration",
          description: "Celebrate your collective achievement",
          tasks: ["Share reflections", "Celebrate together", "Document the journey"],
          completed_by: []
        }
      ],
      rewards: [
        { type: "xp", value: 150, description: "Collaboration XP" },
        { type: "badge", value: "team_player", description: "Team Player Badge" },
        { type: "title", value: "Collaborator", description: "Collaborator Title" }
      ],
      status: "recruiting"
    };
  }

  // ─── Private Helpers ─────────────────────────────────────────────────────────

  private startWorldClock(): void {
    // Update world state every minute
    this.updateInterval = setInterval(() => {
      const newTime = this.getCurrentWorldTime(new Date());
      if (newTime !== this.currentState.world_time) {
        this.currentState.world_time = newTime;
        this.notifyListeners();
      }
    }, 60000); // Check every minute
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => listener(this.currentState));
  }

  public destroy(): void {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }
    this.listeners.clear();
  }
}

// ─── Singleton Instance ────────────────────────────────────────────────────────

export const worldEngine = new WorldEngine();

export { SEASON_THEMES, WORLD_TIMES };
