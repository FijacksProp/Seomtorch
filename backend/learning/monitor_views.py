import csv
import json
import secrets
import string
import uuid
from datetime import datetime, timedelta
from decimal import Decimal, InvalidOperation

from django.contrib import messages
from django.core.paginator import Paginator, EmptyPage, PageNotAnInteger
from django.contrib.admin.views.decorators import staff_member_required
from django.contrib.auth import authenticate, get_user_model, login, logout
from django.core.exceptions import ValidationError
from django.db import IntegrityError, models, transaction
from django.db.models import Avg, Count, Exists, OuterRef, Prefetch, Q, Sum
from django.http import HttpResponse
from django.shortcuts import get_object_or_404, redirect, render
from django.utils import timezone
from django.utils.text import slugify
from django.views.decorators.cache import never_cache
from django.views.decorators.http import require_http_methods, require_POST
from rest_framework.authtoken.models import Token
from knox.models import AuthToken

from monetization.models import (
    CourseAccess,
    DiscountCode,
    PartnerAdminMembership,
    PartnerOrganization,
    PartnerStudentMembership,
    PaymentTransaction,
    PlanConfig,
    MonetizationEvent,
    grant_access_for_transaction,
)
from monetization.access_policy import limited_access_duration_days, limited_access_percentage, limited_access_is_active, is_university_user
from .analytics import session_analytics, user_test_analytics
from .models import (
    ActivityEvent,
    Attempt,
    PracticeSession,
    Question,
    QuestionReport,
    Subject,
    Topic,
    UserStats,
)

User = get_user_model()


def percentage(correct, total):
    return round(correct / total * 100) if total else 0


def count_limited_users(user_queryset, paid_user_ids, now=None):
    """Count students within the monitor-managed registration preview window."""
    now = now or timezone.now()
    cutoff = now - timedelta(days=limited_access_duration_days())
    return user_queryset.exclude(pk__in=paid_user_ids).filter(created_at__gt=cutoff).count()


def verified_completed_sessions(queryset=None):
    """Completed papers backed by at least one server-recorded answer."""
    base = queryset if queryset is not None else PracticeSession.objects.all()
    return (
        base.filter(status=PracticeSession.Status.COMPLETED)
        .annotate(
            verified_answer_count=Count("attempts", distinct=True),
            verified_correct_count=Count("attempts", filter=Q(attempts__is_correct=True), distinct=True),
        )
        .filter(verified_answer_count__gt=0)
    )


def csv_safe(value):
    text = str(value or "")
    return f"'{text}" if text.startswith(("=", "+", "-", "@")) else text


def temporary_password():
    required = [
        secrets.choice(string.ascii_uppercase),
        secrets.choice(string.ascii_lowercase),
        secrets.choice(string.digits),
        secrets.choice("!@#$%&*?"),
    ]
    characters = required + [
        secrets.choice(string.ascii_letters + string.digits + "!@#$%&*?") for _ in range(10)
    ]
    secrets.SystemRandom().shuffle(characters)
    return "".join(characters)


# ─── Auth Views ─────────────────────────────────────────────────────────────

@require_http_methods(["GET", "POST"])
def monitor_login(request):
    if request.user.is_authenticated and request.user.is_staff:
        return redirect("monitor:dashboard")
    error = ""
    if request.method == "POST":
        email = request.POST.get("email", "").lower().strip()
        user = authenticate(request, email=email, password=request.POST.get("password", ""))
        if user and user.is_active and user.is_staff:
            login(request, user)
            return redirect("monitor:dashboard")
        error = "The email or password is incorrect, or this account is not an administrator."
    return render(request, "monitor/login.html", {"error": error})


@require_POST
def monitor_logout(request):
    logout(request)
    return redirect("monitor:login")


# ─── Dashboard Overview ─────────────────────────────────────────────────────

