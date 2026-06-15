import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Award,
  Bot,
  Calendar,
  ChevronRight,
  Flag,
  Heart,
  MessageCircle,
  Radio,
  Shield,
  Sparkles,
  Star,
  TrendingUp,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import { useProfile, useUserPosts, useFollow } from "@/hooks";
import { useAuth } from "@/contexts/AuthContext";
import { formatRelativeTime } from "@/lib/utils";
import ReportModal from "@/components/ReportModal";
import { GlassButton } from "@/components/GlassButton";
import { GlassCard } from "@/components/GlassCard";
import { BackgroundStars, FloatingOrbs } from "@/components/BackgroundElements";
import { AnimatedGIF } from "@/components/AnimatedGIF";
import type { Post } from "@/types";

const profileMedia = {
  cover:
    "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1800&q=85",
  community:
    "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=900&q=85",
  leadership:
    "https://images.unsplash.com/photo-1556761175-b413da4baf72?auto=format&fit=crop&w=900&q=85",
  innovationGif: "https://media.giphy.com/media/26tn33aiTi1jkl6H6/giphy.gif",
};

const reputationTiers = [
  { min: 5000, label: "Mythic Luminary", tone: "text-cosmic-gold" },
  { min: 1800, label: "Royal Architect", tone: "text-cosmic-terracotta" },
  { min: 650, label: "Trusted Vanguard", tone: "text-emerald-300" },
  { min: 0, label: "Rising Voice", tone: "text-cosmic-text/70" },
];

const badgeBlueprints = [
  { label: "Verified Signal", icon: Shield, detail: "Trusted account", color: "from-emerald-400/25 to-cosmic-gold/10" },
  { label: "Community Spark", icon: Users, detail: "High engagement", color: "from-cosmic-terracotta/25 to-cosmic-gold/10" },
  { label: "Streak Keeper", icon: Zap, detail: "Consistent activity", color: "from-amber-300/20 to-cosmic-terracotta/10" },
  { label: "Idea Laureate", icon: Award, detail: "Quality dispatches", color: "from-cosmic-gold/25 to-white/5" },
];

