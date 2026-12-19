/**
 * Time Well Spent Page
 * @route /time-well-spent
 * Tracks usage sessions and daily wellbeing reflections.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect } from "react";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { getUsageSessions, createUsageSession, getDailyReflections, createDailyReflection } from "@/services/memoryApi";
import type { UsageSession, DailyReflection } from "@/types";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";

export default function TimeWellSpent() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<UsageSession[]>([]);
  const [reflections, setReflections] = useState<DailyReflection[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"sessions" | "reflections">("sessions");

  // New session form
  const [showSessionForm, setShowSessionForm] = useState(false);
  const [sessionData, setSessionData] = useState({
    duration_minutes: 0,
    break_taken: false,
    break_duration_minutes: 0,
    activities: [] as string[],
    mood_before: "",
    mood_after: "",
    reflection: "",
  });

  // New reflection form
  const [showReflectionForm, setShowReflectionForm] = useState(false);
  const [reflectionData, setReflectionData] = useState({
    highlights: [] as string[],
    challenges: [] as string[],
    gratitude: "",
    lessons_learned: "",
    tomorrow_intention: "",
    mood_rating: 5,
  });

  useEffect(() => {
    if (user?.id) {
      void loadData();
    } else {
      setLoading(false);
    }
  }, [user?.id]);

  const loadData = async () => {
    if (!user?.id) {
      setLoading(false);
      return;
    }
    setLoadError(null);
    try {
      const [sessionsRes, reflectionsRes] = await Promise.all([
        getUsageSessions(user.id, { limit: 30 }),
        getDailyReflections(user.id, { limit: 30 }),
      ]);
      setSessions(sessionsRes.sessions);
      setReflections(reflectionsRes.reflections);
    } catch (error) {
      console.error("Failed to load time well spent data:", error);
      setLoadError("Unable to load your wellbeing logs.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;

    try {
      const res = await createUsageSession({
        user_id: user.id,
        ...sessionData,
        started_at: new Date().toISOString(),
      });
      setSessions([res.session, ...sessions]);
      setShowSessionForm(false);
      setSessionData({
        duration_minutes: 0,
        break_taken: false,
        break_duration_minutes: 0,
        activities: [],
        mood_before: "",
        mood_after: "",
        reflection: "",
      });
      toast.success("Usage session logged!");
    } catch (error) {
      console.error("Failed to create session:", error);
      toast.error("Failed to save session.");
    }
  };

  const handleCreateReflection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;

    try {
      const res = await createDailyReflection({
        user_id: user.id,
        date: new Date().toISOString().split('T')[0],
        ...reflectionData,
      });
      setReflections([res.reflection, ...reflections]);
      setShowReflectionForm(false);
      setReflectionData({
        highlights: [],
        challenges: [],
        gratitude: "",
        lessons_learned: "",
        tomorrow_intention: "",
        mood_rating: 5,
      });
    } catch (error) {
      console.error("Failed to create reflection:", error);
    }
  };

  const totalMinutes = sessions.reduce((sum, s) => sum + s.duration_minutes, 0);
  const avgMood = sessions.filter(s => s.mood_after).length > 0
    ? sessions.filter(s => s.mood_after).length
    : 0;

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
          <h1 className="text-4xl font-bold text-cosmic-text mb-2">Time Well Spent</h1>
          <p className="text-cosmic-text/70">
            Track your digital wellness and practice mindful engagement
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <GlassCard>
            <div className="text-center">
              <div className="text-3xl font-bold text-cosmic-gold mb-1">
                {Math.floor(totalMinutes / 60)}h {totalMinutes % 60}m
              </div>
              <div className="text-sm text-cosmic-text/70">Last 30 Sessions</div>
            </div>
          </GlassCard>
          <GlassCard>
            <div className="text-center">
              <div className="text-3xl font-bold text-cosmic-gold mb-1">
                {sessions.filter(s => s.break_taken).length}
              </div>
              <div className="text-sm text-cosmic-text/70">Breaks Taken</div>
            </div>
          </GlassCard>
          <GlassCard>
            <div className="text-center">
              <div className="text-3xl font-bold text-cosmic-gold mb-1">
                {reflections.length}
              </div>
              <div className="text-sm text-cosmic-text/70">Reflections</div>
            </div>
          </GlassCard>
        </div>

        {/* Tabs */}
        {loadError && (
          <div className="mb-4 rounded-xl border border-cosmic-terracotta/40 bg-cosmic-terracotta/10 p-3 flex items-center justify-between text-xs text-cosmic-terracotta">
            <span>{loadError}</span>
            <button type="button" onClick={() => void loadData()} className="underline">Retry</button>
          </div>
        )}
        <div className="flex flex-wrap gap-3 mb-6">
          <button
            onClick={() => setActiveTab("sessions")}
            className={`px-6 py-3 rounded-lg transition-all ${
              activeTab === "sessions"
                ? "bg-cosmic-gold/20 text-cosmic-gold border border-border"
                : "bg-card text-cosmic-text/70 hover:bg-card"
            }`}
          >
            Usage Sessions
          </button>
          <button
            onClick={() => setActiveTab("reflections")}
            className={`px-6 py-3 rounded-lg transition-all ${
              activeTab === "reflections"
                ? "bg-cosmic-gold/20 text-cosmic-gold border border-border"
                : "bg-card text-cosmic-text/70 hover:bg-card"
            }`}
          >
            Daily Reflections
          </button>
        </div>

        {/* Sessions Tab */}
        {activeTab === "sessions" && (
          <div>
            <div className="mb-6">
              <GlassButton onClick={() => setShowSessionForm(!showSessionForm)}>
                {showSessionForm ? "Cancel" : "Log New Session"}
              </GlassButton>
            </div>

            {showSessionForm && (
              <GlassCard className="mb-6">
                <h3 className="text-xl font-semibold text-cosmic-text mb-4">Log Usage Session</h3>
                <form onSubmit={handleCreateSession} className="space-y-4">
                  <div>
                    <label className="block text-sm text-cosmic-text/70 mb-2">
                      Duration (minutes)
                    </label>
                    <input
                      type="number"
                      value={sessionData.duration_minutes}
                      onChange={(e) => setSessionData({ ...sessionData, duration_minutes: parseInt(e.target.value) || 0 })}
                      className="w-full px-4 py-2 rounded-lg bg-card border border-border text-cosmic-text"
                      min="0"
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="break_taken"
                      checked={sessionData.break_taken}
                      onChange={(e) => setSessionData({ ...sessionData, break_taken: e.target.checked })}
                      className="w-4 h-4"
                    />
                    <label htmlFor="break_taken" className="text-sm text-cosmic-text/70">
                      Took a break during this session
                    </label>
                  </div>

                  {sessionData.break_taken && (
                    <div>
                      <label className="block text-sm text-cosmic-text/70 mb-2">
                        Break Duration (minutes)
                      </label>
                      <input
                        type="number"
                        value={sessionData.break_duration_minutes}
                        onChange={(e) => setSessionData({ ...sessionData, break_duration_minutes: parseInt(e.target.value) || 0 })}
                        className="w-full px-4 py-2 rounded-lg bg-card border border-border text-cosmic-text"
                        min="0"
                      />
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-cosmic-text/70 mb-2">
                        Mood Before
                      </label>
                      <select
                        value={sessionData.mood_before}
                        onChange={(e) => setSessionData({ ...sessionData, mood_before: e.target.value })}
                        className="w-full px-4 py-2 rounded-lg bg-card border border-border text-cosmic-text"
                      >
                        <option value="">Select mood</option>
                        <option value="stressed">Stressed</option>
                        <option value="tired">Tired</option>
                        <option value="neutral">Neutral</option>
                        <option value="good">Good</option>
                        <option value="energized">Energized</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm text-cosmic-text/70 mb-2">
                        Mood After
                      </label>
                      <select
                        value={sessionData.mood_after}
                        onChange={(e) => setSessionData({ ...sessionData, mood_after: e.target.value })}
                        className="w-full px-4 py-2 rounded-lg bg-card border border-border text-cosmic-text"
                      >
                        <option value="">Select mood</option>
                        <option value="stressed">Stressed</option>
                        <option value="tired">Tired</option>
                        <option value="neutral">Neutral</option>
                        <option value="good">Good</option>
                        <option value="energized">Energized</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm text-cosmic-text/70 mb-2">
                      Reflection (optional)
                    </label>
                    <textarea
                      value={sessionData.reflection}
                      onChange={(e) => setSessionData({ ...sessionData, reflection: e.target.value })}
                      className="w-full px-4 py-2 rounded-lg bg-card border border-border text-cosmic-text"
                      rows={3}
                    />
                  </div>

                  <GlassButton type="submit">Save Session</GlassButton>
                </form>
              </GlassCard>
            )}

            <div className="space-y-4">
              {sessions.length === 0 && (
                <GlassCard className="p-8 text-center text-sm text-muted-foreground">
                  No usage sessions logged yet. Track your first mindful session above.
                </GlassCard>
              )}
              {sessions.map((session) => (
                <GlassCard key={session.id}>
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="text-lg font-semibold text-cosmic-text mb-2">
                        {session.duration_minutes} minutes
                      </div>
                      <div className="text-sm text-cosmic-text/70 mb-2">
                        {new Date(session.started_at).toLocaleDateString()}
                      </div>
                      {session.break_taken && (
                        <div className="text-sm text-cosmic-gold mb-2">
                          Break: {session.break_duration_minutes} minutes
                        </div>
                      )}
                      {session.mood_before && session.mood_after && (
                        <div className="text-sm text-cosmic-text/70">
                          Mood: {session.mood_before} → {session.mood_after}
                        </div>
                      )}
                      {session.reflection && (
                        <div className="text-sm text-muted-foreground mt-2 italic">
                          "{session.reflection}"
                        </div>
                      )}
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>
          </div>
        )}

        {/* Reflections Tab */}
        {activeTab === "reflections" && (
          <div>
            <div className="mb-6">
              <GlassButton onClick={() => setShowReflectionForm(!showReflectionForm)}>
                {showReflectionForm ? "Cancel" : "New Reflection"}
              </GlassButton>
            </div>

            {showReflectionForm && (
              <GlassCard className="mb-6">
                <h3 className="text-xl font-semibold text-cosmic-text mb-4">Daily Reflection</h3>
                <form onSubmit={handleCreateReflection} className="space-y-4">
                  <div>
                    <label className="block text-sm text-cosmic-text/70 mb-2">
                      Today's Highlights
                    </label>
                    <textarea
                      value={reflectionData.highlights.join('\n')}
                      onChange={(e) => setReflectionData({ ...reflectionData, highlights: e.target.value.split('\n') })}
                      className="w-full px-4 py-2 rounded-lg bg-card border border-border text-cosmic-text"
                      rows={3}
                      placeholder="What went well today?"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-cosmic-text/70 mb-2">
                      Challenges
                    </label>
                    <textarea
                      value={reflectionData.challenges.join('\n')}
                      onChange={(e) => setReflectionData({ ...reflectionData, challenges: e.target.value.split('\n') })}
                      className="w-full px-4 py-2 rounded-lg bg-card border border-border text-cosmic-text"
                      rows={3}
                      placeholder="What was difficult?"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-cosmic-text/70 mb-2">
                      Gratitude
                    </label>
                    <textarea
                      value={reflectionData.gratitude}
                      onChange={(e) => setReflectionData({ ...reflectionData, gratitude: e.target.value })}
                      className="w-full px-4 py-2 rounded-lg bg-card border border-border text-cosmic-text"
                      rows={2}
                      placeholder="What are you grateful for?"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-cosmic-text/70 mb-2">
                      Lessons Learned
                    </label>
                    <textarea
                      value={reflectionData.lessons_learned}
                      onChange={(e) => setReflectionData({ ...reflectionData, lessons_learned: e.target.value })}
                      className="w-full px-4 py-2 rounded-lg bg-card border border-border text-cosmic-text"
                      rows={2}
                      placeholder="What did you learn today?"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-cosmic-text/70 mb-2">
                      Tomorrow's Intention
                    </label>
                    <textarea
                      value={reflectionData.tomorrow_intention}
                      onChange={(e) => setReflectionData({ ...reflectionData, tomorrow_intention: e.target.value })}
                      className="w-full px-4 py-2 rounded-lg bg-card border border-border text-cosmic-text"
                      rows={2}
                      placeholder="What do you want to focus on tomorrow?"
                    />
                  </div>

                  <div>
                    <label className="block text-sm text-cosmic-text/70 mb-2">
                      Mood Rating: {reflectionData.mood_rating}/10
                    </label>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      value={reflectionData.mood_rating}
                      onChange={(e) => setReflectionData({ ...reflectionData, mood_rating: parseInt(e.target.value) })}
                      className="w-full"
                    />
                  </div>

                  <GlassButton type="submit">Save Reflection</GlassButton>
                </form>
              </GlassCard>
            )}

            <div className="space-y-4">
              {reflections.map((reflection) => (
                <GlassCard key={reflection.id}>
                  <div className="text-lg font-semibold text-cosmic-text mb-2">
                    {new Date(reflection.date).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </div>

                  {reflection.mood_rating && (
                    <div className="text-sm text-cosmic-gold mb-3">
                      Mood: {reflection.mood_rating}/10
                    </div>
                  )}

                  {reflection.highlights.length > 0 && (
                    <div className="mb-3">
                      <div className="text-sm font-semibold text-cosmic-text/80 mb-1">Highlights:</div>
                      <ul className="list-disc list-inside text-sm text-cosmic-text/70">
                        {reflection.highlights.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {reflection.challenges.length > 0 && (
                    <div className="mb-3">
                      <div className="text-sm font-semibold text-cosmic-text/80 mb-1">Challenges:</div>
                      <ul className="list-disc list-inside text-sm text-cosmic-text/70">
                        {reflection.challenges.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {reflection.gratitude && (
                    <div className="mb-3">
                      <div className="text-sm font-semibold text-cosmic-text/80 mb-1">Gratitude:</div>
                      <div className="text-sm text-cosmic-text/70 italic">{reflection.gratitude}</div>
                    </div>
                  )}

                  {reflection.lessons_learned && (
                    <div className="mb-3">
                      <div className="text-sm font-semibold text-cosmic-text/80 mb-1">Lessons Learned:</div>
                      <div className="text-sm text-cosmic-text/70">{reflection.lessons_learned}</div>
                    </div>
                  )}

                  {reflection.tomorrow_intention && (
                    <div>
                      <div className="text-sm font-semibold text-cosmic-text/80 mb-1">Tomorrow's Intention:</div>
                      <div className="text-sm text-cosmic-gold italic">{reflection.tomorrow_intention}</div>
                    </div>
                  )}
                </GlassCard>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}