@staff_member_required
def dashboard(request):
    range_param = request.GET.get("range", "7d").lower().strip()
    track_param = request.GET.get("track", "all").lower().strip()
    if track_param not in {"all", "aspirant", "university"}:
        track_param = "all"
    now = timezone.now()
    today_date = timezone.localdate()

    if range_param == "today":
        start_date = timezone.make_aware(datetime.combine(today_date, datetime.min.time()))
        range_label = "Today"
    elif range_param == "30d":
        start_date = now - timedelta(days=30)
        range_label = "Last 30 Days"
    elif range_param == "all":
        start_date = None
        range_label = "All Time"
    else:
        # Default 7d
        range_param = "7d"
        start_date = now - timedelta(days=7)
        range_label = "Last 7 Days"

    # Base QuerySets & Track Demarcation Counters
    student_filter = Q(is_staff=False)
    total_students_all = User.objects.filter(student_filter).count()

    uni_q = (
        Q(track="university") |
        Q(course_code__in=["ANA 201", "ANA 203", "PIO 201"]) |
        Q(course_code__istartswith="ANA") |
        Q(course_code__istartswith="PIO") |
        Q(subject__track="university") |
        Q(subject__code__in=["ANA 201", "ANA 203", "PIO 201"]) |
        Q(subject__slug__in=["ana-201", "ana-203", "pio-201"])
    )
    # Auto-heal legacy or unassigned sessions to university track
    PracticeSession.objects.filter(uni_q).exclude(track="university").update(track="university")

    all_verified_sessions = verified_completed_sessions()
    total_tests_all = all_verified_sessions.count()
    university_tests_all = all_verified_sessions.filter(uni_q).count()
    aspirant_tests_all = all_verified_sessions.exclude(uni_q).count()

    uni_user_ids = set(all_verified_sessions.filter(uni_q).values_list("user_id", flat=True))
    university_students_count = User.objects.filter(student_filter).filter(
        Q(active_mode="university") | Q(user_type="university") | Q(id__in=uni_user_ids)
    ).distinct().count()
    aspirant_students_count = max(0, total_students_all - university_students_count)

    sessions_qs = all_verified_sessions
    attempts_qs = Attempt.objects.filter(user__is_staff=False)
    events_qs = ActivityEvent.objects.filter(user__is_staff=False)
    users_qs = User.objects.filter(student_filter)
    tx_qs = PaymentTransaction.objects.filter(status=PaymentTransaction.Status.SUCCESS)

    if track_param == "aspirant":
        sessions_qs = sessions_qs.exclude(uni_q)
        attempts_qs = attempts_qs.filter(question__topic__subject__track="aspirant")
        users_qs = users_qs.filter(Q(active_mode="aspirant") | Q(user_type="aspirant")).exclude(id__in=uni_user_ids)
    elif track_param == "university":
        sessions_qs = sessions_qs.filter(uni_q)
        attempts_qs = attempts_qs.filter(question__topic__subject__track="university")
        users_qs = users_qs.filter(Q(active_mode="university") | Q(user_type="university") | Q(id__in=uni_user_ids)).distinct()

    if start_date:
        sessions_qs = sessions_qs.filter(completed_at__gte=start_date)
        attempts_qs = attempts_qs.filter(answered_at__gte=start_date)
        events_qs = events_qs.filter(created_at__gte=start_date)
        period_new_students = users_qs.filter(date_joined__gte=start_date).count()
        period_revenue = tx_qs.filter(paid_at__gte=start_date).aggregate(s=Sum("amount"))["s"] or 0
    else:
        period_new_students = users_qs.count()
        period_revenue = tx_qs.aggregate(s=Sum("amount"))["s"] or 0

    all_time_revenue = tx_qs.aggregate(s=Sum("amount"))["s"] or 0

    period_tests = sessions_qs.count()
    aspirant_tests_period = sessions_qs.exclude(uni_q).count() if track_param == "aspirant" else all_verified_sessions.filter(completed_at__gte=start_date).exclude(uni_q).count() if start_date else aspirant_tests_all
    university_tests_period = sessions_qs.filter(uni_q).count() if track_param == "university" else all_verified_sessions.filter(uni_q, completed_at__gte=start_date).count() if start_date else university_tests_all

    # Active students: users with attempts or completed sessions
    session_user_ids = set(sessions_qs.values_list("user_id", flat=True))
    attempt_user_ids = set(attempts_qs.values_list("user_id", flat=True))
    period_active_students = len(session_user_ids.union(attempt_user_ids))

    # Calculate attempts and accuracy across both tracks
    period_attempts = attempts_qs.count()
    period_correct = attempts_qs.filter(is_correct=True).count()

    period_accuracy = percentage(period_correct, period_attempts)

    # Average score in period
    completed_rows = list(sessions_qs.only("correct_answers", "total_questions"))
    scores = [percentage(s.verified_correct_count, s.total_questions) for s in completed_rows if s.total_questions > 0]
    period_avg_score = round(sum(scores) / len(scores)) if scores else 0

    # Prior period comparison for trends
    prior_start = None
    prior_end = start_date
    if range_param == "today":
        prior_start = start_date - timedelta(days=1)
    elif range_param == "7d":
        prior_start = start_date - timedelta(days=7)
    elif range_param == "30d":
        prior_start = start_date - timedelta(days=30)

    if prior_start and prior_end:
        prior_sessions = verified_completed_sessions().filter(completed_at__gte=prior_start, completed_at__lt=prior_end)
        if track_param == "aspirant":
            prior_sessions = prior_sessions.filter(track="aspirant")
        elif track_param == "university":
            prior_sessions = prior_sessions.filter(track="university")

        prior_tests = prior_sessions.count()
        prior_completed_rows = list(prior_sessions.only("correct_answers", "total_questions"))
        prior_scores = [percentage(s.verified_correct_count, s.total_questions) for s in prior_completed_rows if s.total_questions > 0]
        prior_avg_score = round(sum(prior_scores) / len(prior_scores)) if prior_scores else 0

        prior_attempts = Attempt.objects.filter(answered_at__gte=prior_start, answered_at__lt=prior_end)
        prior_session_user_ids = set(prior_sessions.values_list("user_id", flat=True))
        prior_attempt_user_ids = set(prior_attempts.values_list("user_id", flat=True)) if track_param != "university" else set()
        prior_active_students = len(prior_session_user_ids.union(prior_attempt_user_ids))

        prior_revenue = tx_qs.filter(paid_at__gte=prior_start, paid_at__lt=prior_end).aggregate(s=Sum("amount"))["s"] or 0

        def calc_trend(current, prior):
            if prior == 0:
                return 100 if current > 0 else 0
            return round(((current - prior) / prior) * 100)

        trend_tests = calc_trend(period_tests, prior_tests)
        trend_score = period_avg_score - prior_avg_score
        trend_active = calc_trend(period_active_students, prior_active_students)
        trend_revenue = calc_trend(period_revenue, prior_revenue)
        has_prior_period = True
    else:
        trend_tests = 0
        trend_score = 0
        trend_active = 0
        trend_revenue = 0
        has_prior_period = False

    # ── Chart 1: Daily Activity Trend (Past 7 or 14 days) ───────────────────
    chart_days = 14 if range_param in {"30d", "all"} else 7
    activity_labels = []
    activity_data = []
    for i in range(chart_days - 1, -1, -1):
        day = today_date - timedelta(days=i)
        day_count = all_verified_sessions.filter(completed_at__date=day).count()
        activity_labels.append(day.strftime("%d %b"))
        activity_data.append(day_count)

    # ── Chart 2: Test Mode Breakdown (Doughnut) ─────────────────────────────
    mode_counts = {
        "Timed Practice": sessions_qs.filter(mode=PracticeSession.Mode.TIMED).count(),
        "Normal Practice": sessions_qs.filter(mode=PracticeSession.Mode.NORMAL).count(),
        "Daily Sprint": sessions_qs.filter(mode=PracticeSession.Mode.DAILY).count(),
        "Friend Challenges": sessions_qs.filter(mode=PracticeSession.Mode.CHALLENGE).count(),
    }
    mode_labels = list(mode_counts.keys())
    mode_data = list(mode_counts.values())

    # ── Chart 3 & Catalog: Dual-Track Subject & Course Performance ────────
    # 1. Aspirant Subjects (JAMB / WAEC)
    # Keep these aggregates independent. Joining attempts, sessions and questions
    # together here creates a large cross-product (for example, attempts x
    # questions x sessions) before COUNT(DISTINCT) runs, which can exhaust the
    # database's temporary query space as the bank and student activity grow.
    aspirant_subjects = list(Subject.objects.filter(is_active=True, track="aspirant"))
    aspirant_subject_ids = [subject.id for subject in aspirant_subjects]
    attempt_stats = {
        row["question__topic__subject_id"]: row
        for row in Attempt.objects.filter(
            question__topic__subject_id__in=aspirant_subject_ids,
            user__is_staff=False,
        ).values("question__topic__subject_id").annotate(
            total_attempts=Count("id"),
            correct_attempts=Count("id", filter=Q(is_correct=True)),
            student_count=Count("user_id", distinct=True),
        )
    }
    question_stats = {
        row["topic__subject_id"]: row
        for row in Question.objects.filter(
            topic__subject_id__in=aspirant_subject_ids,
            is_active=True,
        ).values("topic__subject_id").annotate(
            question_count=Count("id"),
            reviewed_count=Count(
                "id",
                filter=Q(explanation_status=Question.ExplanationStatus.REVIEWED),
            ),
        )
    }
    sessions_with_answers = Attempt.objects.filter(session_id=OuterRef("pk"))
    session_stats = {
        row["subject_id"]: row["test_count"]
        for row in PracticeSession.objects.filter(
            subject_id__in=aspirant_subject_ids,
            status=PracticeSession.Status.COMPLETED,
        ).annotate(_has_answers=Exists(sessions_with_answers)).filter(
            _has_answers=True,
        ).values("subject_id").annotate(test_count=Count("id"))
    }
    for subject in aspirant_subjects:
        attempts_for_subject = attempt_stats.get(subject.id, {})
        questions_for_subject = question_stats.get(subject.id, {})
        subject.total_attempts = attempts_for_subject.get("total_attempts", 0)
        subject.correct_attempts = attempts_for_subject.get("correct_attempts", 0)
        subject.student_count = attempts_for_subject.get("student_count", 0)
        subject.test_count = session_stats.get(subject.id, 0)
        subject.question_count = questions_for_subject.get("question_count", 0)
        subject.reviewed_count = questions_for_subject.get("reviewed_count", 0)
        subject.accuracy = percentage(subject.correct_attempts, subject.total_attempts)
        subject.explanation_coverage = percentage(subject.reviewed_count, subject.question_count)

    # 2. University Medical Courses (ANA 201, ANA 203, PIO 201)
    university_subjects = list(Subject.objects.filter(is_active=True, track="university").annotate(
        bank_question_count=Count("topics__questions", filter=Q(topics__questions__is_active=True), distinct=True),
    ))
    university_question_count = sum(subject.bank_question_count for subject in university_subjects)
    for subject in university_subjects:
        code = subject.code or subject.name[:7].strip()
        code_no_space = code.replace(" ", "")
        uni_sess = all_verified_sessions.filter(
            Q(subject=subject) |
            Q(course_code__iexact=code) |
            Q(course_code__icontains=code) |
            Q(course_code__icontains=code_no_space) |
            Q(subject__code__iexact=code) |
            Q(subject__slug__icontains=subject.slug),
        )
        subject.test_count = uni_sess.count()
        subject.student_count = uni_sess.values("user_id").distinct().count()
        subject_attempts = Attempt.objects.filter(question__topic__subject=subject, user__is_staff=False)
        tot_q = subject_attempts.count()
        cor_q = subject_attempts.filter(is_correct=True).count()
        subject.total_attempts = tot_q
        subject.correct_attempts = cor_q
        subject.accuracy = percentage(cor_q, tot_q)
        subject.question_count = subject.bank_question_count
        subject.explanation_coverage = 100

        # Medical curriculum metadata for rich catalog presentation
        code_upper = (subject.code or "").upper()
        if "ANA 201" in code_upper:
            subject.color = "#0d9488"
            subject.topics_count = 6
            subject.topic_names = "Upper Limb, Lower Limb, Osteology & Neurovascular"
        elif "ANA 203" in code_upper:
            subject.color = "#059669"
            subject.topics_count = 5
            subject.topic_names = "General & Systemic Embryology, Teratology"
        elif "PIO 201" in code_upper:
            subject.color = "#d97706"
            subject.topics_count = 4
            subject.topic_names = "General Physiology, Membrane Transport & Blood"
        else:
            subject.color = "#0284c7"
            subject.topics_count = 5
            subject.topic_names = "Pre-Clinical Medical Sciences"

        scores = [percentage(s.verified_correct_count, s.total_questions) for s in uni_sess if s.total_questions > 0]
        subject.avg_score = round(sum(scores) / len(scores)) if scores else 0
        pass_count = sum(1 for sc in scores if sc >= 50)
        subject.pass_rate = percentage(pass_count, len(scores)) if scores else 0

    # Partition active vs inactive subjects to reduce empty state clutter
    active_aspirant_subjects = [s for s in aspirant_subjects if s.test_count > 0 or getattr(s, "total_attempts", 0) > 0]
    inactive_aspirant_subjects = [s for s in aspirant_subjects if s.test_count == 0 and getattr(s, "total_attempts", 0) == 0]

    if track_param == "aspirant":
        display_subjects = aspirant_subjects
    elif track_param == "university":
        display_subjects = university_subjects
    else:
        display_subjects = university_subjects + aspirant_subjects

    sorted_subjects = sorted(display_subjects, key=lambda s: getattr(s, "total_attempts", 0), reverse=True)[:8]
    subject_chart_labels = [getattr(s, "code", "") or s.name for s in sorted_subjects]
    subject_chart_accuracy = [s.accuracy for s in sorted_subjects]
    subject_chart_attempts = [getattr(s, "total_attempts", 0) for s in sorted_subjects]

    # ── Chart 4: Monetization / Access Tier Breakdown ───────────────────────
    now_dt = timezone.now()
    active_grants = CourseAccess.objects.filter(
        is_active=True, access_type=CourseAccess.AccessType.ALL_ACCESS,
        granted_by__in=(CourseAccess.GrantedBy.PAYMENT, CourseAccess.GrantedBy.ADMIN_MANUAL),
        starts_at__lte=now_dt, expires_at__gte=now_dt,
    )
    university_users = User.objects.filter(is_staff=False).filter(
        Q(user_type="university") | Q(active_mode="university") | Q(university_profile__isnull=False)
    ).distinct()
    paid_user_ids = active_grants.values("user_id").distinct()
    course_only_ids = CourseAccess.objects.filter(
        is_active=True, access_type=CourseAccess.AccessType.SINGLE_COURSE,
        granted_by__in=(CourseAccess.GrantedBy.PAYMENT, CourseAccess.GrantedBy.ADMIN_MANUAL),
        starts_at__lte=now_dt, expires_at__gte=now_dt,
    ).exclude(user_id__in=paid_user_ids).values("user_id").distinct()
    entitlement_user_ids = CourseAccess.objects.filter(
        is_active=True, access_type__in=(CourseAccess.AccessType.ALL_ACCESS, CourseAccess.AccessType.SINGLE_COURSE),
        granted_by__in=(CourseAccess.GrantedBy.PAYMENT, CourseAccess.GrantedBy.ADMIN_MANUAL),
        starts_at__lte=now_dt, expires_at__gte=now_dt,
    ).values("user_id").distinct()
    paid_user_count = university_users.filter(id__in=paid_user_ids).count()
    course_only_count = university_users.filter(id__in=course_only_ids).count()
    limited_user_count = count_limited_users(university_users, entitlement_user_ids, now_dt)
    expired_user_count = max(0, university_users.count() - paid_user_count - course_only_count - limited_user_count)

    tier_labels = ["Registration preview (20%)", "Ongoing sample (5%)", "Single-course access", "All-course access"]
    tier_data = [limited_user_count, expired_user_count, course_only_count, paid_user_count]

    # ── Curbed Recent Events ────────────────────────────────────────────────
    # Return 6 for the immediate clean card, plus 40 for the expandable modal
    recent_events_curbed = ActivityEvent.objects.select_related("user").filter(user__is_staff=False).order_by("-created_at")[:6]
    recent_events_all = ActivityEvent.objects.select_related("user").filter(user__is_staff=False).order_by("-created_at")[:40]

    # Map icons to event types
    for ev in list(recent_events_curbed) + list(recent_events_all):
        et = ev.event_type.lower()
        if "sign_in" in et or "signed_in" in et:
            ev.icon_class = "login"
            ev.icon_char = "🔑"
        elif "register" in et:
            ev.icon_class = "register"
            ev.icon_char = "✨"
        elif "session" in et or "test" in et:
            ev.icon_class = "test"
            ev.icon_char = "📝"
        elif "pay" in et or "sub" in et:
            ev.icon_class = "payment"
            ev.icon_char = "💳"
        else:
            ev.icon_class = "other"
            ev.icon_char = "📌"

    recent_students = User.objects.filter(student_filter).select_related("learning_stats", "aspirant_profile", "university_profile").order_by("-date_joined")[:7]

    context = {
        "range_param": range_param,
        "range_label": range_label,
        "total_students_all": total_students_all,
        "total_tests_all": total_tests_all,
        "period_tests": period_tests,
        "period_avg_score": period_avg_score,
        "period_active_students": period_active_students,
        "period_attempts": period_attempts,
        "period_accuracy": period_accuracy,
        "period_new_students": period_new_students,
        "period_revenue": period_revenue,
        "all_time_revenue": all_time_revenue,
        "track_param": track_param,
        "aspirant_students_count": aspirant_students_count,
        "university_students_count": university_students_count,
        "aspirant_tests_all": aspirant_tests_all,
        "university_tests_all": university_tests_all,
        "aspirant_tests_period": aspirant_tests_period,
        "university_tests_period": university_tests_period,
        "subjects": display_subjects,
        "aspirant_subjects": aspirant_subjects,
        "active_aspirant_subjects": active_aspirant_subjects,
        "inactive_aspirant_subjects": inactive_aspirant_subjects,
        "has_prior_period": has_prior_period,
        "trend_tests": trend_tests,
        "trend_score": trend_score,
        "trend_active": trend_active,
        "trend_revenue": trend_revenue,
        "university_subjects": university_subjects,
        "university_question_count": university_question_count,
        "recent_students": recent_students,
        "recent_events_curbed": recent_events_curbed,
        "recent_events_all": recent_events_all,
        # JSON-serialized chart payloads
        "chart_activity_labels": json.dumps(activity_labels),
        "chart_activity_data": json.dumps(activity_data),
        "chart_mode_labels": json.dumps(mode_labels),
        "chart_mode_data": json.dumps(mode_data),
        "chart_subject_labels": json.dumps(subject_chart_labels),
        "chart_subject_accuracy": json.dumps(subject_chart_accuracy),
        "chart_subject_attempts": json.dumps(subject_chart_attempts),
        "chart_tier_labels": json.dumps(tier_labels),
        "chart_tier_data": json.dumps(tier_data),
    }
    return render(request, "monitor/dashboard.html", context)


