import uuid

from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APITestCase

from .badges import BADGE_CATALOG, evaluate_badges
from .daily_tasks import evaluate_daily_tasks
from .models import ActivityEvent, Attempt, DailyTask, PracticeSession, Question, Subject, Topic, UserStats


class DailyTasksApiTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        cls.user = get_user_model().objects.create_user(
            email="quests@example.com",
            username="queststudent",
            password="Password123!",
        )
        cls.token = Token.objects.create(user=cls.user)

        cls.asp_subj, _ = Subject.objects.get_or_create(
            slug="physics",
            defaults={"name": "Physics", "position": 1, "track": Subject.Track.ASPIRANT},
        )
        cls.asp_topic, _ = Topic.objects.get_or_create(
            subject=cls.asp_subj,
            slug="kinematics",
            defaults={"name": "Kinematics"},
        )
        cls.asp_questions = [
            Question(
                external_id=f"dt-asp-{i:03d}",
                topic=cls.asp_topic,
                text=f"Aspirant question {i}",
                options=["A", "B", "C", "D"],
                correct_index=0,
                explanation="Option A.",
            )
            for i in range(30)
        ]

        cls.uni_subj, _ = Subject.objects.get_or_create(
            slug="ana201",
            defaults={"name": "ANA 201", "position": 20, "track": Subject.Track.UNIVERSITY},
        )
        cls.uni_topic, _ = Topic.objects.get_or_create(
            subject=cls.uni_subj,
            slug="upper-limb",
            defaults={"name": "Upper Limb"},
        )
        cls.uni_questions = [
            Question(
                external_id=f"dt-uni-{i:03d}",
                topic=cls.uni_topic,
                text=f"University question {i}",
                options=["A", "B", "C", "D"],
                correct_index=0,
                explanation="Option A.",
            )
            for i in range(20)
        ]
        Question.objects.bulk_create(cls.asp_questions + cls.uni_questions)

    def setUp(self):
        self.client.credentials(HTTP_AUTHORIZATION=f"Token {self.token.key}")

    def test_tracks_are_separate_and_deterministic_between_1_and_6(self):
        self.assertEqual(len(BADGE_CATALOG), 50)
        asp = self.client.get("/api/daily-tasks/?track=aspirant")
        self.assertEqual(asp.status_code, 200)
        self.assertEqual(asp.data["track"], "aspirant")
        self.assertGreaterEqual(asp.data["core_total"], 1)
        self.assertLessEqual(asp.data["core_total"], 6)

        uni = self.client.get("/api/daily-tasks/?track=university")
        self.assertEqual(uni.status_code, 200)
        self.assertEqual(uni.data["track"], "university")
        self.assertGreaterEqual(uni.data["core_total"], 1)
        self.assertLessEqual(uni.data["core_total"], 6)

        # Calling again on the same day preserves exact core tasks rather than regenerating
        asp_again = self.client.get("/api/daily-tasks/?track=aspirant")
        self.assertEqual(
            [t["id"] for t in asp.data["tasks"]],
            [t["id"] for t in asp_again.data["tasks"]],
        )

    def test_note_study_events_deduplicate_and_auto_claim_xp_toward_level(self):
        today = timezone.localdate()
        DailyTask.objects.create(
            user=self.user,
            study_date=today,
            track=DailyTask.Track.UNIVERSITY,
            slot_index=0,
            task_code="uni_note_blocks",
            title="Notebook Deep Dive",
            description="Read 2 university study note blocks today.",
            target_value=2,
            reward_xp=300,
            metadata={"route": "university"},
        )

        res1 = self.client.post("/api/daily-tasks/event/", {
            "kind": "note_block_read",
            "item_key": "ANA201:block-1",
            "track": "university",
        }, format="json")
        self.assertEqual(res1.status_code, 200)
        self.assertTrue(res1.data["recorded"])
        self.assertEqual(res1.data["daily_tasks"]["tasks"][0]["progress"], 1)
        self.assertEqual(res1.data["stats"]["xp"], 0)

        # Duplicate read of the same block today does not double-count
        dup = self.client.post("/api/daily-tasks/event/", {
            "kind": "note_block_read",
            "item_key": "ANA201:block-1",
            "track": "university",
        }, format="json")
        self.assertEqual(dup.status_code, 200)
        self.assertFalse(dup.data["recorded"])
        self.assertEqual(dup.data["daily_tasks"]["tasks"][0]["progress"], 1)

        # Second distinct block completes the task -> XP auto-claimed + level rises + bonus task spawns
        res2 = self.client.post("/api/daily-tasks/event/", {
            "kind": "note_block_read",
            "item_key": "ANA201:block-2",
            "track": "university",
        }, format="json")
        self.assertEqual(res2.status_code, 200)
        self.assertEqual(len(res2.data["daily_tasks"]["newly_completed"]), 1)
        self.assertEqual(res2.data["stats"]["xp"], 300)
        self.assertEqual(res2.data["stats"]["level"], 2)

        # Bonus task should have spawned automatically after core tasks finished
        tasks = res2.data["daily_tasks"]["tasks"]
        self.assertTrue(any(t["is_bonus"] and not t["completed"] for t in tasks))
        bonus = next(t for t in tasks if t["is_bonus"])
        self.assertEqual(bonus["progress"], 0)

        # Server progress endpoint preserves auto-claimed daily task XP
        progress = self.client.get("/api/progress/")
        self.assertEqual(progress.status_code, 200)
        self.assertEqual(progress.data["stats"]["xp"], 300)
        self.assertEqual(progress.data["stats"]["level"], 2)

    def test_attempt_submission_updates_aspirant_tasks_and_spawns_bonus(self):
        today = timezone.localdate()
        DailyTask.objects.create(
            user=self.user,
            study_date=today,
            track=DailyTask.Track.ASPIRANT,
            slot_index=0,
            task_code="asp_correct_answers",
            title="Precision Warmup",
            description="Answer 2 Aspirant questions correctly today.",
            target_value=2,
            reward_xp=40,
            metadata={"route": "practice"},
        )

        session = PracticeSession.objects.create(
            user=self.user,
            mode=PracticeSession.Mode.NORMAL,
            subject=self.asp_subj,
            began_at=timezone.now(),
            question_ids=[q.external_id for q in self.asp_questions[:5]],
            total_questions=5,
        )

        for q in self.asp_questions[:2]:
            resp = self.client.post("/api/attempts/", {
                "question_id": q.external_id,
                "selected_index": 0,
                "client_id": str(uuid.uuid4()),
                "session_id": str(session.id),
            }, format="json")
            self.assertEqual(resp.status_code, 201, resp.data)

        # 2 correct answers = 10 answer XP + 40 auto-claimed task XP = 50 XP
        self.assertEqual(len(resp.data["daily_tasks"]["newly_completed"]), 1)
        self.assertEqual(resp.data["stats"]["xp"], 50)
        self.assertEqual(resp.data["daily_tasks"]["bonus_total"], 1)
        self.assertFalse(resp.data["daily_tasks"]["all_completed"])
        self.assertIn("quest-starter", [b["code"] for b in resp.data["badges_earned"]])
        self.assertTrue(
            ActivityEvent.objects.filter(
                user=self.user,
                event_type=ActivityEvent.Type.DAILY_TASK_COMPLETED,
            ).exists()
        )

        # Completing the single bonus task marks all_completed=True and spawns no extra bonus task
        bonus_obj = DailyTask.objects.get(user=self.user, study_date=today, track=DailyTask.Track.ASPIRANT, is_bonus=True)
        bonus_obj.task_code = "bonus_correct_answers"
        bonus_obj.target_value = 1
        bonus_obj.metadata = {"route": "practice", "baseline": 2}
        bonus_obj.save(update_fields=("task_code", "target_value", "metadata"))
        bonus_resp = self.client.post("/api/attempts/", {
            "question_id": self.asp_questions[2].external_id,
            "selected_index": 0,
            "client_id": str(uuid.uuid4()),
            "session_id": str(session.id),
        }, format="json")
        self.assertEqual(bonus_resp.status_code, 201)
        self.assertEqual(bonus_resp.data["daily_tasks"]["bonus_total"], 1)
        self.assertEqual(bonus_resp.data["daily_tasks"]["bonus_completed"], 1)
        self.assertTrue(bonus_resp.data["daily_tasks"]["all_completed"])
        self.assertIn("full-sweep-day", [b["code"] for b in bonus_resp.data["badges_earned"]])
