import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles, Heart, Compass, Users, Target,
  ChevronRight, CheckCircle2, Circle, Star, Zap,
  Shield, BookOpen, Globe, ArrowRight, Home, MessageCircle
} from "lucide-react";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { MotionWrapper } from "@/components/MotionWrapper";
import { getCompanionMatches } from "@/services/onboardingApi";
import { useAuth } from "@/contexts/AuthContext";

interface OnboardingStage {
  id: string;
  title: string;
  description: string;
  icon: any;
  completed: boolean;
  current: boolean;
}

interface Strength {
  category: string;
  score: number;
  evidence: string;
}

interface PathChoice {
  path_type: string;
  reasoning: string;
}

// ─── Shared Data ─────────────────────────────────────────────────────────────

const strengthCategories = [
  { id: "kindness", name: "Kindness & Empathy", icon: Heart, description: "You naturally care for others" },
  { id: "creativity", name: "Creativity & Innovation", icon: Sparkles, description: "You see possibilities everywhere" },
  { id: "leadership", name: "Leadership & Guidance", icon: Shield, description: "You inspire others to grow" },
  { id: "collaboration", name: "Collaboration & Teamwork", icon: Users, description: "You bring people together" },
  { id: "learning", name: "Learning & Curiosity", icon: BookOpen, description: "You seek knowledge eagerly" },
  { id: "teaching", name: "Teaching & Mentoring", icon: Star, description: "You love sharing wisdom" },
  { id: "problem_solving", name: "Problem Solving", icon: Target, description: "You find solutions where others see obstacles" },
  { id: "communication", name: "Communication", icon: MessageCircle, description: "You express ideas clearly" },
  { id: "resilience", name: "Resilience & Perseverance", icon: Zap, description: "You bounce back stronger" },
  { id: "vision", name: "Vision & Big Picture Thinking", icon: Globe, description: "You see the grand design" },
];

const pathTypes = [
  { id: "helper", name: "Helper", description: "Guide and support others on their journey", icon: Heart },
  { id: "creator", name: "Creator", description: "Build and innovate with your unique vision", icon: Sparkles },
  { id: "explorer", name: "Explorer", description: "Discover new paths and hidden knowledge", icon: Compass },
  { id: "connector", name: "Connector", description: "Build community and meaningful relationships", icon: Users },
  { id: "teacher", name: "Teacher", description: "Share knowledge and mentor others", icon: Star },
  { id: "healer", name: "Healer", description: "Support and nurture those in need", icon: Shield },
  { id: "builder", name: "Builder", description: "Create lasting impact and infrastructure", icon: Target },
  { id: "storyteller", name: "Storyteller", description: "Preserve and share the wisdom of the House", icon: BookOpen },
];