# ─── University Track Command Center ─────────────────────────────────────────

@staff_member_required
def university_dashboard(request):
    range_param = request.GET.get("range", "all").lower().strip()
    query = request.GET.get("q", "").strip()
    now = timezone.now()
    today_date = timezone.localdate()

    if range_param == "today":
        start_date = timezone.make_aware(datetime.combine(today_date, datetime.min.time()))
        range_label = "Today"
    elif range_param == "7d":
        start_date = now - timedelta(days=7)
        range_label = "Last 7 Days"
    elif range_param == "30d":
        start_date = now - timedelta(days=30)
        range_label = "Last 30 Days"
    else:
        range_param = "all"
        start_date = None
        range_label = "All Time"

    uni_q = (
        Q(track="university") |
        Q(course_code__in=["ANA 201", "ANA 203", "PIO 201"]) |
        Q(course_code__istartswith="ANA") |
        Q(course_code__istartswith="PIO") |
        Q(subject__track="university") |
        Q(subject__code__in=["ANA 201", "ANA 203", "PIO 201"]) |
        Q(subject__slug__in=["ana-201", "ana-203", "pio-201"])
    )
    PracticeSession.objects.filter(uni_q).exclude(track="university").update(track="university")

    # Base university sessions
    uni_sessions_all = verified_completed_sessions().filter(uni_q)
    uni_sessions = uni_sessions_all
    if start_date:
        uni_sessions = uni_sessions.filter(completed_at__gte=start_date)

    # University students
    uni_student_ids = set(uni_sessions_all.values_list("user_id", flat=True))
    uni_users_qs = User.objects.filter(
        Q(active_mode="university") | Q(user_type="university") | Q(id__in=uni_student_ids),
        is_staff=False
    ).distinct()

    total_uni_students = uni_users_qs.count()
    total_uni_tests_all = uni_sessions_all.count()
    period_uni_tests = uni_sessions.count()

    uni_period_rows = list(uni_sessions)
    tot_q = sum(item.verified_answer_count for item in uni_period_rows)
    cor_q = sum(item.verified_correct_count for item in uni_period_rows)
    period_accuracy = percentage(cor_q, tot_q)

    # Average score
    completed_rows = uni_period_rows
    scores = [percentage(s.verified_correct_count, s.total_questions) for s in completed_rows if s.total_questions > 0]
    period_avg_score = round(sum(scores) / len(scores)) if scores else 0

    # Active students in period
    period_active_students = uni_sessions.values("user_id").distinct().count()

    # Access tier counts for university students
    now_dt = timezone.now()
    active_grants = CourseAccess.objects.filter(
        user__in=uni_users_qs, is_active=True,
        access_type__in=(CourseAccess.AccessType.ALL_ACCESS, CourseAccess.AccessType.SINGLE_COURSE),
        granted_by__in=(CourseAccess.GrantedBy.PAYMENT, CourseAccess.GrantedBy.ADMIN_MANUAL),
        starts_at__lte=now_dt, expires_at__gte=now_dt,
    )
    all_access_count = active_grants.filter(access_type=CourseAccess.AccessType.ALL_ACCESS).values("user_id").distinct().count()
    all_access_ids = active_grants.filter(access_type=CourseAccess.AccessType.ALL_ACCESS).values("user_id").distinct()
    single_ids = active_grants.filter(access_type=CourseAccess.AccessType.SINGLE_COURSE).exclude(user_id__in=all_access_ids).values("user_id").distinct()
    single_count = uni_users_qs.filter(id__in=single_ids).count()
    entitlement_ids = active_grants.values("user_id").distinct()
    limited_count = count_limited_users(uni_users_qs, entitlement_ids, now_dt)
    paid_users_count = uni_users_qs.filter(id__in=all_access_ids).count()
    free_count = max(0, total_uni_students - paid_users_count - single_count - limited_count)

    # University Medical Courses breakdown
    courses = [
        {"code": "ANA 201", "name": "Gross Anatomy: Upper & Lower Limb", "topics_count": 5, "slug": "ana-201", "color": "#059669"},
        {"code": "ANA 203", "name": "General & Systemic Embryology", "topics_count": 6, "slug": "ana-203", "color": "#0d9488"},
        {"code": "PIO 201", "name": "Physiology and Blood", "topics_count": 4, "slug": "pio-201", "color": "#d97706"},
    ]
    for c in courses:
        code_no_space = c["code"].replace(" ", "")
        c_sess = uni_sessions.filter(
            Q(course_code__iexact=c["code"]) |
            Q(course_code__icontains=c["code"]) |
            Q(course_code__icontains=code_no_space) |
            Q(subject__code__iexact=c["code"]) |
            Q(subject__slug__icontains=c["slug"])
        )
        c["tests_count"] = c_sess.count()
        c["students_count"] = c_sess.values("user_id").distinct().count()
        c_rows = list(c_sess)
        c_tot = sum(item.verified_answer_count for item in c_rows)
        c_cor = sum(item.verified_correct_count for item in c_rows)
        c["accuracy"] = percentage(c_cor, c_tot)
        c_scores = [percentage(s.verified_correct_count, s.total_questions) for s in c_rows if s.total_questions > 0]
        c["avg_score"] = round(sum(c_scores) / len(c_scores)) if c_scores else 0
        pass_count = sum(1 for sc in c_scores if sc >= 50)
        c["pass_rate"] = percentage(pass_count, len(c_scores)) if c_scores else 0

    # Student list with university metrics
    student_rows = uni_users_qs.select_related(
        "learning_stats", "university_profile"
    ).prefetch_related(
        Prefetch("practice_sessions", queryset=uni_sessions_all, to_attr="uni_test_rows"),
        "course_accesses"
    ).order_by("-date_joined")

    if query:
        student_rows = student_rows.filter(
            Q(public_id__iexact=query) | Q(username__icontains=query) | Q(email__icontains=query) |
            Q(university_profile__institution__icontains=query)
        )

    student_list = []
    for user in student_rows[:120]:
        u_tests = user.uni_test_rows
        u_scores = [percentage(item.verified_correct_count, item.total_questions) for item in u_tests if item.total_questions > 0]
        user.uni_test_count = len(u_tests)
        user.uni_avg_score = round(sum(u_scores) / len(u_scores)) if u_scores else 0
        u_tot = sum(item.verified_answer_count for item in u_tests)
        u_cor = sum(item.verified_correct_count for item in u_tests)
        user.uni_accuracy = percentage(u_cor, u_tot)

        # Check access badge
        active_grant = user.course_accesses.filter(
            is_active=True, access_type__in=(CourseAccess.AccessType.ALL_ACCESS, CourseAccess.AccessType.SINGLE_COURSE),
            granted_by__in=(CourseAccess.GrantedBy.PAYMENT, CourseAccess.GrantedBy.ADMIN_MANUAL),
            starts_at__lte=now_dt, expires_at__gte=now_dt,
        ).order_by("access_type").first()
        if active_grant:
            user.access_badge = "All courses" if active_grant.access_type == CourseAccess.AccessType.ALL_ACCESS else f"Course pass · {active_grant.course_code}"
            user.access_badge_class = "badge-all-access"
        elif limited_access_is_active(user, now=now_dt):
            user.access_badge = f"{limited_access_percentage(user, now=now_dt)}% free sample"
            user.access_badge_class = "badge-limited"
        else:
            user.access_badge = "No university access"
            user.access_badge_class = "badge-free"

        student_list.append(user)

    # Recent University Sessions Log (latest 25)
    recent_sessions = list(uni_sessions_all.select_related("user").order_by("-completed_at")[:25])
    for sess in recent_sessions:
        dur = sess.time_spent_seconds or ((sess.duration_minutes or 0) * 60)
        sess.formatted_duration = f"{dur // 60}m {dur % 60}s" if dur >= 60 else f"{dur}s"
        score = percentage(sess.verified_correct_count, sess.total_questions)
        sess.score_pct = score
        sess.passed = score >= 50

    context = {
        "range_param": range_param,
        "range_label": range_label,
        "query": query,
        "total_uni_students": total_uni_students,
        "total_uni_tests_all": total_uni_tests_all,
        "period_uni_tests": period_uni_tests,
        "period_accuracy": period_accuracy,
        "period_avg_score": period_avg_score,
        "period_active_students": period_active_students,
        "all_access_count": all_access_count,
        "limited_count": limited_count,
        "single_count": single_count,
        "free_count": free_count,
        "courses": courses,
        "student_list": student_list,
        "recent_sessions": recent_sessions,
    }
    return render(request, "monitor/university.html", context)


