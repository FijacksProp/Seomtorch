const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
const SEEN_KEY = "seomtorch_daily_tasks_seen_v1";
const LOCAL_TASKS_KEY = "seomtorch_local_daily_tasks_v1";
const LOCAL_STUDY_EVENTS_KEY = "seomtorch_local_study_events_v1";
const LAGOS_DAY_FMT = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" });

function lagosDateString(value = Date.now()) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : LAGOS_DAY_FMT.format(date);
}

function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function readLocalJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function recordLocalStudyEvent(kind, itemKey) {
  const today = lagosDateString();
  const store = readLocalJson(LOCAL_STUDY_EVENTS_KEY, {});
  const list = Array.isArray(store[today]) ? store[today] : [];
  if (list.some(item => item.kind === kind && item.itemKey === itemKey)) return false;
  list.push({ kind, itemKey });
  writeLocalJson(LOCAL_STUDY_EVENTS_KEY, { [today]: list });
  return true;
}

function localMetrics(track, today, attempts = [], completedTests = []) {
  const isUniTrack = track === "university";
  const dayAttempts = attempts.filter(a => {
    if (lagosDateString(a.timestamp) !== today) return false;
    const isUniSubject = /^(ana|pio)\s*-?\d+/i.test(String(a.subject || ""));
    return isUniTrack ? isUniSubject : !isUniSubject;
  });
  const dayTests = completedTests.filter(t => lagosDateString(t.completed_at) === today && Boolean(t.isUniversity) === isUniTrack);
  const eventsMap = readLocalJson(LOCAL_STUDY_EVENTS_KEY, {});
  const studyEvents = Array.isArray(eventsMap[today]) ? eventsMap[today] : [];

  const subjectCounts = {};
  const distinctSubjects = new Set();
  const distinctTopics = new Set();
  for (const a of dayAttempts) {
    const subj = String(a.subject || "");
    if (subj) {
      subjectCounts[subj] = (subjectCounts[subj] || 0) + 1;
      distinctSubjects.add(subj);
    }
    if (a.topic) distinctTopics.add(String(a.topic));
  }

  const sprintDone = (() => {
    try {
      return localStorage.getItem("seomtorch-sprint-" + new Date().toISOString().slice(0, 10)) === "done";
    } catch {
      return false;
    }
  })();

  return {
    totalAttempts: dayAttempts.length,
    correctAttempts: dayAttempts.filter(a => a.correct).length,
    subjectCounts,
    distinctSubjects: distinctSubjects.size,
    distinctTopics: distinctTopics.size,
    tests: dayTests,
    sprintDone,
    noteBlockCount: studyEvents.filter(e => e.kind === "note_block_read").length,
    recallAudioCount: studyEvents.filter(e => e.kind === "audio_played" || e.kind === "recall_checked").length,
  };
}

function selectLocalCoreCount(track, today, attempts = []) {
  const seed = hashSeed(`seomtorch-local-${today}-${track}`);
  const cutoffMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const isUni = track === "university";
  const recent = attempts.filter(a => {
    if (Number(a.timestamp || 0) < cutoffMs) return false;
    const isUniSubj = /^(ana|pio)\s*-?\d+/i.test(String(a.subject || ""));
    return isUni ? isUniSubj : !isUniSubj;
  });
  const total = recent.length;
  const correct = recent.filter(a => a.correct).length;
  const acc = total >= 10 ? correct / total : null;

  let weights;
  if (total >= 80 || (acc !== null && acc >= 0.78 && total >= 30)) {
    weights = [5, 10, 20, 25, 22, 18];
  } else if (total >= 15) {
    weights = [10, 18, 26, 24, 14, 8];
  } else {
    weights = [22, 30, 24, 14, 6, 4];
  }
  const sum = weights.reduce((s, w) => s + w, 0);
  let pick = seed % sum;
  for (let i = 0; i < weights.length; i++) {
    if (pick < weights[i]) return i + 1;
    pick -= weights[i];
  }
  return 2;
}

