import hashlib
import random
from datetime import datetime, time, timedelta

from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone

from .models import ActivityEvent, Attempt, DailyTask, PracticeSession, Subject, UserStats


def _lagos_day_bounds(today=None):
    today = today or timezone.localdate()
    day_start = timezone.make_aware(datetime.combine(today, time.min))
    day_end = day_start + timedelta(days=1)
    return today, day_start, day_end


def _select_daily_core_count(user, track, rng, today):
    """Shuffle daily core task count (1-6) weighted by study intensity and accuracy."""
    cutoff = timezone.make_aware(datetime.combine(today - timedelta(days=7), time.min))
    recent = user.attempts.filter(answered_at__gte=cutoff, question__topic__subject__track=track)
    recent_total = recent.count()
    recent_correct = recent.filter(is_correct=True).count() if recent_total else 0
    acc = (recent_correct / recent_total) if recent_total >= 10 else None
    stats = UserStats.objects.filter(user=user).first()
    streak = stats.live_current_streak if stats else 0

    if recent_total >= 80 or streak >= 5 or (acc is not None and acc >= 0.78 and recent_total >= 30):
        weights = [5, 10, 20, 25, 22, 18]
    elif recent_total >= 15 or streak >= 2:
        weights = [10, 18, 26, 24, 14, 8]
    else:
        weights = [22, 30, 24, 14, 6, 4]
    return rng.choices([1, 2, 3, 4, 5, 6], weights=weights, k=1)[0]


def _pick_aspirant_subject(user, rng, exclude_slugs=None):
    exclude_slugs = set(exclude_slugs or ())
    subjects = list(
        Subject.objects.filter(track=Subject.Track.ASPIRANT, is_active=True)
        .annotate(q_count=Count("topics__questions", filter=Q(topics__questions__is_active=True)))
        .filter(q_count__gte=10)
        .order_by("position")
    )
    candidates = [s for s in subjects if s.slug not in exclude_slugs] or subjects
    if not candidates:
        return None
    # Prefer subjects with lower historical accuracy or fewer attempts if available
    stats = {
        row["question__topic__subject__slug"]: row
        for row in user.attempts.filter(question__topic__subject__track=Subject.Track.ASPIRANT)
        .values("question__topic__subject__slug")
        .annotate(total=Count("id"), correct=Count("id", filter=Q(is_correct=True)))
    }
    scored = []
    for subj in candidates:
        row = stats.get(subj.slug)
        if not row or row["total"] < 5:
            weight = 3.0
        else:
            acc = row["correct"] / row["total"]
            weight = 4.0 if acc < 0.65 else 2.0 if acc < 0.8 else 1.0
        scored.append((subj, weight))
    chosen = rng.choices([s for s, _ in scored], weights=[w for _, w in scored], k=1)[0]
    return chosen