# ─── Students Directory ─────────────────────────────────────────────────────

@staff_member_required
def students(request):
    query = request.GET.get("q", "").strip()
    mode_filter = request.GET.get("mode", "").strip().lower()
    sort_param = request.GET.get("sort", "-xp").strip()
    hide_inactive = request.GET.get("hide_inactive", "0").strip() in {"1", "true", "yes"}
    page_number = request.GET.get("page", 1)

    completed_tests = verified_completed_sessions().only(
        "user_id", "total_questions", "correct_answers", "completed_at"
    )

    users = User.objects.filter(is_staff=False).select_related(
        "learning_stats", "aspirant_profile", "university_profile"
    ).prefetch_related(
        Prefetch("practice_sessions", queryset=completed_tests, to_attr="completed_test_rows"),
        "course_accesses"
    ).annotate(
        attempt_count=Count("attempts", distinct=True),
        correct_count=Count("attempts", filter=Q(attempts__is_correct=True), distinct=True)
    )

    if query:
        users = users.filter(
            Q(public_id__iexact=query) | Q(username__icontains=query) | Q(email__icontains=query)
        )

    if mode_filter == "aspirant":
        users = users.filter(active_mode="aspirant")
    elif mode_filter == "university":
        users = users.filter(active_mode="university")

    now_dt = timezone.now()
    user_list = []
    for user in users:
        scores = [percentage(item.verified_correct_count, item.total_questions) for item in user.completed_test_rows]
        user.test_count = len(scores)
        user.average_test_score = round(sum(scores) / len(scores)) if scores else 0
        user.accuracy = percentage(user.correct_count, user.attempt_count)

        # Check access badge
        active_grant = user.course_accesses.filter(
            is_active=True, access_type__in=(CourseAccess.AccessType.ALL_ACCESS, CourseAccess.AccessType.SINGLE_COURSE),
            granted_by__in=(CourseAccess.GrantedBy.PAYMENT, CourseAccess.GrantedBy.ADMIN_MANUAL),
            starts_at__lte=now_dt, expires_at__gte=now_dt,
        ).order_by("access_type").first()
        if active_grant:
            user.access_badge = "All courses" if active_grant.access_type == CourseAccess.AccessType.ALL_ACCESS else f"Course pass · {active_grant.course_code}"
            user.access_badge_class = "badge-all-access"
        elif limited_access_is_active(user, now=now_dt):
            user.access_badge = f"{limited_access_percentage(user, now=now_dt)}% free sample"
            user.access_badge_class = "badge-limited"
        else:
            user.access_badge = "No university access"
            user.access_badge_class = "badge-free"
            user.access_badge_class = "badge-free"

        user.xp = getattr(user.learning_stats, "xp", 0) if hasattr(user, "learning_stats") and user.learning_stats else 0
        user_list.append(user)

    total_all_filtered = len(user_list)
    if hide_inactive:
        user_list = [u for u in user_list if u.test_count > 0]

    # Sorting
    if sort_param == "xp":
        user_list.sort(key=lambda u: u.xp)
    elif sort_param == "-tests":
        user_list.sort(key=lambda u: u.test_count, reverse=True)
    elif sort_param == "tests":
        user_list.sort(key=lambda u: u.test_count)
    elif sort_param == "-avg":
        user_list.sort(key=lambda u: u.average_test_score, reverse=True)
    elif sort_param == "avg":
        user_list.sort(key=lambda u: u.average_test_score)
    elif sort_param == "-questions":
        user_list.sort(key=lambda u: u.attempt_count, reverse=True)
    elif sort_param == "questions":
        user_list.sort(key=lambda u: u.attempt_count)
    elif sort_param == "-joined":
        user_list.sort(key=lambda u: u.date_joined, reverse=True)
    elif sort_param == "joined":
        user_list.sort(key=lambda u: u.date_joined)
    else:
        sort_param = "-xp"
        user_list.sort(key=lambda u: u.xp, reverse=True)

    paginator = Paginator(user_list, 25)
    page_obj = paginator.get_page(page_number)

    return render(request, "monitor/students.html", {
        "page_obj": page_obj,
        "students": page_obj.object_list,
        "paginator": paginator,
        "query": query,
        "mode_filter": mode_filter,
        "sort_param": sort_param,
        "hide_inactive": hide_inactive,
        "total_count": len(user_list),
        "total_all_filtered": total_all_filtered,
    })


