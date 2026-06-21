// ─── Happiness Engine Types ───────────────────────────────────────────────────

export type Mood =
  | "energetic"    // Ready to take on the world
  | "curious"      // Want to explore and learn
  | "creative"     // In the mood to make something
  | "social"       // Want to connect with others
  | "peaceful"     // Need calm and relaxation
  | "reflective"   // Want to journal and think
  | "helpful"      // Want to support others
  | "overwhelmed"  // Need guidance and simplicity
  | "lonely"       // Need connection and belonging
  | "celebratory"; // Feeling great, want to share joy

export type Intent =
  | "learn"        // Acquire new knowledge or skills
  | "build"        // Create or work on a project
  | "create"       // Express through art, writing, music
  | "meet"         // Connect with new people
  | "relax"        // Unwind and find peace
  | "help"         // Support another member
  | "reflect"      // Journal or think deeply
  | "explore"      // Discover something new
  | "collaborate"  // Work with others on something
  | "celebrate";   // Share joy and achievements

export interface MoodState {
  currentMood: Mood | null;
  currentIntent: Intent | null;
  lastUpdated: string | null;
  history: MoodEntry[];
}

export interface MoodEntry {
  mood: Mood;
  intent: Intent | null;
  timestamp: string;
  context: string | null; // what they ended up doing
}

export interface MoodResponse {
  greeting: string;
  suggestion: string;
  energyLevel: "low" | "medium" | "high";
  socialPreference: "solo" | "together" | "any";
  recommendedActions: string[];
  adaptiveTheme: {
    gradient: string;
    accent: string;
    icon: string;
  };
}

// ─── Mood-to-Intent mappings ───────────────────────────────────────────────────

export const MOOD_INTENT_MAP: Record<Mood, { label: string; icon: string; intents: Intent[]; description: string }> = {
  energetic: {
    label: "Energetic ⚡",
    icon: "⚡",
    intents: ["build", "create", "explore", "collaborate"],
    description: "You're feeling powerful! Channel that energy."
  },
  curious: {
    label: "Curious 🔍",
    icon: "🔍",
    intents: ["learn", "explore", "reflect", "meet"],
    description: "Your mind is open to new discoveries."
  },
  creative: {
    label: "Creative 🎨",
    icon: "🎨",
    intents: ["create", "build", "collaborate", "celebrate"],
    description: "Ideas are flowing. Let's make something beautiful."
  },
  social: {
    label: "Social 💬",
    icon: "💬",
    intents: ["meet", "collaborate", "celebrate", "help"],
    description: "Connection fuels your spirit today."
  },
  peaceful: {
    label: "Peaceful 🌿",
    icon: "🌿",
    intents: ["relax", "reflect", "learn", "explore"],
    description: "Find your center. Gentle moments matter."
  },
  reflective: {
    label: "Reflective 📝",
    icon: "📝",
    intents: ["reflect", "learn", "relax", "create"],
    description: "Your inner world has stories to tell."
  },
  helpful: {
    label: "Helpful 🤝",
    icon: "🤝",
    intents: ["help", "meet", "collaborate", "celebrate"],
    description: "Your kindness can change someone's day."
  },
  overwhelmed: {
    label: "Overwhelmed 🌊",
    icon: "🌊",
    intents: ["relax", "reflect", "learn", "help"],
    description: "Take a breath. Start with something small."
  },
  lonely: {
    label: "Lonely 💙",
    icon: "💙",
    intents: ["meet", "help", "collaborate", "celebrate"],
    description: "You're not alone. Reach out — someone is here."
  },
  celebratory: {
    label: "Celebratory 🎉",
    icon: "🎉",
    intents: ["celebrate", "create", "meet", "help"],
    description: "Your joy is contagious. Share it!"
  },
};