function buildLocalCoreTasks(track, today, attempts = []) {
  const seed = hashSeed(`seomtorch-local-${today}-${track}`);
  const count = selectLocalCoreCount(track, today, attempts);
  const heavy = count === 1;
  const qTarget = heavy ? 25 : 15;
  const cTarget = heavy ? 20 : 12;
  const accMin = heavy ? 80 : 75;
  const xpBoost = heavy ? 15 : 0;

  if (track === "aspirant") {
    const subjects = [
      { slug: "physics", name: "Physics" },
      { slug: "chemistry", name: "Chemistry" },
      { slug: "biology", name: "Biology" },
      { slug: "mathematics", name: "Mathematics" },
      { slug: "english", name: "English Language" },
    ];
    const picked = subjects[seed % subjects.length];
    const second = subjects[(seed + 2) % subjects.length];
    const pool = [
      {
        task_code: "asp_subject_questions",
        title: `${picked.name} Focus`,
        description: `Answer ${qTarget} questions in ${picked.name} today.`,
        target: qTarget,
        reward_xp: 30 + xpBoost,
        metadata: { route: "practice", subject: picked.slug, subject_name: picked.name },
      },
      {
        task_code: "asp_secondary_subject",
        title: `${second.name} Drill`,
        description: `Answer ${Math.max(10, qTarget - 3)} questions in ${second.name} today.`,
        target: Math.max(10, qTarget - 3),
        reward_xp: 25 + xpBoost,
        metadata: { route: "practice", subject: second.slug, subject_name: second.name },
      },
      {
        task_code: "asp_accuracy_session",
        title: "Sharpshooter Session",
        description: `Finish a 15+ question practice session with at least ${accMin}% accuracy.`,
        target: 1,
        reward_xp: 35 + xpBoost,
        metadata: { route: "practice", min_questions: 15, min_accuracy: accMin },
      },
      {
        task_code: "asp_timed_session",
        title: "Timed Exam Drill",
        description: "Complete a Timed Practice paper of at least 15 questions.",
        target: 1,
        reward_xp: 30 + xpBoost,
        metadata: { route: "practice", mode: "timed", min_questions: 15 },
      },
      {
        task_code: "asp_correct_answers",
        title: "Precision Streak",
        description: `Answer ${cTarget} Aspirant questions correctly today.`,
        target: cTarget,
        reward_xp: 30 + xpBoost,
        metadata: { route: "practice" },
      },
      {
        task_code: "asp_mixed_session",
        title: "All-Subjects Warmup",
        description: "Complete an All-Subjects practice session (15+ questions).",
        target: 1,
        reward_xp: 35 + xpBoost,
        metadata: { route: "practice", subject: "all", min_questions: 15 },
      },
      {
        task_code: "asp_sprint_combo",
        title: "Sprint & Study Combo",
        description: "Finish today's 5-Minute Sprint and answer 10 practice questions.",
        target: 11,
        reward_xp: 35 + xpBoost,
        metadata: { route: "practice" },
      },
      {
        task_code: "asp_multi_subject",
        title: "Balanced Study",
        description: "Practise questions across 2 different Aspirant subjects today.",
        target: 2,
        reward_xp: 30 + xpBoost,
        metadata: { route: "practice" },
      },
    ];
    const offset = seed % pool.length;
    return Array.from({ length: Math.min(count, pool.length) }, (_, idx) => {
      const spec = pool[(offset + idx) % pool.length];
      return {
        id: `local-${today}-${track}-${idx}`,
        slot_index: idx,
        is_bonus: false,
        track,
        progress: 0,
        completed: false,
        xp_awarded: false,
        ...spec,
      };
    });
  }

  const noteTarget = heavy ? 5 : 3;
  const uniQTarget = heavy ? 22 : 12;
  const uniCTarget = heavy ? 18 : 10;
  const pool = [
    {
      task_code: "uni_note_blocks",
      title: "Study Notes Immersion",
      description: `Read ${noteTarget} study note blocks in your course notebooks.`,
      target: noteTarget,
      reward_xp: 25 + xpBoost,
      metadata: { route: "university" },
    },
    {
      task_code: "uni_recall_audio",
      title: "Audio & Recall Study",
      description: "Listen to 2 audio guides or check 2 recall guides in your notebooks.",
      target: 2,
      reward_xp: 25 + xpBoost,
      metadata: { route: "university" },
    },
    {
      task_code: "uni_track_questions",
      title: "Departmental Practice",
      description: `Answer ${uniQTarget} university practice questions today.`,
      target: uniQTarget,
      reward_xp: 30 + xpBoost,
      metadata: { route: "university" },
    },
    {
      task_code: "uni_accuracy_session",
      title: "High-Yield Precision",
      description: `Complete a 10+ question university session with at least ${accMin}% accuracy.`,
      target: 1,
      reward_xp: 35 + xpBoost,
      metadata: { route: "university", min_questions: 10, min_accuracy: accMin },
    },
    {
      task_code: "uni_timed_session",
      title: "Timed Course Drill",
      description: "Complete a Timed university practice session (10+ questions).",
      target: 1,
      reward_xp: 30 + xpBoost,
      metadata: { route: "university", mode: "timed", min_questions: 10 },
    },
    {
      task_code: "uni_distinct_topics",
      title: "Topic Explorer",
      description: "Answer questions across 2 different university topics today.",
      target: 2,
      reward_xp: 35 + xpBoost,
      metadata: { route: "university" },
    },
    {
      task_code: "uni_correct_answers",
      title: "Mastery Streak",
      description: `Get ${uniCTarget} university answers correct today.`,
      target: uniCTarget,
      reward_xp: 35 + xpBoost,
      metadata: { route: "university" },
    },
  ];
  const offset = seed % pool.length;
  return Array.from({ length: Math.min(count, pool.length) }, (_, idx) => {
    const spec = pool[(offset + idx) % pool.length];
    return {
      id: `local-${today}-${track}-${idx}`,
      slot_index: idx,
      is_bonus: false,
      track,
      progress: 0,
      completed: false,
      xp_awarded: false,
      ...spec,
    };
  });
}