@staff_member_required
def student_detail(request, public_id):
    student = get_object_or_404(
        User.objects.select_related("learning_stats", "aspirant_profile", "university_profile"),
        public_id=public_id,
        is_staff=False
    )

    attempts = student.attempts.select_related("question__topic__subject").order_by("-answered_at")
    total = attempts.count()
    correct = attempts.filter(is_correct=True).count()
    wrong = max(0, total - correct)
    student_accuracy = percentage(correct, total)

    subject_rows = attempts.values(
        "question__topic__subject__name", "question__topic__subject__slug"
    ).annotate(
        total=Count("id"),
        correct=Count("id", filter=Q(is_correct=True))
    ).order_by("question__topic__subject__position")

    for row in subject_rows:
        row["accuracy"] = percentage(row["correct"], row["total"])

    topic_rows = attempts.values(
        "question__topic__name", "question__topic__subject__name"
    ).annotate(
        total=Count("id"),
        correct=Count("id", filter=Q(is_correct=True))
    ).order_by("correct", "-total")[:12]

    for row in topic_rows:
        row["accuracy"] = percentage(row["correct"], row["total"])

    tests = user_test_analytics(student, include_recent=True)

    # Completed sessions split by track
    completed_sessions = list(verified_completed_sessions(student.practice_sessions.all()).order_by("-completed_at"))
    uni_sessions = [s for s in completed_sessions if s.track == "university"]
    asp_sessions = [s for s in completed_sessions if s.track != "university"]

    uni_courses_summary = {}
    for s in uni_sessions:
        code = s.course_code or "ANA 201"
        if code not in uni_courses_summary:
            uni_courses_summary[code] = {"code": code, "tests": 0, "total_q": 0, "correct_q": 0, "topics": set()}
        uni_courses_summary[code]["tests"] += 1
        uni_courses_summary[code]["total_q"] += s.verified_answer_count
        uni_courses_summary[code]["correct_q"] += s.verified_correct_count
        if s.topic_title:
            uni_courses_summary[code]["topics"].add(s.topic_title)

    for item in uni_courses_summary.values():
        item["accuracy"] = percentage(item["correct_q"], item["total_q"])
        item["topics_count"] = len(item["topics"])

    uni_courses_list = list(uni_courses_summary.values())

    # The attempt rows already include verified answers from both tracks.
    # Adding university session aggregates here would count those answers twice.

    # Access summary & active grants
    access_summary = CourseAccess.get_user_access_summary(student)
    all_grants = student.course_accesses.select_related("granted_by_user").order_by("-created_at")

    # Payment transactions for this student
    transactions = PaymentTransaction.objects.filter(user=student).order_by("-created_at")[:10]

    # Student Charts Data
    subject_chart_labels = [row["question__topic__subject__name"] for row in subject_rows[:8]]
    subject_chart_accuracy = [row["accuracy"] for row in subject_rows[:8]]

    recent_test_scores = []
    recent_test_labels = []
    for idx, t in enumerate(reversed(tests.get("recent_tests", [])[:10])):
        recent_test_scores.append(t["score"])
        recent_test_labels.append(f"Test #{idx + 1}")

    chart_pie_labels = ["Correct Answers", "Incorrect Answers"]
    chart_pie_data = [correct, wrong]

    plan_config = PlanConfig.get_solo()

    context = {
        "student": student,
        "total": total,
        "correct": correct,
        "wrong": wrong,
        "accuracy": student_accuracy,
        "tests": tests,
        "uni_courses_list": uni_courses_list,
        "uni_sessions": uni_sessions,
        "asp_sessions": asp_sessions,
        "subject_rows": subject_rows,
        "topic_rows": topic_rows,
        "recent_attempts": attempts[:15],
        "recent_events": student.activity_events.all().order_by("-created_at")[:15],
        "access_summary": access_summary,
        "all_grants": all_grants,
        "transactions": transactions,
        "plan_config": plan_config,
        "university_courses": Subject.objects.filter(track=Subject.Track.UNIVERSITY, is_active=True).exclude(code="").order_by("position", "code"),
        # JSON chart data
        "chart_subject_labels": json.dumps(subject_chart_labels),
        "chart_subject_accuracy": json.dumps(subject_chart_accuracy),
        "chart_test_labels": json.dumps(recent_test_labels),
        "chart_test_scores": json.dumps(recent_test_scores),
        "chart_pie_labels": json.dumps(chart_pie_labels),
        "chart_pie_data": json.dumps(chart_pie_data),
    }
    return render(request, "monitor/student_detail.html", context)


# ─── Student Access Management Actions ──────────────────────────────────────

@staff_member_required
@require_POST
def revoke_student_access(request, public_id):
    student = get_object_or_404(User, public_id=public_id, is_staff=False)
    access_id = request.POST.get("access_id")

    if access_id:
        grant = CourseAccess.objects.filter(id=access_id, user=student).first()
        if grant:
            grant.is_active = False
            grant.save(update_fields=["is_active"])
            MonetizationEvent.objects.create(
                user=student,
                event_name="admin_access_revoked",
                metadata={"access_id": grant.id, "access_type": grant.access_type, "course_code": grant.course_code, "staff": request.user.username, "reason": grant.admin_note},
            )
    else:
        # Revoke all active
        grants = list(CourseAccess.objects.filter(user=student, is_active=True).values("id", "access_type", "course_code", "admin_note"))
        CourseAccess.objects.filter(user=student, is_active=True).update(is_active=False)
        if grants:
            MonetizationEvent.objects.create(
                user=student,
                event_name="admin_access_revoked",
                metadata={"access_ids": [grant["id"] for grant in grants], "staff": request.user.username, "reason": "All active access revoked from student monitor."},
            )

    messages.warning(request, f"Course access revoked for {student.username}.")
    return redirect("monitor:student-detail", public_id=student.public_id)


@staff_member_required
@require_POST
def grant_student_access(request, public_id):
    student = get_object_or_404(User, public_id=public_id, is_staff=False)
    if not is_university_user(student):
        messages.error(request, "Manual course access is available only for university students.")
        return redirect("monitor:student-detail", public_id=student.public_id)

    access_type = request.POST.get("access_type", "").strip()
    reason = request.POST.get("reason", "").strip()
    course_codes = [value.strip().upper() for value in request.POST.getlist("course_codes") if value.strip()]
    expires_value = request.POST.get("expires_at", "").strip()
    config = PlanConfig.get_solo()
    if not reason:
        messages.error(request, "A reason is required for every manual access grant.")
        return redirect("monitor:student-detail", public_id=student.public_id)
    if access_type == CourseAccess.AccessType.ALL_ACCESS:
        targets = [(CourseAccess.AccessType.ALL_ACCESS, "all")]
    elif access_type == CourseAccess.AccessType.SINGLE_COURSE:
        valid_codes = set(Subject.objects.filter(
            track=Subject.Track.UNIVERSITY, is_active=True, code__in=course_codes,
        ).values_list("code", flat=True))
        if not valid_codes:
            messages.error(request, "Select at least one valid university course.")
            return redirect("monitor:student-detail", public_id=student.public_id)
        targets = [(CourseAccess.AccessType.SINGLE_COURSE, code) for code in sorted(valid_codes)]
    else:
        messages.error(request, "Choose full access or one or more courses.")
        return redirect("monitor:student-detail", public_id=student.public_id)

    try:
        if expires_value:
            expires = datetime.strptime(expires_value, "%Y-%m-%d")
            expires_at = timezone.make_aware(expires.replace(hour=23, minute=59, second=59, microsecond=999999))
        else:
            expires_at = timezone.now() + timedelta(days=30)
        if expires_at <= timezone.now():
            raise ValueError("Expiry must be in the future.")
    except ValueError as error:
        messages.error(request, str(error) or "Enter a valid expiry date.")
        return redirect("monitor:student-detail", public_id=student.public_id)

    with transaction.atomic():
        for grant_type, course_code in targets:
            reference = f"admin_{uuid.uuid4().hex}"
            CourseAccess.objects.create(
                user=student,
                access_type=grant_type,
                course_code=course_code,
                starts_at=timezone.now(),
                expires_at=expires_at,
                is_active=True,
                granted_by=CourseAccess.GrantedBy.ADMIN_MANUAL,
                granted_by_user=request.user,
                admin_note=reason,
                reference=reference,
            )
        MonetizationEvent.objects.create(
            user=student,
            event_name="admin_access_granted",
            metadata={"access_type": access_type, "courses": [code for _, code in targets], "expires_at": expires_at.isoformat(), "reason": reason, "granted_by": request.user.username},
        )
    messages.success(request, f"Granted {len(targets)} audited access entitlement(s) to {student.username} through {expires_at:%d %b %Y}.")
    return redirect("monitor:student-detail", public_id=student.public_id)


# ─── Monetization & Access Hub ──────────────────────────────────────────────

@staff_member_required
def monetization_hub(request):
    plan_config = PlanConfig.get_solo()

    now_dt = timezone.now()
    university_users = User.objects.filter(is_staff=False).filter(
        Q(user_type="university") | Q(active_mode="university") | Q(university_profile__isnull=False)
    ).distinct()
    active_grants_qs = CourseAccess.objects.filter(
        user__in=university_users,
        is_active=True,
        access_type__in=(CourseAccess.AccessType.ALL_ACCESS, CourseAccess.AccessType.SINGLE_COURSE),
        granted_by__in=(CourseAccess.GrantedBy.PAYMENT, CourseAccess.GrantedBy.ADMIN_MANUAL),
        starts_at__lte=now_dt, expires_at__gte=now_dt,
    )
    active_grants = active_grants_qs.select_related("user", "granted_by_user").order_by("-created_at")[:80]
    recent_transactions = PaymentTransaction.objects.select_related("user", "discount_code", "partner_organization").all().order_by("-created_at")[:30]

    # Stats
    successful_payments = PaymentTransaction.objects.filter(status=PaymentTransaction.Status.SUCCESS)
    revenue_totals = successful_payments.aggregate(gross=Sum("amount"), partner_commission=Sum("partner_commission_amount"))
    total_revenue = revenue_totals["gross"] or 0
    partner_commission_total = revenue_totals["partner_commission"] or 0
    all_access_active = active_grants_qs.filter(access_type=CourseAccess.AccessType.ALL_ACCESS).count()
    single_active = active_grants_qs.filter(access_type=CourseAccess.AccessType.SINGLE_COURSE).values("user_id").distinct().count()
    paid_ids = active_grants_qs.filter(access_type=CourseAccess.AccessType.ALL_ACCESS).values("user_id").distinct()
    limited_count = count_limited_users(university_users, paid_ids, now_dt)
    sample_count = max(0, university_users.count() - active_grants_qs.filter(user__in=university_users).values("user_id").distinct().count() - limited_count)

    context = {
        "plan_config": plan_config,
        "active_grants": active_grants,
        "recent_transactions": recent_transactions,
        "total_revenue": total_revenue,
        "partner_commission_total": partner_commission_total,
        "seomtorch_net_revenue": max(0, total_revenue - partner_commission_total),
        "all_access_active": all_access_active,
        "single_active": single_active,
        "limited_count": limited_count,
        "sample_count": sample_count,
        "discount_codes": DiscountCode.objects.select_related("partner_organization").order_by("-created_at")[:100],
        "partner_organizations": PartnerOrganization.objects.filter(is_active=True).order_by("name"),
        "partner_count": PartnerOrganization.objects.filter(is_active=True).count(),
    }
    return render(request, "monitor/monetization.html", context)


