import uuid
from datetime import timedelta

from django.conf import settings
from django.db import models
from django.utils import timezone

class Subject(models.Model):
    class Track(models.TextChoices):
        ASPIRANT = "aspirant", "Aspirant (JAMB / O-Level)"
        UNIVERSITY = "university", "University (Undergraduate)"

    slug = models.SlugField(unique=True)
    name = models.CharField(max_length=120)
    description = models.CharField(max_length=240, blank=True)
    track = models.CharField(max_length=20, choices=Track.choices, default=Track.ASPIRANT, db_index=True)
    code = models.CharField(max_length=20, blank=True, default="", help_text="Course code for university courses (e.g. ANA 201).")
    position = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("position", "name")

    def __str__(self): return self.name

class Topic(models.Model):
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name="topics")
    name = models.CharField(max_length=160)
    slug = models.SlugField()

    class Meta:
        ordering = ("subject__position", "name")
        constraints = [models.UniqueConstraint(fields=("subject", "slug"), name="unique_subject_topic")]

    def __str__(self): return f"{self.subject.name} · {self.name}"

class Passage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name="passages")
    title = models.CharField(max_length=200, blank=True)
    body = models.TextField()
    source = models.CharField(max_length=180, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("subject__position", "title")

    def __str__(self): return self.title or f"Passage ({self.subject.name})"

class Question(models.Model):
    class ExplanationStatus(models.TextChoices):
        MISSING = "missing", "Pending explanation"
        SOURCE_UNREVIEWED = "source_unreviewed", "Source explanation (unreviewed)"
        REVIEWED = "reviewed", "Reviewed"

    external_id = models.CharField(max_length=120, unique=True, db_index=True)
    topic = models.ForeignKey(Topic, on_delete=models.PROTECT, related_name="questions")
    passage = models.ForeignKey(Passage, on_delete=models.SET_NULL, null=True, blank=True, related_name="questions")
    text = models.TextField()
    options = models.JSONField()
    correct_index = models.PositiveSmallIntegerField()
    explanation = models.TextField(blank=True, default="")
    explanation_status = models.CharField(max_length=24, choices=ExplanationStatus.choices, default=ExplanationStatus.REVIEWED)
    explanation_image_url = models.CharField(max_length=500, blank=True, default="")
    quality_flags = models.JSONField(default=list, blank=True)
    difficulty = models.CharField(max_length=30, default="standard")
    source = models.CharField(max_length=180, blank=True)
    question_year = models.PositiveSmallIntegerField(null=True, blank=True)
    video_url = models.URLField(blank=True, default="")
    image_url = models.CharField(max_length=500, blank=True, default="")
    source_url = models.URLField(max_length=500, blank=True, default="")
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("topic__subject__position", "topic__name", "external_id")

    def __str__(self): return self.text[:90]

class QuestionBankRelease(models.Model):
    version = models.CharField(max_length=40, unique=True)
    question_count = models.PositiveIntegerField(default=0)
    imported_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-imported_at",)

    def __str__(self): return f"Question bank v{self.version}"

class PracticeSession(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        COMPLETED = "completed", "Completed"
        ABANDONED = "abandoned", "Abandoned"

    class Mode(models.TextChoices):
        TIMED = "timed", "Timed Practice"
        NORMAL = "normal", "Normal Practice"
        DAILY = "daily", "Daily Sprint"
        SAVED = "saved", "Saved Review"
        CHALLENGE = "challenge", "Friend Challenge"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="practice_sessions")
    subject = models.ForeignKey(Subject, on_delete=models.PROTECT, related_name="practice_sessions", null=True, blank=True)
    topic = models.ForeignKey(Topic, on_delete=models.PROTECT, related_name="practice_sessions", null=True, blank=True)
    question_ids = models.JSONField(default=list)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.ACTIVE)
    mode = models.CharField(max_length=12, choices=Mode.choices, default=Mode.TIMED)
    started_at = models.DateTimeField(auto_now_add=True)
    began_at = models.DateTimeField(null=True, blank=True, help_text="When the student actually began the session.")
    completed_at = models.DateTimeField(null=True, blank=True)
    total_questions = models.PositiveSmallIntegerField(default=0)
    correct_answers = models.PositiveSmallIntegerField(default=0)
    duration_minutes = models.PositiveSmallIntegerField(null=True, blank=True)
    time_spent_seconds = models.PositiveIntegerField(null=True, blank=True)
    track = models.CharField(max_length=20, default="aspirant", db_index=True, help_text="Track category: 'aspirant' or 'university'.")
    course_code = models.CharField(max_length=40, blank=True, default="", db_index=True, help_text="University course code (e.g. ANA 201).")
    topic_title = models.CharField(max_length=200, blank=True, default="", help_text="Topic title for sessions.")

    class Meta:
        ordering = ("-started_at",)

    @property
    def accuracy(self):
        return round(self.correct_answers / self.total_questions * 100) if self.total_questions else 0