function computeLocalTaskProgress(task, m) {
  const baseline = Number(task.metadata?.baseline || 0);
  const code = task.task_code;
  if (code === "asp_subject_questions" || code === "asp_secondary_subject") {
    return Math.min(task.target, m.subjectCounts[task.metadata?.subject] || 0);
  }
  if (code === "asp_accuracy_session" || code === "uni_accuracy_session" || code === "bonus_accuracy_session") {
    const minQ = Number(task.metadata?.min_questions || 10);
    const minAcc = Number(task.metadata?.min_accuracy || 75);
    const matches = m.tests.filter(t => Number(t.total || 0) >= minQ && Number(t.score || 0) >= minAcc).length;
    return Math.min(task.target, Math.max(0, matches - baseline));
  }
  if (code === "asp_timed_session" || code === "uni_timed_session") {
    const minQ = Number(task.metadata?.min_questions || 10);
    const matches = m.tests.filter(t => t.mode === "timed" && Number(t.total || 0) >= minQ).length;
    return Math.min(task.target, matches);
  }
  if (code === "asp_mixed_session") {
    const minQ = Number(task.metadata?.min_questions || 15);
    const matches = m.tests.filter(t => (t.subject === "general" || t.subject === "all") && Number(t.total || 0) >= minQ).length;
    return Math.min(task.target, matches);
  }
  if (code === "asp_correct_answers" || code === "uni_correct_answers" || code === "bonus_correct_answers") {
    return Math.min(task.target, Math.max(0, m.correctAttempts - baseline));
  }
  if (code === "asp_sprint_combo") {
    return Math.min(task.target, (m.sprintDone ? 1 : 0) + Math.min(10, m.totalAttempts));
  }
  if (code === "asp_multi_subject") return Math.min(task.target, m.distinctSubjects);
  if (code === "uni_distinct_topics") return Math.min(task.target, m.distinctTopics);
  if (code === "uni_track_questions" || code === "bonus_questions") {
    return Math.min(task.target, Math.max(0, m.totalAttempts - baseline));
  }
  if (code === "uni_note_blocks" || code === "bonus_note_blocks") {
    return Math.min(task.target, Math.max(0, m.noteBlockCount - baseline));
  }
  if (code === "uni_recall_audio") return Math.min(task.target, m.recallAudioCount);
  return task.progress || 0;
}