@staff_member_required
@require_POST
def update_pricing(request):
    config = PlanConfig.get_solo()
    try:
        monthly_price = int(request.POST.get("monthly_price", config.monthly_price))
        quarterly_price = int(request.POST.get("quarterly_price", config.quarterly_price))
        if monthly_price < 1 or quarterly_price < 1:
            raise ValueError("Both subscription prices must be greater than zero.")
        config.monthly_price = monthly_price
        config.quarterly_price = quarterly_price
        semester_end_str = request.POST.get("semester_end_date", "").strip()
        if semester_end_str:
            semester_end = datetime.strptime(semester_end_str, "%Y-%m-%d")
            config.semester_end_date = timezone.make_aware(semester_end.replace(hour=23, minute=59, second=59, microsecond=999999))

        access_days_str = request.POST.get("limited_access_days", "").strip()
        if access_days_str:
            access_days = int(access_days_str)
            if not 1 <= access_days <= 365:
                raise ValueError("Limited-access duration must be between 1 and 365 days.")
            config.limited_access_days = access_days

        pk = request.POST.get("paystack_public_key", "").strip()
        sk = request.POST.get("paystack_secret_key", "").strip()
        if pk:
            config.paystack_public_key = pk
        if sk and not sk.startswith("••••"):
            config.paystack_secret_key = sk

        # Pricing must not overwrite a simultaneous shield change or purchase count.
        config.save(update_fields=("monthly_price", "quarterly_price", "semester_end_date", "limited_access_days", "paystack_public_key", "paystack_secret_key", "updated_at"))
        messages.success(request, f"Pricing saved: Monthly (30d) ₦{config.monthly_price:,}; 3-Month (90d) ₦{config.quarterly_price:,}. Existing and pending transactions are unchanged.")
    except Exception as e:
        messages.error(request, f"Error saving pricing settings: {e}")

    return redirect("monitor:monetization")


@staff_member_required
@require_POST
def toggle_screenshot_protection(request):
    enabled = request.POST.get("enabled")
    if enabled not in {"true", "false"}:
        messages.error(request, "Choose a content protection setting and try again.")
        return redirect("monitor:account-security")
    config = PlanConfig.get_solo()
    config.screenshot_protection_enabled = enabled == "true"
    config.save(update_fields=["screenshot_protection_enabled"])
    if config.screenshot_protection_enabled:
        messages.success(request, "Screenshot & content shield is enabled. Browser deterrents and student watermarks are active.")
    else:
        messages.warning(request, "Screenshot protection is now DISABLED. You can now freely take app screenshots.")
    return redirect("monitor:account-security")


@staff_member_required
@require_POST
def quick_revoke_access(request, access_id):
    grant = get_object_or_404(CourseAccess, id=access_id)
    grant.is_active = False
    grant.save(update_fields=["is_active"])
    MonetizationEvent.objects.create(
        user=grant.user,
        event_name="admin_access_revoked",
        metadata={"access_id": grant.id, "access_type": grant.access_type, "course_code": grant.course_code, "staff": request.user.username, "reason": grant.admin_note},
    )
    messages.warning(request, f"Access grant #{access_id} for {grant.user.username} revoked.")
    return redirect("monitor:monetization")


@staff_member_required
@require_POST
@transaction.atomic
def verify_transaction_manual(request, reference):
    tx = get_object_or_404(PaymentTransaction.objects.select_for_update().select_related("discount_code"), reference=reference)
    config = PlanConfig.get_solo()

    if tx.access_type not in PaymentTransaction.ALL_VALID_PLANS or tx.amount < 1 or not is_university_user(tx.user):
        messages.error(request, "Only a valid university access transaction can be confirmed here.")
        return redirect("monitor:monetization")

    if tx.status == PaymentTransaction.Status.SUCCESS:
        messages.info(request, f"Transaction {reference} is already marked as successful.")
        return redirect("monitor:monetization")

    tx.status = PaymentTransaction.Status.SUCCESS
    tx.paid_at = timezone.now()
    tx.gateway_response = {"note": f"Manually verified by admin {request.user.username}"}
    tx.save(update_fields=["status", "paid_at", "gateway_response"])
    grant_access_for_transaction(tx, config=config)
    if tx.discount_code_id:
        DiscountCode.objects.filter(pk=tx.discount_code_id).update(times_used=models.F("times_used") + 1)
    partner_id = tx.partner_organization_id or (tx.discount_code.partner_organization_id if tx.discount_code_id else None)
    if partner_id:
        PartnerStudentMembership.objects.get_or_create(
            user=tx.user,
            defaults={
                "organization_id": partner_id,
                "discount_code": tx.discount_code if tx.discount_code_id else None,
                "attribution_source": tx.partner_attribution_source or PartnerStudentMembership.AttributionSource.DISCOUNT_CODE,
            },
        )

    messages.success(request, f"Transaction {reference} verified and course access unlocked for {tx.user.username}!")
    return redirect("monitor:monetization")


@staff_member_required
@require_POST
def create_discount_code(request):
    code = request.POST.get("code", "").strip().upper()
    label = request.POST.get("label", "").strip()
    target_plan = request.POST.get("target_plan", "").strip()
    organization_id = request.POST.get("partner_organization", "").strip()
    config = PlanConfig.get_solo()
    allowed_plans = {DiscountCode.PlanType.ALL_PLANS, DiscountCode.PlanType.MONTHLY, DiscountCode.PlanType.QUARTERLY}
    if not code or not label or target_plan not in allowed_plans:
        messages.error(request, "Enter a code, label, and valid plan type.")
        return redirect("monitor:monetization")
    try:
        percent_raw = request.POST.get("discount_percent", "").strip()
        price_raw = request.POST.get("discounted_price", "").strip()
        discount_percent = int(percent_raw) if percent_raw else 0
        discounted_price = int(price_raw) if price_raw else 0

        if discount_percent > 0:
            if not 1 <= discount_percent <= 99:
                raise ValueError("Percentage discount must be between 1% and 99%.")
            discounted_price = 0
        else:
            if target_plan == DiscountCode.PlanType.ALL_PLANS:
                raise ValueError("Percentage discount is required when applying a code to both Monthly and 3-Month plans.")
            base_price = config.price_for_plan(target_plan)
            if discounted_price <= 0 or discounted_price >= base_price:
                raise ValueError("The code's final price must be at least ₦1 and lower than the selected plan price.")
        max_uses = request.POST.get("max_uses", "").strip()
        max_uses = int(max_uses) if max_uses else None
        if max_uses is not None and max_uses < 1:
            raise ValueError("Use limit must be at least one, or left blank for unlimited use.")
        expires_at = None
        expiry_value = request.POST.get("expires_at", "").strip()
        if expiry_value:
            expiry = datetime.strptime(expiry_value, "%Y-%m-%d")
            expires_at = timezone.make_aware(expiry.replace(hour=23, minute=59, second=59, microsecond=999999))
        organization = get_object_or_404(PartnerOrganization, pk=organization_id, is_active=True) if organization_id else None
        discount = DiscountCode(
            code=code, label=label, target_plan=target_plan,
            discount_percent=discount_percent, discounted_price=discounted_price,
            max_uses=max_uses, expires_at=expires_at,
            partner_organization=organization, is_active=True,
        )
        discount.full_clean()
        discount.save()
    except (ValueError, ValidationError) as error:
        messages.error(request, str(error) or "Could not create this discount code.")
        return redirect("monitor:monetization")
    except IntegrityError:
        messages.error(request, "That code already exists. Choose a different code.")
        return redirect("monitor:monetization")
    summary = f"{discount.discount_percent}% off" if discount.discount_percent else f"₦{discount.discounted_price:,}"
    messages.success(request, f"Discount code {discount.code} created ({summary}).")
    return redirect("monitor:monetization")


@staff_member_required
@require_POST
def toggle_discount_code(request, code_id):
    discount = get_object_or_404(DiscountCode, pk=code_id)
    discount.is_active = not discount.is_active
    discount.save(update_fields=["is_active"])
    messages.success(request, f"{discount.code} is now {'active' if discount.is_active else 'inactive'}.")
    return redirect("monitor:monetization")