class Attempt(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="attempts")
    question = models.ForeignKey(Question, on_delete=models.PROTECT, related_name="attempts")
    session = models.ForeignKey(PracticeSession, on_delete=models.SET_NULL, related_name="attempts", null=True, blank=True)
    client_id = models.UUIDField(default=uuid.uuid4)
    selected_index = models.PositiveSmallIntegerField()
    is_correct = models.BooleanField()
    xp_earned = models.PositiveSmallIntegerField(default=0)
    duration_ms = models.PositiveIntegerField(null=True, blank=True)
    answered_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ("-answered_at",)
        constraints = [models.UniqueConstraint(fields=("user", "client_id"), name="unique_user_client_attempt")]
        indexes = [models.Index(fields=("user", "-answered_at")), models.Index(fields=("question", "is_correct"))]

class Bookmark(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="bookmarks")
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name="bookmarked_by")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=("user", "question"), name="unique_user_bookmark")]

class QuestionComment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name="comments")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="question_comments")
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("created_at",)

    def __str__(self): return f"{self.user} on {self.question.text[:40]}"

class QuestionReport(models.Model):
    class Reason(models.TextChoices):
        TYPO = "typo", "Typo"
        WRONG_KEY = "wrong_key", "Wrong Answer Key"
        BROKEN_MATH = "broken_math", "Broken Math/Formula"
        UNCLEAR = "unclear", "Unclear Explanation"
        OTHER = "other", "Other"

    class Status(models.TextChoices):
        OPEN = "open", "Open"
        REVIEWED = "reviewed", "Reviewed"
        RESOLVED = "resolved", "Resolved"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    question = models.ForeignKey(Question, on_delete=models.CASCADE, related_name="reports")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="question_reports")
    reason = models.CharField(max_length=20, choices=Reason.choices)
    details = models.TextField(blank=True)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.OPEN)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        constraints = [models.UniqueConstraint(fields=("user", "question", "reason"), name="unique_user_question_report")]

    def __str__(self): return f"{self.get_reason_display()} — {self.question.text[:40]}"

class UserStats(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="learning_stats")
    xp = models.PositiveIntegerField(default=0)
    current_streak = models.PositiveIntegerField(default=0)
    best_streak = models.PositiveIntegerField(default=0)
    last_study_date = models.DateField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    @property
    def level(self): return 1 + self.xp // 250

    @property
    def live_current_streak(self):
        if not self.last_study_date or self.last_study_date < timezone.localdate() - timedelta(days=1):
            return 0
        return self.current_streak

    def register_correct_answer(self):
        current_date = timezone.localdate()
        self.xp += 5
        if self.last_study_date != current_date:
            self.current_streak = self.current_streak + 1 if self.last_study_date == current_date - timedelta(days=1) else 1
            self.best_streak = max(self.best_streak, self.current_streak)
            self.last_study_date = current_date
        self.save()

    def register_study_day(self):
        current_date = timezone.localdate()
        if self.last_study_date == current_date:
            return
        self.current_streak = self.current_streak + 1 if self.last_study_date == current_date - timedelta(days=1) else 1
        self.best_streak = max(self.best_streak, self.current_streak)
        self.last_study_date = current_date
        self.save()

class ActivityEvent(models.Model):
    class Type(models.TextChoices):
        REGISTERED = "registered", "Registered"
        SIGNED_IN = "signed_in", "Signed in"
        SIGNED_OUT = "signed_out", "Signed out"
        SESSION_STARTED = "session_started", "Session started"
        SESSION_COMPLETED = "session_completed", "Session completed"
        ANSWERED = "answered", "Question answered"
        BOOKMARKED = "bookmarked", "Question bookmarked"
        BADGE_EARNED = "badge_earned", "Badge earned"
        CHALLENGE_CREATED = "challenge_created", "Challenge created"
        CHALLENGE_RESPONDED = "challenge_responded", "Challenge responded"
        CHALLENGE_COMPLETED = "challenge_completed", "Challenge completed"
        CHALLENGE_ABANDONED = "challenge_abandoned", "Challenge abandoned"
        DAILY_TASK_COMPLETED = "daily_task_completed", "Daily task completed"
        STUDY_ACTIVITY = "study_activity", "Study activity"

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="activity_events")
    event_type = models.CharField(max_length=30, choices=Type.choices)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [models.Index(fields=("user", "-created_at")), models.Index(fields=("event_type", "-created_at"))]