function createLocalBonusTask(track, today, slotIndex, m) {
  const options = track === "aspirant"
    ? [
        {
          task_code: "bonus_questions",
          title: "Bonus Marathon",
          description: "Answer 15 more Aspirant questions today.",
          target: 15,
          reward_xp: 35,
          metadata: { route: "practice", baseline: m.totalAttempts },
        },
        {
          task_code: "bonus_correct_answers",
          title: "Bonus Precision Streak",
          description: "Answer 12 more Aspirant questions correctly.",
          target: 12,
          reward_xp: 40,
          metadata: { route: "practice", baseline: m.correctAttempts },
        },
      ]
    : [
        {
          task_code: "bonus_questions",
          title: "Bonus Departmental Drill",
          description: "Answer 12 more university questions today.",
          target: 12,
          reward_xp: 35,
          metadata: { route: "university", baseline: m.totalAttempts },
        },
        {
          task_code: "bonus_note_blocks",
          title: "Bonus Study Notes",
          description: "Read 3 more study note blocks today.",
          target: 3,
          reward_xp: 30,
          metadata: { route: "university", baseline: m.noteBlockCount },
        },
      ];
  const spec = options[hashSeed(`${today}-${track}-bonus`) % options.length];
  return {
    id: `local-${today}-${track}-${slotIndex}`,
    slot_index: slotIndex,
    is_bonus: true,
    track,
    progress: 0,
    completed: false,
    xp_awarded: false,
    ...spec,
  };
}

export function evaluateLocalDailyTasks({ track = "aspirant", attempts = [], completedTests = [] } = {}) {
  const today = lagosDateString();
  const normalizedTrack = track === "university" ? "university" : "aspirant";
  const allStore = readLocalJson(LOCAL_TASKS_KEY, {});
  const dayStore = allStore.date === today ? allStore : { date: today, tracks: {} };
  let tasks = Array.isArray(dayStore.tracks?.[normalizedTrack]) ? dayStore.tracks[normalizedTrack] : null;
  if (!tasks || !tasks.length) {
    tasks = buildLocalCoreTasks(normalizedTrack, today, attempts);
  }
  const metrics = localMetrics(normalizedTrack, today, attempts, completedTests);
  const newlyCompleted = [];
  for (const task of tasks) {
    if (task.completed && task.xp_awarded) continue;
    task.progress = computeLocalTaskProgress(task, metrics);
    if (task.progress >= task.target) {
      task.completed = true;
      if (!task.xp_awarded) {
        task.xp_awarded = true;
        newlyCompleted.push({ ...task });
      }
    }
  }
  const hasBonus = tasks.some(t => t.is_bonus);
  if (tasks.length && !hasBonus && tasks.every(t => t.completed)) {
    const nextSlot = Math.max(...tasks.map(t => t.slot_index)) + 1;
    tasks.push(createLocalBonusTask(normalizedTrack, today, nextSlot, metrics));
  }
  dayStore.tracks = { ...(dayStore.tracks || {}), [normalizedTrack]: tasks };
  writeLocalJson(LOCAL_TASKS_KEY, dayStore);

  const coreTasks = tasks.filter(t => !t.is_bonus);
  const bonusTasks = tasks.filter(t => t.is_bonus);
  const allCompleted = Boolean(tasks.length && bonusTasks.length && tasks.every(t => t.completed));
  return {
    date: today,
    track: normalizedTrack,
    core_total: coreTasks.length,
    core_completed: coreTasks.filter(t => t.completed).length,
    bonus_total: bonusTasks.length,
    bonus_completed: bonusTasks.filter(t => t.completed).length,
    total_completed: tasks.filter(t => t.completed).length,
    all_completed: allCompleted,
    tasks,
    newly_completed: newlyCompleted,
  };
}