export const INTENT_DETAILS: Record<Intent, { label: string; icon: string; description: string; route: string }> = {
  learn:      { label: "Learn Something New", icon: "📚", description: "Expand your mind with knowledge", route: "/cassie-guide" },
  build:      { label: "Build a Project", icon: "🛠️", description: "Create something tangible", route: "/creations" },
  create:     { label: "Create Art", icon: "🎨", description: "Express yourself creatively", route: "/creations" },
  meet:       { label: "Meet Someone", icon: "👋", description: "Connect with a new person", route: "/explore" },
  relax:      { label: "Relax & Unwind", icon: "🧘", description: "Find peace in the moment", route: "/kingdom/journey-garden" },
  help:       { label: "Help Another", icon: "🤝", description: "Make a difference for someone", route: "/impact" },
  reflect:    { label: "Reflect & Journal", icon: "📝", description: "Explore your inner world", route: "/journey" },
  explore:    { label: "Explore the Kingdom", icon: "🗺️", description: "Discover new places and people", route: "/kingdom" },
  collaborate: { label: "Collaborate", icon: "👥", description: "Create together with others", route: "/guilds" },
  celebrate:  { label: "Celebrate", icon: "🎉", description: "Share joy and achievements", route: "/kingdom/celebration-square" },
};

// ─── Adaptive responses based on mood ──────────────────────────────────────────

