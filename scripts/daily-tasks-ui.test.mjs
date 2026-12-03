import assert from "node:assert/strict";
import { evaluateLocalDailyTasks, markDailyTasksSeen, recordLocalStudyEvent, renderDailyTasksFloating, renderProfileDailyTasksSummary, shouldAutoPeekDailyTasks } from "../daily-tasks-ui.js";

const store = {};
globalThis.localStorage = {
  getItem: k => store[k] ?? null,
  setItem: (k, v) => { store[k] = String(v); },
};

const samplePayload = {
  date: "2026-12-03",
  track: "aspirant",
  core_total: 2,
  core_completed: 1,
  total_completed: 1,
  tasks: [
    {
      id: "1",
      slot_index: 0,
      is_bonus: false,
      task_code: "asp_correct_answers",
      title: "Precision Streak",
      description: "Answer 12 Aspirant questions correctly today.",
      target: 12,
      progress: 12,
      reward_xp: 35,
      completed: true,
      metadata: { route: "practice" },
    },
    {
      id: "2",
      slot_index: 1,
      is_bonus: false,
      task_code: "asp_subject_questions",
      title: "Physics Focus",
      description: "Answer 15 questions in Physics today.",
      target: 15,
      progress: 6,
      reward_xp: 30,
      completed: false,
      metadata: { route: "practice", subject: "physics", subject_name: "Physics" },
    },
  ],
};

assert.equal(shouldAutoPeekDailyTasks(samplePayload), true);
assert.equal(shouldAutoPeekDailyTasks(samplePayload), false);
markDailyTasksSeen("university", "2026-12-03");
assert.equal(shouldAutoPeekDailyTasks({ ...samplePayload, track: "university" }), false);

const closedHtml = renderDailyTasksFloating({ tasksData: samplePayload, open: false, isUniversity: false, hidden: false });
assert.ok(closedHtml.includes("daily-tasks-fab"));
assert.ok(closedHtml.includes("1/2"));
assert.ok(!closedHtml.includes("daily-tasks-drawer"));

const openHtml = renderDailyTasksFloating({ tasksData: samplePayload, open: true, isUniversity: false, hidden: false });
assert.ok(openHtml.includes("daily-tasks-drawer"));
assert.ok(openHtml.includes("Precision Streak"));
assert.ok(openHtml.includes("Auto-claimed to your level"));
assert.ok(openHtml.includes("Practise Physics"));

const hiddenHtml = renderDailyTasksFloating({ tasksData: samplePayload, open: true, isUniversity: false, hidden: true });
assert.equal(hiddenHtml, "");

const doneFloating = renderDailyTasksFloating({
  tasksData: { ...samplePayload, all_completed: true, bonus_total: 1, bonus_completed: 1 },
  open: true,
  isUniversity: false,
  hidden: false,
});
assert.equal(doneFloating, "");

const profileSummaryClosed = renderProfileDailyTasksSummary({
  tasksData: { ...samplePayload, all_completed: true, bonus_total: 1, bonus_completed: 1 },
  isUniversity: false,
  loading: false,
});
assert.ok(profileSummaryClosed.includes("profile-daily-tasks-summary"));
assert.ok(profileSummaryClosed.includes("profile-daily-tasks-details"));
assert.ok(profileSummaryClosed.includes("All done"));
assert.ok(!profileSummaryClosed.includes('profile-disclosure" open'));

const profileSummaryOpen = renderProfileDailyTasksSummary({
  tasksData: { ...samplePayload, all_completed: true, bonus_total: 1, bonus_completed: 1 },
  isUniversity: false,
  loading: false,
  open: true,
});
assert.ok(profileSummaryOpen.includes('profile-disclosure" open'));

const aspLocal = evaluateLocalDailyTasks({ track: "aspirant", attempts: [], completedTests: [] });
assert.equal(aspLocal.track, "aspirant");
assert.ok(aspLocal.core_total >= 1 && aspLocal.core_total <= 6);

assert.equal(recordLocalStudyEvent("note_block_read", "ANA201:block-1"), true);
assert.equal(recordLocalStudyEvent("note_block_read", "ANA201:block-1"), false);
const uniLocal = evaluateLocalDailyTasks({ track: "university", attempts: [], completedTests: [] });
assert.equal(uniLocal.track, "university");
assert.ok(uniLocal.core_total >= 1 && uniLocal.core_total <= 6);

console.log("daily-tasks-ui.test.mjs passed");