def _build_aspirant_core_specs(user, rng, count):
    heavy = count == 1
    q_target = 25 if heavy else 15
    c_target = 20 if heavy else 12
    acc_min = 80 if heavy else 75
    xp_scale = 15 if heavy else 0

    subj1 = _pick_aspirant_subject(user, rng)
    subj2 = _pick_aspirant_subject(user, rng, exclude_slugs=[subj1.slug] if subj1 else None)

    pool = []
    if subj1:
        pool.append({
            "task_code": "asp_subject_questions",
            "title": f"{subj1.name} Focus",
            "description": f"Answer {q_target} questions in {subj1.name} today.",
            "target_value": q_target,
            "reward_xp": 30 + xp_scale,
            "metadata": {"route": "practice", "subject": subj1.slug, "subject_name": subj1.name},
        })
    pool.extend([
        {
            "task_code": "asp_accuracy_session",
            "title": "Sharpshooter Session",
            "description": f"Finish a 15+ question practice session with at least {acc_min}% accuracy.",
            "target_value": 1,
            "reward_xp": 35 + xp_scale,
            "metadata": {"route": "practice", "min_questions": 15, "min_accuracy": acc_min},
        },
        {
            "task_code": "asp_timed_session",
            "title": "Timed Exam Drill",
            "description": "Complete a Timed Practice paper of at least 15 questions.",
            "target_value": 1,
            "reward_xp": 30 + xp_scale,
            "metadata": {"route": "practice", "mode": "timed", "min_questions": 15},
        },
        {
            "task_code": "asp_correct_answers",
            "title": "Precision Streak",
            "description": f"Answer {c_target} Aspirant questions correctly today.",
            "target_value": c_target,
            "reward_xp": 30 + xp_scale,
            "metadata": {"route": "practice"},
        },
        {
            "task_code": "asp_mixed_session",
            "title": "All-Subjects Warmup",
            "description": "Complete an All-Subjects practice session (15+ questions).",
            "target_value": 1,
            "reward_xp": 35 + xp_scale,
            "metadata": {"route": "practice", "subject": "all", "min_questions": 15},
        },
        {
            "task_code": "asp_sprint_combo",
            "title": "Sprint & Practise",
            "description": "Finish today's 5-Minute Sprint and answer 10 practice questions.",
            "target_value": 11,
            "reward_xp": 30 + xp_scale,
            "metadata": {"route": "daily-sprint"},
        },
    ])
    if subj2 and subj2 != subj1:
        pool.append({
            "task_code": "asp_secondary_subject",
            "title": f"{subj2.name} Drill",
            "description": f"Answer {max(10, q_target - 3)} questions in {subj2.name} today.",
            "target_value": max(10, q_target - 3),
            "reward_xp": 25 + xp_scale,
            "metadata": {"route": "practice", "subject": subj2.slug, "subject_name": subj2.name},
        })
        pool.append({
            "task_code": "asp_multi_subject",
            "title": "Balanced Study",
            "description": "Practise questions across 2 different Aspirant subjects today.",
            "target_value": 2,
            "reward_xp": 30 + xp_scale,
            "metadata": {"route": "practice"},
        })

    rng.shuffle(pool)
    return pool[:count]


def _build_university_core_specs(user, rng, count):
    heavy = count == 1
    q_target = 22 if heavy else 15
    c_target = 18 if heavy else 12
    notes_target = 4 if heavy else 3
    acc_min = 80 if heavy else 75
    xp_scale = 15 if heavy else 0

    pool = [
        {
            "task_code": "uni_track_questions",
            "title": "Departmental Practice",
            "description": f"Answer {q_target} university practice questions today.",
            "target_value": q_target,
            "reward_xp": 30 + xp_scale,
            "metadata": {"route": "university"},
        },
        {
            "task_code": "uni_note_blocks",
            "title": "Study Notes Immersion",
            "description": f"Read {notes_target} study note blocks in your course notebooks.",
            "target_value": notes_target,
            "reward_xp": 25 + xp_scale,
            "metadata": {"route": "university"},
        },
        {
            "task_code": "uni_accuracy_session",
            "title": "High-Yield Precision",
            "description": f"Complete a 10+ question university session with at least {acc_min}% accuracy.",
            "target_value": 1,
            "reward_xp": 35 + xp_scale,
            "metadata": {"route": "university", "min_questions": 10, "min_accuracy": acc_min},
        },
        {
            "task_code": "uni_timed_session",
            "title": "Timed Course Drill",
            "description": "Complete a Timed university practice session (10+ questions).",
            "target_value": 1,
            "reward_xp": 30 + xp_scale,
            "metadata": {"route": "university", "mode": "timed", "min_questions": 10},
        },
        {
            "task_code": "uni_recall_audio",
            "title": "Audio & Recall Study",
            "description": "Listen to 2 audio guides or check 2 recall guides in your notebooks.",
            "target_value": 2,
            "reward_xp": 25 + xp_scale,
            "metadata": {"route": "university"},
        },
        {
            "task_code": "uni_distinct_topics",
            "title": "Topic Explorer",
            "description": "Answer questions across 2 different university topics today.",
            "target_value": 2,
            "reward_xp": 35 + xp_scale,
            "metadata": {"route": "university"},
        },
        {
            "task_code": "uni_correct_answers",
            "title": "Mastery Streak",
            "description": f"Get {c_target} university answers correct today.",
            "target_value": c_target,
            "reward_xp": 35 + xp_scale,
            "metadata": {"route": "university"},
        },
    ]

    rng.shuffle(pool)
    return pool[:count]