export default function OnboardingJourney() {
  const navigate = useNavigate();
  const [currentStage, setCurrentStage] = useState(0);
  const [discoveredStrengths, setDiscoveredStrengths] = useState<Strength[]>([]);
  const [chosenPath, setChosenPath] = useState<PathChoice | null>(null);
  const [companionMatches, setCompanionMatches] = useState<any[]>([]);
  const [companionLoading, setCompanionLoading] = useState(false);
  const { user } = useAuth();

  const stages: OnboardingStage[] = [
    {
      id: "welcome",
      title: "Welcome to the House",
      description: "Begin your journey in the House of Ravana",
      icon: Home,
      completed: false,
      current: true,
    },
    {
      id: "strength_discovery",
      title: "Discover Your Strengths",
      description: "Let Cassie help you discover your unique gifts",
      icon: Sparkles,
      completed: false,
      current: false,
    },
    {
      id: "path_selection",
      title: "Choose Your Path",
      description: "Select the path that resonates with your soul",
      icon: Compass,
      completed: false,
      current: false,
    },
    {
      id: "first_quest",
      title: "Your First Quest",
      description: "Complete your first meaningful quest",
      icon: Target,
      completed: false,
      current: false,
    },
    {
      id: "companion_matching",
      title: "Meet Your Companions",
      description: "Connect with compatible travelers",
      icon: Users,
      completed: false,
      current: false,
    },
    {
      id: "community_integration",
      title: "Join the Community",
      description: "Become a full member of the House",
      icon: Heart,
      completed: false,
      current: false,
    },
  ];

  const [journeyStages, setJourneyStages] = useState<OnboardingStage[]>(stages);

  // Fetch real companion matches from the backend when the companion_matching stage is reached
  useEffect(() => {
    const stage = journeyStages[currentStage];
    if (stage?.id === "companion_matching" && user?.id && !companionLoading) {
      setCompanionLoading(true);
      getCompanionMatches(user.id as unknown as number)
        .then((matches) => {
          // Transform real CompanionMatch data to the shape the UI expects
          const transformed = matches.map((m: any) => {
            const isUserA = String(m.user_a_id) === String(user.id);
            const otherUsername = isUserA ? m.user_b_username : m.user_a_username;
            return {
              id: m.id,
              username: otherUsername,
              display_name: otherUsername,
              avatar_url: null,
              compatibility_score: m.compatibility_score,
              match_reasons: m.match_reasons,
              shared_interests: m.shared_interests,
            };
          });
          setCompanionMatches(transformed);
        })
        .catch(() => {
          // No real matches available — show truthful empty state
          setCompanionMatches([]);
        })
        .finally(() => setCompanionLoading(false));
    }
  }, [currentStage, journeyStages, user?.id]);

  const handleStrengthSelect = (strength: any) => {
    if (!discoveredStrengths.find(s => s.category === strength.id)) {
      setDiscoveredStrengths([...discoveredStrengths, {
        category: strength.id,
        score: 8,
        evidence: "Self-assessment during onboarding"
      }]);
    }
  };

  const handlePathSelect = (path: any) => {
    setChosenPath({
      path_type: path.id,
      reasoning: `I resonate with the ${path.name} path because ${path.description.toLowerCase()}`
    });
  };

  const handleNextStage = () => {
    if (currentStage < journeyStages.length - 1) {
      const updatedStages = journeyStages.map((stage, idx) => ({
        ...stage,
        completed: idx < currentStage,
        current: idx === currentStage + 1,
      }));
      setJourneyStages(updatedStages);
      setCurrentStage(currentStage + 1);
    } else {
      // Onboarding complete
      navigate("/home");
    }
  };

  const renderStageContent = () => {
    switch (journeyStages[currentStage]?.id) {
      case "welcome":
        return <WelcomeStage onNext={handleNextStage} />;
      case "strength_discovery":
        return (
          <StrengthDiscoveryStage
            strengths={discoveredStrengths}
            onSelect={handleStrengthSelect}
            onNext={handleNextStage}
          />
        );
      case "path_selection":
        return (
          <PathSelectionStage
            chosenPath={chosenPath}
            onSelect={handlePathSelect}
            onNext={handleNextStage}
          />
        );
      case "first_quest":
        return <FirstQuestStage onNext={handleNextStage} />;
      case "companion_matching":
        return (
          <CompanionMatchingStage
            matches={companionMatches}
            loading={companionLoading}
            onNext={handleNextStage}
          />
        );
      case "community_integration":
        return <CommunityIntegrationStage onNext={handleNextStage} />;
      default:
        return null;
    }
  };

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg">
        <BackgroundStars />
        <FloatingOrbs />

        <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
          <div className="max-w-3xl w-full">
            {/* Progress Indicator */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                {journeyStages.map((stage, idx) => {
                  const Icon = stage.icon;
                  return (
                    <div key={stage.id} className="flex items-center flex-1">
                      <div className="flex flex-col items-center">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          stage.completed
                            ? 'bg-green-500/20 border-2 border-green-400'
                            : stage.current
                            ? 'bg-cosmic-gold/20 border-2 border-cosmic-gold'
                            : 'bg-cosmic-space/30 border-2 border-cosmic-text/20'
                        }`}>
                          {stage.completed ? (
                            <CheckCircle2 size={20} className="text-green-400" />
                          ) : (
                            <Icon size={20} className={
                              stage.current ? 'text-cosmic-gold' : 'text-cosmic-text/40'
                            } />
                          )}
                        </div>
                        <span className={`text-[9px] font-mono mt-1 ${
                          stage.current ? 'text-cosmic-gold' : 'text-cosmic-text/40'
                        }`}>
                          {stage.title}
                        </span>
                      </div>
                      {idx < journeyStages.length - 1 && (
                        <div className={`flex-1 h-0.5 mx-2 ${
                          stage.completed ? 'bg-green-400' : 'bg-cosmic-text/10'
                        }`} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Stage Content */}
            <GlassCard className="p-8" glow>
              {renderStageContent()}
            </GlassCard>
          </div>
        </div>
      </div>
    </MotionWrapper>
  );
}

// ─── Welcome Stage ────────────────────────────────────────────────────────────

function WelcomeStage({ onNext }: { onNext: () => void }) {
  return (
    <div className="text-center">
      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center mx-auto mb-6">
        <Home size={40} className="text-cosmic-space" />
      </div>
      
      <h2 className="text-3xl font-orbitron font-bold text-cosmic-text mb-4">
        Welcome to the House of Ravana
      </h2>
      
      <p className="text-lg text-cosmic-text/70 mb-6 leading-relaxed">
        You've arrived at a place unlike any other. Here, you'll find purpose, community, and a journey uniquely yours.
      </p>

      <div className="bg-cosmic-gold/5 border border-cosmic-gold/20 rounded-xl p-6 mb-6 text-left">
        <div className="flex items-start gap-3">
          <Sparkles size={20} className="text-cosmic-gold mt-1" />
          <div>
            <h3 className="text-sm font-orbitron text-cosmic-gold uppercase tracking-wider mb-2">
              Cassie's Welcome
            </h3>
            <p className="text-sm text-cosmic-text/80 leading-relaxed italic">
              "Welcome, traveler. I'm Cassie, your guide in this sanctuary. Every member's journey here is unique—shaped by their strengths, passions, and connections. I'll help you discover yours. Are you ready to begin?"
            </p>
          </div>
        </div>
      </div>

      <GlassButton variant="gradient" onClick={onNext} className="text-base px-8 py-3">
        Begin My Journey
        <ArrowRight size={18} />
      </GlassButton>
    </div>
  );
}

// ─── Strength Discovery Stage ─────────────────────────────────────────────────

function StrengthDiscoveryStage({
  strengths,
  onSelect,
  onNext
}: {
  strengths: Strength[];
  onSelect: (strength: any) => void;
  onNext: () => void;
}) {
  const [selectedCount, setSelectedCount] = useState(strengths.length);

  const handleStrengthClick = (strength: any) => {
    onSelect(strength);
    setSelectedCount(prev => prev + (strengths.find(s => s.category === strength.id) ? 0 : 1));
  };

  return (
    <div>
      <div className="text-center mb-6">
        <Sparkles size={48} className="text-cosmic-gold mx-auto mb-4" />
        <h2 className="text-2xl font-orbitron font-bold text-cosmic-text mb-2">
          Discover Your Strengths
        </h2>
        <p className="text-sm text-cosmic-text/60">
          Select the strengths that resonate with you. Choose at least 3.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-6">
        {strengthCategories.map((strength) => {
          const Icon = strength.icon;
          const isSelected = strengths.find(s => s.category === strength.id);
          
          return (
            <button
              key={strength.id}
              onClick={() => handleStrengthClick(strength)}
              className={`p-4 rounded-xl border-2 transition-all duration-300 text-left ${
                isSelected
                  ? 'border-cosmic-gold bg-cosmic-gold/10'
                  : 'border-cosmic-gold/20 hover:border-cosmic-gold/40'
              }`}
            >
              <Icon size={24} className={`mb-2 ${isSelected ? 'text-cosmic-gold' : 'text-cosmic-text/60'}`} />
              <h3 className="text-sm font-semibold text-cosmic-text mb-1">
                {strength.name}
              </h3>
              <p className="text-xs text-cosmic-text/60">
                {strength.description}
              </p>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs text-cosmic-text/60">
          Selected: {selectedCount} / 10
        </p>
        <GlassButton
          variant="gradient"
          onClick={onNext}
          disabled={selectedCount < 3}
          className="px-6"
        >
          Continue
          <ChevronRight size={16} />
        </GlassButton>
      </div>
    </div>
  );
}

// ─── Path Selection Stage ─────────────────────────────────────────────────────

function PathSelectionStage({
  chosenPath,
  onSelect,
  onNext
}: {
  chosenPath: PathChoice | null;
  onSelect: (path: any) => void;
  onNext: () => void;
}) {
  return (
    <div>
      <div className="text-center mb-6">
        <Compass size={48} className="text-cosmic-gold mx-auto mb-4" />
        <h2 className="text-2xl font-orbitron font-bold text-cosmic-text mb-2">
          Choose Your Path
        </h2>
        <p className="text-sm text-cosmic-text/60">
          Select the path that aligns with your strengths and aspirations
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-6">
        {pathTypes.map((path) => {
          const Icon = path.icon;
          const isSelected = chosenPath?.path_type === path.id;
          
          return (
            <button
              key={path.id}
              onClick={() => onSelect(path)}
              className={`p-4 rounded-xl border-2 transition-all duration-300 text-left ${
                isSelected
                  ? 'border-cosmic-gold bg-cosmic-gold/10 scale-105'
                  : 'border-cosmic-gold/20 hover:border-cosmic-gold/40'
              }`}
            >
              <Icon size={28} className={`mb-2 ${isSelected ? 'text-cosmic-gold' : 'text-cosmic-text/60'}`} />
              <h3 className="text-sm font-semibold text-cosmic-text mb-1">
                {path.name}
              </h3>
              <p className="text-xs text-cosmic-text/60">
                {path.description}
              </p>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs text-cosmic-text/60">
          {chosenPath ? 'Path selected!' : 'Select a path to continue'}
        </p>
        <GlassButton
          variant="gradient"
          onClick={onNext}
          disabled={!chosenPath}
          className="px-6"
        >
          Continue
          <ChevronRight size={16} />
        </GlassButton>
      </div>
    </div>
  );
}

// ─── First Quest Stage ────────────────────────────────────────────────────────

function FirstQuestStage({ onNext }: { onNext: () => void }) {
  const firstQuest = {
    title: "Share Your First Creation",
    description: "Create something meaningful to introduce yourself to the community. This could be a thought, a story, a question, or an image.",
    difficulty: "easy",
    xp_reward: 100,
    objectives: [
      { id: "1", description: "Think about what you'd like to share", completed: false },
      { id: "2", description: "Create your first post", completed: false },
      { id: "3", description: "Share it with the community", completed: false },
    ],
  };

  return (
    <div>
      <div className="text-center mb-6">
        <Target size={48} className="text-cosmic-gold mx-auto mb-4" />
        <h2 className="text-2xl font-orbitron font-bold text-cosmic-text mb-2">
          Your First Quest
        </h2>
        <p className="text-sm text-cosmic-text/60">
          Complete this quest to officially begin your journey
        </p>
      </div>

      <div className="bg-cosmic-gold/5 border border-cosmic-gold/20 rounded-xl p-6 mb-6">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-12 h-12 rounded-xl bg-cosmic-gold/20 flex items-center justify-center">
            <Target size={24} className="text-cosmic-gold" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-cosmic-text mb-1">
              {firstQuest.title}
            </h3>
            <p className="text-sm text-cosmic-text/70 mb-2">
              {firstQuest.description}
            </p>
            <div className="flex items-center gap-3">
              <span className="text-xs text-cosmic-text/60">
                Difficulty: {firstQuest.difficulty}
              </span>
              <span className="text-xs text-cosmic-gold">
                +{firstQuest.xp_reward} XP
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          {firstQuest.objectives.map((obj) => (
            <div
              key={obj.id}
              className="flex items-start gap-3 p-3 rounded-lg bg-cosmic-space/30"
            >
              <Circle size={16} className="text-cosmic-text/30 mt-0.5" />
              <span className="text-sm text-cosmic-text/80">
                {obj.description}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <p className="text-xs text-cosmic-text/60">
          Complete this quest to unlock companion matching
        </p>
        <GlassButton
          variant="gradient"
          onClick={onNext}
          className="px-6"
        >
          I'll Complete This Quest
          <ArrowRight size={16} />
        </GlassButton>
      </div>
    </div>
  );
}

// ─── Companion Matching Stage ─────────────────────────────────────────────────

function CompanionMatchingStage({
  matches,
  loading,
  onNext
}: {
  matches: any[];
  loading: boolean;
  onNext: () => void;
}) {
  return (
    <div>
      <div className="text-center mb-6">
        <Users size={48} className="text-cosmic-gold mx-auto mb-4" />
        <h2 className="text-2xl font-orbitron font-bold text-cosmic-text mb-2">
          Meet Your Companions
        </h2>
        <p className="text-sm text-cosmic-text/60">
          Cassie has found compatible travelers for you
        </p>
      </div>

      {loading ? (
        <div className="text-center py-8">
          <p className="text-sm text-cosmic-text/60">Searching for compatible travelers…</p>
        </div>
      ) : matches.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-sm text-cosmic-text/60">
            No companion matches found yet. Continue your journey and check back later.
          </p>
        </div>
      ) : (
        <div className="space-y-3 mb-6">
          {matches.map((match) => (
            <div
              key={match.id}
              className="p-4 rounded-xl bg-cosmic-gold/5 border border-cosmic-gold/20"
            >
              <div className="flex items-start gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 flex items-center justify-center">
                  {match.avatar_url ? (
                    <img src={match.avatar_url} className="w-full h-full rounded-full object-cover" alt="" />
                  ) : (
                    <span className="text-cosmic-gold font-bold font-orbitron">
                      {match.display_name?.[0]?.toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-sm font-semibold text-cosmic-text">
                      {match.display_name}
                    </h3>
                    <span className="text-xs text-cosmic-gold">
                      {match.compatibility_score}% match
                    </span>
                  </div>
                  <p className="text-xs text-cosmic-text/60 mb-2">
                    @{match.username}
                  </p>
                  <div className="flex flex-wrap gap-1 mb-2">
                    {match.shared_interests.map((interest: string) => (
                      <span
                        key={interest}
                        className="text-[10px] px-2 py-0.5 rounded-full bg-cosmic-gold/10 text-cosmic-gold"
                      >
                        {interest}
                      </span>
                    ))}
                  </div>
                  <div className="space-y-1">
                    {match.match_reasons.map((reason: string, idx: number) => (
                      <p key={idx} className="text-xs text-cosmic-text/50">
                        • {reason}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between">
        <p className="text-xs text-cosmic-text/60">
          You can connect with them after onboarding
        </p>
        <GlassButton
          variant="gradient"
          onClick={onNext}
          className="px-6"
        >
          Continue
          <ChevronRight size={16} />
        </GlassButton>
      </div>
    </div>
  );
}

// ─── Community Integration Stage ─────────────────────────────────────────────

function CommunityIntegrationStage({ onNext }: { onNext: () => void }) {
  return (
    <div className="text-center">
      <div className="w-20 h-20 rounded-full bg-gradient-to-br from-cosmic-terracotta to-cosmic-gold flex items-center justify-center mx-auto mb-6">
        <CheckCircle2 size={40} className="text-cosmic-space" />
      </div>
      
      <h2 className="text-3xl font-orbitron font-bold text-cosmic-text mb-4">
        You're Ready!
      </h2>
      
      <p className="text-lg text-cosmic-text/70 mb-6 leading-relaxed">
        Your journey in the House of Ravana begins now. Remember:
      </p>

      <div className="bg-cosmic-gold/5 border border-cosmic-gold/20 rounded-xl p-6 mb-6 text-left space-y-3">
        <div className="flex items-start gap-3">
          <Heart size={20} className="text-cosmic-terracotta mt-1" />
          <p className="text-sm text-cosmic-text/80">
            <span className="font-semibold">Belonging matters</span> — You're part of a community that values you
          </p>
        </div>
        <div className="flex items-start gap-3">
          <Target size={20} className="text-cosmic-gold mt-1" />
          <p className="text-sm text-cosmic-text/80">
            <span className="font-semibold">Purpose guides you</span> — Daily quests help you grow
          </p>
        </div>
        <div className="flex items-start gap-3">
          <Users size={20} className="text-blue-400 mt-1" />
          <p className="text-sm text-cosmic-text/80">
            <span className="font-semibold">Connections enrich</span> — Build meaningful relationships
          </p>
        </div>
        <div className="flex items-start gap-3">
          <Sparkles size={20} className="text-purple-400 mt-1" />
          <p className="text-sm text-cosmic-text/80">
            <span className="font-semibold">Cassie is here</span> — Ask for guidance anytime
          </p>
        </div>
      </div>

      <GlassButton variant="gradient" onClick={onNext} className="text-base px-8 py-3">
        Enter the House
        <Home size={18} />
      </GlassButton>
    </div>
  );
}
