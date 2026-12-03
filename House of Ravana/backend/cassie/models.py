"""
Memory, Legacy, and Impact models for House of Ravana.
These models track the meaningful moments and impact in a member's journey.
"""

from django.db import models
from django.contrib.auth.models import User
import uuid
from django.utils import timezone


class SupabaseIdentity(models.Model):
    """Maps a Supabase Auth user UUID to a local Django user for ORM-backed APIs."""

    supabase_user_id = models.UUIDField(unique=True, db_index=True)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="supabase_identity")
    email = models.EmailField(blank=True, default="")
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.supabase_user_id} -> {self.user.username}"


class LivingMemory(models.Model):
    """
    Tracks significant first moments and memories in a member's journey.
    These are the moments that define their experience in the House.
    """
    MEMORY_TYPES = (
        ("first_friend", "First Friend"),
        ("first_guild", "First Guild"),
        ("first_quest", "First Quest"),
        ("first_project", "First Project"),
        ("first_ignition", "First Ignition"),
        ("first_response", "First Response"),
        ("anniversary", "Anniversary"),
        ("meaningful_conversation", "Meaningful Conversation"),
        ("milestone", "Milestone"),
        ("achievement", "Achievement Unlocked"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="memories")
    memory_type = models.CharField(max_length=50, choices=MEMORY_TYPES)
    title = models.CharField(max_length=200)
    description = models.TextField()
    context_data = models.JSONField(default=dict, blank=True)  # Store related IDs, details
    occurred_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)
    celebrated = models.BooleanField(default=False)  # Has Cassie acknowledged this?

    class Meta:
        ordering = ["-occurred_at"]
        indexes = [
            models.Index(fields=["user", "memory_type", "-occurred_at"]),
        ]

    def __str__(self):
        return f"{self.user.username}'s {self.get_memory_type_display()}: {self.title}"


class LegacyBook(models.Model):
    """
    A generated legacy book for each member, summarizing their journey.
    Generated periodically (monthly/annually) and on special occasions.
    """
    BOOK_TYPES = (
        ("monthly", "Monthly Summary"),
        ("annual", "Annual Legacy"),
        ("milestone", "Milestone Book"),
        ("special", "Special Occasion"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="legacy_books")
    book_type = models.CharField(max_length=50, choices=BOOK_TYPES)
    title = models.CharField(max_length=200)
    period_start = models.DateField()
    period_end = models.DateField()
    content = models.JSONField(default=dict)  # Structured legacy content
    summary = models.TextField()
    highlights = models.JSONField(default=list)  # Key moments
    impact_metrics = models.JSONField(default=dict)  # Real-world impact data
    generated_at = models.DateTimeField(auto_now_add=True)
    viewed = models.BooleanField(default=False)

    class Meta:
        ordering = ["-generated_at"]

    def __str__(self):
        return f"{self.user.username}'s {self.get_book_type_display()}: {self.title}"


class RealWorldImpact(models.Model):
    """
    Tracks meaningful real-world impact created by members.
    Success is measured by positive impact, not popularity.
    """
    IMPACT_CATEGORIES = (
        ("friendship_formed", "Friendship Formed"),
        ("community_built", "Community Built"),
        ("people_helped", "People Helped"),
        ("project_completed", "Project Completed"),
        ("volunteer_work", "Volunteer Work"),
        ("learning_shared", "Learning Shared"),
        ("collaboration", "Collaboration"),
        ("life_improved", "Life Improved"),
        ("mentorship", "Mentorship"),
        ("creative_contribution", "Creative Contribution"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="impact_events")
    category = models.CharField(max_length=50, choices=IMPACT_CATEGORIES)
    title = models.CharField(max_length=200)
    description = models.TextField()
    impact_score = models.IntegerField(default=1)  # Weight of this impact
    related_users = models.JSONField(default=list, blank=True)  # People affected
    related_guilds = models.JSONField(default=list, blank=True)  # Guilds involved
    related_projects = models.JSONField(default=list, blank=True)  # Projects involved
    evidence = models.JSONField(default=dict, blank=True)  # Links, references, testimonials
    verified = models.BooleanField(default=False)  # Community-verified impact
    occurred_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-occurred_at"]
        indexes = [
            models.Index(fields=["user", "category", "-occurred_at"]),
        ]

    def __str__(self):
        return f"{self.user.username}'s Impact: {self.title}"


class ImpactMetric(models.Model):
    """
    Aggregated impact metrics for a user over time.
    Updated periodically to track cumulative real-world impact.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="impact_metrics")
    
    # Impact counts
    friendships_formed = models.IntegerField(default=0)
    communities_built = models.IntegerField(default=0)
    people_helped = models.IntegerField(default=0)
    projects_completed = models.IntegerField(default=0)
    volunteer_work = models.IntegerField(default=0)
    learning_shared = models.IntegerField(default=0)
    collaborations = models.IntegerField(default=0)
    lives_improved = models.IntegerField(default=0)
    mentorship_given = models.IntegerField(default=0)
    creative_contributions = models.IntegerField(default=0)
    
    # Calculated fields
    total_impact_score = models.IntegerField(default=0)
    impact_level = models.CharField(
        max_length=50,
        choices=(
            ("seed", "Seed"),
            ("sprout", "Sprout"),
            ("tree", "Tree"),
            ("forest", "Forest"),
            ("sanctuary", "Sanctuary"),
        ),
        default="seed",
    )
    
    last_calculated = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.username}'s Impact: {self.impact_level}"


class Anniversary(models.Model):
    """
    Tracks important anniversaries in a member's journey.
    """
    ANNIVERSARY_TYPES = (
        ("house_anniversary", "House Anniversary"),
        ("guild_anniversary", "Guild Anniversary"),
        ("friendship_anniversary", "Friendship Anniversary"),
        ("project_anniversary", "Project Anniversary"),
        ("streak_anniversary", "Streak Anniversary"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="anniversaries")
    anniversary_type = models.CharField(max_length=50, choices=ANNIVERSARY_TYPES)
    title = models.CharField(max_length=200)
    description = models.TextField()
    original_date = models.DateField()  # When it first happened
    is_annual = models.BooleanField(default=True)
    context_data = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["original_date"]

    def __str__(self):
        return f"{self.user.username}'s {self.get_anniversary_type_display()}: {self.title}"


class Milestone(models.Model):
    """
    Tracks significant milestones in a member's journey.
    """
    MILESTONE_TYPES = (
        ("first_creation", "First Creation"),
        ("first_guild_join", "First Guild Join"),
        ("first_friend", "First Friend"),
        ("first_quest_complete", "First Quest Complete"),
        ("first_project", "First Project"),
        ("level_reached", "Level Reached"),
        ("impact_milestone", "Impact Milestone"),
        ("community_milestone", "Community Milestone"),
        ("personal_milestone", "Personal Milestone"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="milestones")
    milestone_type = models.CharField(max_length=50, choices=MILESTONE_TYPES)
    title = models.CharField(max_length=200)
    description = models.TextField()
    achieved_at = models.DateTimeField()
    context_data = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-achieved_at"]

    def __str__(self):
        return f"{self.user.username}'s {self.get_milestone_type_display()}: {self.title}"


class MeaningfulConversation(models.Model):
    """
    Tracks conversations that had significant meaning for the user.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="meaningful_conversations")
    participant_ids = models.JSONField(default=list)  # Other participants
    summary = models.TextField()  # Brief summary of what made it meaningful
    key_insights = models.JSONField(default=list, blank=True)  # Insights gained
    emotional_impact = models.CharField(
        max_length=50,
        choices=(
            ("inspiring", "Inspiring"),
            ("comforting", "Comforting"),
            ("thought_provoking", "Thought-Provoking"),
            ("joyful", "Joyful"),
            ("supportive", "Supportive"),
            ("transformative", "Transformative"),
        ),
    )
    occurred_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-occurred_at"]

    def __str__(self):
        return f"{self.user.username}'s Meaningful Conversation: {self.summary[:50]}"


# ─── Time Well Spent System ──────────────────────────────────────────────────────

class UsageSession(models.Model):
    """
    Tracks user sessions to encourage healthy usage patterns.
    Monitors time spent, breaks taken, and promotes mindful engagement.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="usage_sessions")
    started_at = models.DateTimeField()
    ended_at = models.DateTimeField(null=True, blank=True)
    duration_minutes = models.IntegerField(default=0)
    break_taken = models.BooleanField(default=False)
    break_duration_minutes = models.IntegerField(default=0)
    activities = models.JSONField(default=list, blank=True)  # What they did during session
    mood_before = models.CharField(max_length=50, null=True, blank=True)
    mood_after = models.CharField(max_length=50, null=True, blank=True)
    reflection = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-started_at"]
        indexes = [
            models.Index(fields=["user", "-started_at"]),
        ]

    def __str__(self):
        return f"{self.user.username}'s session on {self.started_at.strftime('%Y-%m-%d')}"


class BreakReminder(models.Model):
    """
    Tracks break reminders sent to users and their responses.
    """
    REMINDER_TYPES = (
        ("stretch", "Stretch Break"),
        ("walk", "Walk Break"),
        ("eye_rest", "Eye Rest"),
        ("hydration", "Hydration"),
        ("mindful", "Mindful Moment"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="break_reminders")
    reminder_type = models.CharField(max_length=50, choices=REMINDER_TYPES)
    sent_at = models.DateTimeField(auto_now_add=True)
    acknowledged = models.BooleanField(default=False)
    acknowledged_at = models.DateTimeField(null=True, blank=True)
    skipped = models.BooleanField(default=False)
    feedback = models.TextField(null=True, blank=True)

    class Meta:
        ordering = ["-sent_at"]

    def __str__(self):
        return f"{self.user.username}'s {self.get_reminder_type_display()}"


class DailyReflection(models.Model):
    """
    End-of-day reflections to promote mindful usage and personal growth.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="daily_reflections")
    date = models.DateField()
    highlights = models.JSONField(default=list, blank=True)  # Best moments
    challenges = models.JSONField(default=list, blank=True)  # Difficult moments
    gratitude = models.TextField(null=True, blank=True)  # What they're grateful for
    lessons_learned = models.TextField(null=True, blank=True)
    tomorrow_intention = models.TextField(null=True, blank=True)
    mood_rating = models.IntegerField(null=True, blank=True)  # 1-10 scale
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-date"]
        unique_together = ["user", "date"]

    def __str__(self):
        return f"{self.user.username}'s reflection on {self.date}"


# ─── Community Council System ───────────────────────────────────────────────────

class CouncilMember(models.Model):
    """
    Community Council members who help govern and mentor the community.
    """
    COUNCIL_ROLES = (
        ("elder", "Elder"),
        ("mentor", "Mentor"),
        ("mediator", "Mediator"),
        ("event_coordinator", "Event Coordinator"),
        ("guild_steward", "Guild Steward"),
        ("wisdom_keeper", "Wisdom Keeper"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="council_roles")
    role = models.CharField(max_length=50, choices=COUNCIL_ROLES)
    appointed_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)
    responsibilities = models.JSONField(default=list, blank=True)
    mentees = models.ManyToManyField(User, related_name="mentors", blank=True)
    reputation_score = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-appointed_at"]
        unique_together = ["user", "role"]

    def __str__(self):
        return f"{self.user.username} - {self.get_role_display()}"