export function getMoodResponse(mood: Mood, intent: Intent | null): MoodResponse {
  const responses: Record<Mood, Omit<MoodResponse, "recommendedActions"> & { actions: Record<string, string[]> }> = {
    energetic: {
      greeting: "Let's channel that energy!",
      suggestion: "You're buzzing with potential. Here's what matches your vibe.",
      energyLevel: "high",
      socialPreference: "any",
      adaptiveTheme: { gradient: "from-amber-500/20 to-orange-500/20", accent: "text-amber-400", icon: "⚡" },
      actions: {
        build: ["Start a new project", "Join a guild project", "Complete a challenge"],
        create: ["Begin a creation", "Join a creative sprint", "Submit to gallery"],
        explore: ["Visit the Creation Forge", "Explore guilds", "Discover new quests"],
        collaborate: ["Find a project to join", "Start a group quest", "Invite someone to collaborate"],
      }
    },
    curious: {
      greeting: "Your curiosity is a gift!",
      suggestion: "There's so much to discover. Where shall we start?",
      energyLevel: "medium",
      socialPreference: "any",
      adaptiveTheme: { gradient: "from-blue-500/20 to-cyan-500/20", accent: "text-blue-400", icon: "🔍" },
      actions: {
        learn: ["Browse the knowledge library", "Take a guided lesson", "Ask Cassie a question"],
        explore: ["Visit Cassie's Library", "Explore the kingdom map", "Discover new guilds"],
        reflect: ["Start a reflection journal", "Review your journey", "Set a new intention"],
        meet: ["Find someone with similar interests", "Join a discussion", "Attend a workshop"],
      }
    },
    creative: {
      greeting: "Let the creativity flow!",
      suggestion: "Your imagination is ready to play. Let's make something wonderful.",
      energyLevel: "high",
      socialPreference: "any",
      adaptiveTheme: { gradient: "from-violet-500/20 to-fuchsia-500/20", accent: "text-violet-400", icon: "🎨" },
      actions: {
        create: ["Start a new creation", "Join a creative guild", "Submit to the gallery"],
        build: ["Begin a project", "Find collaborators", "Work on something new"],
        collaborate: ["Join a guild project", "Start a collaborative piece", "Share your work for feedback"],
        celebrate: ["Share your latest creation", "Celebrate a milestone", "Inspire others"],
      }
    },
    social: {
      greeting: "Time to connect!",
      suggestion: "The kingdom is full of wonderful people. Let's find your people.",
      energyLevel: "high",
      socialPreference: "together",
      adaptiveTheme: { gradient: "from-cyan-500/20 to-teal-500/20", accent: "text-cyan-400", icon: "💬" },
      actions: {
        meet: ["Find new friends", "Join a guild", "Attend an event"],
        collaborate: ["Start a group project", "Join a team quest", "Co-create with someone"],
        celebrate: ["Share good news", "Celebrate a friend's achievement", "Host a small event"],
        help: ["Find someone who needs support", "Offer your skills", "Be a mentor"],
      }
    },
    peaceful: {
      greeting: "Breathe. You're exactly where you need to be.",
      suggestion: "Peace is a practice. Let's find your calm corner of the kingdom.",
      energyLevel: "low",
      socialPreference: "solo",
      adaptiveTheme: { gradient: "from-emerald-500/20 to-green-500/20", accent: "text-emerald-400", icon: "🌿" },
      actions: {
        relax: ["Visit the Journey Garden", "Listen to calming music", "Take a mindful moment"],
        reflect: ["Journal your thoughts", "Review your journey gently", "Set a peaceful intention"],
        learn: ["Read something inspiring", "Explore at your own pace", "Listen to a guided reflection"],
        explore: ["Stroll through the kingdom", "Visit quiet spaces", "Discover serene corners"],
      }
    },
    reflective: {
      greeting: "Your inner world has much to say.",
      suggestion: "Reflection is how we grow. Let's explore your thoughts together.",
      energyLevel: "low",
      socialPreference: "solo",
      adaptiveTheme: { gradient: "from-indigo-500/20 to-purple-500/20", accent: "text-indigo-400", icon: "📝" },
      actions: {
        reflect: ["Write in your journal", "Review your journey milestones", "Set new intentions"],
        learn: ["Read wisdom from the library", "Take a reflective lesson", "Ask Cassie for guidance"],
        relax: ["Find a quiet space", "Listen to ambient sounds", "Practice mindfulness"],
        create: ["Write a poem or story", "Create reflective art", "Compose your thoughts"],
      }
    },
    helpful: {
      greeting: "Your kindness makes the kingdom stronger.",
      suggestion: "There are people who would be grateful for your light today.",
      energyLevel: "medium",
      socialPreference: "together",
      adaptiveTheme: { gradient: "from-rose-500/20 to-pink-500/20", accent: "text-rose-400", icon: "🤝" },
      actions: {
        help: ["Find someone who needs support", "Offer encouragement", "Share your knowledge"],
        meet: ["Connect with someone new", "Join a supportive community", "Be a listening ear"],
        collaborate: ["Join a help-oriented project", "Mentor a new member", "Share helpful resources"],
        celebrate: ["Celebrate others' wins", "Send encouragement", "Brighten someone's day"],
      }
    },
    overwhelmed: {
      greeting: "Let's take this one step at a time.",
      suggestion: "You don't have to do everything today. Let's start with something gentle.",
      energyLevel: "low",
      socialPreference: "solo",
      adaptiveTheme: { gradient: "from-sky-500/20 to-blue-500/20", accent: "text-sky-400", icon: "🌊" },
      actions: {
        relax: ["Take a deep breath", "Visit a calm space", "Listen to soothing sounds"],
        reflect: ["Write what's on your mind", "Talk to Cassie", "Set one small intention"],
        learn: ["Learn something easy and fun", "Read something comforting", "Follow a simple guide"],
        help: ["Sometimes helping others helps us", "Do one small kind thing", "Connect gently"],
      }
    },
    lonely: {
      greeting: "You are seen. You are valued. You belong here.",
      suggestion: "Connection is just a step away. The kingdom is waiting for you.",
      energyLevel: "medium",
      socialPreference: "together",
      adaptiveTheme: { gradient: "from-blue-500/20 to-purple-500/20", accent: "text-blue-400", icon: "💙" },
      actions: {
        meet: ["Find a guild to join", "Discover someone new", "Start a conversation"],
        help: ["Helping others creates bonds", "Offer your unique gifts", "Be there for someone"],
        collaborate: ["Join a group activity", "Work on something together", "Share a creation"],
        celebrate: ["Share something about yourself", "Join a celebration", "Let people know you're here"],
      }
    },
    celebratory: {
      greeting: "Your joy is a gift to the kingdom!",
      suggestion: "Celebration is better together. Let's share your light!",
      energyLevel: "high",
      socialPreference: "together",
      adaptiveTheme: { gradient: "from-yellow-500/20 to-amber-500/20", accent: "text-yellow-400", icon: "🎉" },
      actions: {
        celebrate: ["Share your achievement", "Host a celebration", "Inspire others with your story"],
        create: ["Create something celebratory", "Share your joy through art", "Document your milestone"],
        meet: ["Celebrate with friends", "Invite others to join", "Spread positivity"],
        help: ["Lift others up with your joy", "Encourage someone", "Share what you've learned"],
      }
    },
  };

  const moodResponse = responses[mood];
  const recommendedActions = intent && moodResponse.actions[intent]
    ? moodResponse.actions[intent]
    : Object.values(moodResponse.actions).flat().slice(0, 4);

  return {
    greeting: moodResponse.greeting,
    suggestion: moodResponse.suggestion,
    energyLevel: moodResponse.energyLevel,
    socialPreference: moodResponse.socialPreference,
    adaptiveTheme: moodResponse.adaptiveTheme,
    recommendedActions,
  };
}