def _snapshot_metrics(user, track, today, day_start, day_end):
    """Gather today's raw study counters for evaluating core and bonus tasks."""
    attempts_qs = Attempt.objects.filter(
        user=user,
        answered_at__gte=day_start,
        answered_at__lt=day_end,
        question__topic__subject__track=track,
    )
    total_attempts = attempts_qs.count()
    correct_attempts = attempts_qs.filter(is_correct=True).count()
    distinct_subjects = attempts_qs.values("question__topic__subject_id").distinct().count()
    distinct_topics = attempts_qs.values("question__topic_id").distinct().count()
    subject_counts = {
        row["question__topic__subject__slug"]: row["total"]
        for row in attempts_qs.values("question__topic__subject__slug").annotate(total=Count("id"))
    }

    sessions_qs = list(
        PracticeSession.objects.filter(
            user=user,
            track=track,
            status=PracticeSession.Status.COMPLETED,
            completed_at__gte=day_start,
            completed_at__lt=day_end,
        )
    )
    sprint_done = PracticeSession.objects.filter(
        user=user,
        mode=PracticeSession.Mode.DAILY,
        status=PracticeSession.Status.COMPLETED,
        completed_at__gte=day_start,
        completed_at__lt=day_end,
    ).exists()

    study_events = list(
        ActivityEvent.objects.filter(
            user=user,
            event_type=ActivityEvent.Type.STUDY_ACTIVITY,
            created_at__gte=day_start,
            created_at__lt=day_end,
        )
    )
    note_blocks = set()
    recall_audio = set()
    for ev in study_events:
        meta = ev.metadata or {}
        kind = meta.get("kind")
        key = str(meta.get("item_key") or ev.id)
        if kind == "note_block_read":
            note_blocks.add(key)
        elif kind in {"audio_played", "recall_checked"}:
            recall_audio.add(f"{kind}:{key}")

    return {
        "total_attempts": total_attempts,
        "correct_attempts": correct_attempts,
        "distinct_subjects": distinct_subjects,
        "distinct_topics": distinct_topics,
        "subject_counts": subject_counts,
        "sessions": sessions_qs,
        "sprint_done": sprint_done,
        "note_block_count": len(note_blocks),
        "recall_audio_count": len(recall_audio),
    }


def _compute_task_progress(task, metrics):
    code = task.task_code
    meta = task.metadata or {}
    baseline = int(meta.get("baseline") or 0)

    if code in {"asp_subject_questions", "asp_secondary_subject"}:
        slug = meta.get("subject", "")
        return min(task.target_value, metrics["subject_counts"].get(slug, 0))

    if code in {"asp_accuracy_session", "uni_accuracy_session", "bonus_accuracy_session"}:
        min_q = int(meta.get("min_questions") or 10)
        min_acc = int(meta.get("min_accuracy") or 75)
        qualifying = sum(1 for s in metrics["sessions"] if s.total_questions >= min_q and s.accuracy >= min_acc)
        return min(task.target_value, max(0, qualifying - baseline))

    if code in {"asp_timed_session", "uni_timed_session"}:
        min_q = int(meta.get("min_questions") or 10)
        qualifying = sum(1 for s in metrics["sessions"] if s.mode == PracticeSession.Mode.TIMED and s.total_questions >= min_q)
        return min(task.target_value, qualifying)

    if code == "asp_mixed_session":
        min_q = int(meta.get("min_questions") or 15)
        qualifying = sum(1 for s in metrics["sessions"] if s.subject_id is None and s.total_questions >= min_q)
        return min(task.target_value, qualifying)

    if code in {"asp_correct_answers", "uni_correct_answers", "bonus_correct_answers"}:
        return min(task.target_value, max(0, metrics["correct_attempts"] - baseline))

    if code == "asp_sprint_combo":
        sprint_pt = 1 if metrics["sprint_done"] else 0
        q_pts = min(10, metrics["total_attempts"])
        return min(task.target_value, sprint_pt + q_pts)

    if code == "asp_multi_subject":
        return min(task.target_value, metrics["distinct_subjects"])

    if code in {"uni_track_questions", "bonus_questions"}:
        return min(task.target_value, max(0, metrics["total_attempts"] - baseline))

    if code in {"uni_note_blocks", "bonus_note_blocks"}:
        return min(task.target_value, max(0, metrics["note_block_count"] - baseline))

    if code == "uni_recall_audio":
        return min(task.target_value, metrics["recall_audio_count"])

    if code == "uni_distinct_topics":
        return min(task.target_value, metrics["distinct_topics"])

    return task.progress_value