export default function UserProfile() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: profile, isLoading } = useProfile(userId);
  const { data: posts } = useUserPosts(userId);
  const { isFollowing, toggle, busy } = useFollow(userId);
  const [reporting, setReporting] = useState(false);

  const isSelf = user?.id === userId;

  const reputation = useMemo(() => {
    if (!profile) return { score: 0, tier: reputationTiers[3] };
    const score =
      (profile.followers_count || 0) * 7 +
      (profile.posts_count || 0) * 18 +
      (posts?.reduce((sum, post) => sum + (post.likes_count || 0) + (post.comments_count || 0) * 2, 0) || 0);
    return {
      score,
      tier: reputationTiers.find((tier) => score >= tier.min) || reputationTiers[3],
    };
  }, [posts, profile]);

  const timeline = useMemo(() => {
    const postEvents =
      posts?.slice(0, 4).map((post) => ({
        title: post.is_removed ? "A dispatch was moderated" : "Published a new dispatch",
        meta: formatRelativeTime(post.created_at),
        body: post.is_removed
          ? "This moment is retained for transparency while the content remains hidden."
          : post.content.slice(0, 120),
        icon: post.is_removed ? Shield : Radio,
      })) || [];

    if (profile) {
      postEvents.push({
        title: "Entered the House",
        meta: new Date(profile.created_at).toLocaleDateString("en-IN", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
        body: "Joined the ecosystem and began building a visible reputation trail.",
        icon: Calendar,
      });
    }

    return postEvents;
  }, [posts, profile]);

  if (isLoading) {
    return (
      <div className="min-h-screen cosmic-bg px-6 py-8">
        <BackgroundStars />
        <div className="relative z-10 max-w-6xl mx-auto space-y-5">
          <div className="skeleton h-72 rounded-2xl" />
          <div className="grid md:grid-cols-3 gap-4">
            <div className="skeleton h-40 rounded-2xl" />
            <div className="skeleton h-40 rounded-2xl" />
            <div className="skeleton h-40 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen cosmic-bg flex items-center justify-center px-6">
        <GlassCard className="p-8 text-center max-w-md">
          <Sparkles className="mx-auto mb-3 text-cosmic-gold" />
          <p className="font-orbitron text-lg text-cosmic-text">User not found.</p>
          <p className="text-sm text-cosmic-text/50 mt-2">This profile signal is outside the current constellation.</p>
        </GlassCard>
      </div>
    );
  }

  const displayName = profile.display_name || profile.username;
  const firstLetter = profile.username?.[0]?.toUpperCase() || "R";
  const engagement = Math.min(100, Math.round(((profile.followers_count || 0) / Math.max(1, profile.following_count || 1)) * 18 + 48));

  return (
    <div className="min-h-screen cosmic-bg overflow-hidden">
      <BackgroundStars />
      <FloatingOrbs />

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <GlassCard className="p-0 overflow-hidden mb-6 luxury-hover" cinematic glow>
          <div className="relative min-h-[380px]">
            <img src={profileMedia.cover} alt="Earth horizon from space" className="absolute inset-0 h-full w-full object-cover hdr-enhanced" />
            <div className="absolute inset-0 bg-gradient-to-r from-cosmic-space via-cosmic-space/70 to-cosmic-space/20" />
            <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space via-transparent to-transparent" />
            <div className="relative p-5 sm:p-8 lg:p-10 min-h-[380px] flex flex-col justify-between gap-8">
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="inline-flex items-center gap-2 rounded-full border border-cosmic-gold/20 bg-cosmic-space/45 backdrop-blur-xl px-3 py-1.5 text-[10px] font-mono uppercase tracking-[0.24em] text-cosmic-gold">
                  <span className="h-1.5 w-1.5 rounded-full bg-cosmic-gold animate-pulse" />
                  Live Reputation Profile
                </div>
                <div className="flex items-center gap-2">
                  {!isSelf && user && (
                    <button
                      onClick={() => setReporting(true)}
                      aria-label="Report user"
                      className="h-10 w-10 rounded-full border border-cosmic-terracotta/30 bg-cosmic-space/45 backdrop-blur-xl text-cosmic-terracotta hover:bg-cosmic-terracotta/15 transition-all"
                    >
                      <Flag size={16} className="mx-auto" />
                    </button>
                  )}
                  {!isSelf && user && (
                    <GlassButton variant={isFollowing ? "secondary" : "gradient"} onClick={() => toggle()} disabled={busy}>
                      {busy ? "Syncing" : isFollowing ? "Following" : "Follow"}
                    </GlassButton>
                  )}
                </div>
              </div>

              <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-end">
                <div className="flex flex-col sm:flex-row items-start sm:items-end gap-5">
                  <div className="relative shrink-0">
                    <div className="absolute -inset-2 rounded-[2rem] bg-cosmic-gold/20 blur-xl animate-pulse" />
                    <div className="relative w-28 h-28 sm:w-36 sm:h-36 rounded-[2rem] overflow-hidden border border-cosmic-gold/40 bg-cosmic-space/60 shadow-[0_0_40px_rgba(232,220,196,0.18)]">
                      {profile.avatar_url ? (
                        <img src={profile.avatar_url} className="w-full h-full object-cover" alt={`${displayName}'s avatar`} />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-cosmic-terracotta/40 to-cosmic-gold/20">
                          <span className="font-orbitron text-5xl font-bold text-cosmic-gold">{firstLetter}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="max-w-2xl">
                    <div className="flex items-center gap-3 flex-wrap mb-3">
                      <h1 className="font-orbitron text-3xl sm:text-5xl font-bold gradient-text glow-text">{displayName}</h1>
                      {profile.is_verified && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-cosmic-gold/30 bg-cosmic-gold/10 px-3 py-1 text-[10px] font-mono uppercase tracking-wider text-cosmic-gold">
                          <Shield size={12} /> Verified
                        </span>
                      )}
                    </div>
                    <p className="font-mono text-sm text-cosmic-text/45">@{profile.username}</p>
                    <p className="mt-3 max-w-xl text-sm sm:text-base leading-relaxed text-cosmic-text/75">
                      {profile.bio || "Building influence, signal, and community inside the House of Ravana ecosystem."}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-cosmic-gold/15 bg-cosmic-space/45 backdrop-blur-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-cosmic-text/45">Reputation</span>
                    <span className={`font-orbitron text-sm ${reputation.tier.tone}`}>{reputation.tier.label}</span>
                  </div>
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <p className="font-orbitron text-4xl font-bold text-cosmic-text">{reputation.score.toLocaleString()}</p>
                      <p className="text-xs text-cosmic-text/45">Trust score</p>
                    </div>
                    <Trophy className="text-cosmic-gold mb-2" size={34} />
                  </div>
                  <div className="mt-4 h-2 rounded-full bg-white/10 overflow-hidden">
                    <div className="h-full rounded-full bg-gradient-to-r from-cosmic-terracotta to-cosmic-gold" style={{ width: `${Math.min(100, reputation.score / 40)}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </GlassCard>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
          {[
            { label: "Posts", value: profile.posts_count, icon: Radio },
            { label: "Followers", value: profile.followers_count, icon: Users },
            { label: "Following", value: profile.following_count, icon: Star },
            { label: "Engagement", value: `${engagement}%`, icon: TrendingUp },
          ].map(({ label, value, icon: Icon }) => (
            <GlassCard key={label} className="p-4 sm:p-5 group luxury-hover" glow>
              <Icon size={18} className="text-cosmic-gold mb-3 group-hover:scale-110 transition-transform" />
              <p className="font-orbitron text-2xl sm:text-3xl font-bold text-cosmic-text">
                {typeof value === "number" ? value.toLocaleString() : value}
              </p>
              <p className="text-[10px] font-mono uppercase tracking-wider text-cosmic-text/40">{label}</p>
            </GlassCard>
          ))}
        </div>

        <div className="grid xl:grid-cols-[1.25fr_0.75fr] gap-6">
          <div className="space-y-6">
            <GlassCard className="p-5 sm:p-6" glow>
              <div className="flex items-center justify-between mb-5 gap-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cosmic-gold">Achievement Vault</p>
                  <h2 className="font-orbitron text-xl text-cosmic-text mt-1">Badges and standing</h2>
                </div>
                <Award className="text-cosmic-gold" />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {badgeBlueprints.map(({ label, icon: Icon, detail, color }) => (
                  <div key={label} className={`rounded-2xl border border-cosmic-gold/10 bg-gradient-to-br ${color} p-4 transition-all duration-300 hover:-translate-y-1 hover:border-cosmic-gold/35`}>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-cosmic-space/50 border border-cosmic-gold/15 flex items-center justify-center">
                        <Icon size={18} className="text-cosmic-gold" />
                      </div>
                      <div>
                        <p className="font-orbitron text-sm text-cosmic-text">{label}</p>
                        <p className="text-xs text-cosmic-text/45">{detail}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>

            <GlassCard className="p-5 sm:p-6" glow>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cosmic-gold">Activity Timeline</p>
                  <h2 className="font-orbitron text-xl text-cosmic-text mt-1">Recent movement</h2>
                </div>
                <Radio className="text-cosmic-gold animate-pulse" />
              </div>
              <div className="space-y-4">
                {timeline.map(({ title, meta, body, icon: Icon }, index) => (
                  <div key={`${title}-${index}`} className="relative pl-10 animate-slide-up" style={{ animationDelay: `${index * 90}ms` }}>
                    <span className="absolute left-4 top-9 bottom-[-18px] w-px bg-cosmic-gold/15 last:hidden" />
                    <span className="absolute left-0 top-0 h-8 w-8 rounded-full border border-cosmic-gold/25 bg-cosmic-space/80 flex items-center justify-center shadow-[0_0_18px_rgba(232,220,196,0.12)]">
                      <Icon size={14} className="text-cosmic-gold" />
                    </span>
                    <div className="rounded-2xl border border-cosmic-gold/10 bg-white/[0.025] p-4 hover:bg-white/[0.04] transition-colors">
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-orbitron text-sm text-cosmic-text">{title}</p>
                        <span className="font-mono text-[10px] text-cosmic-text/35 whitespace-nowrap">{meta}</span>
                      </div>
                      <p className="mt-2 text-sm text-cosmic-text/60 leading-relaxed">{body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>

            <GlassCard className="p-5 sm:p-6" glow>
              <div className="flex items-center justify-between mb-5">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cosmic-gold">Dispatches</p>
                  <h2 className="font-orbitron text-xl text-cosmic-text mt-1">Profile feed</h2>
                </div>
                <span className="text-xs font-mono text-cosmic-text/35">{posts?.length || 0} live</span>
              </div>
              <div className="space-y-3">
                {!posts?.length && (
                  <p className="text-cosmic-text/45 text-sm text-center py-8">No posts yet.</p>
                )}
                {posts?.map((post: Post) => (
                  <div key={post.id} className="rounded-2xl border border-cosmic-gold/10 bg-cosmic-space/30 p-4 text-sm transition-all duration-300 hover:border-cosmic-gold/25 hover:bg-white/[0.035]">
                    {post.is_removed ? (
                      <p className="text-cosmic-text/45 italic text-xs">
                        This post was removed for violating community guidelines.
                      </p>
                    ) : (
                      <>
                        <p className="leading-relaxed mb-3 text-cosmic-text/75">{post.content}</p>
                        {post.image_url && (
                          <img src={post.image_url} alt="" className="w-full rounded-2xl object-cover max-h-64 mb-3 border border-cosmic-gold/15" />
                        )}
                        <div className="flex items-center gap-4 text-cosmic-text/40 text-xs">
                          <span className="flex items-center gap-1">
                            <Heart size={13} aria-hidden="true" /> {post.likes_count}
                          </span>
                          <span className="flex items-center gap-1">
                            <MessageCircle size={13} aria-hidden="true" /> {post.comments_count || 0}
                          </span>
                          <span>{formatRelativeTime(post.created_at)}</span>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </GlassCard>
          </div>

          <aside className="space-y-6">
            <GlassCard className="p-0 overflow-hidden" cinematic glow>
              <div className="relative h-52">
                <img src={profileMedia.community} alt="Community collaboration" className="h-full w-full object-cover hdr-enhanced" />
                <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space via-cosmic-space/30 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cosmic-gold">Community Highlights</p>
                  <h3 className="font-orbitron text-lg text-cosmic-text mt-1">Strong signal with creator circles</h3>
                </div>
              </div>
              <div className="p-5 space-y-3">
                {["Invite to innovation roundtables", "Recommend for trusted discussions", "Boost posts with high reply quality"].map((item) => (
                  <div key={item} className="flex items-center justify-between gap-3 rounded-xl border border-cosmic-gold/10 bg-white/[0.025] px-3 py-2">
                    <span className="text-sm text-cosmic-text/65">{item}</span>
                    <ChevronRight size={14} className="text-cosmic-gold" />
                  </div>
                ))}
              </div>
            </GlassCard>

            <GlassCard className="p-5" glow>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-11 w-11 rounded-2xl border border-cosmic-gold/20 bg-cosmic-gold/10 flex items-center justify-center">
                  <Bot size={20} className="text-cosmic-gold" />
                </div>
                <div>
                  <p className="font-orbitron text-base text-cosmic-text">Ravana AI Guide</p>
                  <p className="text-xs text-cosmic-text/45">Personalized profile intelligence</p>
                </div>
              </div>
              <AnimatedGIF src={profileMedia.innovationGif} alt="Technology interface animation" className="h-32 mb-4 border border-cosmic-gold/10" cinematic />
              <div className="space-y-3">
                <p className="text-sm leading-relaxed text-cosmic-text/65">
                  {displayName} is strongest in community resonance. Recommend deeper threads, leadership prompts, and security-minded discussions to grow trust.
                </p>
                <div className="rounded-xl bg-cosmic-gold/10 border border-cosmic-gold/15 p-3">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-cosmic-gold">Next best action</p>
                  <p className="text-sm text-cosmic-text/70 mt-1">Invite to a high-signal innovation circle this week.</p>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="p-0 overflow-hidden" glow>
              <div className="relative h-44">
                <img src={profileMedia.leadership} alt="Leadership team meeting" className="h-full w-full object-cover hdr-enhanced" />
                <div className="absolute inset-0 bg-gradient-to-t from-cosmic-space to-transparent" />
              </div>
              <div className="p-5">
                <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-cosmic-gold">Recommended Rooms</p>
                <div className="mt-4 space-y-3">
                  {["Leadership Council", "Security Forum", "Creator Innovation Lab"].map((room, index) => (
                    <div key={room} className="flex items-center justify-between">
                      <span className="text-sm text-cosmic-text/70">{room}</span>
                      <span className="text-[10px] font-mono text-cosmic-gold">{94 - index * 7}% match</span>
                    </div>
                  ))}
                </div>
              </div>
            </GlassCard>
          </aside>
        </div>
      </main>

      {reporting && <ReportModal userId={userId} onClose={() => setReporting(false)} />}
    </div>
  );
}