@staff_member_required
def partners_hub(request):
    from django.conf import settings
    organizations = list(PartnerOrganization.objects.prefetch_related("discount_codes").annotate(
        student_count=Count("students", distinct=True),
        admin_count=Count("admins", filter=Q(admins__is_active=True), distinct=True),
    ).order_by("name"))
    for organization in organizations:
        organization.affiliate_url = f"{settings.FRONTEND_URL}/register?partner={organization.slug}"
        organization.recent_students = PartnerStudentMembership.objects.filter(
            organization=organization,
        ).select_related("user").order_by("-linked_at")[:6]
    context = {
        "organizations": organizations,
        "university_users": User.objects.filter(is_staff=False).filter(
            Q(user_type="university") | Q(active_mode="university") | Q(university_profile__isnull=False)
        ).order_by("username"),
    }
    return render(request, "monitor/partners.html", context)


@staff_member_required
@require_POST
def create_partner_organization(request):
    name = request.POST.get("name", "").strip()
    contact_email = request.POST.get("contact_email", "").strip().lower()
    commission_percent = Decimal("0")
    commission_amount = 0
    try:
        if "commission_percent" in request.POST and request.POST.get("commission_percent", "").strip() != "":
            commission_percent = Decimal(request.POST.get("commission_percent", "").strip())
            if commission_percent < 0 or commission_percent > 100:
                raise ValueError
        elif "commission_amount" in request.POST and request.POST.get("commission_amount", "").strip() != "":
            commission_amount = int(request.POST.get("commission_amount", ""))
            if commission_amount < 0:
                raise ValueError
    except (TypeError, ValueError, InvalidOperation):
        messages.error(request, "Enter a valid commission percentage between 0 and 100.")
        return redirect("monitor:partners")
    if not name:
        messages.error(request, "Enter the institute name.")
        return redirect("monitor:partners")
    base_slug = slugify(request.POST.get("slug", "").strip() or name)[:190] or f"partner-{uuid.uuid4().hex[:8]}"
    slug = base_slug
    suffix = 2
    while PartnerOrganization.objects.filter(slug=slug).exists():
        slug = f"{base_slug[:185]}-{suffix}"
        suffix += 1
    try:
        organization = PartnerOrganization.objects.create(
            name=name, slug=slug, contact_email=contact_email,
            commission_percent=commission_percent, commission_amount=commission_amount,
        )
    except IntegrityError:
        messages.error(request, "An institute with that name already exists.")
        return redirect("monitor:partners")
    MonetizationEvent.objects.create(
        user=request.user,
        event_name="partner_organization_created",
        metadata={
            "organization_id": organization.pk,
            "organization_name": organization.name,
            "organization_slug": organization.slug,
            "commission_percent": str(organization.commission_percent),
            "commission_amount": organization.commission_amount,
            "staff": request.user.username,
        },
    )
    messages.success(request, f"{organization.name} is ready. Its registration referral link is active.")
    return redirect("monitor:partners")


@staff_member_required
@require_POST
def update_partner_commission(request, organization_id):
    organization = get_object_or_404(PartnerOrganization, pk=organization_id)
    if "commission_percent" in request.POST and request.POST.get("commission_percent", "").strip() != "":
        try:
            commission_percent = Decimal(request.POST.get("commission_percent", "").strip())
            if commission_percent < 0 or commission_percent > 100:
                raise ValueError
        except (TypeError, ValueError, InvalidOperation):
            messages.error(request, "Enter a valid commission percentage between 0 and 100.")
            return redirect("monitor:partners")
        previous_percent = str(organization.commission_percent)
        organization.commission_percent = commission_percent
        organization.save(update_fields=["commission_percent"])
        MonetizationEvent.objects.create(
            user=request.user,
            event_name="partner_commission_rate_updated",
            metadata={
                "organization_id": organization.pk,
                "organization_name": organization.name,
                "previous_percent": previous_percent,
                "new_percent": str(commission_percent),
                "staff": request.user.username,
            },
        )
        messages.success(request, f"{organization.name}'s commission rate is now {commission_percent}% per payment. Existing transaction reports are unchanged.")
        return redirect("monitor:partners")

    try:
        commission_amount = int(request.POST.get("commission_amount", ""))
        if commission_amount < 0:
            raise ValueError
    except (TypeError, ValueError):
        messages.error(request, "Enter a valid commission percentage between 0 and 100.")
        return redirect("monitor:partners")
    previous_amount = organization.commission_amount
    organization.commission_amount = commission_amount
    organization.save(update_fields=["commission_amount"])
    MonetizationEvent.objects.create(
        user=request.user,
        event_name="partner_commission_rate_updated",
        metadata={
            "organization_id": organization.pk,
            "organization_name": organization.name,
            "previous_amount": previous_amount,
            "new_amount": commission_amount,
            "staff": request.user.username,
        },
    )
    messages.success(request, f"{organization.name}'s commission is now ₦{commission_amount:,} per payment. Existing transaction reports are unchanged.")
    return redirect("monitor:partners")


@staff_member_required
def partner_monthly_report(request):
    organizations = PartnerOrganization.objects.order_by("name")
    now = timezone.localtime()
    try:
        year = int(request.GET.get("year", now.year))
        month = int(request.GET.get("month", now.month))
        if not (2000 <= year <= 2200 and 1 <= month <= 12):
            raise ValueError
    except (TypeError, ValueError):
        year, month = now.year, now.month
        messages.error(request, "Choose a valid report month.")
    organization_id = request.GET.get("organization", "").strip()
    organization = get_object_or_404(PartnerOrganization, pk=organization_id) if organization_id else None
    start = timezone.make_aware(datetime(year, month, 1))
    next_year = year + (1 if month == 12 else 0)
    next_month = 1 if month == 12 else month + 1
    end = timezone.make_aware(datetime(next_year, next_month, 1))
    payments = PaymentTransaction.objects.filter(
        status=PaymentTransaction.Status.SUCCESS,
        paid_at__gte=start,
        paid_at__lt=end,
        partner_organization__isnull=False,
    ).select_related("user", "partner_organization").order_by("paid_at", "reference")
    if organization:
        payments = payments.filter(partner_organization=organization)
    totals = payments.aggregate(gross=Sum("amount"), commission=Sum("partner_commission_amount"))
    gross = totals["gross"] or 0
    commission = totals["commission"] or 0
    payment_rows = list(payments)
    for payment in payment_rows:
        payment.partner_net = max(0, payment.amount - payment.partner_commission_amount)
    if request.GET.get("export") == "csv":
        response = HttpResponse(content_type="text/csv; charset=utf-8")
        org_part = organization.slug if organization else "all-partners"
        response["Content-Disposition"] = f'attachment; filename="seomtorch-partner-{org_part}-{year}-{month:02d}.csv"'
        writer = csv.writer(response)
        writer.writerow(["Report status", "Draft — accrued commission, not a payout confirmation"])
        writer.writerow(["Institute", "Paid at", "Reference", "Student ID", "Amount NGN", "Commission NGN", "Seomtorch net NGN", "Purchase type", "Course"])
        for tx in payment_rows:
            writer.writerow([
                tx.partner_organization.name, timezone.localtime(tx.paid_at).isoformat(), tx.reference,
                tx.user.public_id, tx.amount, tx.partner_commission_amount,
                max(0, tx.amount - tx.partner_commission_amount), tx.get_access_type_display(), tx.course_code,
            ])
        return response
    context = {
        "organizations": organizations,
        "organization": organization,
        "year": year,
        "month": month,
        "gross_revenue": gross,
        "commission_total": commission,
        "seomtorch_net": max(0, gross - commission),
        "payment_count": len(payment_rows),
        "payments": payment_rows,
    }
    return render(request, "monitor/partner_report.html", context)


@staff_member_required
@require_POST
def assign_partner_admin(request):
    organization = get_object_or_404(PartnerOrganization, pk=request.POST.get("organization_id"), is_active=True)
    email = request.POST.get("email", "").strip().lower()
    admin_user = User.objects.filter(email__iexact=email, is_active=True).first()
    if not admin_user:
        messages.error(request, "No active Seomtorch account has that email. Ask the person to register first, then assign their account here.")
        return redirect("monitor:partners")
    membership, created = PartnerAdminMembership.objects.update_or_create(
        organization=organization, user=admin_user,
        defaults={"is_active": True, "invited_by": request.user},
    )
    messages.success(request, f"Partner portal access {'granted' if created else 'restored'} for {admin_user.username} at {organization.name}.")
    return redirect("monitor:partners")


@staff_member_required
@require_POST
def reassign_partner_student(request, membership_id):
    membership = get_object_or_404(PartnerStudentMembership, pk=membership_id)
    organization = get_object_or_404(PartnerOrganization, pk=request.POST.get("organization_id"), is_active=True)
    previous_name = membership.organization.name
    membership.organization = organization
    membership.attribution_source = PartnerStudentMembership.AttributionSource.STAFF_REASSIGNED
    membership.discount_code = None
    membership.save(update_fields=["organization", "attribution_source", "discount_code"])
    MonetizationEvent.objects.create(
        user=membership.user,
        event_name="partner_affiliation_reassigned",
        metadata={"from": previous_name, "to": organization.name, "staff": request.user.username},
    )
    messages.success(request, f"{membership.user.username}'s affiliation was moved to {organization.name}.")
    return redirect("monitor:partners")


# ─── Questions Management ───────────────────────────────────────────────────