def _create_bonus_task(user, today, track, slot_index, metrics):
    bonus_num = max(1, slot_index - 2)
    rng = random.Random(hashlib.sha256(f"seomtorch-bonus-{today.isoformat()}-{user.public_id}-{track}-{slot_index}".encode()).hexdigest())

    if track == DailyTask.Track.ASPIRANT:
        options = [
            {
                "task_code": "bonus_questions",
                "title": f"Bonus Marathon #{bonus_num}",
                "description": f"Answer {12 + min(15, bonus_num * 3)} more Aspirant questions today.",
                "target_value": 12 + min(15, bonus_num * 3),
                "reward_xp": 30,
                "metadata": {"route": "practice", "baseline": metrics["total_attempts"]},
            },
            {
                "task_code": "bonus_correct_answers",
                "title": f"Bonus Streak #{bonus_num}",
                "description": f"Answer {10 + min(10, bonus_num * 2)} more Aspirant questions correctly.",
                "target_value": 10 + min(10, bonus_num * 2),
                "reward_xp": 35,
                "metadata": {"route": "practice", "baseline": metrics["correct_attempts"]},
            },
            {
                "task_code": "bonus_accuracy_session",
                "title": f"Bonus Mastery #{bonus_num}",
                "description": "Finish 1 more 15+ question session with at least 80% accuracy.",
                "target_value": 1,
                "reward_xp": 40,
                "metadata": {
                    "route": "practice",
                    "min_questions": 15,
                    "min_accuracy": 80,
                    "baseline": sum(1 for s in metrics["sessions"] if s.total_questions >= 15 and s.accuracy >= 80),
                },
            },
        ]
    else:
        options = [
            {
                "task_code": "bonus_questions",
                "title": f"Bonus Practice #{bonus_num}",
                "description": f"Answer {12 + min(12, bonus_num * 2)} more university questions today.",
                "target_value": 12 + min(12, bonus_num * 2),
                "reward_xp": 30,
                "metadata": {"route": "university", "baseline": metrics["total_attempts"]},
            },
            {
                "task_code": "bonus_note_blocks",
                "title": f"Bonus Study Notes #{bonus_num}",
                "description": "Read 3 more study note blocks in your notebooks.",
                "target_value": 3,
                "reward_xp": 25,
                "metadata": {"route": "university", "baseline": metrics["note_block_count"]},
            },
            {
                "task_code": "bonus_accuracy_session",
                "title": f"Bonus Precision #{bonus_num}",
                "description": "Finish 1 more 10+ question university session with at least 80% accuracy.",
                "target_value": 1,
                "reward_xp": 40,
                "metadata": {
                    "route": "university",
                    "min_questions": 10,
                    "min_accuracy": 80,
                    "baseline": sum(1 for s in metrics["sessions"] if s.total_questions >= 10 and s.accuracy >= 80),
                },
            },
        ]

    spec = options[(bonus_num - 1) % len(options)]
    return DailyTask.objects.create(
        user=user,
        study_date=today,
        track=track,
        slot_index=slot_index,
        is_bonus=True,
        task_code=spec["task_code"],
        title=spec["title"],
        description=spec["description"],
        target_value=spec["target_value"],
        reward_xp=spec["reward_xp"],
        metadata=spec["metadata"],
    )


