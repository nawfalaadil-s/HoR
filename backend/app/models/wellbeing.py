# Developer: Nawfal Aadil S (Co-Founder)
"""Emotional Safety, Wellbeing, and Happiness Engine SQLAlchemy models."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import Optional

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    JSON,
    String,
    Text,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, ChoiceDisplayMixin, utcnow


class MoodCheck(Base, ChoiceDisplayMixin):
    __tablename__ = "mood_checks"
    __table_args__ = (Index("ix_mood_checks_user_checked", "user_id", "checked_at"),)

    MOOD_LEVELS = (
        ("great", "Great - Feeling wonderful"),
        ("good", "Good - Content and happy"),
        ("okay", "Okay - Neutral, stable"),
        ("low", "Low - Feeling down"),
        ("struggling", "Struggling - Need support"),
    )
    _choice_maps = {"mood_level": dict(MOOD_LEVELS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    mood_level: Mapped[str] = mapped_column(String(50), nullable=False)
    mood_score: Mapped[int] = mapped_column(Integer, nullable=False)
    energy_level: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    stress_level: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    context: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    triggers: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    needs: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    cassie_response: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    support_offered: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    resources_shared: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    follow_up_needed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    follow_up_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    checked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_mood_level_display(self) -> str:
        return self._display_for("mood_level")


class BurnoutIndicator(Base, ChoiceDisplayMixin):
    __tablename__ = "burnout_indicators"
    __table_args__ = (Index("ix_burnout_user_res_det", "user_id", "is_resolved", "detected_at"),)

    BURNOUT_SIGNS = (
        ("over_engagement", "Over-Engagement"),
        ("perfectionism", "Perfectionism"),
        ("social_pressure", "Social Pressure"),
        ("comparison", "Comparison"),
        ("fomo", "Fear of Missing Out"),
        ("obligation", "Feeling Obligated"),
        ("exhaustion", "Emotional Exhaustion"),
        ("detachment", "Detachment"),
    )
    SEVERITY_LEVELS = (
        ("mild", "Mild - Monitor"),
        ("moderate", "Moderate - Gentle Intervention"),
        ("severe", "Severe - Active Support Needed"),
    )
    _choice_maps = {"sign_type": dict(BURNOUT_SIGNS), "severity": dict(SEVERITY_LEVELS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    sign_type: Mapped[str] = mapped_column(String(50), nullable=False)
    severity: Mapped[str] = mapped_column(String(50), default="mild", nullable=False)
    evidence: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    patterns: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    cassie_guidance: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    suggestions: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    resources_shared: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    is_resolved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    resolution_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    detected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    resolved_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_mood_level_display(self) -> str:
        return self._display_for("mood_level")


class LonelinessSignal(Base, ChoiceDisplayMixin):
    __tablename__ = "loneliness_signals"
    __table_args__ = (Index("ix_loneliness_user_res_det", "user_id", "is_resolved", "detected_at"),)

    LONELINESS_INDICATORS = (
        ("isolation", "Social Isolation"),
        ("no_close_connections", "No Close Connections"),
        ("infrequent_interaction", "Infrequent Interaction"),
        ("passive_consumption", "Passive Consumption Only"),
        ("lack_of_belonging", "Lack of Belonging"),
        ("withdrawal", "Withdrawal"),
        ("seeking_but_not_finding", "Seeking but Not Finding Connection"),
    )
    _choice_maps = {"indicator_type": dict(LONELINESS_INDICATORS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    indicator_type: Mapped[str] = mapped_column(String(50), nullable=False)
    confidence: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    evidence: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    social_metrics: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    cassie_response: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    connection_suggestions: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    community_suggestions: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    support_accepted: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    connections_made: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    is_resolved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    detected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    resolved_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_mood_level_display(self) -> str:
        return self._display_for("mood_level")


class SupportInteraction(Base, ChoiceDisplayMixin):
    __tablename__ = "support_interactions"
    __table_args__ = (Index("ix_support_user_type_int", "user_id", "support_type", "interacted_at"),)

    SUPPORT_TYPES = (
        ("mood_support", "Mood Support"),
        ("burnout_prevention", "Burnout Prevention"),
        ("loneliness_support", "Loneliness Support"),
        ("overwhelm_support", "Overwhelm Support"),
        ("guidance", "Guidance"),
        ("encouragement", "Encouragement"),
        ("celebration", "Celebration"),
        ("resource", "Resource Sharing"),
        ("listening", "Active Listening"),
    )
    INTERACTION_QUALITY = (
        ("helpful", "Helpful"),
        ("neutral", "Neutral"),
        ("not_helpful", "Not Helpful"),
    )
    _choice_maps = {"support_type": dict(SUPPORT_TYPES), "interaction_quality": dict(INTERACTION_QUALITY)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    support_type: Mapped[str] = mapped_column(String(50), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    tone: Mapped[str] = mapped_column(String(50), default="gentle", nullable=False)
    triggered_by: Mapped[str] = mapped_column(String(100), nullable=False)
    context_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    member_response: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    member_reaction: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    interaction_quality: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    follow_up_scheduled: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    follow_up_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    was_pressuring: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    member_felt_pressure: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    interacted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_mood_level_display(self) -> str:
        return self._display_for("mood_level")


class HappinessMetric(Base, ChoiceDisplayMixin):
    __tablename__ = "happiness_metrics"
    __table_args__ = (Index("ix_happiness_metrics_user_ind_m", "user_id", "indicator", "measured_at"),)

    HAPPINESS_INDICATORS = (
        ("belonging", "Sense of Belonging"),
        ("friendships", "Meaningful Friendships"),
        ("creativity", "Creative Expression"),
        ("kindness", "Kindness Given/Received"),
        ("growth", "Personal Growth"),
        ("collaboration", "Collaboration"),
        ("wellbeing", "Overall Wellbeing"),
        ("purpose", "Sense of Purpose"),
        ("autonomy", "Autonomy"),
        ("safety", "Feeling Safe"),
    )
    _choice_maps = {"indicator": dict(HAPPINESS_INDICATORS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    indicator: Mapped[str] = mapped_column(String(50), nullable=False)
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    measured_via: Mapped[str] = mapped_column(String(50), nullable=False)
    context_data: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    previous_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    trend: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    measured_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_mood_level_display(self) -> str:
        return self._display_for("mood_level")


class WellbeingCheck(Base, ChoiceDisplayMixin):
    __tablename__ = "wellbeing_checks"
    __table_args__ = (Index("ix_wellbeing_user_type_chk", "user_id", "check_type", "checked_at"),)

    CHECK_TYPES = (
        ("weekly", "Weekly Check-in"),
        ("monthly", "Monthly Review"),
        ("quarterly", "Quarterly Deep Dive"),
        ("milestone", "Milestone Check"),
        ("triggered", "Triggered Check"),
    )
    _choice_maps = {"check_type": dict(CHECK_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    check_type: Mapped[str] = mapped_column(String(50), nullable=False)
    overall_wellbeing: Mapped[int] = mapped_column(Integer, nullable=False)
    belonging_score: Mapped[int] = mapped_column(Integer, nullable=False)
    happiness_score: Mapped[int] = mapped_column(Integer, nullable=False)
    stress_score: Mapped[int] = mapped_column(Integer, nullable=False)
    what_going_well: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    what_could_improve: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    support_needed: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    gratitude: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    cassie_insights: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    action_items: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    resources_suggested: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    follow_up_date: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    follow_up_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    checked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_mood_level_display(self) -> str:
        return self._display_for("mood_level")


class OverwhelmSignal(Base, ChoiceDisplayMixin):
    __tablename__ = "overwhelm_signals"
    __table_args__ = (Index("ix_overwhelm_user_res_det", "user_id", "is_resolved", "detected_at"),)

    OVERWHELM_TRIGGERS = (
        ("too_many_quests", "Too Many Quests"),
        ("social_obligations", "Social Obligations"),
        ("perfectionism", "Perfectionism"),
        ("comparison", "Comparison to Others"),
        ("time_pressure", "Time Pressure"),
        ("notification_overload", "Notification Overload"),
        ("decision_fatigue", "Decision Fatigue"),
        ("information_overload", "Information Overload"),
    )
    _choice_maps = {"trigger_type": dict(OVERWHELM_TRIGGERS)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    trigger_type: Mapped[str] = mapped_column(String(50), nullable=False)
    severity: Mapped[str] = mapped_column(String(50), default="mild", nullable=False)
    evidence: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    current_load: Mapped[dict] = mapped_column(JSON, default=dict, nullable=False)
    cassie_guidance: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    simplifications: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    load_reduced: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    member_felt_supported: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    load_adjusted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_resolved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    detected_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    resolved_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_mood_level_display(self) -> str:
        return self._display_for("mood_level")


class SupportResource(Base, ChoiceDisplayMixin):
    __tablename__ = "support_resources"

    RESOURCE_TYPES = (
        ("article", "Article"),
        ("guide", "Guide"),
        ("exercise", "Exercise"),
        ("meditation", "Meditation"),
        ("breathing", "Breathing Exercise"),
        ("reflection", "Reflection Prompt"),
        ("community_tip", "Community Tip"),
        ("professional_help", "Professional Help Info"),
        ("crisis", "Crisis Support"),
    )
    _choice_maps = {"resource_type": dict(RESOURCE_TYPES)}

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    resource_type: Mapped[str] = mapped_column(String(50), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    steps: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    estimated_time: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    for_mood: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    for_situations: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    for_needs: Mapped[list] = mapped_column(JSON, default=list, nullable=False)
    times_used: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    helpful_ratings: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    not_helpful_ratings: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)


class HappinessJourney(Base):
    __tablename__ = "happiness_journeys"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    current_happiness_score: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    current_belonging_score: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    current_wellbeing_score: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    happiness_trend: Mapped[str] = mapped_column(String(20), default="stable", nullable=False)
    friendships_formed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    meaningful_interactions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    creations_shared: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    kindness_given: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    kindness_received: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    growth_moments: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    collaborations: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    support_sessions: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    burnout_episodes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    loneliness_episodes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    overwhelm_episodes: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    joined_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    last_check_in: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    total_days_active: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", foreign_keys=[user_id])

    def get_mood_level_display(self) -> str:
        return self._display_for("mood_level")
