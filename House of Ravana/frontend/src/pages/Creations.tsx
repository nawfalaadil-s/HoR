import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { 
  Sparkles, Plus, Heart, MessageCircle, Users,
  Lightbulb, Palette, Hammer, BookOpen, GraduationCap,
  Swords, BookMarked, HandHeart, Music, Star,
  Search, Filter
} from "lucide-react";
import { MotionWrapper } from "@/components/MotionWrapper";
import { GlassCard } from "@/components/GlassCard";
import { useCreateCreation, useFeedCreations } from "@/hooks";
import type { Creation, CreationType } from "@/types";

// ─── Creation Type Configuration ─────────────────────────────────────────────
const CREATION_TYPE_CONFIG: Record<CreationType, {
  icon: any;
  label: string;
  description: string;
  color: string;
  bgColor: string;
}> = {
  idea: {
    icon: Lightbulb,
    label: "Idea",
    description: "Share a spark of inspiration",
    color: "text-yellow-400",
    bgColor: "from-yellow-500/10 to-yellow-400/10",
  },
  story: {
    icon: BookMarked,
    label: "Story",
    description: "Tell a tale worth sharing",
    color: "text-purple-400",
    bgColor: "from-purple-500/10 to-purple-400/10",
  },
  art: {
    icon: Palette,
    label: "Art",
    description: "Express yourself visually",
    color: "text-pink-400",
    bgColor: "from-pink-500/10 to-pink-400/10",
  },
  music: {
    icon: Music,
    label: "Music",
    description: "Share your melodies and rhythms",
    color: "text-fuchsia-400",
    bgColor: "from-fuchsia-500/10 to-fuchsia-400/10",
  },
  lesson: {
    icon: GraduationCap,
    label: "Lesson",
    description: "Share what you've learned",
    color: "text-green-400",
    bgColor: "from-green-500/10 to-green-400/10",
  },
  project: {
    icon: Hammer,
    label: "Project",
    description: "Build something tangible",
    color: "text-cosmic-gold",
    bgColor: "from-cosmic-gold/10 to-cosmic-terracotta/10",
  },
  challenge: {
    icon: Swords,
    label: "Challenge",
    description: "Invite others to grow",
    color: "text-red-400",
    bgColor: "from-red-500/10 to-red-400/10",
  },
  dream: {
    icon: Star,
    label: "Dream",
    description: "Share your visions and aspirations",
    color: "text-indigo-400",
    bgColor: "from-indigo-500/10 to-indigo-400/10",
  },
  journal: {
    icon: BookOpen,
    label: "Journal",
    description: "Reflect on your journey",
    color: "text-blue-400",
    bgColor: "from-blue-500/10 to-blue-400/10",
  },
  collaboration_request: {
    icon: Users,
    label: "Collaboration",
    description: "Propose working together",
    color: "text-cyan-400",
    bgColor: "from-cyan-500/10 to-cyan-400/10",
  },
};

