/**
 * Community Council Page
 * @route /community-council
 * Displays council members, community events, and mentorship relationships.
 * @developer Nawfal Aadil S (Co-Founder)
 */

import { useState, useEffect } from "react";
import { GlassCard } from "@/components/GlassCard";
import { GlassButton } from "@/components/GlassButton";
import { getCouncilMembers, getCommunityEvents, getMentorshipRelationships } from "@/services/memoryApi";
import type { CouncilMember, CommunityEvent, MentorshipRelationship } from "@/types";
import { useAuth } from "@/context/AuthContext";

export default function CommunityCouncil() {
  const { user } = useAuth();
  const [councilMembers, setCouncilMembers] = useState<CouncilMember[]>([]);
  const [events, setEvents] = useState<CommunityEvent[]>([]);
  const [mentorships, setMentorships] = useState<MentorshipRelationship[]>([]);
  const [loading, setLoading] = useState(true);
  const [mentorshipLoading, setMentorshipLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"council" | "events" | "mentorship">("council");

  useEffect(() => {
    void loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [councilRes, eventsRes] = await Promise.all([
        getCouncilMembers({ active_only: true }),
        getCommunityEvents({ upcoming: true }),
      ]);
      setCouncilMembers(councilRes.council_members);
      setEvents(eventsRes.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load council data.");
    } finally {
      setLoading(false);
    }
  };

  const loadMentorships = async () => {
    if (!user?.id) return;
    setMentorshipLoading(true);
    setError(null);
    try {
      const res = await getMentorshipRelationships(user.id);
      setMentorships(res.relationships);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load mentorship relationships.");
    } finally {
      setMentorshipLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === "mentorship" && user?.id) {
      loadMentorships();
    }
  }, [activeTab, user?.id]);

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
          <h1 className="text-4xl font-bold text-cosmic-text mb-2">Community Council</h1>
          <p className="text-cosmic-text/70">
            Governance, mentoring, and community events
          </p>
        </div>

        {/* Error Banner */}
        {error && (
          <GlassCard className="mb-6 border-red-500/30">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-red-400">{error}</p>
              <GlassButton
                onClick={() => {
                  if (activeTab === "mentorship") {
                    void loadMentorships();
                  } else {
                    void loadData();
                  }
                }}
              >
                Retry
              </GlassButton>
            </div>
          </GlassCard>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-3 mb-6">
          <button
            onClick={() => setActiveTab("council")}
            className={`px-6 py-3 rounded-lg transition-all ${
              activeTab === "council"
                ? "bg-cosmic-gold/20 text-cosmic-gold border border-border"
                : "bg-card text-cosmic-text/70 hover:bg-card"
            }`}
          >
            Council Members
          </button>
          <button
            onClick={() => setActiveTab("events")}
            className={`px-6 py-3 rounded-lg transition-all ${
              activeTab === "events"
                ? "bg-cosmic-gold/20 text-cosmic-gold border border-border"
                : "bg-card text-cosmic-text/70 hover:bg-card"
            }`}
          >
            Community Events
          </button>
          <button
            onClick={() => setActiveTab("mentorship")}
            className={`px-6 py-3 rounded-lg transition-all ${
              activeTab === "mentorship"
                ? "bg-cosmic-gold/20 text-cosmic-gold border border-border"
                : "bg-card text-cosmic-text/70 hover:bg-card"
            }`}
          >
            My Mentorships
          </button>
        </div>

        {/* Council Members Tab */}
        {activeTab === "council" && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {councilMembers.map((member) => (
                <GlassCard key={member.id}>
                  <div className="flex items-start gap-4">
                    {member.avatar_url && (
                      <img
                        src={member.avatar_url}
                        alt={member.username}
                        className="w-16 h-16 rounded-full object-cover"
                      />
                    )}
                    <div className="flex-1">
                      <div className="text-lg font-semibold text-cosmic-text mb-1">
                        {member.display_name || member.username}
                      </div>
                      <div className="text-sm text-cosmic-gold mb-2">
                        {member.role_display}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Reputation: {member.reputation_score}
                      </div>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>

            {councilMembers.length === 0 && (
              <GlassCard>
                <div className="text-center text-cosmic-text/70 py-8">
                  No council members yet. Be the first to contribute!
                </div>
              </GlassCard>
            )}
          </div>
        )}

        {/* Events Tab */}
        {activeTab === "events" && (
          <div>
            <div className="space-y-4">
              {events.map((event) => (
                <GlassCard key={event.id}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="text-xl font-semibold text-cosmic-text mb-2">
                        {event.title}
                      </div>
                      <div className="text-sm text-cosmic-gold mb-2">
                        {event.event_type_display}
                      </div>
                      <div className="text-sm text-cosmic-text/70 mb-2">
                        {event.description}
                      </div>
                      <div className="text-sm text-muted-foreground mb-2">
                        Organized by {event.organizer_name}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {new Date(event.start_date).toLocaleDateString()} - {new Date(event.end_date).toLocaleDateString()}
                      </div>
                      {event.location && (
                        <div className="text-sm text-muted-foreground">
                          Location: {event.location}
                        </div>
                      )}
                      <div className="text-sm text-muted-foreground">
                        Participants: {event.participants_count}
                        {event.max_participants && ` / ${event.max_participants}`}
                      </div>
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>

            {events.length === 0 && (
              <GlassCard>
                <div className="text-center text-cosmic-text/70 py-8">
                  No upcoming events. Check back soon!
                </div>
              </GlassCard>
            )}
          </div>
        )}

        {/* Mentorship Tab */}
        {activeTab === "mentorship" && (
          <div>
            <div className="space-y-4">
              {mentorships.map((rel) => (
                <GlassCard key={rel.id}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="text-lg font-semibold text-cosmic-text mb-2">
                        {rel.mentor_name} → {rel.mentee_name}
                      </div>
                      <div className="text-sm text-cosmic-gold mb-2">
                        Status: {rel.status}
                      </div>
                      <div className="text-sm text-muted-foreground mb-2">
                        Started: {new Date(rel.started_at).toLocaleDateString()}
                      </div>
                      <div className="text-sm text-muted-foreground">
                        Sessions: {rel.sessions_completed}
                      </div>
                      {rel.goals.length > 0 && (
                        <div className="mt-3">
                          <div className="text-sm font-semibold text-cosmic-text/80 mb-1">Goals:</div>
                          <ul className="list-disc list-inside text-sm text-cosmic-text/70">
                            {rel.goals.map((goal, i) => (
                              <li key={i}>{goal}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                      {rel.notes && (
                        <div className="mt-3 text-sm text-cosmic-text/70 italic">
                          {rel.notes}
                        </div>
                      )}
                    </div>
                  </div>
                </GlassCard>
              ))}
            </div>

            {mentorshipLoading ? (
              <GlassCard>
                <div className="text-center text-cosmic-text/70 py-8">Loading mentorships...</div>
              </GlassCard>
            ) : (
              mentorships.length === 0 && (
              <GlassCard>
                <div className="text-center text-cosmic-text/70 py-8">
                  No mentorship relationships yet. Connect with a mentor to get started!
                </div>
              </GlassCard>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}