def ensure_daily_tasks(user, track, today=None):
    today = today or timezone.localdate()
    if DailyTask.objects.filter(user=user, study_date=today, track=track).exists():
        return
    seed = hashlib.sha256(f"seomtorch-tasks-{today.isoformat()}-{user.public_id}-{track}".encode()).hexdigest()
    rng = random.Random(seed)
    # Shuffle between 1 and 6 core tasks weighted by recent study intensity & accuracy
    core_count = _select_daily_core_count(user, track, rng, today)
    specs = _build_aspirant_core_specs(user, rng, core_count) if track == DailyTask.Track.ASPIRANT else _build_university_core_specs(user, rng, core_count)
    DailyTask.objects.bulk_create([
        DailyTask(
            user=user,
            study_date=today,
            track=track,
            slot_index=idx,
            is_bonus=False,
            task_code=spec["task_code"],
            title=spec["title"],
            description=spec["description"],
            target_value=spec["target_value"],
            reward_xp=spec["reward_xp"],
            metadata=spec["metadata"],
        )
        for idx, spec in enumerate(specs)
    ])


def serialize_daily_task(task):
    return {
        "id": str(task.id),
        "slot_index": task.slot_index,
        "is_bonus": task.is_bonus,
        "task_code": task.task_code,
        "title": task.title,
        "description": task.description,
        "target": task.target_value,
        "progress": min(task.target_value, task.progress_value),
        "reward_xp": task.reward_xp,
        "completed": bool(task.completed_at),
        "xp_awarded": bool(task.xp_awarded_at),
        "metadata": task.metadata or {},
    }


@transaction.atomic
def evaluate_daily_tasks(user, track=None):
    """
    Ensure today's tasks exist for `track` (defaults to user.active_mode),
    recompute progress from server records, auto-claim XP for newly completed
    tasks, and spawn the next infinite bonus task when all current tasks finish.
    """
    track = track if track in {DailyTask.Track.ASPIRANT, DailyTask.Track.UNIVERSITY} else (
        DailyTask.Track.UNIVERSITY if getattr(user, "active_mode", "") == "university" else DailyTask.Track.ASPIRANT
    )
    today, day_start, day_end = _lagos_day_bounds()
    ensure_daily_tasks(user, track, today=today)

    tasks = list(
        DailyTask.objects.select_for_update()
        .filter(user=user, study_date=today, track=track)
        .order_by("slot_index")
    )
    metrics = _snapshot_metrics(user, track, today, day_start, day_end)
    now = timezone.now()
    newly_completed = []

    for task in tasks:
        if task.completed_at and task.xp_awarded_at:
            continue
        new_progress = _compute_task_progress(task, metrics)
        changed_fields = []
        if new_progress != task.progress_value:
            task.progress_value = new_progress
            changed_fields.append("progress_value")
        if new_progress >= task.target_value:
            if not task.completed_at:
                task.completed_at = now
                changed_fields.append("completed_at")
            if not task.xp_awarded_at:
                task.xp_awarded_at = now
                changed_fields.append("xp_awarded_at")
                newly_completed.append(task)
        if changed_fields:
            task.save(update_fields=changed_fields)

    for task in newly_completed:
        ActivityEvent.objects.create(
            user=user,
            event_type=ActivityEvent.Type.DAILY_TASK_COMPLETED,
            metadata={"task_id": str(task.id), "task_code": task.task_code, "track": track, "reward_xp": task.reward_xp},
        )

    # Spawn at most 1 bonus task per day once all core tasks are complete
    has_bonus = any(t.is_bonus for t in tasks)
    if tasks and not has_bonus and all(t.completed_at for t in tasks):
        next_slot = max(t.slot_index for t in tasks) + 1
        bonus = _create_bonus_task(user, today, track, next_slot, metrics)
        tasks.append(bonus)

    core_tasks = [t for t in tasks if not t.is_bonus]
    bonus_tasks = [t for t in tasks if t.is_bonus]
    all_completed = bool(tasks) and bool(bonus_tasks) and all(t.completed_at for t in tasks)

    return {
        "date": today.isoformat(),
        "track": track,
        "core_total": len(core_tasks),
        "core_completed": sum(1 for t in core_tasks if t.completed_at),
        "bonus_total": len(bonus_tasks),
        "bonus_completed": sum(1 for t in bonus_tasks if t.completed_at),
        "total_completed": sum(1 for t in tasks if t.completed_at),
        "all_completed": all_completed,
        "tasks": [serialize_daily_task(t) for t in tasks],
        "newly_completed": [serialize_daily_task(t) for t in newly_completed],
    }