// ─── Creation Card ────────────────────────────────────────────────────────────
function CreationCard({ creation }: { creation: Creation }) {
  const navigate = useNavigate();
  const config = CREATION_TYPE_CONFIG[creation.type as CreationType] || CREATION_TYPE_CONFIG.idea;
  const Icon = config.icon;

  return (
    <GlassCard className="p-5 cursor-pointer hover:border-cosmic-gold/30 transition-all duration-300">
      <div className="flex items-start gap-4">
        <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${config.bgColor} flex items-center justify-center shrink-0`}>
          <Icon size={20} className={config.color} />
        </div>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between mb-2">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className={`text-[10px] font-orbitron tracking-wider ${config.color} uppercase`}>
                  {config.label}
                </span>
              </div>
              {creation.title && (
                <h3 className="text-sm font-semibold text-cosmic-text mb-1">
                  {creation.title}
                </h3>
              )}
            </div>
          </div>
          
          <p className="text-xs text-cosmic-text/70 mb-3 line-clamp-3">
            {creation.content}
          </p>
          
          {creation.image_url && (
            <div className="relative rounded-xl overflow-hidden mb-3">
              <img 
                src={creation.image_url} 
                alt="" 
                className="w-full rounded-xl object-cover max-h-48 border border-cosmic-gold/10"
              />
            </div>
          )}
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 text-[10px] text-cosmic-text/40">
              <span className="flex items-center gap-1">
                <Heart size={12} />
                {creation.likes_count}
              </span>
              <span className="flex items-center gap-1">
                <MessageCircle size={12} />
                {creation.comments_count}
              </span>
              {creation.collaborations_count > 0 && (
                <span className="flex items-center gap-1">
                  <Users size={12} />
                  {creation.collaborations_count}
                </span>
              )}
            </div>
            
            <span className="text-[10px] text-cosmic-text/30 font-mono">
              {new Date(creation.created_at).toLocaleDateString('en-US', {
                month: 'short',
                day: 'numeric'
              })}
            </span>
          </div>
          
          {creation.profiles && (
            <div className="flex items-center gap-2 mt-3 pt-3 border-t border-cosmic-gold/10">
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-cosmic-terracotta/30 to-cosmic-gold/30 flex items-center justify-center">
                {creation.profiles.avatar_url ? (
                  <img src={creation.profiles.avatar_url} className="w-full h-full rounded-full object-cover" alt="" />
                ) : (
                  <span className="text-cosmic-gold font-bold font-orbitron text-[10px]">
                    {creation.profiles.username[0].toUpperCase()}
                  </span>
                )}
              </div>
              <span className="text-xs text-cosmic-text/60">
                {creation.profiles.display_name || creation.profiles.username}
              </span>
            </div>
          )}
        </div>
      </div>
    </GlassCard>
  );
}

// ─── Create Creation Modal ────────────────────────────────────────────────────
function CreateCreationModal({ 
  onClose, 
  onSubmit 
}: { 
  onClose: () => void; 
  onSubmit: (data: { type: CreationType; title: string; content: string }) => void;
}) {
  const [selectedType, setSelectedType] = useState<CreationType | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  const handleSubmit = () => {
    if (!selectedType || !content.trim()) return;
    onSubmit({ type: selectedType, title: title.trim(), content: content.trim() });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-cosmic-space/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <GlassCard className="p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
          Create New Creation
        </h3>
        <p className="text-xs text-cosmic-text/60 mb-6">
          Choose a type that best describes what you want to share or create.
        </p>
        
        {!selectedType ? (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
            {Object.entries(CREATION_TYPE_CONFIG).map(([type, config]) => {
              const Icon = config.icon;
              return (
                <button
                  key={type}
                  onClick={() => setSelectedType(type as CreationType)}
                  className={`p-4 rounded-xl bg-gradient-to-br ${config.bgColor} border border-cosmic-gold/10 hover:border-cosmic-gold/30 transition-all duration-300 text-left`}
                >
                  <div className={`w-10 h-10 rounded-full bg-cosmic-space/30 flex items-center justify-center mb-2`}>
                    <Icon size={18} className={config.color} />
                  </div>
                  <h4 className={`text-sm font-semibold ${config.color} mb-1`}>
                    {config.label}
                  </h4>
                  <p className="text-[10px] text-cosmic-text/60">
                    {config.description}
                  </p>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-2 p-3 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/10">
              {(() => {
                const config = CREATION_TYPE_CONFIG[selectedType];
                const Icon = config.icon;
                return (
                  <>
                    <Icon size={18} className={config.color} />
                    <span className={`text-sm font-semibold ${config.color}`}>
                      {config.label}
                    </span>
                  </>
                );
              })()}
              <button 
                onClick={() => setSelectedType(null)}
                className="ml-auto text-xs text-cosmic-text/40 hover:text-cosmic-text"
              >
                Change
              </button>
            </div>
            
            <div>
              <label className="text-xs text-cosmic-text/60 mb-2 block">
                Title (optional)
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Give your creation a name..."
                className="w-full px-4 py-3 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text text-sm placeholder:text-cosmic-text/30 focus:outline-none focus:border-cosmic-gold/30"
              />
            </div>
            
            <div>
              <label className="text-xs text-cosmic-text/60 mb-2 block">
                Content *
              </label>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Share your thoughts, ideas, or creations..."
                rows={8}
                className="w-full px-4 py-3 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text text-sm placeholder:text-cosmic-text/30 focus:outline-none focus:border-cosmic-gold/30 resize-none"
              />
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSelectedType(null)}
                className="flex-1 py-2.5 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text/60 text-xs font-orbitron tracking-wider hover:border-cosmic-gold/30 transition-all duration-300"
              >
                Back
              </button>
              <button
                onClick={handleSubmit}
                disabled={!content.trim()}
                className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space text-xs font-orbitron tracking-wider hover:shadow-lg hover:shadow-cosmic-gold/20 transition-all duration-300 disabled:opacity-50"
              >
                Create
              </button>
            </div>
          </div>
        )}
        
        <button 
          onClick={onClose}
          className="w-full mt-4 py-2.5 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text/60 text-xs font-orbitron tracking-wider hover:border-cosmic-gold/30 hover:text-cosmic-text transition-all duration-300"
        >
          Cancel
        </button>
      </GlassCard>
    </div>
  );
}

// ─── Main Creations Page ──────────────────────────────────────────────────────
export default function Creations() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [activeFilter, setActiveFilter] = useState<CreationType | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const { data: feedCreations = [], isLoading, error } = useFeedCreations();
  const { mutate: createCreation, isPending } = useCreateCreation();

  const creations: Creation[] = (feedCreations ?? []).map((post) => ({
    id: post.id,
    user_id: post.user_id,
    type: "idea" as CreationType,
    title: null,
    content: post.content,
    image_url: post.image_url,
    status: post.is_draft ? "draft" : "published",
    is_public: !post.is_draft,
    likes_count: post.likes_count,
    comments_count: post.comments_count,
    collaborations_count: 0,
    created_at: post.created_at,
    updated_at: post.updated_at,
    profiles: post.profiles,
  }));

  const filteredCreations = creations.filter((creation) => {
    const matchesType = activeFilter === "all" || creation.type === activeFilter;
    const matchesSearch = !searchQuery || 
      creation.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      creation.title?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesType && matchesSearch;
  });

  const handleCreateCreation = (data: { type: CreationType; title: string; content: string }) => {
    const content = [data.title, data.content].filter(Boolean).join("\n\n").trim();
    if (!content) return;

    createCreation({ content });
    setShowCreateModal(false);
  };

  return (
    <MotionWrapper>
      <div className="min-h-screen cosmic-bg">
        {/* Animated stars background */}
        <div className="stars-container">
          <div className="star" /><div className="star" /><div className="star" /><div className="star" /><div className="star" />
          <div className="star" /><div className="star" /><div className="star" /><div className="star" /><div className="star" />
        </div>
        
        <main className="max-w-4xl mx-auto px-4 py-8 relative z-10">
          {/* Header */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Sparkles size={20} className="text-cosmic-gold" />
                <h1 className="text-2xl font-bold font-orbitron tracking-wider bg-gradient-to-r from-cosmic-text to-cosmic-gold bg-clip-text text-transparent">
                  CREATIONS
                </h1>
              </div>
              <button 
                onClick={() => setShowCreateModal(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space text-xs font-orbitron tracking-wider hover:shadow-lg hover:shadow-cosmic-gold/20 transition-all duration-300"
              >
                <Plus size={14} />
                Create
              </button>
            </div>
            <p className="text-xs text-cosmic-text/60">
              Every creation has purpose. Share ideas, stories, art, music, lessons, projects, challenges, dreams, journals, and collaboration requests.
            </p>
          </div>
          
          {/* Search and Filter */}
          <div className="mb-6 space-y-3">
            <div className="relative">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-cosmic-text/40" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search creations..."
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text text-sm placeholder:text-cosmic-text/30 focus:outline-none focus:border-cosmic-gold/30"
              />
            </div>
            
            <div className="overflow-x-auto">
              <div className="flex gap-2 pb-2">
                <button
                  onClick={() => setActiveFilter("all")}
                  className={`px-4 py-2 rounded-xl text-xs font-orbitron tracking-wider whitespace-nowrap transition-all duration-300 ${
                    activeFilter === "all"
                      ? "bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space"
                      : "bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text/60 hover:border-cosmic-gold/30"
                  }`}
                >
                  All
                </button>
                {Object.entries(CREATION_TYPE_CONFIG).map(([type, config]) => {
                  const count = creations.filter(c => c.type === type).length;
                  if (count === 0) return null;
                  return (
                    <button
                      key={type}
                      onClick={() => setActiveFilter(type as CreationType)}
                      className={`px-4 py-2 rounded-xl text-xs font-orbitron tracking-wider whitespace-nowrap transition-all duration-300 ${
                        activeFilter === type
                          ? `bg-gradient-to-r ${config.bgColor} border ${config.color}`
                          : "bg-cosmic-space/30 border border-cosmic-gold/10 text-cosmic-text/60 hover:border-cosmic-gold/30"
                      }`}
                    >
                      {config.label} ({count})
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          
          {isLoading && (
            <GlassCard className="p-8 text-center">
              <p className="text-sm text-cosmic-text/70">Loading creations…</p>
            </GlassCard>
          )}

          {error && (
            <GlassCard className="p-4 mb-4 border-cosmic-terracotta/30">
              <p className="text-sm text-cosmic-text/70">Unable to load creations right now.</p>
            </GlassCard>
          )}

          {/* Creations Grid */}
          {!isLoading && filteredCreations.length === 0 ? (
            <GlassCard className="p-12 text-center">
              <Sparkles size={48} className="text-cosmic-text/20 mx-auto mb-4" />
              <h3 className="text-lg font-orbitron font-bold text-cosmic-text mb-2">
                No creations yet
              </h3>
              <p className="text-sm text-cosmic-text/60 mb-6">
                Start creating something meaningful. Every idea, art, story, or project matters.
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                disabled={isPending}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold text-cosmic-space text-sm font-orbitron tracking-wider hover:shadow-lg hover:shadow-cosmic-gold/20 transition-all duration-300 disabled:opacity-50"
              >
                <Plus size={16} />
                Create Your First
              </button>
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredCreations.map((creation) => (
                <CreationCard key={creation.id} creation={creation} />
              ))}
            </div>
          )}
          
          {/* Create Creation Modal */}
          {showCreateModal && (
            <CreateCreationModal
              onClose={() => setShowCreateModal(false)}
              onSubmit={handleCreateCreation}
            />
          )}
        </main>
      </div>
    </MotionWrapper>
  );
}