class MentorshipRelationship(models.Model):
    """
    Tracks mentor-mentee relationships for guidance and growth.
    """
    STATUS_CHOICES = (
        ("active", "Active"),
        ("paused", "Paused"),
        ("completed", "Completed"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    mentor = models.ForeignKey(User, on_delete=models.CASCADE, related_name="mentorship_as_mentor")
    mentee = models.ForeignKey(User, on_delete=models.CASCADE, related_name="mentorship_as_mentee")
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default="active")
    goals = models.JSONField(default=list, blank=True)
    started_at = models.DateTimeField(auto_now_add=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    sessions_completed = models.IntegerField(default=0)
    notes = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-started_at"]
        unique_together = ["mentor", "mentee"]

    def __str__(self):
        return f"{self.mentor.username} mentoring {self.mentee.username}"


class CommunityEvent(models.Model):
    """
    Community events organized by the council or members.
    """
    EVENT_TYPES = (
        ("workshop", "Workshop"),
        ("gathering", "Gathering"),
        ("celebration", "Celebration"),
        ("learning", "Learning Session"),
        ("service", "Community Service"),
        ("creative", "Creative Jam"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    description = models.TextField()
    event_type = models.CharField(max_length=50, choices=EVENT_TYPES)
    organizer = models.ForeignKey(User, on_delete=models.CASCADE, related_name="organized_events")
    start_date = models.DateTimeField()
    end_date = models.DateTimeField()
    location = models.CharField(max_length=200, null=True, blank=True)
    max_participants = models.IntegerField(null=True, blank=True)
    participants = models.ManyToManyField(User, related_name="community_events_attending", blank=True)
    requirements = models.JSONField(default=list, blank=True)
    rewards = models.JSONField(default=list, blank=True)
    is_public = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-start_date"]

    def __str__(self):
        return f"{self.title} - {self.start_date.strftime('%Y-%m-%d')}"


class CouncilProposal(models.Model):
    """
    Community governance proposals for council voting.
    """
    PROPOSAL_TYPES = (
        ("rule_change", "Rule Change"),
        ("new_initiative", "New Initiative"),
        ("event_approval", "Event Approval"),
        ("member_recognition", "Member Recognition"),
        ("resource_allocation", "Resource Allocation"),
    )

    STATUS_CHOICES = (
        ("draft", "Draft"),
        ("voting", "Voting"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
        ("implemented", "Implemented"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    description = models.TextField()
    proposal_type = models.CharField(max_length=50, choices=PROPOSAL_TYPES)
    proposer = models.ForeignKey(User, on_delete=models.CASCADE, related_name="council_proposals")
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default="draft")
    votes_for = models.IntegerField(default=0)
    votes_against = models.IntegerField(default=0)
    voters = models.ManyToManyField(User, related_name="votes_cast", blank=True)
    voting_start = models.DateTimeField(null=True, blank=True)
    voting_end = models.DateTimeField(null=True, blank=True)
    implemented_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} - {self.get_status_display()}"


# ─── Contribution Economy System ────────────────────────────────────────────────

class ContributionType(models.Model):
    """
    Defines types of contributions that earn recognition.
    Focuses on helping, creating, teaching - not popularity.
    """
    CONTRIBUTION_CATEGORIES = (
        ("helping", "Helping Others"),
        ("creating", "Creating Value"),
        ("teaching", "Teaching & Mentoring"),
        ("organizing", "Organizing"),
        ("supporting", "Supporting Community"),
        ("innovating", "Innovating"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100)
    category = models.CharField(max_length=50, choices=CONTRIBUTION_CATEGORIES)
    description = models.TextField()
    base_points = models.IntegerField(default=10)
    icon = models.CharField(max_length=50, null=True, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["category", "name"]

    def __str__(self):
        return f"{self.name} ({self.get_category_display()})"


class Contribution(models.Model):
    """
    Records individual contributions made by members.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="contributions")
    contribution_type = models.ForeignKey(ContributionType, on_delete=models.CASCADE)
    title = models.CharField(max_length=200)
    description = models.TextField()
    points_earned = models.IntegerField()
    related_users = models.JSONField(default=list, blank=True)  # People helped/impacted
    related_content = models.JSONField(default=dict, blank=True)  # Posts, projects, etc.
    evidence = models.JSONField(default=dict, blank=True)  # Proof of contribution
    verified = models.BooleanField(default=False)
    verified_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name="verified_contributions")
    occurred_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-occurred_at"]
        indexes = [
            models.Index(fields=["user", "-occurred_at"]),
        ]

    def __str__(self):
        return f"{self.user.username}'s contribution: {self.title}"


class ContributionMetric(models.Model):
    """
    Aggregated contribution metrics for a user.
    Tracks helping, creating, teaching - not popularity.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="contribution_metrics")
    
    # Contribution counts by category
    helping_count = models.IntegerField(default=0)
    creating_count = models.IntegerField(default=0)
    teaching_count = models.IntegerField(default=0)
    organizing_count = models.IntegerField(default=0)
    supporting_count = models.IntegerField(default=0)
    innovating_count = models.IntegerField(default=0)
    
    # Totals
    total_contributions = models.IntegerField(default=0)
    total_points = models.IntegerField(default=0)
    
    # Reputation (based on verified contributions, not followers)
    reputation_level = models.CharField(
        max_length=50,
        choices=(
            ("helper", "Helper"),
            ("creator", "Creator"),
            ("teacher", "Teacher"),
            ("leader", "Leader"),
            ("visionary", "Visionary"),
            ("legend", "Legend"),
        ),
        default="helper",
    )
    
    last_calculated = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-total_points"]
        verbose_name_plural = "Contribution Metrics"

    def __str__(self):
        return f"{self.user.username}'s Contributions: {self.reputation_level}"


class Skill(models.Model):
    """
    Skills that members can learn and teach.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=100, unique=True)
    description = models.TextField()
    category = models.CharField(max_length=100)
    difficulty = models.CharField(
        max_length=50,
        choices=(
            ("beginner", "Beginner"),
            ("intermediate", "Intermediate"),
            ("advanced", "Advanced"),
            ("expert", "Expert"),
        ),
    )
    prerequisites = models.ManyToManyField("self", symmetrical=False, blank=True, related_name="unlocks")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["category", "name"]

    def __str__(self):
        return f"{self.name} ({self.difficulty})"


class UserSkill(models.Model):
    """
    Tracks skills learned and taught by users.
    """
    PROFICIENCY_LEVELS = (
        ("learning", "Learning"),
        ("practicing", "Practicing"),
        ("proficient", "Proficient"),
        ("teaching", "Teaching"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="user_skills")
    skill = models.ForeignKey(Skill, on_delete=models.CASCADE)
    proficiency = models.CharField(max_length=50, choices=PROFICIENCY_LEVELS, default="learning")
    learned_at = models.DateTimeField(auto_now_add=True)
    last_practiced = models.DateTimeField(auto_now=True)
    teaching_sessions = models.IntegerField(default=0)
    notes = models.TextField(null=True, blank=True)

    class Meta:
        ordering = ["-last_practiced"]
        unique_together = ["user", "skill"]

    def __str__(self):
        return f"{self.user.username} - {self.skill.name} ({self.proficiency})"


# ─── Accessibility & Inclusion System ──────────────────────────────────────────

class AccessibilityPreference(models.Model):
    """
    User accessibility preferences for WCAG AA compliance.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="accessibility_preferences")
    
    # Visual
    high_contrast = models.BooleanField(default=False)
    large_text = models.BooleanField(default=False)
    reduced_motion = models.BooleanField(default=False)
    screen_reader_optimized = models.BooleanField(default=False)
    
    # Interaction
    keyboard_navigation = models.BooleanField(default=True)
    voice_control = models.BooleanField(default=False)
    simplified_interface = models.BooleanField(default=False)
    
    # Content
    language = models.CharField(max_length=10, default="en")
    text_size = models.CharField(
        max_length=20,
        choices=(
            ("small", "Small"),
            ("medium", "Medium"),
            ("large", "Large"),
            ("extra_large", "Extra Large"),
        ),
        default="medium",
    )
    
    # Cognitive
    reading_guide = models.BooleanField(default=False)
    focus_indicators = models.BooleanField(default=True)
    content_warnings = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Accessibility Preferences"

    def __str__(self):
        return f"{self.user.username}'s Accessibility Preferences"


class LanguagePreference(models.Model):
    """
    Multi-language support for global accessibility.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="language_preferences")
    language_code = models.CharField(max_length=10)  # e.g., "en", "es", "hi"
    language_name = models.CharField(max_length=100)
    is_primary = models.BooleanField(default=False)
    proficiency = models.CharField(
        max_length=50,
        choices=(
            ("basic", "Basic"),
            ("conversational", "Conversational"),
            ("fluent", "Fluent"),
            ("native", "Native"),
        ),
        default="conversational",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_primary", "-created_at"]
        unique_together = ["user", "language_code"]

    def __str__(self):
        return f"{self.user.username} - {self.language_name}"


class AccessibilityAudit(models.Model):
    """
    Tracks accessibility compliance and issues.
    """
    AUDIT_TYPES = (
        ("automated", "Automated Scan"),
        ("manual", "Manual Review"),
        ("user_report", "User Report"),
        ("screen_reader", "Screen Reader Test"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    page_or_component = models.CharField(max_length=200)
    audit_type = models.CharField(max_length=50, choices=AUDIT_TYPES)
    issues_found = models.JSONField(default=list)
    severity = models.CharField(
        max_length=50,
        choices=(
            ("critical", "Critical"),
            ("serious", "Serious"),
            ("moderate", "Moderate"),
            ("minor", "Minor"),
        ),
    )
    status = models.CharField(
        max_length=50,
        choices=(
            ("open", "Open"),
            ("in_progress", "In Progress"),
            ("resolved", "Resolved"),
            ("wont_fix", "Won't Fix"),
        ),
        default="open",
    )
    wcag_criterion = models.CharField(max_length=50, null=True, blank=True)  # e.g., "1.1.1"
    reported_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.page_or_component} - {self.get_severity_display()}"


# ─── Living Quest Engine System ────────────────────────────────────────────────

class QuestTemplate(models.Model):
    """
    Master template for all quests in the kingdom.
    These are handcrafted quest designs that get personalized for each member.
    """
    QUEST_TYPES = (
        ("daily", "Daily Quest"),
        ("weekly", "Weekly Quest"),
        ("seasonal", "Seasonal Quest"),
        ("friendship", "Friendship Quest"),
        ("guild", "Guild Quest"),
        ("world_event", "World Event"),
        ("legendary", "Legendary Quest"),
        ("surprise", "Surprise Quest"),
        ("mystery", "Mystery Quest"),
        ("cassie_challenge", "Cassie Challenge"),
    )

    QUEST_CATEGORIES = (
        ("helping", "Helping Others"),
        ("creating", "Creating Something"),
        ("learning", "Learning & Growing"),
        ("connecting", "Building Connections"),
        ("exploring", "Exploring the Kingdom"),
        ("teaching", "Teaching & Sharing"),
        ("reflecting", "Reflection & Gratitude"),
        ("collaborating", "Collaboration"),
    )

    DIFFICULTY_LEVELS = (
        ("easy", "Easy"),
        ("medium", "Medium"),
        ("hard", "Hard"),
        ("epic", "Epic"),
        ("legendary", "Legendary"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200)
    description_template = models.TextField()  # Template with {variables}
    quest_type = models.CharField(max_length=50, choices=QUEST_TYPES)
    category = models.CharField(max_length=50, choices=QUEST_CATEGORIES)
    difficulty = models.CharField(max_length=50, choices=DIFFICULTY_LEVELS)
    
    # Quest requirements
    min_level = models.IntegerField(default=1)
    required_skills = models.JSONField(default=list, blank=True)  # Skills that help
    required_guilds = models.JSONField(default=list, blank=True)  # Guild memberships
    min_friendships = models.IntegerField(default=0)
    
    # Rewards
    xp_reward = models.IntegerField(default=50)
    contribution_points = models.IntegerField(default=10)
    special_rewards = models.JSONField(default=list, blank=True)  # Titles, items, etc.
    
    # Quest mechanics
    objectives = models.JSONField(default=list)  # List of objectives to complete
    verification_method = models.CharField(max_length=100)  # How to verify completion
    is_repeatable = models.BooleanField(default=False)
    repeat_cooldown_days = models.IntegerField(default=90)  # 90 days before repeat
    
    # Personalization hints
    personality_fit = models.JSONField(default=list, blank=True)  # Personality types
    interest_areas = models.JSONField(default=list, blank=True)  # Interest categories
    mood_suitability = models.JSONField(default=list, blank=True)  # When this quest fits
    
    # Metadata
    is_active = models.BooleanField(default=True)
    is_hidden = models.BooleanField(default=False)  # Secret quests
    tags = models.JSONField(default=list, blank=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name="created_quests")
    times_completed = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["quest_type", "difficulty", "is_active"]),
            models.Index(fields=["category", "is_active"]),
        ]

    def __str__(self):
        return f"{self.name} ({self.get_quest_type_display()})"


class UserQuest(models.Model):
    """
    Personalized quest assigned to a specific user.
    Generated from QuestTemplate with personalization.
    """
    QUEST_STATUS = (
        ("available", "Available"),
        ("active", "Active"),
        ("in_progress", "In Progress"),
        ("completed", "Completed"),
        ("expired", "Expired"),
        ("abandoned", "Abandoned"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="quests")
    quest_template = models.ForeignKey(QuestTemplate, on_delete=models.CASCADE, related_name="user_quests")
    
    # Personalization
    personalization_data = models.JSONField(default=dict, blank=True)  # How it was personalized
    custom_description = models.TextField(null=True, blank=True)  # Personalized description
    custom_title = models.CharField(max_length=200, null=True, blank=True)
    
    # Quest state
    status = models.CharField(max_length=50, choices=QUEST_STATUS, default="available")
    objectives_progress = models.JSONField(default=dict, blank=True)  # Track each objective
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)
    
    # Rewards
    xp_earned = models.IntegerField(default=0)
    contribution_points_earned = models.IntegerField(default=0)
    rewards_claimed = models.BooleanField(default=False)
    
    # Context
    assigned_by = models.CharField(max_length=100, default="system")  # system, cassie, council, guild
    assignment_reason = models.TextField(null=True, blank=True)  # Why this quest was chosen
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "status", "-created_at"]),
            models.Index(fields=["user", "quest_template", "-created_at"]),
        ]

    def __str__(self):
        return f"{self.user.username}'s quest: {self.custom_title or self.quest_template.name}"


class QuestCompletion(models.Model):
    """
    Records when a user completes a quest.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="quest_completions")
    quest = models.ForeignKey(UserQuest, on_delete=models.CASCADE, related_name="completion_record")
    quest_template = models.ForeignKey(QuestTemplate, on_delete=models.CASCADE, related_name="completions")
    
    # Completion details
    completion_time_minutes = models.IntegerField(null=True, blank=True)
    objectives_completed = models.JSONField(default=list)
    user_reflection = models.TextField(null=True, blank=True)  # How it felt
    user_rating = models.IntegerField(null=True, blank=True)  # 1-5 stars
    
    # Impact
    helped_users = models.JSONField(default=list, blank=True)
    collaborations_formed = models.JSONField(default=list, blank=True)
    creations_inspired = models.JSONField(default=list, blank=True)
    
    # Rewards
    xp_awarded = models.IntegerField()
    contribution_points_awarded = models.IntegerField()
    special_rewards_earned = models.JSONField(default=list, blank=True)
    
    completed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-completed_at"]
        indexes = [
            models.Index(fields=["user", "-completed_at"]),
        ]

    def __str__(self):
        return f"{self.user.username} completed {self.quest_template.name}"


class QuestStreak(models.Model):
    """
    Tracks quest completion streaks to encourage consistency.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="quest_streaks")
    streak_type = models.CharField(max_length=50)  # daily, weekly, monthly
    current_streak = models.IntegerField(default=0)
    longest_streak = models.IntegerField(default=0)
    total_completions = models.IntegerField(default=0)
    last_completion_date = models.DateField(null=True, blank=True)
    streak_frozen = models.BooleanField(default=False)  # Ghost mode preserves streaks
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-current_streak"]
        unique_together = ["user", "streak_type"]

    def __str__(self):
        return f"{self.user.username}'s {self.streak_type} streak: {self.current_streak}"


# ─── Ghost Mode System ─────────────────────────────────────────────────────────

class GhostModeSession(models.Model):
    """
    Tracks when users enter Ghost Mode - a peaceful focus mode.
    Not invisibility, but intentional peace.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="ghost_mode_sessions")
    
    # Session details
    started_at = models.DateTimeField()
    ended_at = models.DateTimeField(null=True, blank=True)
    duration_minutes = models.IntegerField(default=0)
    
    # Ghost mode settings
    hide_social_pressure = models.BooleanField(default=True)  # Hide follower counts, likes
    hide_comparison_metrics = models.BooleanField(default=True)  # Hide leaderboards, rankings
    reduce_distractions = models.BooleanField(default=True)  # Minimize notifications
    silence_non_essential = models.BooleanField(default=True)  # Only essential updates
    highlight_quests = models.BooleanField(default=True)  # Focus on quests
    highlight_friends = models.BooleanField(default=True)  # Show only close friends
    highlight_cassie = models.BooleanField(default=True)  # Cassie guidance visible
    highlight_journey = models.BooleanField(default=True)  # Personal journey progress
    
    # What was accomplished
    quests_completed = models.IntegerField(default=0)
    friends_connected = models.IntegerField(default=0)
    reflections_written = models.IntegerField(default=0)
    
    # Mood tracking
    mood_before = models.CharField(max_length=50, null=True, blank=True)
    mood_after = models.CharField(max_length=50, null=True, blank=True)
    focus_rating = models.IntegerField(null=True, blank=True)  # 1-10
    
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-started_at"]
        indexes = [
            models.Index(fields=["user", "-started_at"]),
        ]

    def __str__(self):
        return f"{self.user.username}'s Ghost Mode session on {self.started_at.strftime('%Y-%m-%d %H:%M')}"


class GhostModePreference(models.Model):
    """
    User preferences for Ghost Mode behavior.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="ghost_mode_preferences")
    
    # Default settings
    default_hide_social_pressure = models.BooleanField(default=True)
    default_hide_comparison_metrics = models.BooleanField(default=True)
    default_reduce_distractions = models.BooleanField(default=True)
    default_silence_non_essential = models.BooleanField(default=True)
    default_highlight_quests = models.BooleanField(default=True)
    default_highlight_friends = models.BooleanField(default=True)
    default_highlight_cassie = models.BooleanField(default=True)
    default_highlight_journey = models.BooleanField(default=True)
    
    # Auto-enter conditions
    auto_enter_on_focus = models.BooleanField(default=False)
    auto_enter_times = models.JSONField(default=list, blank=True)  # Scheduled times
    auto_enter_moods = models.JSONField(default=list, blank=True)  # Moods that trigger
    
    # Streak protection
    preserve_streaks = models.BooleanField(default=True)
    streak_freeze_days = models.IntegerField(default=7)  # How many days to preserve
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Ghost Mode Preferences"

    def __str__(self):
        return f"{self.user.username}'s Ghost Mode Preferences"


class BehaviorReward(models.Model):
    """
    Tracks positive behaviors that the system rewards.
    Never rewards addictive behavior, endless scrolling, or passive engagement.
    """
    REWARD_TYPES = (
        ("kindness", "Kindness"),
        ("curiosity", "Curiosity"),
        ("creativity", "Creativity"),
        ("collaboration", "Collaboration"),
        ("learning", "Learning"),
        ("consistency", "Consistency"),
        ("helping", "Helping Others"),
        ("teaching", "Teaching"),
        ("reflection", "Reflection"),
        ("gratitude", "Gratitude"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="behavior_rewards")
    reward_type = models.CharField(max_length=50, choices=REWARD_TYPES)
    
    # What happened
    behavior_description = models.TextField()
    context_data = models.JSONField(default=dict, blank=True)
    
    # Rewards given
    xp_awarded = models.IntegerField(default=0)
    contribution_points = models.IntegerField(default=0)
    special_recognition = models.JSONField(default=list, blank=True)
    
    # Impact
    users_affected = models.JSONField(default=list, blank=True)
    community_impact_score = models.IntegerField(default=0)
    
    # Verification
    verified = models.BooleanField(default=False)
    verified_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name="verified_rewards")
    
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "reward_type", "-created_at"]),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.get_reward_type_display()}"


# ─── First Arrival Onboarding System ──────────────────────────────────────────

class OnboardingJourney(models.Model):
    """
    Tracks a new member's onboarding journey with Cassie.
    Every new member is guided through discovering strengths, choosing a path, 
    completing their first quest, and meeting compatible companions.
    """
    JOURNEY_STAGES = (
        ("welcome", "Welcome"),
        ("strength_discovery", "Strength Discovery"),
        ("path_selection", "Path Selection"),
        ("first_quest", "First Quest"),
        ("companion_matching", "Companion Matching"),
        ("community_integration", "Community Integration"),
        ("completed", "Onboarding Complete"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="onboarding_journey")
    
    # Journey state
    current_stage = models.CharField(max_length=50, choices=JOURNEY_STAGES, default="welcome")
    stages_completed = models.JSONField(default=list, blank=True)
    
    # Strength discovery
    discovered_strengths = models.JSONField(default=list, blank=True)  # kindness, creativity, etc.
    personality_insights = models.JSONField(default=dict, blank=True)
    interest_areas = models.JSONField(default=list, blank=True)
    
    # Path selection
    chosen_path = models.CharField(max_length=100, null=True, blank=True)  # helper, creator, explorer, etc.
    path_reasoning = models.TextField(null=True, blank=True)
    
    # First quest
    first_quest_assigned = models.ForeignKey('UserQuest', on_delete=models.SET_NULL, null=True, blank=True)
    first_quest_completed = models.BooleanField(default=False)
    first_quest_reflection = models.TextField(null=True, blank=True)
    
    # Companion matching
    matched_companions = models.JSONField(default=list, blank=True)  # List of user IDs
    companion_connections = models.JSONField(default=list, blank=True)  # Connection details
    
    # Progress tracking
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    time_to_complete_minutes = models.IntegerField(null=True, blank=True)
    
    # Cassie's guidance
    cassie_guidance_received = models.JSONField(default=list, blank=True)
    breakthrough_moments = models.JSONField(default=list, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user.username}'s Onboarding Journey - {self.get_current_stage_display()}"


class StrengthDiscovery(models.Model):
    """
    Tracks strength discovery exercises during onboarding.
    """
    STRENGTH_CATEGORIES = (
        ("kindness", "Kindness & Empathy"),
        ("creativity", "Creativity & Innovation"),
        ("leadership", "Leadership & Guidance"),
        ("collaboration", "Collaboration & Teamwork"),
        ("learning", "Learning & Curiosity"),
        ("teaching", "Teaching & Mentoring"),
        ("problem_solving", "Problem Solving"),
        ("communication", "Communication"),
        ("resilience", "Resilience & Perseverance"),
        ("vision", "Vision & Big Picture Thinking"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="strength_discoveries")
    onboarding_journey = models.ForeignKey(OnboardingJourney, on_delete=models.CASCADE, related_name="strength_discoveries")
    
    strength_category = models.CharField(max_length=50, choices=STRENGTH_CATEGORIES)
    strength_score = models.IntegerField(default=0)  # 1-10
    evidence = models.TextField()  # User's reflection on this strength
    cassie_insight = models.TextField(null=True, blank=True)  # AI-generated insight
    
    # Assessment method
    assessment_type = models.CharField(max_length=100)  # reflection, quiz, observation, interaction
    assessment_data = models.JSONField(default=dict, blank=True)
    
    discovered_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-discovered_at"]
        unique_together = ["user", "strength_category"]

    def __str__(self):
        return f"{self.user.username}'s {self.get_strength_category_display()}"


class PathChoice(models.Model):
    """
    Records a member's chosen path in the kingdom.
    """
    PATH_TYPES = (
        ("helper", "Helper - Guide and support others"),
        ("creator", "Creator - Build and innovate"),
        ("explorer", "Explorer - Discover and learn"),
        ("connector", "Connector - Build community"),
        ("teacher", "Teacher - Share knowledge"),
        ("healer", "Healer - Support and nurture"),
        ("builder", "Builder - Create lasting impact"),
        ("storyteller", "Storyteller - Preserve and share wisdom"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="path_choice")
    path_type = models.CharField(max_length=50, choices=PATH_TYPES)
    
    # Why they chose this path
    reasoning = models.TextField()
    personal_goals = models.JSONField(default=list, blank=True)
    
    # Path-specific attributes
    path_attributes = models.JSONField(default=dict, blank=True)
    
    # Guidance received
    cassie_recommendation = models.TextField(null=True, blank=True)
    council_approval = models.BooleanField(default=False)
    
    # Evolution
    original_path = models.CharField(max_length=50, null=True, blank=True)  # Track if they change paths
    path_changes = models.JSONField(default=list, blank=True)
    
    chosen_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-chosen_at"]

    def __str__(self):
        return f"{self.user.username}'s Path: {self.get_path_type_display()}"


# ─── Living Relationship System ───────────────────────────────────────────────

class Relationship(models.Model):
    """
    Tracks relationships between members.
    Relationships evolve through helping, learning, creating, and shared experiences.
    Not follower counts - trust levels, memories, and bonds.
    """
    RELATIONSHIP_TYPES = (
        ("friendship", "Friendship"),
        ("mentorship", "Mentorship"),
        ("collaboration", "Collaboration"),
        ("guild_bond", "Guild Bond"),
        ("guidance", "Guidance Relationship"),
        ("companion", "Companion"),
    )

    TRUST_LEVELS = (
        ("acquaintance", "Acquaintance"),
        ("friend", "Friend"),
        ("close_friend", "Close Friend"),
        ("trusted", "Trusted"),
        ("bonded", "Bonded"),
        ("lifelong", "Lifelong Bond"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user_a = models.ForeignKey(User, on_delete=models.CASCADE, related_name="relationships_as_a")
    user_b = models.ForeignKey(User, on_delete=models.CASCADE, related_name="relationships_as_b")
    
    # Relationship metadata
    relationship_type = models.CharField(max_length=50, choices=RELATIONSHIP_TYPES, default="friendship")
    trust_level = models.CharField(max_length=50, choices=TRUST_LEVELS, default="acquaintance")
    trust_score = models.IntegerField(default=0)  # 0-100
    
    # How they met
    how_they_met = models.TextField(null=True, blank=True)
    meeting_context = models.JSONField(default=dict, blank=True)
    
    # Relationship journey
    first_interaction = models.DateTimeField(null=True, blank=True)
    last_interaction = models.DateTimeField(null=True, blank=True)
    total_interactions = models.IntegerField(default=0)
    
    # Shared experiences (tracked via related models)
    # shared_quests, shared_creations, memories, and milestones are accessed through related models
    
    # Impact
    times_helped_each_other = models.IntegerField(default=0)
    collaborations_completed = models.IntegerField(default=0)
    growth_support_score = models.IntegerField(default=0)  # How much they've helped each other grow
    
    # Status
    is_active = models.BooleanField(default=True)
    is_mutual = models.BooleanField(default=False)  # Both confirmed the relationship
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-trust_score", "-last_interaction"]
        unique_together = ["user_a", "user_b"]

    def __str__(self):
        return f"{self.user_a.username} & {self.user_b.username} - {self.get_trust_level_display()}"


class RelationshipMilestone(models.Model):
    """
    Tracks special moments in a relationship.
    """
    MILESTONE_TYPES = (
        ("first_meeting", "First Meeting"),
        ("first_quest_together", "First Quest Together"),
        ("first_collaboration", "First Collaboration"),
        ("first_creation", "First Joint Creation"),
        ("helped_in_need", "Helped in Time of Need"),
        ("shared_wisdom", "Shared Wisdom"),
        ("trust_milestone", "Trust Milestone"),
        ("anniversary", "Relationship Anniversary"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    relationship = models.ForeignKey(Relationship, on_delete=models.CASCADE, related_name="relationship_milestones")
    milestone_type = models.CharField(max_length=50, choices=MILESTONE_TYPES)
    title = models.CharField(max_length=200)
    description = models.TextField()
    
    # Context
    related_quest = models.ForeignKey('UserQuest', on_delete=models.SET_NULL, null=True, blank=True)
    related_creation_id = models.CharField(max_length=100, null=True, blank=True)  # Store creation reference
    context_data = models.JSONField(default=dict, blank=True)
    
    # Impact
    trust_gained = models.IntegerField(default=0)
    memory_strength = models.IntegerField(default=5)  # 1-10
    
    occurred_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-occurred_at"]

    def __str__(self):
        return f"{self.relationship} - {self.get_milestone_type_display()}"


class CompanionMatch(models.Model):
    """
    AI-powered companion matching based on compatibility.
    """
    MATCH_STATUS = (
        ("suggested", "Suggested"),
        ("pending", "Pending Introduction"),
        ("introduced", "Introduced"),
        ("connected", "Connected"),
        ("declined", "Declined"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user_a = models.ForeignKey(User, on_delete=models.CASCADE, related_name="companion_matches_as_a")
    user_b = models.ForeignKey(User, on_delete=models.CASCADE, related_name="companion_matches_as_b")
    
    # Matching details
    compatibility_score = models.IntegerField(default=0)  # 0-100
    match_reasons = models.JSONField(default=list, blank=True)
    shared_interests = models.JSONField(default=list, blank=True)
    complementary_strengths = models.JSONField(default=list, blank=True)
    
    # Status
    status = models.CharField(max_length=50, choices=MATCH_STATUS, default="suggested")
    suggested_by = models.CharField(max_length=100, default="system")  # system, cassie, council
    
    # Introduction
    introduction_message = models.TextField(null=True, blank=True)
    introduced_at = models.DateTimeField(null=True, blank=True)
    
    # Outcome
    connection_established = models.BooleanField(default=False)
    relationship_formed = models.ForeignKey(Relationship, on_delete=models.SET_NULL, null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-compatibility_score", "-created_at"]
        unique_together = ["user_a", "user_b"]

    def __str__(self):
        return f"{self.user_a.username} & {self.user_b.username} - {self.compatibility_score}% match"


class TrustLevel(models.Model):
    """
    Tracks trust level progression in relationships.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    relationship = models.OneToOneField(Relationship, on_delete=models.CASCADE, related_name="trust_levels")
    
    # Trust metrics
    trust_score = models.IntegerField(default=0)  # 0-100
    vulnerability_score = models.IntegerField(default=0)  # How open they are
    support_score = models.IntegerField(default=0)  # How much they support each other
    communication_score = models.IntegerField(default=0)  # Quality of communication
    
    # Trust actions
    times_vulnerable = models.IntegerField(default=0)
    times_supported = models.IntegerField(default=0)
    times_conflicted = models.IntegerField(default=0)
    times_reconciled = models.IntegerField(default=0)
    
    # Current level
    current_level = models.CharField(max_length=50, choices=Relationship.TRUST_LEVELS, default="acquaintance")
    level_achieved_at = models.DateTimeField(auto_now_add=True)
    
    # History
    level_history = models.JSONField(default=list, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-trust_score"]

    def __str__(self):
        return f"{self.relationship} - Trust Level: {self.current_level}"


class SharedQuest(models.Model):
    """
    Tracks quests completed together by members.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    relationship = models.ForeignKey(Relationship, on_delete=models.CASCADE, related_name="quests_shared")
    quest = models.ForeignKey('UserQuest', on_delete=models.CASCADE, related_name="shared_completions")
    
    # Participants
    participants = models.JSONField(default=list)  # List of user IDs
    
    # Completion details
    completed_at = models.DateTimeField()
    completion_reflection = models.JSONField(default=dict, blank=True)  # Each member's reflection
    
    # Impact
    trust_gained = models.IntegerField(default=0)
    memory_created = models.BooleanField(default=False)
    
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-completed_at"]

    def __str__(self):
        return f"{self.relationship} - {self.quest.custom_title or self.quest.quest_template.name}"


class Memory(models.Model):
    """
    Shared memories between members in a relationship.
    """
    MEMORY_TYPES = (
        ("first_meeting", "First Meeting"),
        ("meaningful_conversation", "Meaningful Conversation"),
        ("quest_completed", "Quest Completed Together"),
        ("creation_shared", "Creation Shared"),
        ("helped_in_need", "Helped in Need"),
        ("breakthrough", "Breakthrough Moment"),
        ("celebration", "Celebration"),
        ("challenge_overcome", "Challenge Overcome"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    relationship = models.ForeignKey(Relationship, on_delete=models.CASCADE, related_name="shared_memories")
    memory_type = models.CharField(max_length=50, choices=MEMORY_TYPES)
    title = models.CharField(max_length=200)
    description = models.TextField()
    
    # Context
    related_quest = models.ForeignKey(SharedQuest, on_delete=models.SET_NULL, null=True, blank=True)
    context_data = models.JSONField(default=dict, blank=True)
    
    # Emotional significance
    emotional_impact = models.CharField(
        max_length=50,
        choices=(
            ("joyful", "Joyful"),
            ("meaningful", "Meaningful"),
            ("transformative", "Transformative"),
            ("supportive", "Supportive"),
            ("inspiring", "Inspiring"),
        ),
    )
    significance_score = models.IntegerField(default=5)  # 1-10
    
    # Shared by both members
    shared_by_both = models.BooleanField(default=False)
    member_a_reflection = models.TextField(null=True, blank=True)
    member_b_reflection = models.TextField(null=True, blank=True)
    
    occurred_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-significance_score", "-occurred_at"]

    def __str__(self):
        return f"{self.relationship} - {self.title}"


# ─── Living Kingdom System ──────────────────────────────────────────────────────

class Kingdom(models.Model):
    """
    The living world of House of Ravana.
    The kingdom evolves through seasons, events, and member actions.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200, default="House of Ravana")
    description = models.TextField()
    
    # Kingdom state
    current_season = models.CharField(max_length=50, default="spring")
    season_progress = models.IntegerField(default=0)  # 0-100
    day_count = models.IntegerField(default=1)  # Days since kingdom founding
    year_count = models.IntegerField(default=1)  # Years since founding
    
    # World state
    world_events_active = models.JSONField(default=list, blank=True)  # Active world events
    discoveries_made = models.JSONField(default=list, blank=True)  # Hidden discoveries found
    guild_achievements = models.JSONField(default=list, blank=True)  # Community achievements
    
    # Kingdom stats
    total_members = models.IntegerField(default=0)
    total_quests_completed = models.IntegerField(default=0)
    total_creations = models.IntegerField(default=0)
    total_friendships = models.IntegerField(default=0)
    total_impact_score = models.IntegerField(default=0)
    
    # World mood
    world_mood = models.CharField(max_length=50, default="peaceful")  # peaceful, celebratory, mysterious, challenging
    world_energy = models.IntegerField(default=50)  # 0-100
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Kingdoms"

    def __str__(self):
        return f"{self.name} - Year {self.year_count}, {self.current_season.title()}"


class Season(models.Model):
    """
    Seasons in the House of Ravana kingdom.
    Each season brings unique events, quests, and discoveries.
    """
    SEASON_TYPES = (
        ("spring", "Spring - Renewal & Growth"),
        ("summer", "Summer - Celebration & Abundance"),
        ("autumn", "Autumn - Reflection & Harvest"),
        ("winter", "Winter - Rest & Wisdom"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    kingdom = models.ForeignKey(Kingdom, on_delete=models.CASCADE, related_name="seasons")
    season_type = models.CharField(max_length=50, choices=SEASON_TYPES)
    year = models.IntegerField()
    
    # Season details
    title = models.CharField(max_length=200)
    description = models.TextField()
    theme = models.CharField(max_length=200)  # e.g., "Seeds of Connection"
    
    # Season events
    special_quests = models.JSONField(default=list, blank=True)
    hidden_discoveries = models.JSONField(default=list, blank=True)
    seasonal_achievements = models.JSONField(default=list, blank=True)
    
    # Dates
    started_at = models.DateTimeField()
    ended_at = models.DateTimeField(null=True, blank=True)
    duration_days = models.IntegerField(default=90)
    
    # Kingdom changes
    world_changes = models.JSONField(default=list, blank=True)  # How the world changed
    member_milestones = models.JSONField(default=list, blank=True)  # Community achievements
    
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-started_at"]
        unique_together = ["kingdom", "year", "season_type"]

    def __str__(self):
        return f"{self.get_season_type_display()} - Year {self.year}"


class WorldEvent(models.Model):
    """
    Kingdom-wide events that affect all members.
    Can be seasonal, special occasions, or community-driven.
    """
    EVENT_TYPES = (
        ("seasonal", "Seasonal Event"),
        ("festival", "Festival"),
        ("crisis", "World Crisis"),
        ("celebration", "Celebration"),
        ("discovery", "Major Discovery"),
        ("transformation", "World Transformation"),
        ("community", "Community Initiative"),
        ("mystery", "Mystery Event"),
    )

    EVENT_STATUS = (
        ("upcoming", "Upcoming"),
        ("active", "Active"),
        ("ongoing", "Ongoing"),
        ("completed", "Completed"),
        ("legendary", "Legendary - Completed"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    kingdom = models.ForeignKey(Kingdom, on_delete=models.CASCADE, related_name="events")
    event_type = models.CharField(max_length=50, choices=EVENT_TYPES)
    status = models.CharField(max_length=50, choices=EVENT_STATUS, default="upcoming")
    
    # Event details
    title = models.CharField(max_length=200)
    description = models.TextField()
    lore = models.TextField(null=True, blank=True)  # Story context
    
    # Event mechanics
    objectives = models.JSONField(default=list, blank=True)  # Community objectives
    rewards = models.JSONField(default=list, blank=True)  # Rewards for participation
    requirements = models.JSONField(default=list, blank=True)  # Requirements to participate
    
    # Progress
    participants = models.ManyToManyField(User, related_name="participated_events", blank=True)
    completion_percentage = models.IntegerField(default=0)  # 0-100
    community_progress = models.JSONField(default=dict, blank=True)  # Track objective progress
    
    # Impact
    world_changes = models.JSONField(default=list, blank=True)  # Permanent changes to kingdom
    member_impact = models.JSONField(default=dict, blank=True)  # Impact on individual members
    
    # Dates
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    deadline = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} ({self.get_event_type_display()})"


class Guild(models.Model):
    """
    Guilds in the House of Ravana.
    Member-created communities with shared purposes.
    """
    GUILD_TYPES = (
        ("interest", "Interest Guild"),
        ("project", "Project Guild"),
        ("learning", "Learning Guild"),
        ("support", "Support Guild"),
        ("creative", "Creative Guild"),
        ("service", "Service Guild"),
        ("exploration", "Exploration Guild"),
        ("tradition", "Tradition Guild"),
    )

    GUILD_STATUS = (
        ("forming", "Forming"),
        ("active", "Active"),
        ("growing", "Growing"),
        ("established", "Established"),
        ("legendary", "Legendary"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200, unique=True)
    slug = models.SlugField(max_length=200, unique=True)
    guild_type = models.CharField(max_length=50, choices=GUILD_TYPES)
    status = models.CharField(max_length=50, choices=GUILD_STATUS, default="forming")
    
    # Guild details
    description = models.TextField()
    purpose = models.TextField()  # Why this guild exists
    values = models.JSONField(default=list, blank=True)  # Core values
    
    # Leadership
    founder = models.ForeignKey(User, on_delete=models.CASCADE, related_name="founded_guilds")
    leaders = models.ManyToManyField(User, related_name="guild_leader", blank=True)
    
    # Members
    members = models.ManyToManyField(User, related_name="guilds", blank=True)
    member_count = models.IntegerField(default=1)
    max_members = models.IntegerField(default=50)
    
    # Guild progress
    level = models.IntegerField(default=1)
    experience_points = models.IntegerField(default=0)
    guild_quests_completed = models.IntegerField(default=0)
    guild_projects = models.IntegerField(default=0)
    
    # Guild achievements
    achievements = models.JSONField(default=list, blank=True)
    milestones = models.JSONField(default=list, blank=True)
    
    # Guild space
    guild_crests = models.JSONField(default=list, blank=True)  # Visual identity
    meeting_place = models.CharField(max_length=200, null=True, blank=True)
    
    # Activity
    last_active = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-member_count", "-guild_quests_completed"]

    def __str__(self):
        return f"{self.name} ({self.get_guild_type_display()})"


class GuildMembership(models.Model):
    """
    Tracks a user's membership in a guild.
    """
    MEMBER_ROLES = (
        ("member", "Member"),
        ("veteran", "Veteran"),
        ("elder", "Elder"),
        ("leader", "Leader"),
        ("founder", "Founder"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="guild_memberships")
    guild = models.ForeignKey(Guild, on_delete=models.CASCADE, related_name="memberships")
    role = models.CharField(max_length=50, choices=MEMBER_ROLES, default="member")
    
    # Membership details
    joined_at = models.DateTimeField(auto_now_add=True)
    contributions = models.IntegerField(default=0)
    quests_completed = models.IntegerField(default=0)
    
    # Status
    is_active = models.BooleanField(default=True)
    left_at = models.DateTimeField(null=True, blank=True)
    
    # Experience
    guild_xp_earned = models.IntegerField(default=0)
    personal_achievements = models.JSONField(default=list, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-contributions"]
        unique_together = ["user", "guild"]

    def __str__(self):
        return f"{self.user.username} in {self.guild.name}"


class HiddenDiscovery(models.Model):
    """
    Hidden discoveries throughout the kingdom.
    Members find these through exploration and curiosity.
    """
    DISCOVERY_TYPES = (
        ("location", "Hidden Location"),
        ("story", "Hidden Story"),
        ("creature", "Mysterious Creature"),
        ("artifact", "Ancient Artifact"),
        ("knowledge", "Forgotten Knowledge"),
        ("path", "Secret Path"),
        ("tradition", "Lost Tradition"),
        ("wisdom", "Ancient Wisdom"),
    )

    RARITY_LEVELS = (
        ("common", "Common"),
        ("uncommon", "Uncommon"),
        ("rare", "Rare"),
        ("epic", "Epic"),
        ("legendary", "Legendary"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200, unique=True)
    discovery_type = models.CharField(max_length=50, choices=DISCOVERY_TYPES)
    rarity = models.CharField(max_length=50, choices=RARITY_LEVELS, default="common")
    
    # Discovery details
    description = models.TextField()
    lore = models.TextField()  # The story behind it
    location = models.CharField(max_length=200, null=True, blank=True)
    
    # Requirements
    required_level = models.IntegerField(default=1)
    required_path = models.CharField(max_length=50, null=True, blank=True)  # Specific path needed
    required_strengths = models.JSONField(default=list, blank=True)  # Strengths needed
    
    # Rewards
    xp_reward = models.IntegerField(default=50)
    special_rewards = models.JSONField(default=list, blank=True)
    unlocks = models.JSONField(default=list, blank=True)  # What this discovery unlocks
    
    # Discovery tracking
    times_discovered = models.IntegerField(default=0)
    discovered_by = models.ManyToManyField(User, related_name="discoveries", blank=True)
    
    # Kingdom impact
    kingdom_impact = models.JSONField(default=dict, blank=True)  # How it affects the world
    
    is_hidden = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-rarity", "-times_discovered"]

    def __str__(self):
        return f"{self.name} ({self.get_rarity_display()})"


class UserDiscovery(models.Model):
    """
    Tracks when a user discovers something in the kingdom.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="user_discoveries")
    discovery = models.ForeignKey(HiddenDiscovery, on_delete=models.CASCADE, related_name="user_discoveries")
    
    # Discovery moment
    discovered_at = models.DateTimeField(auto_now_add=True)
    context = models.JSONField(default=dict, blank=True)  # How they found it
    
    # Impact
    was_first = models.BooleanField(default=False)  # First person to discover?
    xp_earned = models.IntegerField(default=0)
    
    # Memory
    created_memory = models.BooleanField(default=False)
    memory_created = models.ForeignKey(
        'LivingMemory',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="discovery_memory"
    )

    class Meta:
        ordering = ["-discovered_at"]
        unique_together = ["user", "discovery"]

    def __str__(self):
        return f"{self.user.username} discovered {self.discovery.name}"


class KingdomAchievement(models.Model):
    """
    Kingdom-wide achievements that require community effort.
    """
    ACHIEVEMENT_TYPES = (
        ("community", "Community Achievement"),
        ("guild", "Guild Achievement"),
        ("world", "World Achievement"),
        ("cooperative", "Cooperative Quest"),
        ("legacy", "Legacy Achievement"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    kingdom = models.ForeignKey(Kingdom, on_delete=models.CASCADE, related_name="achievements")
    achievement_type = models.CharField(max_length=50, choices=ACHIEVEMENT_TYPES)
    
    # Achievement details
    title = models.CharField(max_length=200)
    description = models.TextField()
    requirements = models.JSONField(default=list, blank=True)  # What needs to be done
    
    # Progress
    target_value = models.IntegerField()  # Target to achieve
    current_progress = models.IntegerField(default=0)
    participants = models.ManyToManyField(User, related_name="kingdom_achievements", blank=True)
    
    # Rewards
    xp_reward = models.IntegerField(default=100)
    special_rewards = models.JSONField(default=list, blank=True)
    kingdom_rewards = models.JSONField(default=list, blank=True)  # Rewards for the whole kingdom
    
    # Status
    is_completed = models.BooleanField(default=False)
    completed_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} ({self.get_achievement_type_display()})"


class WorldState(models.Model):
    """
    Tracks the evolving state of the kingdom world.
    Records how member actions change the world.
    """
    STATE_TYPES = (
        ("location", "Location Change"),
        ("npc", "NPC Update"),
        ("quest", "Quest Availability"),
        ("discovery", "Discovery Revealed"),
        ("weather", "Weather/Atmosphere"),
        ("celebration", "Celebration"),
        ("challenge", "World Challenge"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    kingdom = models.ForeignKey(Kingdom, on_delete=models.CASCADE, related_name="world_states")
    state_type = models.CharField(max_length=50, choices=STATE_TYPES)
    
    # State details
    title = models.CharField(max_length=200)
    description = models.TextField()
    location = models.CharField(max_length=200, null=True, blank=True)
    
    # State data
    state_data = models.JSONField(default=dict, blank=True)
    affected_members = models.ManyToManyField(User, related_name="affected_by_world_states", blank=True)
    
    # Timing
    started_at = models.DateTimeField()
    ended_at = models.DateTimeField(null=True, blank=True)
    is_permanent = models.BooleanField(default=False)
    
    # Impact
    triggered_by = models.JSONField(default=list, blank=True)  # What caused this state
    impact_score = models.IntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-started_at"]

    def __str__(self):
        return f"{self.title} ({self.get_state_type_display()})"


# ─── Emotional Safety & Happiness Engine ──────────────────────────────────────

class MoodCheck(models.Model):
    """
    Tracks member mood check-ins to monitor emotional wellbeing.
    Gentle, optional check-ins that help Cassie understand how members are feeling.
    """
    MOOD_LEVELS = (
        ("great", "Great - Feeling wonderful"),
        ("good", "Good - Content and happy"),
        ("okay", "Okay - Neutral, stable"),
        ("low", "Low - Feeling down"),
        ("struggling", "Struggling - Need support"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="mood_checks")
    
    # Mood data
    mood_level = models.CharField(max_length=50, choices=MOOD_LEVELS)
    mood_score = models.IntegerField()  # 1-5 scale
    energy_level = models.IntegerField(null=True, blank=True)  # 1-10 scale
    stress_level = models.IntegerField(null=True, blank=True)  # 1-10 scale
    
    # Context
    context = models.JSONField(default=dict, blank=True)  # What was happening
    triggers = models.JSONField(default=list, blank=True)  # What affected mood
    needs = models.JSONField(default=list, blank=True)  # What member needs
    
    # Support provided
    cassie_response = models.TextField(null=True, blank=True)
    support_offered = models.JSONField(default=list, blank=True)
    resources_shared = models.JSONField(default=list, blank=True)
    
    # Follow-up
    follow_up_needed = models.BooleanField(default=False)
    follow_up_completed = models.BooleanField(default=False)
    
    checked_at = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-checked_at"]
        indexes = [
            models.Index(fields=["user", "-checked_at"]),
        ]

    def __str__(self):
        return f"{self.user.username}'s mood: {self.get_mood_level_display()}"


class BurnoutIndicator(models.Model):
    """
    Detects signs of burnout and unhealthy usage patterns.
    Monitors for over-engagement, not to encourage more, but to encourage balance.
    """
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

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="burnout_indicators")
    
    # Detection
    sign_type = models.CharField(max_length=50, choices=BURNOUT_SIGNS)
    severity = models.CharField(
        max_length=50,
        choices=(
            ("mild", "Mild - Monitor"),
            ("moderate", "Moderate - Gentle Intervention"),
            ("severe", "Severe - Active Support Needed"),
        ),
        default="mild",
    )
    
    # Evidence
    evidence = models.JSONField(default=list, blank=True)  # What triggered this detection
    patterns = models.JSONField(default=dict, blank=True)  # Usage patterns observed
    
    # Response
    cassie_guidance = models.TextField(null=True, blank=True)
    suggestions = models.JSONField(default=list, blank=True)
    resources_shared = models.JSONField(default=list, blank=True)
    
    # Resolution
    is_resolved = models.BooleanField(default=False)
    resolution_notes = models.TextField(null=True, blank=True)
    
    detected_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-detected_at"]
        indexes = [
            models.Index(fields=["user", "is_resolved", "-detected_at"]),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.get_sign_type_display()} ({self.severity})"


class LonelinessSignal(models.Model):
    """
    Detects signs of loneliness and social disconnection.
    Helps identify members who might benefit from community connection.
    """
    LONELINESS_INDICATORS = (
        ("isolation", "Social Isolation"),
        ("no_close_connections", "No Close Connections"),
        ("infrequent_interaction", "Infrequent Interaction"),
        ("passive_consumption", "Passive Consumption Only"),
        ("lack_of_belonging", "Lack of Belonging"),
        ("withdrawal", "Withdrawal"),
        ("seeking_but_not_finding", "Seeking but Not Finding Connection"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="loneliness_signals")
    
    # Detection
    indicator_type = models.CharField(max_length=50, choices=LONELINESS_INDICATORS)
    confidence = models.IntegerField(default=0)  # 0-100 how confident we are
    
    # Evidence
    evidence = models.JSONField(default=list, blank=True)
    social_metrics = models.JSONField(default=dict, blank=True)  # Friends, interactions, etc.
    
    # Support
    cassie_response = models.TextField(null=True, blank=True)
    connection_suggestions = models.JSONField(default=list, blank=True)
    community_suggestions = models.JSONField(default=list, blank=True)
    
    # Outcome
    support_accepted = models.BooleanField(null=True, blank=True)
    connections_made = models.JSONField(default=list, blank=True)
    
    is_resolved = models.BooleanField(default=False)
    detected_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-detected_at"]
        indexes = [
            models.Index(fields=["user", "is_resolved", "-detected_at"]),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.get_indicator_type_display()}"


class SupportInteraction(models.Model):
    """
    Tracks Cassie's support interactions with members.
    Ensures support is gentle, helpful, and never pressuring.
    """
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

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="support_interactions")
    support_type = models.CharField(max_length=50, choices=SUPPORT_TYPES)
    
    # Interaction details
    message = models.TextField()  # What Cassie said
    tone = models.CharField(
        max_length=50,
        choices=(
            ("gentle", "Gentle"),
            ("encouraging", "Encouraging"),
            ("supportive", "Supportive"),
            ("celebratory", "Celebratory"),
            ("calming", "Calming"),
        ),
        default="gentle",
    )
    
    # Context
    triggered_by = models.CharField(max_length=100)  # What triggered this interaction
    context_data = models.JSONField(default=dict, blank=True)
    
    # Member response
    member_response = models.TextField(null=True, blank=True)
    member_reaction = models.CharField(
        max_length=50,
        choices=(
            ("positive", "Positive"),
            ("neutral", "Neutral"),
            ("negative", "Negative"),
        ),
        null=True,
        blank=True,
    )
    interaction_quality = models.CharField(
        max_length=50,
        choices=INTERACTION_QUALITY,
        null=True,
        blank=True,
    )
    
    # Follow-up
    follow_up_scheduled = models.BooleanField(default=False)
    follow_up_completed = models.BooleanField(default=False)
    
    # Pressure check - NEVER pressuring
    was_pressuring = models.BooleanField(default=False)  # Did this feel pressuring?
    member_felt_pressure = models.BooleanField(null=True, blank=True)
    
    interacted_at = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-interacted_at"]
        indexes = [
            models.Index(fields=["user", "support_type", "-interacted_at"]),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.get_support_type_display()}"


class HappinessMetric(models.Model):
    """
    Tracks overall happiness and wellbeing metrics for members.
    Measures success through belonging, creativity, kindness, growth, collaboration.
    """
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

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="happiness_metrics")
    
    # Metric data
    indicator = models.CharField(max_length=50, choices=HAPPINESS_INDICATORS)
    score = models.IntegerField()  # 1-10 scale
    notes = models.TextField(null=True, blank=True)
    
    # Context
    measured_via = models.CharField(
        max_length=50,
        choices=(
            ("self_report", "Self-Report"),
            ("observation", "Observation"),
            ("interaction", "Interaction Analysis"),
            ("survey", "Survey"),
        ),
    )
    context_data = models.JSONField(default=dict, blank=True)
    
    # Trends
    previous_score = models.IntegerField(null=True, blank=True)
    trend = models.CharField(
        max_length=20,
        choices=(
            ("improving", "Improving"),
            ("stable", "Stable"),
            ("declining", "Declining"),
        ),
        null=True,
        blank=True,
    )
    
    measured_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-measured_at"]
        indexes = [
            models.Index(fields=["user", "indicator", "-measured_at"]),
        ]

    def __str__(self):
        return f"{self.user.username} - {self.get_indicator_display()}: {self.score}/10"


class WellbeingCheck(models.Model):
    """
    Periodic wellbeing check-ins to ensure members are thriving.
    Not intrusive, but supportive and caring.
    """
    CHECK_TYPES = (
        ("weekly", "Weekly Check-in"),
        ("monthly", "Monthly Review"),
        ("quarterly", "Quarterly Deep Dive"),
        ("milestone", "Milestone Check"),
        ("triggered", "Triggered Check"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="wellbeing_checks")
    check_type = models.CharField(max_length=50, choices=CHECK_TYPES)
    
    # Check data
    overall_wellbeing = models.IntegerField()  # 1-10 scale
    belonging_score = models.IntegerField()  # 1-10
    happiness_score = models.IntegerField()  # 1-10
    stress_score = models.IntegerField()  # 1-10 (lower is better)
    
    # Detailed feedback
    what_going_well = models.TextField(null=True, blank=True)
    what_could_improve = models.TextField(null=True, blank=True)
    support_needed = models.TextField(null=True, blank=True)
    gratitude = models.TextField(null=True, blank=True)
    
    # Analysis
    cassie_insights = models.TextField(null=True, blank=True)
    action_items = models.JSONField(default=list, blank=True)
    resources_suggested = models.JSONField(default=list, blank=True)
    
    # Follow-up
    follow_up_date = models.DateTimeField(null=True, blank=True)
    follow_up_completed = models.BooleanField(default=False)
    
    checked_at = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-checked_at"]
        indexes = [
            models.Index(fields=["user", "check_type", "-checked_at"]),
        ]

    def __str__(self):
        return f"{self.user.username}'s {self.get_check_type_display()}"


class OverwhelmSignal(models.Model):
    """
    Detects when members are feeling overwhelmed.
    Provides gentle support and reduces pressure.
    """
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

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="overwhelm_signals")
    
    # Detection
    trigger_type = models.CharField(max_length=50, choices=OVERWHELM_TRIGGERS)
    severity = models.CharField(
        max_length=50,
        choices=(
            ("mild", "Mild - Simplify"),
            ("moderate", "Moderate - Reduce Load"),
            ("severe", "Severe - Pause & Support"),
        ),
        default="mild",
    )
    
    # Evidence
    evidence = models.JSONField(default=list, blank=True)
    current_load = models.JSONField(default=dict, blank=True)  # Active quests, obligations, etc.
    
    # Support provided
    cassie_guidance = models.TextField(null=True, blank=True)
    simplifications = models.JSONField(default=list, blank=True)  # What was simplified
    load_reduced = models.JSONField(default=list, blank=True)  # What was reduced
    
    # Outcome
    member_felt_supported = models.BooleanField(null=True, blank=True)
    load_adjusted = models.BooleanField(default=False)
    
    is_resolved = models.BooleanField(default=False)
    detected_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-detected_at"]
        indexes = [
            models.Index(fields=["user", "is_resolved", "-detected_at"]),
        ]

    def __str__(self):
        return f"{self.user.username} - Overwhelm: {self.get_trigger_type_display()}"


class SupportResource(models.Model):
    """
    Resources Cassie can share to support members.
    Never pushy, always available when needed.
    """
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

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    description = models.TextField()
    resource_type = models.CharField(max_length=50, choices=RESOURCE_TYPES)
    
    # Content
    content = models.TextField()
    steps = models.JSONField(default=list, blank=True)  # If it's an exercise
    estimated_time = models.IntegerField(null=True, blank=True)  # Minutes
    
    # Targeting
    for_mood = models.JSONField(default=list, blank=True)  # Which moods this helps
    for_situations = models.JSONField(default=list, blank=True)  # Which situations
    for_needs = models.JSONField(default=list, blank=True)  # Which needs
    
    # Effectiveness
    times_used = models.IntegerField(default=0)
    helpful_ratings = models.IntegerField(default=0)
    not_helpful_ratings = models.IntegerField(default=0)
    
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-times_used"]
        verbose_name_plural = "Support Resources"

    def __str__(self):
        return f"{self.title} ({self.get_resource_type_display()})"


class HappinessJourney(models.Model):
    """
    Tracks a member's overall happiness journey over time.
    Measures success through wellbeing, not engagement.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="happiness_journey")
    
    # Overall metrics
    current_happiness_score = models.IntegerField(default=5)  # 1-10
    current_belonging_score = models.IntegerField(default=5)  # 1-10
    current_wellbeing_score = models.IntegerField(default=5)  # 1-10
    
    # Trends
    happiness_trend = models.CharField(
        max_length=20,
        choices=(
            ("improving", "Improving"),
            ("stable", "Stable"),
            ("declining", "Declining"),
        ),
        default="stable",
    )
    
    # Success metrics (NOT screen time or engagement)
    friendships_formed = models.IntegerField(default=0)
    meaningful_interactions = models.IntegerField(default=0)
    creations_shared = models.IntegerField(default=0)
    kindness_given = models.IntegerField(default=0)
    kindness_received = models.IntegerField(default=0)
    growth_moments = models.IntegerField(default=0)
    collaborations = models.IntegerField(default=0)
    
    # Support history
    support_sessions = models.IntegerField(default=0)
    burnout_episodes = models.IntegerField(default=0)
    loneliness_episodes = models.IntegerField(default=0)
    overwhelm_episodes = models.IntegerField(default=0)
    
    # Journey
    joined_at = models.DateTimeField(auto_now_add=True)
    last_check_in = models.DateTimeField(null=True, blank=True)
    total_days_active = models.IntegerField(default=0)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-current_happiness_score"]

    def __str__(self):
        return f"{self.user.username}'s Happiness Journey: {self.current_happiness_score}/10"


# ─── Legacy & Community Ritual System ─────────────────────────────────────────

class LegacyProject(models.Model):
    """
    Tracks lasting contributions members leave behind.
    These are the creations, teachings, and impacts that outlast their creators.
    """
    PROJECT_TYPES = (
        ("creation", "Creation - Art, Code, Writing"),
        ("teaching", "Teaching - Course, Guide, Tutorial"),
        ("community", "Community - Guild, Initiative, Movement"),
        ("wisdom", "Wisdom - Philosophy, Method, Framework"),
        ("service", "Service - Tool, Resource, Platform"),
        ("tradition", "Tradition - Ritual, Ceremony, Practice"),
    )

    LEGACY_STATUS = (
        ("growing", "Growing"),
        ("established", "Established"),
        ("enduring", "Enduring"),
        ("legendary", "Legendary"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    creator = models.ForeignKey(User, on_delete=models.CASCADE, related_name="legacy_projects")
    
    # Project details
    title = models.CharField(max_length=200)
    description = models.TextField()
    project_type = models.CharField(max_length=50, choices=PROJECT_TYPES)
    status = models.CharField(max_length=50, choices=LEGACY_STATUS, default="growing")
    
    # Content
    content = models.JSONField(default=dict, blank=True)  # The actual creation
    artifacts = models.JSONField(default=list, blank=True)  # Files, links, media
    documentation = models.TextField(null=True, blank=True)
    
    # Impact
    beneficiaries = models.JSONField(default=list, blank=True)  # Who has benefited
    lives_touched = models.IntegerField(default=0)
    contributions_inspired = models.IntegerField(default=0)
    total_impact_score = models.IntegerField(default=0)
    
    # Legacy metrics
    times_used = models.IntegerField(default=0)
    times_accessed = models.IntegerField(default=0)
    ratings = models.JSONField(default=list, blank=True)
    testimonials = models.JSONField(default=list, blank=True)
    
    # Stewardship
    stewards = models.ManyToManyField(User, related_name="stewarded_legacies", blank=True)  # People maintaining it
    successor = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name="inherited_legacies")
    
    # Timeline
    started_at = models.DateTimeField(auto_now_add=True)
    established_at = models.DateTimeField(null=True, blank=True)
    last_updated = models.DateTimeField(auto_now=True)
    
    # Legacy
    is_active = models.BooleanField(default=True)
    is_public = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-total_impact_score", "-created_at"]

    def __str__(self):
        return f"{self.creator.username}'s Legacy: {self.title}"


class WisdomTeaching(models.Model):
    """
    Captures wisdom, insights, and teachings shared by members.
    Builds a collective wisdom library for the kingdom.
    """
    TEACHING_TYPES = (
        ("philosophy", "Philosophy"),
        ("method", "Method or Process"),
        ("framework", "Framework or System"),
        ("lesson", "Life Lesson"),
        ("skill", "Skill or Technique"),
        ("story", "Story or Parable"),
        ("principle", "Principle or Value"),
        ("insight", "Insight or Observation"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    teacher = models.ForeignKey(User, on_delete=models.CASCADE, related_name="wisdom_teachings")
    
    # Teaching details
    title = models.CharField(max_length=200)
    description = models.TextField()
    teaching_type = models.CharField(max_length=50, choices=TEACHING_TYPES)
    
    # Content
    content = models.TextField()
    examples = models.JSONField(default=list, blank=True)
    applications = models.JSONField(default=list, blank=True)
    related_teachings = models.ManyToManyField("self", symmetrical=True, blank=True)
    
    # Context
    context = models.JSONField(default=dict, blank=True)  # When/why this was shared
    source_experience = models.TextField(null=True, blank=True)  # What experience led to this
    
    # Impact
    students = models.JSONField(default=list, blank=True)  # Who learned from this
    times_accessed = models.IntegerField(default=0)
    transformations = models.JSONField(default=list, blank=True)  # How it changed people
    
    # Legacy
    is_featured = models.BooleanField(default=False)
    is_timeless = models.BooleanField(default=False)  # Universal wisdom
    
    taught_at = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_featured", "-times_accessed", "-taught_at"]

    def __str__(self):
        return f"{self.teacher.username}'s Wisdom: {self.title}"


class CommunityRitual(models.Model):
    """
    Defines traditions, ceremonies, and rituals that define House of Ravana's culture.
    These create belonging through shared experiences.
    """
    RITUAL_TYPES = (
        ("welcoming", "Welcoming Ceremony"),
        ("seasonal", "Seasonal Festival"),
        ("graduation", "Graduation or Milestone"),
        ("remembrance", "Remembrance or Memorial"),
        ("celebration", "Kingdom Celebration"),
        ("mission", "Collaborative Mission"),
        ("tradition", "Cultural Tradition"),
        ("initiation", "Initiation or Induction"),
        ("farewell", "Farewell or Transition"),
        ("spontaneous", "Spontaneous Community Moment"),
    )

    RITUAL_FREQUENCY = (
        ("once", "One-Time Event"),
        ("annual", "Annual"),
        ("seasonal", "Seasonal"),
        ("monthly", "Monthly"),
        ("weekly", "Weekly"),
        ("ongoing", "Ongoing"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    description = models.TextField()
    ritual_type = models.CharField(max_length=50, choices=RITUAL_TYPES)
    frequency = models.CharField(max_length=50, choices=RITUAL_FREQUENCY, default="once")
    
    # Ritual details
    purpose = models.TextField()  # Why this ritual exists
    meaning = models.TextField()  # What it means to the community
    symbolism = models.JSONField(default=list, blank=True)  # Symbols and their meanings
    
    # Structure
    activities = models.JSONField(default=list)  # What happens during the ritual
    participants_roles = models.JSONField(default=dict, blank=True)  # Roles people can play
    requirements = models.JSONField(default=list, blank=True)  # What's needed
    duration_minutes = models.IntegerField(null=True, blank=True)
    
    # Organization
    organizer = models.ForeignKey(User, on_delete=models.CASCADE, related_name="organized_rituals")
    co_organizers = models.ManyToManyField(User, related_name="co_organized_rituals", blank=True)
    participants = models.ManyToManyField(User, related_name="ritual_participations", blank=True)
    
    # Timing
    scheduled_at = models.DateTimeField(null=True, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    
    # Impact
    attendance_count = models.IntegerField(default=0)
    memories_created = models.IntegerField(default=0)
    community_bond_score = models.IntegerField(default=0)  # How much it strengthened community
    
    # Legacy
    is_tradition = models.BooleanField(default=False)  # Will it repeat?
    times_held = models.IntegerField(default=1)
    legacy_impact = models.JSONField(default=dict, blank=True)  # Long-term effects
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-scheduled_at", "-created_at"]

    def __str__(self):
        return f"{self.title} ({self.get_ritual_type_display()})"


class RitualParticipation(models.Model):
    """
    Tracks member participation in rituals.
    """
    PARTICIPATION_ROLES = (
        ("organizer", "Organizer"),
        ("participant", "Participant"),
        ("volunteer", "Volunteer"),
        ("witness", "Witness"),
        ("honoree", "Honoree"),
        ("facilitator", "Facilitator"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ritual = models.ForeignKey(CommunityRitual, on_delete=models.CASCADE, related_name="participations")
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="ritual_participations_detail")
    role = models.CharField(max_length=50, choices=PARTICIPATION_ROLES, default="participant")
    
    # Participation details
    attended = models.BooleanField(default=False)
    contribution = models.TextField(null=True, blank=True)  # What they contributed
    reflection = models.TextField(null=True, blank=True)  # Their reflection on the ritual
    
    # Impact
    personal_meaning_score = models.IntegerField(null=True, blank=True)  # 1-10
    connection_feeling = models.IntegerField(null=True, blank=True)  # 1-10
    memory_created = models.BooleanField(default=False)
    
    # Legacy
    would_recommend = models.BooleanField(null=True, blank=True)
    feedback = models.TextField(null=True, blank=True)
    
    participated_at = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-participated_at"]
        unique_together = ["ritual", "user"]

    def __str__(self):
        return f"{self.user.username} in {self.ritual.title}"


class KingdomTradition(models.Model):
    """
    Establishes traditions that define House of Ravana's unique culture.
    These are the customs and practices that make the kingdom feel like home.
    """
    TRADITION_TYPES = (
        ("greeting", "Greeting Custom"),
        ("farewell", "Farewell Custom"),
        ("celebration", "Celebration Custom"),
        ("respect", "Respect Custom"),
        ("storytelling", "Storytelling Tradition"),
        ("gift", "Giving Tradition"),
        ("gathering", "Gathering Tradition"),
        ("honor", "Honoring Tradition"),
        ("remembrance", "Remembrance Tradition"),
        ("daily", "Daily Practice"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200, unique=True)
    description = models.TextField()
    tradition_type = models.CharField(max_length=50, choices=TRADITION_TYPES)
    
    # Tradition details
    origin_story = models.TextField(null=True, blank=True)  # How this tradition began
    meaning = models.TextField()  # What it means
    significance = models.TextField()  # Why it matters
    
    # Practice
    how_to_practice = models.TextField()  # Instructions
    when_to_practice = models.CharField(max_length=200)  # When it's done
    where_to_practice = models.CharField(max_length=200, null=True, blank=True)  # Where
    
    # Participation
    participants_count = models.IntegerField(default=0)
    practitioners = models.ManyToManyField(User, related_name="practiced_traditions", blank=True)
    
    # Legacy
    is_active = models.BooleanField(default=True)
    is_core = models.BooleanField(default=False)  # Essential to kingdom identity
    generations_practiced = models.IntegerField(default=1)  # How long it's been around
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-is_core", "-participants_count"]

    def __str__(self):
        return f"{self.name} ({self.get_tradition_type_display()})"


class MentorshipGraduation(models.Model):
    """
    Celebrates when a mentee graduates from mentorship.
    Marks the transition from learner to teacher.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    mentor = models.ForeignKey(User, on_delete=models.CASCADE, related_name="graduations_mentored")
    mentee = models.ForeignKey(User, on_delete=models.CASCADE, related_name="graduations_completed")
    
    # Mentorship details
    mentorship_relationship = models.ForeignKey(
        'MentorshipRelationship',
        on_delete=models.CASCADE,
        related_name="graduations"
    )
    duration_days = models.IntegerField()  # How long the mentorship lasted
    
    # Growth achieved
    skills_learned = models.JSONField(default=list, blank=True)
    goals_achieved = models.JSONField(default=list, blank=True)
    transformations = models.JSONField(default=list, blank=True)  # How they changed
    
    # Celebration
    ceremony_held = models.BooleanField(default=False)
    ceremony_details = models.JSONField(default=dict, blank=True)
    witnesses = models.ManyToManyField(User, related_name="witnessed_graduations", blank=True)
    
    # Legacy
    mentee_became_mentor = models.BooleanField(default=False)  # Paying it forward
    legacy_impact = models.TextField(null=True, blank=True)
    
    graduated_at = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-graduated_at"]

    def __str__(self):
        return f"{self.mentee.username} graduated from {self.mentor.username}'s mentorship"


class WelcomeCeremony(models.Model):
    """
    Welcomes new members to the kingdom with a special ceremony.
    Creates immediate belonging and connection.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    new_member = models.ForeignKey(User, on_delete=models.CASCADE, related_name="welcome_ceremonies")
    
    # Ceremony details
    ceremony_name = models.CharField(max_length=200)
    description = models.TextField()
    activities = models.JSONField(default=list)  # What happens during ceremony
    
    # Participants
    hosts = models.ManyToManyField(User, related_name="hosted_welcomes")
    witnesses = models.ManyToManyField(User, related_name="witnessed_welcomes", blank=True)
    companions_matched = models.ManyToManyField(User, related_name="companioned_welcomes", blank=True)
    
    # Gifts and blessings
    gifts_given = models.JSONField(default=list, blank=True)  # Virtual gifts
    blessings = models.JSONField(default=list, blank=True)  # Community blessings
    wisdom_shared = models.ManyToManyField(WisdomTeaching, related_name="shared_in_welcomes", blank=True)
    
    # Outcomes
    belonging_score = models.IntegerField(null=True, blank=True)  # 1-10
    connections_made = models.IntegerField(default=0)
    first_friend = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name="was_first_friend")
    
    # Legacy
    memory_created = models.BooleanField(default=False)
    kingdom_welcomes = models.IntegerField(default=0)  # Total welcomes this member witnessed
    
    celebrated_at = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-celebrated_at"]

    def __str__(self):
        return f"Welcome Ceremony for {self.new_member.username}"


class SeasonalFestival(models.Model):
    """
    Seasonal festivals that celebrate the kingdom's journey through the year.
    Each season has its own unique festival.
    """
    FESTIVAL_TYPES = (
        ("spring_festival", "Spring Awakening Festival"),
        ("summer_solstice", "Summer Solstice Celebration"),
        ("autumn_harvest", "Autumn Harvest Festival"),
        ("winter_solstice", "Winter Solstice Reflection"),
        ("equinox", "Equinox Balance"),
        ("new_year", "Kingdom New Year"),
        ("midyear", "Midyear Festival"),
        ("special", "Special Festival"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    festival_type = models.CharField(max_length=50, choices=FESTIVAL_TYPES)
    
    # Festival details
    description = models.TextField()
    theme = models.CharField(max_length=200)
    lore = models.TextField(null=True, blank=True)  # Story behind the festival
    
    # Activities
    activities = models.JSONField(default=list)  # Festival activities
    quests = models.JSONField(default=list, blank=True)  # Special festival quests
    rewards = models.JSONField(default=list, blank=True)  # Festival rewards
    
    # Organization
    organizers = models.ManyToManyField(User, related_name="organized_festivals")
    participants = models.ManyToManyField(User, related_name="festival_participations", blank=True)
    
    # Timing
    season = models.CharField(max_length=50)  # spring, summer, autumn, winter
    year = models.IntegerField()
    started_at = models.DateTimeField()
    ended_at = models.DateTimeField(null=True, blank=True)
    
    # Impact
    attendance_count = models.IntegerField(default=0)
    community_bond_score = models.IntegerField(default=0)
    memories_created = models.IntegerField(default=0)
    traditions_established = models.IntegerField(default=0)
    
    # Legacy
    is_annual = models.BooleanField(default=True)
    times_celebrated = models.IntegerField(default=1)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-year", "-started_at"]
        unique_together = ["festival_type", "year"]

    def __str__(self):
        return f"{self.title} - Year {self.year}"


class RemembranceEvent(models.Model):
    """
    Events to remember and honor important moments, people, and contributions.
    """
    REMEMBRANCE_TYPES = (
        ("member_milestone", "Member Milestone"),
        ("anniversary", "Anniversary"),
        ("memorial", "Memorial"),
        ("tribute", "Tribute"),
        ("legacy_honor", "Legacy Honor"),
        ("community_loss", "Community Loss"),
        ("historical", "Historical Event"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    remembrance_type = models.CharField(max_length=50, choices=REMEMBRANCE_TYPES)
    
    # Event details
    description = models.TextField()
    honoree = models.ForeignKey(User, on_delete=models.CASCADE, related_name="remembrance_events", null=True, blank=True)
    significance = models.TextField()  # Why we remember this
    
    # Activities
    activities = models.JSONField(default=list)
    stories_shared = models.JSONField(default=list, blank=True)
    memories_shared = models.JSONField(default=list, blank=True)
    
    # Participation
    organizer = models.ForeignKey(User, on_delete=models.CASCADE, related_name="organized_remembrances")
    participants = models.ManyToManyField(User, related_name="remembrance_participations", blank=True)
    
    # Timing
    occurred_at = models.DateTimeField()  # When the original event happened
    remembered_at = models.DateTimeField(auto_now_add=True)  # When we remembered it
    
    # Impact
    participants_count = models.IntegerField(default=0)
    emotional_impact = models.IntegerField(null=True, blank=True)  # 1-10
    
    # Legacy
    is_annual = models.BooleanField(default=False)
    times_remembered = models.IntegerField(default=1)
    
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-occurred_at"]

    def __str__(self):
        return f"Remembrance: {self.title}"


class CollaborativeMission(models.Model):
    """
    Kingdom-wide missions that require community collaboration.
    These create shared purpose and collective achievement.
    """
    MISSION_TYPES = (
        ("building", "Building Project"),
        ("exploration", "Exploration Mission"),
        ("service", "Community Service"),
        ("celebration", "Celebration Preparation"),
        ("support", "Support Initiative"),
        ("creation", "Collaborative Creation"),
        ("transformation", "Kingdom Transformation"),
        ("discovery", "Discovery Expedition"),
    )

    MISSION_STATUS = (
        ("planning", "Planning"),
        ("active", "Active"),
        ("in_progress", "In Progress"),
        ("completed", "Completed"),
        ("legendary", "Legendary - Completed"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    title = models.CharField(max_length=200)
    description = models.TextField()
    mission_type = models.CharField(max_length=50, choices=MISSION_TYPES)
    status = models.CharField(max_length=50, choices=MISSION_STATUS, default="planning")
    
    # Mission details
    objectives = models.JSONField(default=list)  # What needs to be accomplished
    requirements = models.JSONField(default=list, blank=True)  # Skills, resources needed
    rewards = models.JSONField(default=list, blank=True)  # What participants earn
    
    # Organization
    mission_leader = models.ForeignKey(User, on_delete=models.CASCADE, related_name="led_missions")
    participants = models.ManyToManyField(User, related_name="mission_participations", blank=True)
    teams = models.JSONField(default=dict, blank=True)  # Organized teams
    
    # Progress
    progress_percentage = models.IntegerField(default=0)
    milestones_completed = models.JSONField(default=list, blank=True)
    contributions = models.JSONField(default=list, blank=True)  # Track individual contributions
    
    # Impact
    participants_count = models.IntegerField(default=0)
    total_contributions = models.IntegerField(default=0)
    community_impact_score = models.IntegerField(default=0)
    
    # Timing
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    deadline = models.DateTimeField(null=True, blank=True)
    
    # Legacy
    is_legendary = models.BooleanField(default=False)
    legacy_impact = models.JSONField(default=dict, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Mission: {self.title} ({self.get_status_display()})"


class KingdomCulture(models.Model):
    """
    Defines and tracks the evolving culture of House of Ravana.
    The shared values, customs, and identity of the community.
    """
    CULTURE_ASPECTS = (
        ("value", "Core Value"),
        ("custom", "Custom or Practice"),
        ("tradition", "Tradition"),
        ("belief", "Shared Belief"),
        ("norm", "Social Norm"),
        ("symbol", "Symbol or Icon"),
        ("language", "Language or Phrase"),
        ("story", "Origin Story"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=200, unique=True)
    aspect_type = models.CharField(max_length=50, choices=CULTURE_ASPECTS)
    
    # Culture details
    description = models.TextField()
    meaning = models.TextField()  # What it means to the community
    origin = models.TextField(null=True, blank=True)  # How it began
    
    # Practice
    how_to_embrace = models.TextField()  # How members practice this
    examples = models.JSONField(default=list, blank=True)
    
    # Community adoption
    practitioners = models.ManyToManyField(User, related_name="practiced_culture", blank=True)
    adoption_count = models.IntegerField(default=0)
    
    # Evolution
    is_core = models.BooleanField(default=False)  # Essential to identity
    is_evolving = models.BooleanField(default=True)  # Can change over time
    evolution_history = models.JSONField(default=list, blank=True)
    
    # Legacy
    established_at = models.DateTimeField(auto_now_add=True)
    last_evolved = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_core", "-adoption_count"]
        verbose_name_plural = "Kingdom Cultures"

    def __str__(self):
        return f"{self.name} ({self.get_aspect_type_display()})"


class LegacyPassing(models.Model):
    """
    Tracks when members pass their legacy to successors.
    Ensures creations and wisdom continue beyond their creator.
    """
    PASSING_TYPES = (
        ("project", "Project Stewardship"),
        ("teaching", "Teaching Responsibility"),
        ("wisdom", "Wisdom Preservation"),
        ("guild", "Guild Leadership"),
        ("tradition", "Tradition Keeper"),
        ("mentorship", "Mentorship Legacy"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    from_member = models.ForeignKey(User, on_delete=models.CASCADE, related_name="legacies_passed")
    to_member = models.ForeignKey(User, on_delete=models.CASCADE, related_name="legacies_received")
    passing_type = models.CharField(max_length=50, choices=PASSING_TYPES)
    
    # What was passed
    legacy_project = models.ForeignKey(LegacyProject, on_delete=models.SET_NULL, null=True, blank=True, related_name="passings")
    wisdom_teachings = models.ManyToManyField(WisdomTeaching, related_name="passings", blank=True)
    traditions = models.ManyToManyField(KingdomTradition, related_name="passings", blank=True)
    
    # Details
    description = models.TextField()
    responsibilities = models.JSONField(default=list, blank=True)
    guidance = models.TextField(null=True, blank=True)  # Advice from predecessor
    
    # Ceremony
    ceremony_held = models.BooleanField(default=False)
    witnesses = models.ManyToManyField(User, related_name="witnessed_legacy_passings", blank=True)
    
    # Outcomes
    successful_transition = models.BooleanField(null=True, blank=True)
    legacy_continues = models.BooleanField(default=True)
    
    passed_at = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-passed_at"]

    def __str__(self):
        return f"{self.from_member.username} passed legacy to {self.to_member.username}"


class MemberLegacy(models.Model):
    """
    Comprehensive legacy profile for each member.
    Summarizes their lasting impact on the kingdom.
    """
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="member_legacy")
    
    # Legacy contributions
    creations_count = models.IntegerField(default=0)
    teachings_count = models.IntegerField(default=0)
    mentorship_count = models.IntegerField(default=0)
    friendships_formed = models.IntegerField(default=0)
    lives_touched = models.IntegerField(default=0)
    
    # Legacy projects
    active_legacy_projects = models.IntegerField(default=0)
    completed_legacy_projects = models.IntegerField(default=0)
    legacy_projects_inherited = models.IntegerField(default=0)
    
    # Wisdom shared
    wisdom_teachings_count = models.IntegerField(default=0)
    wisdom_impact_score = models.IntegerField(default=0)
    
    # Traditions established
    traditions_established = models.IntegerField(default=0)
    traditions_practiced = models.IntegerField(default=0)
    
    # Community impact
    total_impact_score = models.IntegerField(default=0)
    kingdom_contributions = models.JSONField(default=list, blank=True)
    
    # Legacy level
    legacy_level = models.CharField(
        max_length=50,
        choices=(
            ("newcomer", "Newcomer"),
            ("member", "Member"),
            ("contributor", "Contributor"),
            ("elder", "Elder"),
            ("legend", "Legend"),
            ("immortal", "Immortal - Eternal Legacy"),
        ),
        default="newcomer",
    )
    
    # Legacy story
    legacy_story = models.TextField(null=True, blank=True)  # Their story in the kingdom
    epitaph = models.TextField(null=True, blank=True)  # What they'll be remembered for
    
    # Journey
    joined_at = models.DateTimeField(default=timezone.now)
    legacy_established_at = models.DateTimeField(null=True, blank=True)
    last_legacy_activity = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-total_impact_score", "-legacy_established_at"]

    def __str__(self):
        return f"{self.user.username}'s Legacy: {self.get_legacy_level_display()}"


class UserPrivacyPreference(models.Model):
    """Server-authoritative privacy and AI memory consent preferences."""

    ALLOW_MESSAGES_CHOICES = (
        ("everyone", "Everyone"),
        ("followers", "Followers"),
        ("friends", "Friends"),
        ("none", "Nobody"),
    )

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="privacy_preferences")
    is_private = models.BooleanField(default=False)
    allow_messages_from = models.CharField(
        max_length=20,
        choices=ALLOW_MESSAGES_CHOICES,
        default="everyone",
    )
    cassie_memory_consent = models.BooleanField(default=False)
    cassie_retention_days = models.IntegerField(default=30)
    ai_provider_disclosure_accepted = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "User Privacy Preferences"

    def __str__(self):
        return f"{self.user.username}'s Privacy Preferences"

