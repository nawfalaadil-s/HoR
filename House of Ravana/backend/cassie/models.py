py"""
Memory, Legacy, and Impact models for House of Ravana.
These models track the meaningful moments and impact in a member's journey.
"""

from django.db import models
from django.contrib.auth.models import User
import uuid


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
        ordering = ["-started_at"]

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
    highlight_journey = models.BooleanField=True  # Personal journey progress
    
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
    
    # Shared experiences
    shared_quests = models.JSONField(default=list, blank=True)
    shared_creations = models.JSONField(default=list, blank=True)
    memories = models.JSONField(default=list, blank=True)  # Meaningful moments
    milestones = models.JSONField(default=list, blank=True)
    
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
    relationship = models.ForeignKey(Relationship, on_delete=models.CASCADE, related_name="milestones")
    milestone_type = models.CharField(max_length=50, choices=MILESTONE_TYPES)
    title = models.CharField(max_length=200)
    description = models.TextField()
    
    # Context
    related_quest = models.ForeignKey('UserQuest', on_delete=models.SET_NULL, null=True, blank=True)
    related_creation = models.ForeignKey('Post', on_delete=models.SET_NULL, null=True, blank=True)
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
    relationship = models.ForeignKey(Relationship, on_delete=models.CASCADE, related_name="shared_quests")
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
    relationship = models.ForeignKey(Relationship, on_delete=models.CASCADE, related_name="memories")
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