@staff_member_required
def questions_list(request):
    q_search = request.GET.get("q", "").strip()
    subject_filter = request.GET.get("subject", "").strip()
    status_filter = request.GET.get("status", "").strip()

    questions = Question.objects.select_related("topic__subject").order_by("-created_at")

    if q_search:
        questions = questions.filter(
            Q(text__icontains=q_search) | Q(external_id__icontains=q_search) | Q(explanation__icontains=q_search)
        )
    if subject_filter:
        questions = questions.filter(topic__subject__slug=subject_filter)
    if status_filter:
        questions = questions.filter(explanation_status=status_filter)

    total_count = Question.objects.count()
    reviewed_count = Question.objects.filter(explanation_status=Question.ExplanationStatus.REVIEWED).count()
    pending_count = total_count - reviewed_count

    subjects = Subject.objects.filter(is_active=True)

    return render(request, "monitor/questions_list.html", {
        "questions": questions[:150],
        "total_count": total_count,
        "reviewed_count": reviewed_count,
        "pending_count": pending_count,
        "coverage_pct": percentage(reviewed_count, total_count),
        "subjects": subjects,
        "q_search": q_search,
        "subject_filter": subject_filter,
        "status_filter": status_filter,
    })


@staff_member_required
@require_http_methods(["GET", "POST"])
def add_question(request):
    subjects = Subject.objects.filter(is_active=True).prefetch_related("topics")

    if request.method == "POST":
        subject_id = request.POST.get("subject_id")
        topic_id = request.POST.get("topic_id")
        new_topic_name = request.POST.get("new_topic_name", "").strip()
        text = request.POST.get("text", "").strip()
        opt_a = request.POST.get("option_a", "").strip()
        opt_b = request.POST.get("option_b", "").strip()
        opt_c = request.POST.get("option_c", "").strip()
        opt_d = request.POST.get("option_d", "").strip()
        correct_idx_str = request.POST.get("correct_option", "0").strip()
        explanation = request.POST.get("explanation", "").strip()
        difficulty = request.POST.get("difficulty", "standard").strip()
        source = request.POST.get("source", "").strip()
        year_str = request.POST.get("question_year", "").strip()

        if not text or not opt_a or not opt_b or not opt_c or not opt_d:
            messages.error(request, "Question text and all four options (A, B, C, D) are required.")
            return render(request, "monitor/question_add.html", {"subjects": subjects})

        subject = get_object_or_404(Subject, id=subject_id)

        # Handle Topic
        if new_topic_name:
            slug = new_topic_name.lower().replace(" ", "-").replace("/", "-")[:50]
            topic, _ = Topic.objects.get_or_create(subject=subject, slug=slug, defaults={"name": new_topic_name})
        elif topic_id:
            topic = get_object_or_404(Topic, id=topic_id, subject=subject)
        else:
            # Fallback to subject's first topic or create a general topic
            topic = subject.topics.first()
            if not topic:
                topic = Topic.objects.create(subject=subject, slug="general", name="General")

        try:
            correct_index = int(correct_idx_str)
        except ValueError:
            correct_index = 0

        question_year = int(year_str) if year_str.isdigit() else None
        external_id = f"{subject.slug[:4]}-{topic.slug[:6]}-{uuid.uuid4().hex[:6]}"

        question = Question.objects.create(
            external_id=external_id,
            topic=topic,
            text=text,
            options=[opt_a, opt_b, opt_c, opt_d],
            correct_index=correct_index,
            explanation=explanation,
            explanation_status=Question.ExplanationStatus.REVIEWED if explanation else Question.ExplanationStatus.MISSING,
            difficulty=difficulty,
            source=source,
            question_year=question_year,
            is_active=True,
        )

        messages.success(request, f"Question added successfully! External ID: {question.external_id}")
        if request.POST.get("save_and_add_another"):
            return redirect("monitor:add-question")
        return redirect("monitor:questions")

    return render(request, "monitor/question_add.html", {"subjects": subjects})


# ─── Subjects & CSV Export ──────────────────────────────────────────────────

@staff_member_required
def subject_detail(request, slug):
    subject = get_object_or_404(Subject, slug=slug)
    attempts = Attempt.objects.filter(question__topic__subject=subject)
    total = attempts.count()
    correct = attempts.filter(is_correct=True).count()
    topics = subject.topics.annotate(
        total_attempts=Count("questions__attempts"),
        correct_attempts=Count("questions__attempts", filter=Q(questions__attempts__is_correct=True)),
        student_count=Count("questions__attempts__user", distinct=True)
    )
    for topic in topics:
        topic.accuracy = percentage(topic.correct_attempts, topic.total_attempts)
    difficult = Question.objects.filter(topic__subject=subject, attempts__isnull=False).annotate(
        total_attempts=Count("attempts"),
        correct_attempts=Count("attempts", filter=Q(attempts__is_correct=True))
    ).order_by("correct_attempts", "-total_attempts")[:12]
    for question in difficult:
        question.accuracy = percentage(question.correct_attempts, question.total_attempts)
    tests = session_analytics(PracticeSession.objects.filter(subject=subject))
    active_questions = Question.objects.filter(topic__subject=subject, is_active=True)
    question_count = active_questions.count()
    reviewed_count = active_questions.filter(explanation_status=Question.ExplanationStatus.REVIEWED).count()
    pending_count = question_count - reviewed_count
    return render(request, "monitor/subject_detail.html", {
        "subject": subject,
        "total": total,
        "accuracy": percentage(correct, total),
        "student_count": attempts.values("user_id").distinct().count(),
        "tests": tests,
        "topics": topics,
        "difficult": difficult,
        "question_count": question_count,
        "reviewed_count": reviewed_count,
        "pending_count": pending_count,
        "explanation_coverage": percentage(reviewed_count, question_count)
    })


@staff_member_required
@require_POST
@never_cache
def reset_student_password(request, public_id):
    student = get_object_or_404(User, public_id=public_id, is_staff=False)
    generated_password = temporary_password()
    student.set_password(generated_password)
    student.must_change_password = True
    student.save(update_fields=("password", "must_change_password"))
    Token.objects.filter(user=student).delete()
    AuthToken.objects.filter(user=student).delete()
    response = render(request, "monitor/password_reset_result.html", {
        "student": student, "temporary_password": generated_password
    })
    response["Cache-Control"] = "no-store, no-cache, must-revalidate, private"
    response["Pragma"] = "no-cache"
    return response


@staff_member_required
def export_students_csv(request):
    response = HttpResponse(content_type="text/csv")
    response["Content-Disposition"] = f'attachment; filename="seomtorch-students-{timezone.localdate()}.csv"'
    writer = csv.writer(response)
    writer.writerow([
        "Student ID", "Username", "Email", "Phone", "Gender", "Mode", "Target Exam / University",
        "Tests Taken", "Average Test Score %", "Best Test Score %", "Questions Answered",
        "Correct Answers", "Answer Accuracy %", "XP", "Level", "Current Streak", "Best Streak", "Joined"
    ])
    completed_tests = verified_completed_sessions().only(
        "user_id", "total_questions", "correct_answers"
    )
    users = User.objects.filter(is_staff=False).select_related(
        "learning_stats", "aspirant_profile", "university_profile"
    ).prefetch_related(
        Prefetch("practice_sessions", queryset=completed_tests, to_attr="completed_test_rows")
    ).annotate(
        attempt_count=Count("attempts"),
        correct_count=Count("attempts", filter=Q(attempts__is_correct=True))
    ).order_by("-date_joined")

    for user in users:
        total = user.attempt_count
        correct = user.correct_count
        accuracy = percentage(correct, total)
        stats = getattr(user, "learning_stats", None)
        scores = [percentage(item.verified_correct_count, item.total_questions) for item in user.completed_test_rows]

        academic_target = ""
        if user.active_mode == "university" and hasattr(user, "university_profile"):
            academic_target = f"{user.university_profile.university_name} ({user.university_profile.level}L {user.university_profile.department})"
        elif hasattr(user, "aspirant_profile"):
            academic_target = f"{user.aspirant_profile.get_exam_type_display()} {user.aspirant_profile.target_year}"

        writer.writerow([
            user.public_id, csv_safe(user.username), csv_safe(user.email), csv_safe(user.phone_number),
            user.get_gender_display() or "", user.active_mode, academic_target,
            len(scores), round(sum(scores) / len(scores)) if scores else 0, max(scores, default=0),
            total, correct, accuracy,
            stats.xp if stats else 0, stats.level if stats else 1,
            stats.live_current_streak if stats else 0, stats.best_streak if stats else 0,
            user.date_joined.strftime("%Y-%m-%d")
        ])
    return response


# ─── Question Flags & Reports ───────────────────────────────────────────────

@staff_member_required
def question_flags(request):
    status_filter = request.GET.get("status", "open")
    reports = QuestionReport.objects.select_related("question__topic__subject", "user").filter(
        status=status_filter
    ).order_by("-created_at")[:200]
    return render(request, "monitor/flags.html", {"reports": reports, "status_filter": status_filter})


@staff_member_required
@require_POST
def resolve_flag(request, report_id):
    report = get_object_or_404(QuestionReport, id=report_id)
    new_status = request.POST.get("status", "reviewed")
    if new_status in [c[0] for c in QuestionReport.Status.choices]:
        report.status = new_status
        report.save(update_fields=["status"])
        messages.success(request, f"Flag #{str(report_id)[:8]} marked as {new_status}.")
    return redirect("monitor:flags")