function readSeenMap() {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

export function markDailyTasksSeen(track, date) {
  if (!track || !date) return;
  try {
    const map = readSeenMap();
    map[track] = date;
    localStorage.setItem(SEEN_KEY, JSON.stringify(map));
  } catch {}
}

export function shouldAutoPeekDailyTasks(tasksData) {
  if (!tasksData || !tasksData.date || !tasksData.track || !Array.isArray(tasksData.tasks) || !tasksData.tasks.length) {
    return false;
  }
  const map = readSeenMap();
  if (map[tasksData.track] === tasksData.date) return false;
  markDailyTasksSeen(tasksData.track, tasksData.date);
  return true;
}

function actionLabelForTask(task) {
  const code = task.task_code || "";
  if (code === "asp_sprint_combo") return "Daily Sprint →";
  if (task.metadata?.route === "university") {
    if (code.includes("note") || code.includes("recall")) return "Read Notes →";
    return "Study Course →";
  }
  if (task.metadata?.subject_name) return `Practise ${task.metadata.subject_name} →`;
  if (task.metadata?.mode === "timed") return "Timed Drill →";
  return "Practise →";
}

function renderTaskCard(task) {
  const target = Math.max(1, Number(task.target ?? task.target_value) || 1);
  const progress = Math.min(target, Math.max(0, Number(task.progress ?? task.progress_value) || 0));
  const pct = Math.round((progress / target) * 100);
  const done = Boolean(task.completed);
  const bonus = Boolean(task.is_bonus);
  const route = task.metadata?.route || (task.track === "university" ? "university" : "practice");
  const subject = task.metadata?.subject || "";
  const mode = task.metadata?.mode || "";

  return `
    <article class="daily-task-card${done ? " is-complete" : ""}${bonus ? " is-bonus" : ""}">
      <div class="daily-task-top">
        <div class="daily-task-titles">
          ${bonus ? '<span class="daily-task-tag is-bonus">Bonus Quest</span>' : ""}
          <strong>${escapeHtml(task.title)}</strong>
        </div>
        <span class="daily-task-xp${done ? " is-claimed" : ""}">${done ? `✓ +${Number(task.reward_xp)} XP` : `+${Number(task.reward_xp)} XP`}</span>
      </div>
      <p class="daily-task-desc">${escapeHtml(task.description)}</p>
      <div class="daily-task-progress-row">
        <div class="daily-task-bar" role="progressbar" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="${target}">
          <span style="width:${pct}%"></span>
        </div>
        <span class="daily-task-count">${progress}/${target}</span>
      </div>
      ${done
        ? '<div class="daily-task-done-note">Auto-claimed to your level</div>'
        : `<div class="daily-task-actions"><button type="button" class="daily-task-go" data-task-route="${escapeHtml(route)}" data-task-code="${escapeHtml(task.task_code || "")}" data-task-subject="${escapeHtml(subject)}" data-task-mode="${escapeHtml(mode)}">${escapeHtml(actionLabelForTask(task))}</button></div>`
      }
    </article>
  `;
}

export function renderDailyTasksFloating({ tasksData, open = false, isUniversity = false, hidden = false, loading = false }) {
  if (hidden) return "";
  const tasks = Array.isArray(tasksData?.tasks) ? tasksData.tasks : [];
  const coreTotal = Number(tasksData?.core_total || 0);
  const coreDone = Number(tasksData?.core_completed || 0);
  const totalDone = Number(tasksData?.total_completed || 0);
  const activeBonus = tasks.some(t => t.is_bonus && !t.completed);
  const pendingCount = tasks.filter(t => !t.completed).length;
  const allCompleted = Boolean(tasksData?.all_completed || (tasks.length && tasks.some(t => t.is_bonus) && pendingCount === 0));
  const trackLabel = isUniversity ? "University Quests" : "Aspirant Quests";

  if (allCompleted) {
    return `
      <div id="daily-tasks-dock" class="daily-tasks-dock is-collapsed-done">
        <button type="button" id="daily-tasks-fab" class="daily-tasks-fab is-done" data-open-profile-tasks="1" aria-label="All daily tasks complete. View summary in Profile">
          <span class="daily-tasks-fab-icon" aria-hidden="true">✓</span>
          <span class="daily-tasks-fab-label">Tasks Done</span>
          <span class="daily-tasks-fab-pill">Summary →</span>
        </button>
      </div>
    `;
  }

  let pillStatus = "Loading…";
  if (!loading && coreTotal > 0) {
    pillStatus = activeBonus
      ? `${coreDone}/${coreTotal} + Bonus`
      : `${coreDone}/${coreTotal}`;
  } else if (!loading) {
    pillStatus = "0/0";
  }

  return `
    <div id="daily-tasks-dock" class="daily-tasks-dock${open ? " is-open" : ""}${pendingCount > 0 ? " has-pending" : ""}">
      ${open ? `
        <section class="daily-tasks-drawer" role="dialog" aria-modal="false" aria-labelledby="daily-tasks-title">
          <header class="daily-tasks-head">
            <div>
              <span class="daily-tasks-kicker">${escapeHtml(trackLabel)}</span>
              <h3 id="daily-tasks-title">Daily Study Tasks</h3>
            </div>
            <button type="button" id="daily-tasks-close" class="daily-tasks-close" aria-label="Close daily tasks">✕</button>
          </header>
          <p class="daily-tasks-sub">XP auto-claims into your level as you study. Finish today’s set to unlock 1 final bonus quest.</p>
          <div class="daily-tasks-summary">
            <span><strong>${coreDone}/${coreTotal}</strong> core tasks</span>
            <span><strong>${totalDone}</strong> claimed today</span>
          </div>
          <div class="daily-tasks-list">
            ${loading && !tasks.length
              ? '<div class="daily-tasks-empty">Preparing today’s tasks…</div>'
              : tasks.length
                ? tasks.map(renderTaskCard).join("")
                : '<div class="daily-tasks-empty">Sign in to view your daily quests.</div>'
            }
          </div>
        </section>
      ` : ""}
      <button type="button" id="daily-tasks-fab" class="daily-tasks-fab${open ? " is-active" : ""}" aria-expanded="${open ? "true" : "false"}" aria-label="Open daily tasks">
        <span class="daily-tasks-fab-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
        </span>
        <span class="daily-tasks-fab-label">Daily Tasks</span>
        <span class="daily-tasks-fab-pill">${escapeHtml(pillStatus)}</span>
      </button>
    </div>
  `;
}

export function renderProfileDailyTasksSummary({ tasksData, isUniversity = false, loading = false }) {
  const tasks = Array.isArray(tasksData?.tasks) ? tasksData.tasks : [];
  const coreTotal = Number(tasksData?.core_total || 0);
  const coreDone = Number(tasksData?.core_completed || 0);
  const bonusDone = Number(tasksData?.bonus_completed || 0);
  const totalDone = Number(tasksData?.total_completed || 0);
  const allCompleted = Boolean(tasksData?.all_completed || (tasks.length && tasks.some(t => t.is_bonus) && tasks.every(t => t.completed)));
  const xpEarnedToday = tasks.filter(t => t.completed).reduce((sum, t) => sum + (Number(t.reward_xp) || 0), 0);
  const trackLabel = isUniversity ? "University Daily Tasks" : "Aspirant Daily Tasks";

  return `
    <section id="profile-daily-tasks-summary" class="profile-design-panel profile-daily-tasks-panel" aria-labelledby="profile-daily-tasks-heading">
      <div class="profile-design-section-heading">
        <div>
          <h2 id="profile-daily-tasks-heading">Today’s Daily Tasks</h2>
          <p>${escapeHtml(trackLabel)} · 1–6 tasks daily plus 1 bonus quest.</p>
        </div>
        <span class="profile-tasks-status-pill${allCompleted ? " is-complete" : ""}">
          ${loading && !tasks.length
            ? "Loading…"
            : allCompleted
              ? "All done ✓"
              : `${coreDone}/${coreTotal} core${bonusDone ? " + Bonus ✓" : ""}`
          }
        </span>
      </div>
      <div class="profile-daily-tasks-meta">
        <span><strong>${totalDone}</strong> task${totalDone === 1 ? "" : "s"} completed today</span>
        <span><strong>+${xpEarnedToday} XP</strong> auto-claimed to your level</span>
      </div>
      <div class="profile-daily-tasks-grid">
        ${loading && !tasks.length
          ? '<p class="daily-tasks-empty">Preparing today’s task summary…</p>'
          : tasks.length
            ? tasks.map(renderTaskCard).join("")
            : '<p class="daily-tasks-empty">Your daily tasks will appear here as soon as you start studying today.</p>'
        }
      </div>
    </section>
  `;
}