class BadgeDefinition(models.Model):
    code = models.SlugField(max_length=60, unique=True)
    name = models.CharField(max_length=100)
    description = models.CharField(max_length=240)
    category = models.CharField(max_length=30)
    tier = models.CharField(max_length=20, default="field")
    target = models.PositiveIntegerField(default=1)
    position = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("position", "name")

    def __str__(self):
        return self.name


class UserBadge(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="earned_badges")
    badge = models.ForeignKey(BadgeDefinition, on_delete=models.PROTECT, related_name="awards")
    earned_at = models.DateTimeField(auto_now_add=True)
    seen_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-earned_at",)
        constraints = [models.UniqueConstraint(fields=("user", "badge"), name="unique_user_badge")]


class Challenge(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    creator = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="created_challenges")
    title = models.CharField(max_length=100)
    message = models.CharField(max_length=280, blank=True)
    subject = models.ForeignKey(Subject, on_delete=models.PROTECT, related_name="challenges", null=True, blank=True)
    subject_label = models.CharField(max_length=120)
    question_payload = models.JSONField(default=list)
    question_count = models.PositiveSmallIntegerField()
    duration_minutes = models.PositiveSmallIntegerField()
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    created_at = models.DateTimeField(auto_now_add=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [models.Index(fields=("starts_at", "ends_at"))]

    @property
    def results_unlocked(self):
        if timezone.now() >= self.ends_at:
            return True
        return not self.participants.exclude(status__in=(ChallengeParticipant.Status.COMPLETED, ChallengeParticipant.Status.DECLINED, ChallengeParticipant.Status.ABANDONED)).exists()

    def __str__(self):
        return self.title


class ChallengeParticipant(models.Model):
    class Status(models.TextChoices):
        INVITED = "invited", "Invited"
        ACCEPTED = "accepted", "Accepted"
        DECLINED = "declined", "Declined"
        STARTED = "started", "Started"
        COMPLETED = "completed", "Completed"
        ABANDONED = "abandoned", "Abandoned"

    challenge = models.ForeignKey(Challenge, on_delete=models.CASCADE, related_name="participants")
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="challenge_participations")
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.INVITED)
    practice_session = models.OneToOneField(PracticeSession, on_delete=models.SET_NULL, null=True, blank=True, related_name="challenge_participation")
    invited_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    deadline_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    correct_answers = models.PositiveSmallIntegerField(default=0)
    answered_questions = models.PositiveSmallIntegerField(default=0)
    duration_seconds = models.PositiveIntegerField(null=True, blank=True)
    bonus_xp = models.PositiveSmallIntegerField(default=0)
    bonus_awarded_at = models.DateTimeField(null=True, blank=True)
    hidden_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("invited_at",)
        constraints = [models.UniqueConstraint(fields=("challenge", "user"), name="unique_challenge_participant")]
        indexes = [models.Index(fields=("user", "status"))]

    @property
    def accuracy(self):
        return round(self.correct_answers / self.challenge.question_count * 100) if self.challenge.question_count else 0


class DailyTask(models.Model):
    class Track(models.TextChoices):
        ASPIRANT = "aspirant", "Aspirant"
        UNIVERSITY = "university", "University"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="daily_tasks")
    study_date = models.DateField(db_index=True)
    track = models.CharField(max_length=16, choices=Track.choices)
    slot_index = models.PositiveSmallIntegerField()
    is_bonus = models.BooleanField(default=False)
    task_code = models.CharField(max_length=60)
    title = models.CharField(max_length=140)
    description = models.CharField(max_length=240)
    target_value = models.PositiveIntegerField(default=1)
    progress_value = models.PositiveIntegerField(default=0)
    reward_xp = models.PositiveSmallIntegerField(default=25)
    metadata = models.JSONField(default=dict, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    xp_awarded_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("study_date", "slot_index")
        constraints = [
            models.UniqueConstraint(fields=("user", "study_date", "track", "slot_index"), name="unique_user_daily_task_slot"),
        ]
        indexes = [models.Index(fields=("user", "study_date", "track"))]

    def __str__(self):
        return f"{self.user.username} · {self.study_date} · {self.track} · {self.title}"
