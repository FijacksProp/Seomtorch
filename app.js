import { api, ApiError } from "./api-client.js";
import { jambCalculator } from "./calculator.js";
import { communityPage } from "./community-ui.js";
import { homePage, homeSubjectRows } from "./home-ui.js";
import { trustedBrowserKey, securityNotice, emailApprovalPage, mountEmailApproval } from "./account-security-ui.js";
import { emailChangePage, mountEmailChange } from "./email-change-ui.js";
import { mountBuddyChat, unmountBuddyChat } from "./buddy-chat.js";
import { challengeAnalysisPanel, challengeHubPage, challengeComposerPage, challengeDetailPage, challengeSetupSummary } from "./challenges-ui.js";
import { cancelPostPracticeFeedback, closeStudentDialogs, eligibleForUniversityOffer, maybeShowUniversityIntroduction, openStudentDialog, schedulePostPracticeFeedback, showFeedbackPanel } from "./student-engagement.js";
import { landingNavigation, landingPage } from "./landing-page.js";
import { bindPolicyTriggers, policyConsentMarkup } from "./legal-policies.js";
import { evaluateLocalDailyTasks, recordLocalStudyEvent, renderDailyTasksFloating, renderProfileDailyTasksSummary, shouldAutoPeekDailyTasks } from "./daily-tasks-ui.js";
const SUBJECTS = [
  { id: "agricultural-science", name: "Agricultural Science", description: "Crop production, soil science, animal husbandry, agricultural economics and extension" },
  { id: "biology", name: "Biology", description: "JAMB cell biology, physiology, ecology, genetics and evolution" },
  { id: "chemistry", name: "Chemistry", description: "JAMB physical, inorganic and organic chemistry" },
  { id: "civic-education", name: "Civic Education", description: "WAEC & JAMB citizenship, human rights, democracy and governance" },
  { id: "computer-studies", name: "Computer Studies", description: "Hardware, software, networking, logic, programming and data processing" },
  { id: "economics", name: "Economics", description: "Microeconomics, macroeconomics, national income, trade and public finance" },
  { id: "english", name: "English Language", description: "Usage, comprehension and oral forms" },
  { id: "further-mathematics", name: "Further Mathematics", description: "Pure mathematics, mechanics, statistics, vectors, matrices and calculus" },
  { id: "general-paper", name: "General Paper", description: "Civics, current affairs and general knowledge" },
  { id: "government", name: "Government", description: "Political theories, Nigerian constitutional development, institutions and foreign policy" },
  { id: "history", name: "History", description: "Nigerian, African and world history from pre-colonial to modern times" },
  { id: "literature-in-english", name: "Literature in English", description: "Literary devices, African and non-African prose, drama, and poetry" },
  { id: "marketing", name: "Marketing", description: "Marketing concepts, 4Ps, distribution channels, promotion and consumer behavior" },
  { id: "mathematics", name: "Mathematics", description: "Numbers, algebra, geometry and calculus" },
  { id: "music", name: "Music", description: "JAMB music theory, African music and Western art music" },
  { id: "physics", name: "Physics", description: "JAMB mechanics, waves, electricity and modern physics" },
];
const ALL_SUBJECT_ORDER = ["agricultural-science", "biology", "chemistry", "civic-education", "computer-studies", "economics", "english", "further-mathematics", "general-paper", "government", "history", "literature-in-english", "marketing", "mathematics", "music", "physics"].map(id => SUBJECTS.find(subject => subject.id === id));

const FAQS = [
  { group: "Getting started", q: "What is Seomtorch designed for?", a: "Seomtorch is a personal study companion for structured JAMB, WAEC, NECO and Post-UTME preparation. It helps you practise by topic, learn from corrections and see where your next study session will matter most." },
  { group: "Getting started", q: "Do I need an account or internet connection?", a: "Use an account and an internet connection to save answers, XP and test results across devices. Questions already cached on this device can be practised offline, but those answers remain on this device and do not update your account." },
  { group: "Getting started", q: "Can I install Seomtorch on my device?", a: "Yes. Use the Install app button. On iPhone or iPad, open Seomtorch in Safari, tap Share, then choose Add to Home Screen." },
  { group: "Practice and review", q: "How are questions selected?", a: "Sessions prioritise questions you have not seen, topics where your accuracy is lower, and questions you previously missed. Recently answered questions receive less priority, which reduces unnecessary repetition." },
  { group: "Practice and review", q: "Which subjects are available?", a: "Agricultural Science, Biology, Chemistry, Civic Education, Computer Studies, Economics, English Language, Further Mathematics, General Paper, Government, History, Literature in English, Marketing, Mathematics, Music and Physics are available. Explanation coverage varies by question; you can report an answer or explanation that needs review." },
  { group: "Practice and review", q: "Can I practise one topic only?", a: "Yes. Open Practice, select a subject, then choose a listed topic. You can also choose All topics for a mixed session within that subject." },
  { group: "Practice and review", q: "How do timed sessions work?", a: "Choose any question count from 10 to 100 and enter the number of minutes you want to study. One overall countdown runs across the complete session." },
  { group: "Practice and review", q: "Can I practise every subject together?", a: "Yes. Choose All subjects to build one balanced session. Questions are grouped into clear subject sections under one overall timer." },
  { group: "Practice and review", q: "What does Save for review do?", a: "It bookmarks the current question in your account, making it available on every device. Open Practice, then Saved for review, to browse, remove or practise the collection." },
  { group: "Progress and scoring", q: "How is my streak calculated?", a: "A study day counts when you answer at least one question. Consecutive active days build your streak. Missing a day resets the current streak, but your best streak remains recorded." },
  { group: "Progress and scoring", q: "How do XP and levels work?", a: "You earn 5 XP for each correct answer. Incorrect answers do not award XP. Every 250 XP advances your level, while accuracy shows how well you understand the material." },
  { group: "Progress and scoring", q: "What is a focus area?", a: "A focus area is a topic with enough attempts to measure and an accuracy rate that needs attention. It is guidance for your next session, not a judgement of your ability." },
  { group: "Progress and scoring", q: "Are these scores official exam predictions?", a: "No. Your dashboard reflects only your activity in Seomtorch. Use it to guide revision, not as an official predicted examination score." },
  { group: "Data and offline use", q: "Where is my progress stored?", a: "Your Seomtorch account is the record for synchronized answers, XP, streaks and completed tests. The app also keeps cached questions and local-only practice on this device." },
  { group: "Data and offline use", q: "How do I protect my progress?", a: "Your account is the primary record. You can also use Export data in Profile to keep a personal JSON backup." },
  { group: "Data and offline use", q: "What happens if I clear browser data?", a: "Signing in again restores synchronized progress. Practice completed offline without a server-backed session exists only in this browser and cannot be recovered after its data is cleared." },
];

const ICONS = {
  home: '<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-7 9 7"/><path d="M5 9.5V21h14V9.5"/><path d="M9 21v-6h6v6"/></svg>',
  practice: '<svg class="nav-icon" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>',
  progress: '<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V12M10 20V5M16 20V9M22 20V3"/></svg>',
  challenges: '<svg class="nav-icon" viewBox="0 0 24 24"><path d="M6 9H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h2"/><path d="M18 9h2a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2h-2"/><path d="M4 5h16v4a6 6 0 0 1-12 0V5z"/><path d="M12 15v4"/><path d="M8 21h8"/></svg>',
  profile: '<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="8" r="5"/><path d="M2 21a8 8 0 0 1 14.4-4.8"/><path d="m16 19 2 2 4-4"/></svg>',
  university: '<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7v14"/><path d="M3 18V5a2 2 0 0 1 2-2h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h1a2 2 0 0 1 2 2v13h-3a4 4 0 0 0-4 3 4 4 0 0 0-4-3H3Z"/></svg>',
  buddies: '<svg class="nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 21a7 7 0 0 0-14 0"/><circle cx="9" cy="8" r="4"/><path d="M22 21a7 7 0 0 0-5-6.7"/><path d="M16 3.3a4 4 0 0 1 0 7.4"/></svg>',
};

const DB_NAME = "seomtorch";
const DB_VERSION = 2;
const app = document.querySelector("#app");
app.addEventListener("click", event => {
  const action = event.target.closest("[data-upgrade-course]");
  if (!action) return;
  showUpgradeModal({ trigger: "locked_explanation", courseCode: action.dataset.upgradeCourse || "ANA 201" });
});
// Keep broken-avatar fallbacks working without inline handlers; the production
// Content Security Policy intentionally blocks HTML onerror attributes.
document.addEventListener("error", event => {
  const image = event.target;
  if (!(image instanceof HTMLImageElement) || !image.dataset.fallbackDisplay) return;
  image.style.display = "none";
  if (image.nextElementSibling) image.nextElementSibling.style.display = image.dataset.fallbackDisplay;
}, true);
const toastRegion = document.querySelector("#toast-region");
let loaderDismissed = false;

function dismissAppLoader() {
  if (loaderDismissed) return;
  loaderDismissed = true;
  if (window.SeomtorchBoot?.ready) { window.SeomtorchBoot.ready(); return; }
  const loader = document.querySelector("#app-loader");
  requestAnimationFrame(() => {
    loader?.classList.add("dismissed");
    setTimeout(() => loader?.remove(), 500);
  });
}

function showLoadingOverlay(title = "Preparing your session", subtitle = "Loading questions and syncing...") {
  hideLoadingOverlay();
  const overlay = document.createElement("div");
  overlay.id = "session-loading-overlay";
  overlay.className = "app-loader";
  overlay.setAttribute("role", "status");
  overlay.setAttribute("aria-live", "polite");
  overlay.setAttribute("aria-label", title);
  overlay.style.zIndex = "300";
  overlay.innerHTML = `<div class="loader-composition"><div class="loader-emblem" aria-hidden="true"><span class="loader-halo"></span><span class="loader-logo-frame"><img src="assets/seomtorch_logo.png" alt=""></span></div><div class="loader-copy"><span>Please wait</span><strong style="font-size:clamp(22px, 5vw, 30px);">${escapeHtml(title)}</strong><p>${escapeHtml(subtitle)}</p></div><div class="loader-rule" aria-hidden="true"><i></i></div></div>`;
  document.body.appendChild(overlay);
}

function hideLoadingOverlay() {
  const overlay = document.querySelector("#session-loading-overlay");
  if (overlay) {
    overlay.classList.add("dismissed");
    setTimeout(() => overlay.remove(), 400);
  }
}

function renderSkeleton(variant = "list", label = "Loading content") {
  const row = (withIcon = true) => `<div class="sk-row">${withIcon ? '<span class="sk-bone sk-circle lg"></span>' : ""}<div class="sk-row-copy"><span class="sk-bone sk-line md"></span><span class="sk-bone sk-line sm"></span></div><span class="sk-bone sk-pill"></span></div>`;
  let body = "";
  if (variant === "uni-departments" || variant === "uni-courses") {
    body = `<div class="sk-card"><span class="sk-bone sk-line sm"></span><span class="sk-bone sk-line xl"></span><span class="sk-bone sk-line md"></span></div>${Array.from({ length: 4 }, () => row(true)).join("")}`;
  } else if (variant === "uni-levels") {
    body = `<div class="sk-hero"><span class="sk-bone sk-circle lg"></span><span class="sk-bone sk-line lg"></span><span class="sk-bone sk-line md"></span></div><div class="sk-grid-3">${Array.from({ length: 3 }, () => '<div class="sk-card"><span class="sk-bone sk-line lg"></span><span class="sk-bone sk-line sm"></span></div>').join("")}</div>`;
  } else if (variant === "uni-course") {
    body = `<div class="sk-hero"><span class="sk-bone sk-line sm"></span><span class="sk-bone sk-line xl"></span><span class="sk-bone sk-line md"></span></div>${Array.from({ length: 2 }, () => `<div class="sk-card"><span class="sk-bone sk-line md"></span>${row(false)}${row(false)}</div>`).join("")}`;
  } else if (variant === "uni-note") {
    body = `<div class="sk-hero"><span class="sk-bone sk-line sm"></span><span class="sk-bone sk-line xl"></span><span class="sk-bone sk-line md"></span></div>${Array.from({ length: 4 }, () => '<div class="sk-card"><span class="sk-bone sk-line md"></span><span class="sk-bone sk-line"></span><span class="sk-bone sk-line"></span><span class="sk-bone sk-line sm"></span></div>').join("")}`;
  } else if (variant === "progress") {
    body = `<div class="sk-grid-4">${Array.from({ length: 4 }, () => '<div class="sk-card"><span class="sk-bone sk-line sm"></span><span class="sk-bone sk-line lg"></span></div>').join("")}</div><div class="sk-card"><span class="sk-bone sk-line md"></span><span class="sk-bone sk-chart"></span></div>${Array.from({ length: 3 }, () => row(false)).join("")}`;
  } else {
    body = Array.from({ length: 4 }, () => row(true)).join("");
  }
  return `<div class="sk-screen ${variant === "uni-courses" ? "sk-screen-uni-courses" : ""}" role="status" aria-live="polite" aria-busy="true" aria-label="${escapeHtml(label)}">${body}</div>`;
}

let db;
let questions = [];
let profile = null;
let authToken = localStorage.getItem("seomtorch-auth-token");
const localDemoMode = ["localhost", "127.0.0.1", "::1"].includes(window.location.hostname);
let pendingEmailApproval = null, pendingAuthRegistration = null, emailApprovalCleanup = null;
let pendingEmailChange = null, emailChangeCleanup = null, emailChangeBusy = false, deferredEmailAuthExpiry = null;
let currentUser = readCachedUser();
let attempts = [];
let bookmarks = [];
let completedTests = [];
let progressDataLoading = false;
let route = "home";
let lastRenderedViewKey = "";
let pageTransitionPending = false;
let selectedSubject = null;
let selectedQuestionCount = 10;
let selectedStudyMinutes = 10;
let activeSession = null;
let sessionTimer = null;
let syncPromise = null;
let pendingSyncCount = 0;
let deferredInstallPrompt = window.__deferredInstallPrompt || null;
let authMode = "signin";
let authPortal = null;
let authMotionController = null;
let landingMotionController = null;
let selectedPracticeMode = "timed"; // 'timed' or 'normal'
let dailySprintCompleted = localStorage.getItem("seomtorch-sprint-" + new Date().toISOString().slice(0,10)) === "done";
let challengesData = null;
let selectedChallengeId = null;
let challengeComposerOpen = false;
let challengeInvitees = [];
let challengeDraft = null;
let challengeCatalog = null;
let challengeCatalogLoading = false;
let challengeCatalogError = "";
let challengeFilter = "all";
let challengesLoading = false;
let challengesError = "";
let challengeCreating = false;
let challengeRefreshTimer = null;
let achievementsData = null;
let progressData = null;
let badgeCelebrationQueue = [];
let badgeCelebrationActive = false;
let badgeCelebrationKnown = new Set();
let dailyTasksData = null;
let dailyTasksLoading = false;
let dailyTasksDrawerOpen = false;
let profileDailyTasksOpen = false;
let dailyTasksLoadedMode = null;
let dailyTasksRequestToken = 0;
const reportedStudyBlocksToday = new Set();

function syncXpIndicators() {
  if (!profile) return;
  const xp = xpState();
  const xpPanel = document.querySelector(".xp-panel");
  if (xpPanel) {
    const strong = xpPanel.querySelector("strong");
    const span = xpPanel.querySelector("span");
    const bar = xpPanel.querySelector(".xp-track > i");
    const small = xpPanel.querySelector("small");
    if (strong) strong.textContent = `Level ${xp.level}`;
    if (span) span.textContent = `${xp.xp} XP`;
    if (bar) bar.style.width = `${xp.percent}%`;
    if (small) small.textContent = `${xp.remaining} XP to next level`;
  }
  const topPill = document.querySelector(".top-xp-level-pill");
  if (topPill) {
    topPill.title = `Level ${xp.level} · ${xp.remaining} XP to next level`;
    const label = topPill.querySelector(":scope > span");
    const ringFill = topPill.querySelector(".circle-fill");
    const ringNum = topPill.querySelector(".level-badge-number");
    if (label) label.textContent = `Level ${xp.level} · ${xp.xp} XP`;
    if (ringFill) ringFill.setAttribute("stroke-dasharray", `${Math.max(6, xp.percent)}, 100`);
    if (ringNum) ringNum.textContent = String(xp.level);
  }
}

function dailyTasksHidden() {
  return (!authToken && !localDemoMode) || !currentUser || !profile || ["session", "email-verification", "change-email", "profile"].includes(route);
}

function handleDailyTaskNavigation(button) {
  const targetRoute = button.dataset.taskRoute || "practice";
  const taskCode = button.dataset.taskCode || "";
  const subject = button.dataset.taskSubject || "";
  const mode = button.dataset.taskMode || "";
  dailyTasksDrawerOpen = false;
  if (targetRoute === "university") {
    if (getActiveMode() !== "university") {
      handleModeSwitch("university");
      return;
    }
    route = "university";
    if (!uniCourseId) uniRoute = "departments";
    render();
    return;
  }
  if (getActiveMode() !== "aspirant") {
    handleModeSwitch("aspirant");
    return;
  }
  if (taskCode === "asp_sprint_combo" && !dailySprintCompleted) {
    route = "daily-sprint";
    render();
    return;
  }
  selectedSubject = subject || null;
  if (mode === "timed") selectedPracticeMode = "timed";
  route = "practice";
  render();
}

function bindProfileDailyTasksSection() {
  const details = document.querySelector("#profile-daily-tasks-summary .profile-daily-tasks-details");
  details?.addEventListener("toggle", () => {
    profileDailyTasksOpen = details.open;
  });
  document.querySelectorAll("#profile-daily-tasks-summary .daily-task-go").forEach(btn => {
    btn.addEventListener("click", () => handleDailyTaskNavigation(btn));
  });
}

function bindDailyTasksDock() {
  const mount = document.querySelector("#daily-tasks-mount");
  if (!mount) return;
  const fab = mount.querySelector("#daily-tasks-fab");
  fab?.addEventListener("click", () => {
    if (fab.dataset.openProfileTasks === "1") {
      dailyTasksDrawerOpen = false;
      profileDailyTasksOpen = true;
      route = "profile";
      render();
      requestAnimationFrame(() => {
        document.querySelector("#profile-daily-tasks-summary")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
      return;
    }
    dailyTasksDrawerOpen = !dailyTasksDrawerOpen;
    updateDailyTasksDock();
    if (dailyTasksDrawerOpen && (!dailyTasksData || dailyTasksLoadedMode !== getActiveMode())) {
      loadDailyTasks({ autoPeek: false, force: true });
    }
  });
  mount.querySelector("#daily-tasks-close")?.addEventListener("click", () => {
    dailyTasksDrawerOpen = false;
    updateDailyTasksDock();
  });
  mount.querySelectorAll(".daily-task-go").forEach(btn => {
    btn.addEventListener("click", () => handleDailyTaskNavigation(btn));
  });
}

function updateDailyTasksDock() {
  const mount = document.querySelector("#daily-tasks-mount");
  if (mount) {
    mount.innerHTML = renderDailyTasksFloating({
      tasksData: dailyTasksData,
      open: dailyTasksDrawerOpen,
      isUniversity: getActiveMode() === "university",
      hidden: dailyTasksHidden(),
      loading: dailyTasksLoading,
    });
    bindDailyTasksDock();
  }
  const profileSection = document.querySelector("#profile-daily-tasks-summary");
  if (profileSection && route === "profile") {
    profileSection.outerHTML = renderProfileDailyTasksSummary({
      tasksData: dailyTasksData,
      isUniversity: getActiveMode() === "university",
      loading: dailyTasksLoading,
      open: profileDailyTasksOpen,
    });
    bindProfileDailyTasksSection();
  }
}

function handleDailyTaskUpdates(payload) {
  if (!payload) return;
  const activeTrack = getActiveMode() === "university" ? "university" : "aspirant";
  if (localDemoMode && profile && (payload.newly_completed || []).length) {
    const bonusXp = payload.newly_completed.reduce((sum, item) => sum + (Number(item.reward_xp) || 0), 0);
    if (bonusXp > 0) {
      profile.xp = (Number(profile.xp) || 0) + bonusXp;
      put("profile", profile).catch(() => {});
      syncXpIndicators();
    }
  }
  if (!payload.track || payload.track === activeTrack) {
    if (payload.all_completed) dailyTasksDrawerOpen = false;
    dailyTasksData = payload;
    dailyTasksLoadedMode = activeTrack;
    updateDailyTasksDock();
  }
  for (const item of payload.newly_completed || []) {
    showToast(`✓ Daily task complete: ${item.title} (+${item.reward_xp} XP)`);
  }
  if (payload.all_completed && (payload.newly_completed || []).length) {
    showToast("All daily tasks finished! View your summary anytime on your Profile page.");
  }
}

function runLocalDailyTasks({ autoPeek = false } = {}) {
  if (!localDemoMode || !currentUser) return null;
  const track = getActiveMode() === "university" ? "university" : "aspirant";
  const payload = evaluateLocalDailyTasks({ track, attempts, completedTests });
  dailyTasksData = payload;
  dailyTasksLoadedMode = track;
  dailyTasksLoading = false;
  if (autoPeek && shouldAutoPeekDailyTasks(payload) && !dailyTasksHidden()) {
    dailyTasksDrawerOpen = true;
  }
  if ((payload.newly_completed || []).length) {
    handleDailyTaskUpdates(payload);
  } else {
    updateDailyTasksDock();
  }
  return payload;
}

async function loadDailyTasks({ autoPeek = true, force = false } = {}) {
  if (!currentUser) return;
  if (localDemoMode) {
    runLocalDailyTasks({ autoPeek });
    return;
  }
  if (!authToken) return;
  const track = getActiveMode() === "university" ? "university" : "aspirant";
  if (!force && dailyTasksLoading && dailyTasksLoadedMode === track) return;
  const token = authToken;
  const reqId = ++dailyTasksRequestToken;
  dailyTasksLoading = true;
  updateDailyTasksDock();
  try {
    const data = await api.dailyTasks(token, track);
    if (token !== authToken || reqId !== dailyTasksRequestToken) return;
    if (data.stats) {
      applyRemoteStats(data.stats);
      await put("profile", profile).catch(() => {});
      syncXpIndicators();
    }
    const { stats: _ignoredStats, ...tasksPayload } = data;
    dailyTasksData = tasksPayload;
    dailyTasksLoadedMode = track;
    if (autoPeek && shouldAutoPeekDailyTasks(tasksPayload) && !dailyTasksHidden()) {
      dailyTasksDrawerOpen = true;
    }
    if ((tasksPayload.newly_completed || []).length) {
      handleDailyTaskUpdates(tasksPayload);
    }
  } catch {
    // Non-critical if offline; dock preserves cached state
  } finally {
    if (reqId === dailyTasksRequestToken) {
      dailyTasksLoading = false;
      updateDailyTasksDock();
    }
  }
}

async function recordStudyTaskActivity(kind, itemKey) {
  if (!kind || !itemKey) return;
  if (localDemoMode) {
    if (recordLocalStudyEvent(kind, itemKey)) runLocalDailyTasks({ autoPeek: false });
    return;
  }
  if (!authToken) return;
  const dedupeKey = `${kind}:${itemKey}:${new Date().toISOString().slice(0, 10)}`;
  if (reportedStudyBlocksToday.has(dedupeKey)) return;
  reportedStudyBlocksToday.add(dedupeKey);
  const token = authToken;
  try {
    const response = await api.recordDailyTaskEvent(token, { kind, item_key: itemKey, track: "university" });
    if (token !== authToken) return;
    if (response.stats) {
      applyRemoteStats(response.stats);
      await put("profile", profile).catch(() => {});
      syncXpIndicators();
    }
    if (response.daily_tasks) handleDailyTaskUpdates(response.daily_tasks);
    if (response.badges_earned?.length) handleEarnedBadges(response.badges_earned);
  } catch {
    reportedStudyBlocksToday.delete(dedupeKey);
  }
}
let uniRoute = "departments"; // departments | levels | courses | course | note
let uniDeptId = null;
let uniLevel = null;
let uniCourseId = null;
let uniContentCache = {};
let uniContentCacheOwner = "";
let uniDepartments = null;
let uniNoteFile = null;
let uniNoteTitle = null;
let uniNoteActiveBlock = 1;
let uniNoteViewMode = "step"; // "step" | "all"
let uniNoteCategoryFilter = "all";
let uniNoteGlossaryOpen = false;
let uniNotePlayingBlockId = null;
let uniNoteSpeechRate = 1.0;
let uniNoteRevealedMap = {};
let uniNoteTranscriptOpenMap = {};

/* ─── Monetization & Access Control State ──────────────────────────────── */
let subscriptionConfig = null;
let subscriptionStateReady = false;
let universityIntroductionPending = false;
let universityIntroductionTimer = null;
let subscriptionRefreshTimer = null;
let subscriptionExpiryTimer = null;
let subscriptionRefreshBusy = false;
let subscriptionRequestSequence = 0;
let screenshotProtectionEnabled = (() => {
  try {
    const cached = localStorage.getItem("seomtorch-screenshot-protection");
    return cached !== null ? cached === "true" : true;
  } catch (e) {
    return true;
  }
})();
let userAccessData = {
  has_all_access: false,
  unlocked_courses: [],
  limited_access_active: false,
  limited_access_days_remaining: 0,
  limited_access_expires_at: null,
  access_percentage: 0,
  access_status: "not_applicable",
  monthly_price: 850,
  quarterly_price: 2500,
  semester_price: 850,
  expires_at: null,
};

function subscriptionAccessFingerprint(access) {
  return JSON.stringify({
    has_all_access: Boolean(access?.has_all_access),
    unlocked_courses: [...(access?.unlocked_courses || [])].sort(),
    limited_access_active: Boolean(access?.limited_access_active),
    limited_access_expires_at: access?.limited_access_expires_at || null,
    access_percentage: Number(access?.access_percentage) || 0,
    access_status: access?.access_status || "not_applicable",
    expires_at: access?.expires_at || null,
  });
}

function scheduleSubscriptionExpiryRefresh() {
  clearTimeout(subscriptionExpiryTimer);
  const expiresAt = (userAccessData?.has_all_access || (userAccessData?.unlocked_courses || []).length > 0)
    ? userAccessData?.expires_at
    : userAccessData?.limited_access_active ? userAccessData?.limited_access_expires_at : null;
  const expiryTime = expiresAt ? new Date(expiresAt).getTime() : NaN;
  if (!Number.isFinite(expiryTime) || !authToken) return;
  // Re-check at the boundary; long dates are chunked to the maximum safe timeout.
  const delay = Math.max(1000, Math.min(expiryTime - Date.now() + 1000, 2147480000));
  subscriptionExpiryTimer = setTimeout(() => {
    loadSubscriptionState({ refreshCurrentUniversity: true }).catch(() => {});
  }, delay);
}

async function loadSubscriptionState({ refreshCurrentUniversity = false } = {}) {
  const ownerToken = authToken;
  const requestSequence = ++subscriptionRequestSequence;
  subscriptionStateReady = false;
  try {
    const data = await api.subscriptionConfig(ownerToken);
    if (ownerToken !== authToken || requestSequence !== subscriptionRequestSequence) return;
    if (data) {
      const previousAccess = subscriptionAccessFingerprint(userAccessData);
      subscriptionConfig = data;
      subscriptionStateReady = Boolean(data.user_access && authToken);
      if (data.screenshot_protection_enabled !== undefined) {
        screenshotProtectionEnabled = Boolean(data.screenshot_protection_enabled);
        try {
          localStorage.setItem("seomtorch-screenshot-protection", String(screenshotProtectionEnabled));
        } catch (e) {}
        updateScreenProtectionState();
      }
      if (data.user_access) {
        userAccessData = data.user_access;
      }
      const accessChanged = previousAccess !== subscriptionAccessFingerprint(userAccessData);
      if (accessChanged) {
        // The browser cache may contain notes/questions fetched under the previous entitlement.
        uniContentCache = {};
        if (refreshCurrentUniversity && route === "university") render();
      }
      scheduleSubscriptionExpiryRefresh();
    }
  } catch (err) {
    // offline or backend not reachable
  }
}

function hasCourseAccess(courseCode) {
  if (!courseCode) return false;
  const norm = String(courseCode).trim().toUpperCase();
  const normalizedCode = norm.replace(/\s+/g, "");
  const catalogCodes = (subscriptionConfig?.university_courses || []).map(course => String(course.code || "").toUpperCase().replace(/\s+/g, ""));
  const legacyCodes = ["ANA201", "ANA203", "PIO201"];
  const isUniCourse = [...catalogCodes, ...legacyCodes].some(code => code && (normalizedCode.includes(code) || code.includes(normalizedCode)));
  if (!isUniCourse) return true;
  if (userAccessData?.has_all_access) return true;
  return (userAccessData?.unlocked_courses || []).some(code => {
    const unlockedCode = String(code || "").toUpperCase().replace(/\s+/g, "");
    return unlockedCode === "ALL" || unlockedCode === normalizedCode || (unlockedCode && normalizedCode.includes(unlockedCode));
  });
}

function hasAllAccess() {
  return Boolean(userAccessData?.has_all_access);
}

function universityOfferOptions() {
  return { user: currentUser, mode: getActiveMode(), access: userAccessData, ready: subscriptionStateReady };
}

function queueUniversityIntroduction() {
  clearTimeout(universityIntroductionTimer);
  if (!universityIntroductionPending || route === "session" || !eligibleForUniversityOffer(universityOfferOptions())) return;
  universityIntroductionTimer = setTimeout(() => {
    if (route === "session" || !authToken) return;
    const shown = maybeShowUniversityIntroduction({
      ...universityOfferOptions(), config: subscriptionConfig, escapeHtml,
      onViewPlans: () => showUpgradeModal({ trigger: "signin_introduction" }),
    });
    if (shown || !document.querySelector('[aria-modal="true"]')) universityIntroductionPending = false;
  }, 900);
}

function hasLimitedUniversityAccess() {
  return Boolean(userAccessData?.limited_access_active);
}

const AVATAR_PRESETS = [
  { id: "varsity-male", name: "Varsity (Male)", persona: "Varsity", gender: "male", file: "assets/avatars/varsity-male.webp" },
  { id: "varsity-female", name: "Varsity (Female)", persona: "Varsity", gender: "female", file: "assets/avatars/varsity-female.webp" },
  { id: "scholar-female", name: "Reading (Female)", persona: "Scholar", gender: "female", file: "assets/avatars/scholar-female.webp" },
  { id: "scholar-male", name: "Reading (Male)", persona: "Scholar", gender: "male", file: "assets/avatars/scholar-male.webp" },
  { id: "audio-male", name: "Focus (Male)", persona: "Focus", gender: "male", file: "assets/avatars/audio-male.webp" },
  { id: "audio-female", name: "Focus (Female)", persona: "Focus", gender: "female", file: "assets/avatars/audio-female.webp" },
  { id: "medic-female", name: "Pre-Med (Female)", persona: "Pre-Med", gender: "female", file: "assets/avatars/medic-female.webp" },
  { id: "medic-male", name: "Pre-Med (Male)", persona: "Pre-Med", gender: "male", file: "assets/avatars/medic-male.webp" },
  { id: "hijab-female", name: "Modest (Female)", persona: "Modest", gender: "female", file: "assets/avatars/hijab-female.webp" }
];

function getRandomAvatarId(gender = null) {
  const normalized = gender ? String(gender).toLowerCase().trim() : null;
  const pool = normalized ? AVATAR_PRESETS.filter(a => a.gender === normalized) : AVATAR_PRESETS;
  const list = pool.length > 0 ? pool : AVATAR_PRESETS;
  return list[Math.floor(Math.random() * list.length)].id;
}

function getAvatarSrc(avatarId) {
  if (!avatarId) return null;
  const match = AVATAR_PRESETS.find(p => p.id === avatarId || p.file === avatarId);
  if (match) return match.file;
  if (avatarId.startsWith("assets/") || avatarId.startsWith("http") || avatarId.startsWith("data:")) return avatarId;
  return `assets/avatars/${avatarId}.webp`;
}

function renderAvatarMarkup(avatarId, size = 36) {
  const src = getAvatarSrc(avatarId);
  if (src) {
    return `<img src="${escapeHtml(src)}" alt="Student avatar" class="avatar-img-element" width="${size}" height="${size}" data-fallback-display="grid"><span class="avatar-fallback-initials" style="display:none;">${initials()}</span>`;
  }
  return `<span class="avatar-fallback-initials">${initials()}</span>`;
}

let buddiesMatches = { onApp: getSavedBuddies(), invites: [] };
let buddiesLoading = false;
let buddiesSearchOpen = false;
let communityNetworkData = null;
let communityLeaderboardData = null;
let communityActiveTab = "buddies";
let communityLoaded = false;
let communityError = "";
let communityInboxData = null;
let communityChatPeer = null;
let communityOwnerId = null;
let communityRequestNonce = 0;
let communitySearchResults = [];
let communitySearchQuery = "";
let communityFindFilter = "all";
let communityFindSuggestions = [];
let communitySuggestionsLoaded = false;
let communitySearching = false;
let communityLoading = false;

function getCachedCommunityNetwork() {
  try { return JSON.parse(localStorage.getItem("seomtorch-community-network:" + currentUser?.public_id) || "null"); }
  catch { return null; }
}
function getCachedCommunityLeaderboard() {
  try { return JSON.parse(localStorage.getItem("seomtorch-community-leaderboard:" + currentUser?.public_id) || "null"); }
  catch { return null; }
}

async function loadCommunityData(force = false) {
  if (!authToken || (communityLoading && !force)) return;
  const token = authToken, owner = currentUser?.public_id, requestId = ++communityRequestNonce;
  communityLoading = true;
  communityNetworkData ||= getCachedCommunityNetwork();
  communityLeaderboardData ||= getCachedCommunityLeaderboard();
  const [net, board, inbox, suggestions] = await Promise.all([
    api.communityNetwork(token).catch(() => null),
    api.communityLeaderboard(token).catch(() => null),
    api.buddyInbox(token).catch(() => null),
    api.communitySuggestions(token).catch(() => null),
  ]);
  if (token !== authToken || owner !== currentUser?.public_id || requestId !== communityRequestNonce) return;
  communityLoaded = true;
  communityLoading = false;
  communityError = net ? "" : "We couldn’t refresh your connections.";
  if (net) {
    communityNetworkData = net;
    try { localStorage.setItem("seomtorch-community-network:" + owner, JSON.stringify(net)); } catch {}
  }
  if (board) {
    communityLeaderboardData = board;
    try { localStorage.setItem("seomtorch-community-leaderboard:" + owner, JSON.stringify(board)); } catch {}
  }
  if (inbox) communityInboxData = inbox;
  if (suggestions?.results) {
    communityFindSuggestions = suggestions.results;
    communitySuggestionsLoaded = true;
  }
  if (route === "buddies" && (communityActiveTab !== "messages" || !document.querySelector("#buddy-messenger"))) renderBuddies();
  if (route === "profile") renderProfile();
}

function patchCommunityDiscoveryFollowState(publicId, nextState) {
  const isMutual = nextState === "mutual";
  const applyPatch = list => list.map(s => (s.public_id === publicId ? { ...s, follow_state: nextState, is_mutual: isMutual } : s));
  communitySearchResults = applyPatch(communitySearchResults);
  communityFindSuggestions = applyPatch(communityFindSuggestions);
}

async function handleFollowStudent(publicId, studentName = "") {
  if (localDemoMode && !authToken) {
    const current = [...communitySearchResults, ...communityFindSuggestions].find(s => s.public_id === publicId);
    const becomesMutual = current?.follow_state === "followed_by";
    patchCommunityDiscoveryFollowState(publicId, becomesMutual ? "mutual" : "following");
    showToast(becomesMutual ? `You and ${studentName || publicId} are now buddies.` : `Followed ${studentName || publicId}`);
    if (route === "buddies") renderBuddies();
    return;
  }
  if (!authToken) return;
  try {
    const res = await api.followUser(authToken, publicId);
    showToast(res.is_mutual ? `You and ${studentName || publicId} are now buddies.` : `Followed ${studentName || publicId}`);
    patchCommunityDiscoveryFollowState(publicId, res.is_mutual ? "mutual" : "following");
    await loadCommunityData(true);
  } catch (err) {
    showToast(err.message || "Failed to follow student");
  }
}

function removeLocalCommunityConnection(publicId, blocked = false) {
  const net = communityNetworkData || getCachedCommunityNetwork();
  if (net) {
    const keep = item => item.public_id !== publicId;
    const buddies = (net.buddies || []).filter(keep);
    const following = (net.following || []).filter(keep);
    const followers = blocked ? (net.followers || []).filter(keep) : (net.followers || []);
    communityNetworkData = { ...net, buddies, following, followers, counts: { buddies: buddies.length, following: following.length, followers: followers.length } };
    try { localStorage.setItem("seomtorch-community-network:" + currentUser.public_id, JSON.stringify(communityNetworkData)); } catch {}
  }
  if (communityChatPeer?.public_id === publicId) communityChatPeer = null;
  const board = communityLeaderboardData || getCachedCommunityLeaderboard();
  if (board) {
    communityLeaderboardData = { ...board, leaderboard: (board.leaderboard || []).filter(item => item.public_id !== publicId) };
    try { localStorage.setItem("seomtorch-community-leaderboard:" + currentUser.public_id, JSON.stringify(communityLeaderboardData)); } catch {}
  }
  if (communityInboxData) {
    const conversations = communityInboxData.conversations.filter(item => item.public_id !== publicId);
    communityInboxData = { conversations, unread: conversations.reduce((total, item) => total + (item.unread || 0), 0) };
  }
}

async function handleUnfollowStudent(publicId, studentName = "") {
  if (localDemoMode && !authToken) {
    patchCommunityDiscoveryFollowState(publicId, "none");
    showToast(`Unfollowed ${studentName || publicId}`);
    if (route === "buddies") renderBuddies();
    return;
  }
  if (!authToken) return;
  try {
    await api.unfollowUser(authToken, publicId);
    removeLocalCommunityConnection(publicId);
    showToast(`Unfollowed ${studentName || publicId}`);
    const followsYou = communityNetworkData?.followers?.some(item => item.public_id === publicId);
    patchCommunityDiscoveryFollowState(publicId, followsYou ? "followed_by" : "none");
    await loadCommunityData(true);
  } catch (err) {
    showToast(err.message || "Failed to unfollow");
  }
}

function getSavedBuddies() {
  try { return JSON.parse(localStorage.getItem("seomtorch-saved-buddies:" + currentUser?.public_id) || "[]"); }
  catch { return []; }
}

function saveBuddies(list) {
  try { localStorage.setItem("seomtorch-saved-buddies:" + currentUser?.public_id, JSON.stringify(list)); }
  catch {}
}
window.addEventListener("beforeinstallprompt", event => {
  event.preventDefault();
  deferredInstallPrompt = event;
  window.__deferredInstallPrompt = event;
  if (authToken && currentUser && profile && route !== "session") render();
});
window.addEventListener("pwa-install-ready", event => {
  deferredInstallPrompt = event.detail || window.__deferredInstallPrompt;
  if (authToken && currentUser && profile && route !== "session") render();
});
window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  window.__deferredInstallPrompt = null;
  showToast("Seomtorch installed successfully");
  if (route !== "session") render();
});

function readCachedUser() {
  try { return JSON.parse(localStorage.getItem("seomtorch-auth-user") || "null"); }
  catch { localStorage.removeItem("seomtorch-auth-user"); return null; }
}

function getActiveMode() {
  return currentUser?.active_mode || localStorage.getItem("seomtorch-active-mode") || "aspirant";
}

function hasAspirantProfile() {
  return Boolean(currentUser?.has_aspirant_profile || currentUser?.aspirant_profile);
}

function hasUniversityProfile() {
  return Boolean(currentUser?.has_university_profile || currentUser?.university_profile);
}

async function handleModeSwitch(targetMode) {
  const currentMode = getActiveMode();
  if (targetMode === currentMode) return;
  if (targetMode === "university") {
    if (!hasUniversityProfile()) {
      showUniversityRegistrationModal();
      return;
    }
  } else if (targetMode === "aspirant") {
    if (!hasAspirantProfile()) {
      showAspirantRegistrationModal();
      return;
    }
  }

  await performModeSwitch(targetMode);
}

async function performModeSwitch(targetMode) {
  if (authToken && !localDemoMode) {
    try {
      const response = await api.switchMode(authToken, targetMode);
      if (response.user) currentUser = response.user;
    } catch (caught) {
      showToast(caught instanceof ApiError ? caught.message : "Could not switch learning portals. Please try again.");
      return false;
    }
  }

  const shellEl = document.querySelector(".app-shell") || document.body;
  shellEl.classList.add("portal-switching");

  await new Promise(resolve => setTimeout(resolve, 140));

  if (currentUser && !localDemoMode) {
    currentUser.active_mode = targetMode;
    localStorage.setItem("seomtorch-auth-user", JSON.stringify(currentUser));
  }
  if (currentUser && localDemoMode) currentUser.active_mode = targetMode;
  localStorage.setItem("seomtorch-active-mode", targetMode);
  closeStudentDialogs();
  universityIntroductionPending = targetMode === "university";
  dailyTasksData = null;
  dailyTasksLoadedMode = null;
  dailyTasksDrawerOpen = false;
  route = "home";
  if (targetMode === "university") {
    uniRoute = "departments";
    uniDeptId = null;
    uniLevel = null;
    uniCourseId = null;
  } else {
    selectedSubject = null;
  }
  render();
  loadDailyTasks({ autoPeek: true, force: true });

  requestAnimationFrame(() => {
    const newShell = document.querySelector(".app-shell") || document.body;
    newShell.classList.remove("portal-switching");
    newShell.classList.add("portal-switched-in");
    setTimeout(() => newShell.classList.remove("portal-switched-in"), 350);
  });

  showToast(targetMode === "university" ? "Switched to University Portal" : "Switched to Aspirants Portal");
  return true;
}

function showUniversityRegistrationModal(onSuccess, { activateOnSave = true } = {}) {
  const existingModal = document.querySelector("#mode-modal-backdrop");
  if (existingModal) existingModal.remove();

  const backdrop = document.createElement("div");
  backdrop.id = "mode-modal-backdrop";
  backdrop.className = "mode-modal-backdrop";
  backdrop.innerHTML = `
    <div class="mode-modal">
      <span class="mode-modal-badge uni-badge">
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3L2 8l10 5 10-5-10-5z"/><path d="M6 10.5v5c0 3 3 5.5 6 5.5s6-2.5 6-5.5v-5"/><path d="M22 8v6"/></svg>
        <span>Academic Enrollment</span>
      </span>
      <h2>${currentUser?.university_profile ? "Review your university profile" : "Set up your university profile"}</h2>
      <p class="mode-modal-desc">Add your institution, department and current level. Review the details before saving; you can update them later.</p>
      <form id="uni-reg-modal-form" class="mode-modal-form">
        <div class="field">
          <label for="modal-uni-name">University / Institution *</label>
          <input id="modal-uni-name" name="university_name" type="text" placeholder="e.g. University of Ilorin (UNILORIN)" required value="${escapeHtml(currentUser?.university_profile?.university_name || "")}">
        </div>
        <div class="field">
          <label for="modal-uni-faculty">Faculty</label>
          <input id="modal-uni-faculty" name="faculty" type="text" placeholder="e.g. Basic Medical Sciences" value="${escapeHtml(currentUser?.university_profile?.faculty || "")}">
        </div>
        <div class="field">
          <label for="modal-uni-dept">Department *</label>
          <input id="modal-uni-dept" name="department" type="text" placeholder="e.g. Anatomy" required value="${escapeHtml(currentUser?.university_profile?.department || "")}">
        </div>
        <div class="field">
          <label for="modal-uni-level">Academic Level *</label>
          <select id="modal-uni-level" name="level" required>
            <option value="100" ${currentUser?.university_profile?.level === 100 ? "selected" : ""}>100 Level</option>
            <option value="200" ${(!currentUser?.university_profile?.level || currentUser?.university_profile?.level === 200) ? "selected" : ""}>200 Level</option>
            <option value="300" ${currentUser?.university_profile?.level === 300 ? "selected" : ""}>300 Level</option>
            <option value="400" ${currentUser?.university_profile?.level === 400 ? "selected" : ""}>400 Level</option>
            <option value="500" ${currentUser?.university_profile?.level === 500 ? "selected" : ""}>500 Level</option>
            <option value="600" ${currentUser?.university_profile?.level === 600 ? "selected" : ""}>600 Level</option>
          </select>
        </div>
        <label class="portal-confirm-check"><input type="checkbox" name="confirm_profile" required><span>I have reviewed these details and confirm they are accurate.</span></label>
        <div id="uni-modal-error" class="auth-error" role="alert"></div>
        <div class="button-row">
          <button type="button" class="button outline" id="close-uni-modal">Cancel</button>
          <button type="submit" class="button accent">${activateOnSave ? "Save and continue to University Portal →" : "Save University profile"}</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(backdrop);

  backdrop.querySelector("#close-uni-modal").addEventListener("click", () => backdrop.remove());
  backdrop.addEventListener("click", e => { if (e.target === backdrop) backdrop.remove(); });

  const form = backdrop.querySelector("#uni-reg-modal-form");
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    const err = form.querySelector("#uni-modal-error");
    btn.disabled = true;
    btn.textContent = "Saving…";
    err.textContent = "";

    const fd = new FormData(form);
    const payload = {
      university_name: String(fd.get("university_name")).trim(),
      faculty: String(fd.get("faculty")).trim(),
      department: String(fd.get("department")).trim(),
      level: Number(fd.get("level")),
      current_courses: []
    };

    try {
      if (authToken) {
        const res = await api.saveUniversityProfile(authToken, payload);
        if (res.user) currentUser = res.user;
      }
      if (!currentUser) currentUser = {};
      currentUser.has_university_profile = true;
      currentUser.university_profile = payload;
      const nextMode = activateOnSave ? "university" : getActiveMode();
      if (activateOnSave && authToken && !localDemoMode) {
        const switched = await api.switchMode(authToken, "university");
        if (switched.user) currentUser = switched.user;
      }
      currentUser.active_mode = nextMode;
      localStorage.setItem("seomtorch-auth-user", JSON.stringify(currentUser));
      localStorage.setItem("seomtorch-active-mode", nextMode);
      backdrop.remove();
      showToast(activateOnSave ? "University profile confirmed. Portal ready." : "University profile saved. You can switch to it whenever you’re ready.");
      if (onSuccess) onSuccess();
      else if (activateOnSave) {
        route = "home";
        uniRoute = "departments";
        render();
      } else {
        renderProfile();
      }
    } catch (caught) {
      err.textContent = caught instanceof ApiError ? caught.message : "Failed to save profile. Please try again.";
      btn.disabled = false;
      btn.textContent = activateOnSave ? "Save and continue to University Portal →" : "Save University profile";
    }
  });
}

function showAspirantRegistrationModal(onSuccess, { activateOnSave = true } = {}) {
  const existingModal = document.querySelector("#mode-modal-backdrop");
  if (existingModal) existingModal.remove();

  const backdrop = document.createElement("div");
  backdrop.id = "mode-modal-backdrop";
  backdrop.className = "mode-modal-backdrop";
  backdrop.innerHTML = `
    <div class="mode-modal">
      <span class="mode-modal-badge aspirant-badge">
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
        <span>Exam Preparation</span>
      </span>
      <h2>${currentUser?.aspirant_profile ? "Review your aspirant profile" : "Set up your aspirant profile"}</h2>
      <p class="mode-modal-desc">Set your target examination, year and (optionally) subjects. Review the details before saving; you can update them later.</p>
      <form id="aspirant-reg-modal-form" class="mode-modal-form">
        <div class="field">
          <label for="modal-exam-type">Target Examination *</label>
          <select id="modal-exam-type" name="exam_type" required>
            <option value="jamb" ${(!currentUser?.aspirant_profile?.exam_type || currentUser.aspirant_profile.exam_type === "jamb") ? "selected" : ""}>JAMB UTME</option>
            <option value="waec" ${currentUser?.aspirant_profile?.exam_type === "waec" ? "selected" : ""}>WAEC SSCE</option>
            <option value="neco" ${currentUser?.aspirant_profile?.exam_type === "neco" ? "selected" : ""}>NECO SSCE</option>
            <option value="post_utme" ${currentUser?.aspirant_profile?.exam_type === "post_utme" ? "selected" : ""}>POST-UTME</option>
          </select>
        </div>
        <div class="field">
          <label for="modal-target-year">Target Year *</label>
          <input id="modal-target-year" name="target_year" type="number" min="2020" max="2035" value="${escapeHtml(currentUser?.aspirant_profile?.target_year || 2026)}" required>
        </div>
        <div class="field">
          <label>Target Subjects <span>(Optional)</span></label>
          <div class="subject-pills-select">
            ${["english", "mathematics", "biology", "chemistry", "physics", "economics", "government", "literature-in-english", "computer-studies"].map(sId => {
              const sObj = SUBJECTS.find(s => s.id === sId) || { name: sId };
              const preferred = currentUser?.aspirant_profile?.preferred_subjects || [];
              return `<label class="subject-pill-label"><input type="checkbox" name="preferred_subjects" value="${sId}" ${preferred.includes(sId) ? "checked" : ""}> ${sObj.name}</label>`;
            }).join("")}
          </div>
        </div>
        <label class="portal-confirm-check"><input type="checkbox" name="confirm_profile" required><span>I have reviewed these details and confirm they are accurate.</span></label>
        <div id="aspirant-modal-error" class="auth-error" role="alert"></div>
        <div class="button-row">
          <button type="button" class="button outline" id="close-aspirant-modal">Cancel</button>
          <button type="submit" class="button accent">${activateOnSave ? "Save and continue to Aspirants Portal →" : "Save Aspirant profile"}</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(backdrop);

  backdrop.querySelector("#close-aspirant-modal").addEventListener("click", () => backdrop.remove());
  backdrop.addEventListener("click", e => { if (e.target === backdrop) backdrop.remove(); });

  const form = backdrop.querySelector("#aspirant-reg-modal-form");
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const btn = form.querySelector("button[type=submit]");
    const err = form.querySelector("#aspirant-modal-error");
    btn.disabled = true;
    btn.textContent = "Saving…";
    err.textContent = "";

    const fd = new FormData(form);
    const preferred = Array.from(form.querySelectorAll("input[name=preferred_subjects]:checked")).map(cb => cb.value);
    const payload = {
      exam_type: String(fd.get("exam_type")),
      target_year: Number(fd.get("target_year")),
      preferred_subjects: preferred
    };

    try {
      if (authToken) {
        const res = await api.saveAspirantProfile(authToken, payload);
        if (res.user) currentUser = res.user;
      }
      if (!currentUser) currentUser = {};
      currentUser.has_aspirant_profile = true;
      currentUser.aspirant_profile = payload;
      const nextMode = activateOnSave ? "aspirant" : getActiveMode();
      if (activateOnSave && authToken && !localDemoMode) {
        const switched = await api.switchMode(authToken, "aspirant");
        if (switched.user) currentUser = switched.user;
      }
      currentUser.active_mode = nextMode;
      localStorage.setItem("seomtorch-auth-user", JSON.stringify(currentUser));
      localStorage.setItem("seomtorch-active-mode", nextMode);
      backdrop.remove();
      showToast(activateOnSave ? "Aspirant profile confirmed. Portal ready." : "Aspirant profile saved. You can switch to it whenever you’re ready.");
      if (onSuccess) onSuccess();
      else if (activateOnSave) {
        route = "home";
        selectedSubject = null;
        render();
      } else {
        renderProfile();
      }
    } catch (caught) {
      err.textContent = caught instanceof ApiError ? caught.message : "Failed to save profile. Please try again.";
      btn.disabled = false;
      btn.textContent = activateOnSave ? "Save and continue to Aspirants Portal →" : "Save Aspirant profile";
    }
  });
}

function saveActiveSession() {
  if (!activeSession || (activeSession.finished && (activeSession.mode !== "challenge" || activeSession.challengeResult))) {
    localStorage.removeItem("seomtorch-active-session");
    return;
  }
  try {
    localStorage.setItem("seomtorch-active-session", JSON.stringify(activeSession));
  } catch (err) {
    console.warn("Could not persist active session:", err);
  }
}

function clearActiveSession() {
  localStorage.removeItem("seomtorch-active-session");
}

function restoreActiveSession() {
  try {
    const raw = localStorage.getItem("seomtorch-active-session");
    if (!raw) return null;
    const session = JSON.parse(raw);
    if (!session || !session.queue || session.queue.length === 0 || (session.finished && session.mode !== "challenge")) {
      localStorage.removeItem("seomtorch-active-session");
      return null;
    }
    session.finalizing = false;
    session.challengeCompletionStarted = false;
    // Re-hydrate full question data from question bank
    session.queue = session.queue.map(q => {
      if (session.mode === "challenge") return q;
      const full = questionById(q.id);
      return full ? { ...full, ...q } : q;
    });
    return session;
  } catch {
    localStorage.removeItem("seomtorch-active-session");
    return null;
  }
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains("profile")) database.createObjectStore("profile", { keyPath: "id" });
      if (!database.objectStoreNames.contains("attempts")) {
        const store = database.createObjectStore("attempts", { keyPath: "id", autoIncrement: true });
        store.createIndex("questionId", "questionId");
        store.createIndex("subject", "subject");
      }
      if (!database.objectStoreNames.contains("bookmarks")) database.createObjectStore("bookmarks", { keyPath: "questionId" });
      if (!database.objectStoreNames.contains("meta")) database.createObjectStore("meta", { keyPath: "key" });
      if (!database.objectStoreNames.contains("auth")) database.createObjectStore("auth", { keyPath: "key" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function storeAction(storeName, mode, action) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const request = action(tx.objectStore(storeName));
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

const getAll = name => storeAction(name, "readonly", store => store.getAll());
const get = (name, key) => storeAction(name, "readonly", store => store.get(key));
const put = (name, value) => storeAction(name, "readwrite", store => store.put(value));
const add = (name, value) => storeAction(name, "readwrite", store => store.add(value));
const clearStore = name => storeAction(name, "readwrite", store => store.clear());

async function loadQuestions() {
  try {
    const manifestResponse = await fetch("data/manifest.json");
    if (manifestResponse.ok) {
      const manifest = await manifestResponse.json();
      const packs = await Promise.all(manifest.packs.map(async pack => {
        const packResponse = await fetch(pack.file);
        if (!packResponse.ok) throw new Error(`Question pack could not be loaded: ${pack.id}`);
        return (await packResponse.json()).questions;
      }));
      questions = packs.flat();
      await put("meta", { key: "questionBank", version: manifest.version, loadedAt: Date.now() });
      return;
    }
  } catch {}
  // Fallback to single file
  const response = await fetch("data/questions.json");
  if (!response.ok) throw new Error("Question bank could not be loaded");
  const data = await response.json();
  questions = data.questions;
  await put("meta", { key: "questionBank", version: data.version, loadedAt: Date.now() });
}

async function loadData() {
  const profiles = await getAll("profile");
  profile = profiles[0] || null;
  if (profile && !profile.avatar) {
    profile.avatar = getRandomAvatarId();
    await put("profile", profile);
  }
  attempts = await getAll("attempts");
  bookmarks = await getAll("bookmarks");
  try {
    const testMeta = await get("meta", "completed_tests");
    completedTests = Array.isArray(testMeta?.list) ? testMeta.list : [];
  } catch { completedTests = []; }
}

function today() { return new Date().toISOString().slice(0, 10); }
function yesterday() { const date = new Date(); date.setDate(date.getDate() - 1); return date.toISOString().slice(0, 10); }
function firstName() { return profile?.name?.trim().split(/\s+/)[0] || "Student"; }
function initials() { return profile?.name?.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join("").toUpperCase() || "ST"; }
function accuracy(list = attempts) { return list.length ? Math.round(list.filter(item => item.correct).length / list.length * 100) : 0; }
function subjectName(id) {
  if (!id) return "General Practice";
  const str = String(id).trim();
  const lower = str.toLowerCase().replace(/^(ana|pio)-(\d+)$/, "$1 $2");
  if (lower === "ana201" || lower === "ana 201") return "ANA 201: Upper & Lower Limb";
  if (lower === "ana202" || lower === "ana 202") return "ANA 202: Neuroanatomy";
  if (lower === "ana203" || lower === "ana 203") return "ANA 203: Systemic Embryology";
  if (lower === "pio201" || lower === "pio 201") return "PIO 201: Medical Physiology";
  const match = SUBJECTS.find(subject => subject.id.toLowerCase() === lower);
  if (match) return match.name;
  return (lower.startsWith("ana") || lower.startsWith("pio")) ? str.toUpperCase() : str;
}
function questionById(id) { return questions.find(question => question.id === id); }
function questionPassage(question) { return question?.passage_body || question?.passageBody || question?.passage || ""; }
function questionImage(question) { return question?.image_url || question?.imageUrl || ""; }
function questionVideo(question) { return question?.video_url || question?.videoUrl || ""; }
function questionExplanationImage(question) { return question?.explanation_image_url || question?.explanationImageUrl || ""; }
function imageContext(question) { return String(question?.text || "Physics question").replace(/\s+/g, " ").trim().slice(0, 140); }
function renderQuestionImage(question) {
  const imageUrl = questionImage(question);
  if (!imageUrl) return "";
  const alt = `Question diagram for: ${imageContext(question)}`;
  return `<figure class="question-figure" data-media-figure><button type="button" class="media-preview-trigger" data-image-preview="${escapeHtml(imageUrl)}" data-image-caption="Question diagram" aria-label="Open question diagram at full size"><span class="media-loading">Loading diagram…</span><img class="question-image" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(alt)}" loading="lazy"></button><figcaption><span>Question diagram</span><small>Tap to enlarge</small></figcaption></figure>`;
}
function renderExplanation(question) {
  const isUni = Boolean(question?.isUniversity || question?.courseCode);
  if (isUni) {
    const courseCode = question.courseCode || question.subject;
    const limited = hasLimitedUniversityAccess();
    if (!hasCourseAccess(courseCode) && !limited) {
      return `<div class="explanation-content">
        <div class="explanation-locked-box" style="padding:14px;background:#fffbeb;border:1px solid #fde68a;border-radius:10px;margin-top:8px;">
          <strong style="display:flex;align-items:center;gap:6px;color:#92400e;font-size:13px;">🔒 Detailed Explanation Locked</strong>
          <p style="margin:4px 0 10px;font-size:12px;color:#78350f;">Full worked solutions and clinical rationales for this topic are included with Course Access.</p>
          <button type="button" class="button small outline" style="border-color:#b45309;color:#92400e;" data-upgrade-course="${escapeHtml(courseCode || "ANA 201")}">Unlock Explanations</button>
        </div>
      </div>`;
    }
  }
  const explanation = String(question?.explanation || "").trim();
  const imageUrl = questionExplanationImage(question);
  return `<div class="explanation-content">${explanation
    ? `<p>${renderMath(escapeHtml(explanation))}</p>`
    : `<div class="explanation-pending"><strong>Detailed explanation coming soon</strong><span>The correct answer is available now. This explanation is being completed as part of the Physics editorial release.</span></div>`}${imageUrl ? `<figure class="explanation-figure" data-media-figure><button type="button" class="media-preview-trigger" data-image-preview="${escapeHtml(imageUrl)}" data-image-caption="Worked solution" aria-label="Open worked solution at full size"><span class="media-loading">Loading solution…</span><img src="${escapeHtml(imageUrl)}" alt="Worked solution for: ${escapeHtml(imageContext(question))}" loading="lazy"></button><figcaption><span>Worked solution</span><small>Tap to enlarge</small></figcaption></figure>` : ""}</div>`;
}

function openImagePreview(source, caption) {
  document.querySelector("#image-preview")?.remove();
  const preview = document.createElement("div");
  preview.id = "image-preview";
  preview.className = "image-preview-backdrop";
  preview.innerHTML = `<section class="image-preview-dialog" role="dialog" aria-modal="true" aria-label="${escapeHtml(caption)}"><header><span>${escapeHtml(caption)}</span><button type="button" aria-label="Close image preview">×</button></header><div><img src="${escapeHtml(source)}" alt="${escapeHtml(caption)} at full size"></div></section>`;
  const close = () => { document.removeEventListener("keydown", onKeydown); preview.remove(); };
  const onKeydown = event => { if (event.key === "Escape") close(); };
  preview.querySelector("button").addEventListener("click", close);
  preview.addEventListener("click", event => { if (event.target === preview) close(); });
  document.addEventListener("keydown", onKeydown);
  document.body.appendChild(preview);
  preview.querySelector("button").focus();
}

function bindQuestionMedia() {
  document.querySelectorAll("[data-image-preview]").forEach(button => {
    const image = button.querySelector("img");
    const finishLoading = () => button.classList.add("loaded");
    if (image?.complete && image.naturalWidth) finishLoading();
    else image?.addEventListener("load", finishLoading, { once: true });
    image?.addEventListener("error", () => {
      const figure = button.closest("[data-media-figure]");
      if (figure) figure.innerHTML = '<div class="media-unavailable"><strong>Diagram unavailable</strong><span>This question has been reported for media repair.</span></div>';
    }, { once: true });
    button.addEventListener("click", () => openImagePreview(button.dataset.imagePreview, button.dataset.imageCaption || "Question image"));
  });
}
function xpState() {
  const xp = Math.max(0, Number(profile?.xp ?? currentUser?.stats?.xp ?? 0));
  const level = 1 + Math.floor(xp / 250);
  const levelProgress = xp % 250;
  return { xp, level, levelProgress, remaining: 250 - levelProgress, percent: levelProgress / 250 * 100 };
}

function showToast(message, options = {}) {
  if (!toastRegion) return;

  const existingToasts = toastRegion.querySelectorAll(".toast:not(.toast-out)");
  if (existingToasts.length >= 2) {
    dismissToast(existingToasts[0]);
  }

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");

  let iconHtml = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  `;
  if (typeof message === "string") {
    if (message.includes("🔒") || message.toLowerCase().includes("lock")) {
      iconHtml = `
        <svg viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
          <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
        </svg>
      `;
    } else if (message.toLowerCase().includes("error") || message.toLowerCase().includes("failed") || message.toLowerCase().includes("prohibited")) {
      iconHtml = `
        <svg viewBox="0 0 24 24" fill="none" stroke="#f87171" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
      `;
    }
  }

  toast.innerHTML = `<span class="toast-icon">${iconHtml}</span><span class="toast-text">${escapeHtml(message)}</span>`;

  let timer = null;
  const dismiss = () => {
    if (toast.classList.contains("toast-out")) return;
    toast.classList.add("toast-out");
    clearTimeout(timer);
    setTimeout(() => toast.remove(), 220);
  };

  toast.addEventListener("click", dismiss);

  let touchStartY = 0;
  toast.addEventListener("touchstart", (e) => {
    touchStartY = e.touches[0].clientY;
  }, { passive: true });
  toast.addEventListener("touchend", (e) => {
    const touchEndY = e.changedTouches[0].clientY;
    if (touchStartY - touchEndY > 14) {
      dismiss();
    }
  }, { passive: true });

  toastRegion.appendChild(toast);
  timer = setTimeout(dismiss, options.duration || 3000);
}

function dismissToast(toastEl) {
  if (!toastEl || toastEl.classList.contains("toast-out")) return;
  toastEl.classList.add("toast-out");
  setTimeout(() => toastEl.remove(), 220);
}

function isStandalone() { return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true; }
function isIos() { return /iphone|ipad|ipod/i.test(navigator.userAgent); }

function showConfirmDialog({ title, message, detail = "", confirmLabel = "Confirm", cancelLabel = "Go back", tone = "default", onConfirm, onCancel, dismissible = true }) {
  document.querySelector("#app-dialog")?.remove();
  const dialog = document.createElement("div");
  dialog.id = "app-dialog"; dialog.className = "dialog-backdrop";
  dialog.innerHTML = `<section class="confirm-dialog ${tone}" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><p class="eyebrow">${tone === "timeup" ? "Session ended" : "Please confirm"}</p><h2 id="dialog-title">${escapeHtml(title)}</h2><p>${escapeHtml(message)}</p>${detail ? `<div class="dialog-detail">${detail}</div>` : ""}<div class="button-row">${dismissible ? `<button class="button outline" data-dialog-cancel>${escapeHtml(cancelLabel)}</button>` : ""}<button class="button" data-dialog-confirm>${escapeHtml(confirmLabel)}</button></div></section>`;
  document.body.appendChild(dialog);
  const close = callback => { dialog.remove(); callback?.(); };
  dialog.querySelector("[data-dialog-cancel]")?.addEventListener("click", () => close(onCancel));
  dialog.querySelector("[data-dialog-confirm]").addEventListener("click", () => close(onConfirm));
  dialog.addEventListener("click", event => { if (dismissible && event.target === dialog) close(onCancel); });
  dialog.querySelector("[data-dialog-confirm]").focus();
}

function navigate(nextRoute) {
  if (activeSession?.started && !activeSession.finished && route === "session") {
    showConfirmDialog({ title: "Leave this active session?", message: "Your timer is still running. Leaving now will end this session and preserve only answers you have already confirmed.", confirmLabel: "Leave session", cancelLabel: "Keep studying", tone: "warning", onConfirm: () => { clearInterval(sessionTimer); activeSession.finished = true; route = nextRoute; clearActiveSession(); if (nextRoute !== "practice") selectedSubject = null; render(); } });
    return;
  }
  if (route === "session" && activeSession && !activeSession.started) clearActiveSession();
  if (nextRoute === "challenges") { selectedChallengeId = null; challengesData = null; challengesError = ""; }
  if (nextRoute === "university") {
    uniRoute = "departments"; uniDeptId = null; uniLevel = null; uniCourseId = null;
    uniContentCache = {};
  }
  route = nextRoute;
  if (nextRoute !== "practice") selectedSubject = null;
  window.scrollTo({ top: 0, behavior: "smooth" });
  render();
  if (nextRoute === "university") loadSubscriptionState({ refreshCurrentUniversity: true }).catch(() => {});
}

function publicRouteFromLocation() {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  if (path === "/sign-in" || path === "/register") return { page: "auth", portal: null, mode: path === "/register" ? "register" : "signin" };
  return { page: "landing", portal: null, mode: "signin" };
}

function partnerReferralFromLocation() {
  const value = new URLSearchParams(location.search).get("partner")?.trim().toLowerCase() || "";
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) ? value : "";
}

function publicAuthPath(mode, portal = null) {
  const path = mode === "register" ? "/register" : "/sign-in";
  const referral = partnerReferralFromLocation();
  return referral ? `${path}?partner=${encodeURIComponent(referral)}` : path;
}

function openPublicAuth(mode, portal = null, replace = false) {
  authMode = mode === "register" ? "register" : "signin";
  authPortal = portal === "university" || portal === "aspirant" ? portal : null;
  history[replace ? "replaceState" : "pushState"]({}, "", publicAuthPath(authMode, authPortal));
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function renderPublicLanding() {
  app.innerHTML = landingPage();
  landingMotionController?.abort();
  landingMotionController = new AbortController();
  let pointerFrame = 0;
  let landingPulseTimeout = 0;
  const updateLandingPointer = event => {
    if (pointerFrame || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    pointerFrame = requestAnimationFrame(() => {
      document.documentElement.style.setProperty("--landing-pointer-x", `${event.clientX}px`);
      document.documentElement.style.setProperty("--landing-pointer-y", `${event.clientY}px`);
      pointerFrame = 0;
    });
  };
  const pulseLandingPointer = event => {
    document.documentElement.style.setProperty("--landing-pointer-x", `${event.clientX}px`);
    document.documentElement.style.setProperty("--landing-pointer-y", `${event.clientY}px`);
    document.body.classList.remove("landing-pointer-pulse");
    void document.body.offsetWidth;
    document.body.classList.add("landing-pointer-pulse");
    window.clearTimeout(landingPulseTimeout);
    landingPulseTimeout = window.setTimeout(() => document.body.classList.remove("landing-pointer-pulse"), 760);
  };
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.addEventListener("pointermove", updateLandingPointer, { passive: true, signal: landingMotionController.signal });
    app.addEventListener("pointerdown", pulseLandingPointer, { passive: true, signal: landingMotionController.signal });
  }
  const revealItems = app.querySelectorAll(".landing-preview, .landing-section-heading, .landing-info-card, .landing-step, .landing-path-card, .landing-cta, .landing-footer");
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const revealObserver = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); revealObserver.unobserve(entry.target); }
    }), { threshold: 0.14, rootMargin: "0px 0px -36px 0px" });
    revealItems.forEach(item => { item.classList.add("motion-reveal"); revealObserver.observe(item); });
  }
  app.querySelectorAll("[data-public-auth]").forEach(link => link.addEventListener("click", event => {
    event.preventDefault();
    const action = link.dataset.publicAuth;
    if (action === "sign-in") return openPublicAuth("signin");
    if (action === "register") return openPublicAuth("register");
    const [, portal, mode] = action.match(/^(aspirant|university)-(register|signin)$/) || [];
    if (portal) openPublicAuth(mode === "register" ? "register" : "signin", portal);
  }));
  bindPolicyTriggers(app);
  const menu = app.querySelector(".landing-menu-toggle");
  const nav = app.querySelector(".landing-nav");
  const header = app.querySelector(".landing-header");
  const setNavigationOpen = open => {
    menu?.setAttribute("aria-expanded", String(open));
    menu?.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    nav?.classList.toggle("is-open", open);
  };
  menu?.addEventListener("click", () => setNavigationOpen(menu.getAttribute("aria-expanded") !== "true"));
  nav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
    setNavigationOpen(false);
  }));
  document.addEventListener("pointerdown", event => {
    if (!header?.contains(event.target)) setNavigationOpen(false);
  }, { passive: true, signal: landingMotionController.signal });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape") setNavigationOpen(false);
  }, { signal: landingMotionController.signal });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 860) setNavigationOpen(false);
  }, { passive: true, signal: landingMotionController.signal });
}

window.addEventListener("popstate", () => {
  if (!authToken || !currentUser || !profile) render();
});

function renderStreakFlameSvg(idPrefix, extraClass = "") {
  return `<svg class="streak-flame-svg ${extraClass}" viewBox="0 0 24 26" aria-hidden="true">
    <defs>
      <linearGradient id="${idPrefix}-flame-outer" x1="12" y1="24" x2="12" y2="2" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#dc2626"/>
        <stop offset="48%" stop-color="#ea580c"/>
        <stop offset="100%" stop-color="#f59e0b"/>
      </linearGradient>
      <linearGradient id="${idPrefix}-flame-mid" x1="12" y1="23" x2="12" y2="7" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#f59e0b"/>
        <stop offset="60%" stop-color="#fbbf24"/>
        <stop offset="100%" stop-color="#fde047"/>
      </linearGradient>
      <linearGradient id="${idPrefix}-flame-core" x1="12" y1="22" x2="12" y2="13" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#fde047"/>
        <stop offset="100%" stop-color="#fffbeb"/>
      </linearGradient>
    </defs>
    <circle class="flame-spark" cx="13.5" cy="4.2" r="0.95" fill="#fbbf24"/>
    <path class="flame-outer" fill="url(#${idPrefix}-flame-outer)" d="M12.4 1.8c.8 2.9 3.6 5.1 5.2 8 1.5 2.5 2.1 5 1.4 7.6-.8 3.2-3.5 5.6-7 5.6-3.9 0-6.7-2.6-7.2-6.3-.4-2.8.7-5.5 2.1-8 .3 1.4 1.1 2.3 2.1 2.8-.5-2.6.9-5.3 2.6-7.5.4-.6.6-1.4.8-2.2Z"/>
    <path class="flame-mid" fill="url(#${idPrefix}-flame-mid)" d="M12.2 6.8c.7 2.1 2.6 3.7 3.6 5.9.9 1.9 1.1 3.8.4 5.6-.7 2-2.4 3.3-4.4 3.3-2.4 0-4.2-1.7-4.5-4-.2-1.7.4-3.5 1.4-5 .3.9.8 1.5 1.5 1.8-.3-1.8.6-3.7 1.6-5.4.2-.7.3-1.4.4-2.2Z"/>
    <path class="flame-core" fill="url(#${idPrefix}-flame-core)" d="M12.1 13.4c.5 1.2 1.6 2.1 2.1 3.3.5 1.1.4 2.3-.2 3.2-.5.9-1.4 1.4-2.4 1.4-1.3 0-2.3-.9-2.4-2.2-.1-1 .3-2 .9-2.9.2.5.5.8.9 1-.1-1 .4-2 .9-2.9.1-.3.2-.6.2-.9Z"/>
  </svg>`;
}

function shell(content) {
  const xp = xpState();
  const testStats = profile.tests || { tests_taken: 0, average_score: 0 };
  const mode = getActiveMode();
  const transitionClass = pageTransitionPending ? "page-transition-enter" : "";
  pageTransitionPending = false;
  const nav = mode === "university"
    ? [["home", "Home"], ["university", "Courses"], ["buddies", "Buddies"], ["progress", "Insights"], ["profile", "Profile"]]
    : [["home", "Home"], ["practice", "Practice"], ["challenges", "Challenge"], ["buddies", "Buddies"], ["progress", "Insights"], ["profile", "Profile"]];

  return `<div class="layout ${mode === 'university' ? 'layout-uni' : ''}">
    <aside class="sidebar">
      <button class="brand" data-route="home" aria-label="Seomtorch home">
        <span class="brand-symbol" aria-hidden="true"><img src="assets/seomtorch_logo.png" alt=""></span>
        <span class="brand-name">Seomtorch</span>
      </button>

      <nav class="nav" aria-label="Primary navigation">
        ${nav.map(([id, label]) => `<button class="nav-button ${route === id ? "active" : ""}" data-route="${id}">${ICONS[id] || ICONS.university}<span>${label}</span></button>`).join("")}
      </nav>

      <div class="mode-switcher-container">
        <div class="mode-switcher-pill" role="tablist" aria-label="Portal mode">
          <button type="button" class="mode-pill-btn ${mode === 'aspirant' ? 'active' : ''}" data-switch-mode="aspirant" role="tab" aria-selected="${mode === 'aspirant'}" title="Switch to Aspirants Portal">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
            <span>Aspirant</span>
          </button>
          <button type="button" class="mode-pill-btn ${mode === 'university' ? 'active' : ''}" data-switch-mode="university" role="tab" aria-selected="${mode === 'university'}" title="Switch to University Portal">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18M4 18h16M4 10h16M12 3L2 8h20z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8"/></svg>
            <span>University</span>
          </button>
        </div>
      </div>

      <div class="sidebar-foot">
        ${route !== "profile" ? '<button type="button" class="sidebar-feedback-link" data-open-feedback>Send feedback <span aria-hidden="true">↗</span></button>' : ""}
        <div class="streak-panel">
          ${renderStreakFlameSvg("desk", "streak-icon")}
          <div><span>Current streak</span><strong>${profile.rhythm || 0}<small> day${profile.rhythm === 1 ? "" : "s"}</small></strong></div>
        </div>
        <div class="xp-panel">
          <div><strong>Level ${xp.level}</strong><span>${xp.xp} XP</span></div>
          <div class="xp-track"><i style="width:${xp.percent}%"></i></div>
          <small>${xp.remaining} XP to next level</small>
        </div>
        ${mode === 'aspirant' ? `<button class="button outline small jamb-calc-sidebar-btn" id="sidebar-calc-toggle" type="button" style="width:100%; margin-top:14px; margin-bottom:6px; display:inline-flex; align-items:center; justify-content:center; gap:7px; font-size:11px; font-weight:700;"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="16" y1="14" x2="16" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></svg><span>JAMB Calculator</span></button>` : ''}
      </div>
    </aside>
    <div class="content-wrap">
      <div class="app-header-sticky">
        <header class="topbar">
          <span class="mobile-brand">
            <img src="assets/seomtorch_logo.png" alt="">
            <b>Seomtorch</b>
          </span>
          <span class="sync-indicator ${pendingSyncCount > 0 ? 'pending' : navigator.onLine ? 'synced' : 'offline'}" title="${pendingSyncCount > 0 ? `${pendingSyncCount} items pending sync` : navigator.onLine ? 'Synced' : 'Offline'}">
            <i></i>${pendingSyncCount > 0 ? `<small>${pendingSyncCount}</small>` : ''}
          </span>
          <div class="topbar-pills">
            <div class="top-badge-pill top-tests-pill" title="Tests completed">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
              <span>${testStats.tests_taken || 0} tests</span>
            </div>
            <div class="top-badge-pill top-score-pill" title="Average test score">
              <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
              <span>${testStats.average_score}% score</span>
            </div>
            <div class="top-badge-pill top-streak-pill" title="Daily study streak">
              ${renderStreakFlameSvg("mob", "top-streak-flame")}
              <span>${profile.rhythm || 0} day${(profile.rhythm || 0) === 1 ? "" : "s"}</span>
            </div>
            <div class="top-badge-pill top-xp-level-pill" title="Level ${xp.level} · ${xp.remaining} XP to next level">
              <span>Level ${xp.level} · ${xp.xp} XP</span>
              <div class="level-badge-ring">
                <svg viewBox="0 0 36 36" class="level-radial-chart">
                  <path class="circle-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
                  <path class="circle-fill" stroke-dasharray="${Math.max(6, xp.percent)}, 100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
                </svg>
                <span class="level-badge-number">${xp.level}</span>
              </div>
            </div>
            <button class="topbar-avatar-btn" data-route="profile" title="Open ${escapeHtml(profile.name)}'s profile">
              <span class="avatar">${renderAvatarMarkup(profile.avatar, 36)}</span>
              <svg class="avatar-caret-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M6 9l6 6 6-6"/></svg>
            </button>
          </div>
        </header>
        <div class="portal-switch-bar" role="tablist" aria-label="Portal selection">
          <div class="portal-switch-track">
            <button type="button" class="portal-switch-tab ${mode === 'aspirant' ? 'active' : ''}" data-switch-mode="aspirant" role="tab" aria-selected="${mode === 'aspirant'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
              <span>Aspirants (JAMB / SSCE)</span>
            </button>
            <button type="button" class="portal-switch-tab ${mode === 'university' ? 'active' : ''}" data-switch-mode="university" role="tab" aria-selected="${mode === 'university'}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18M4 18h16M4 10h16M12 3L2 8h20z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8"/></svg>
              <span>University Degree</span>
            </button>
          </div>
        </div>
      </div>
      <main id="main" class="${transitionClass}">${route !== "session" && eligibleForUniversityOffer(universityOfferOptions()) ? '<div class="course-access-note"><span><i aria-hidden="true"></i>University course access</span><button type="button" data-view-course-plans>View access plans <span aria-hidden="true">→</span></button></div>' : ""}${route !== "session" && route !== "profile" ? securityNotice(currentUser?.account_security) : ""}${content}</main>
    </div>
  </div><div id="daily-tasks-mount">${renderDailyTasksFloating({ tasksData: dailyTasksData, open: dailyTasksDrawerOpen, isUniversity: mode === "university", hidden: dailyTasksHidden(), loading: dailyTasksLoading })}</div>${!isStandalone() && route !== "session" && route !== "profile" ? '<button class="pwa-install-fab" data-install-app>Install app</button>' : ""}`;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>'"]/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" })[char]);
}

function renderMath(html) {
  if (typeof renderMathInElement === "undefined") return html;
  const container = document.createElement("div");
  container.innerHTML = html;
  try {
    renderMathInElement(container, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false },
        { left: "\\(", right: "\\)", display: false },
        { left: "\\[", right: "\\]", display: true }
      ],
      throwOnError: false
    });
  } catch {}
  return container.innerHTML;
}

function bindShell() {
  bindPolicyTriggers(app);
  document.querySelectorAll("[data-verify-account]").forEach(button => button.addEventListener("click", () => { route = "email-verification"; renderEmailApproval(); }));
  document.querySelectorAll("[data-open-feedback]").forEach(button => button.addEventListener("click", () => showFeedbackPanel({ api, token: authToken, escapeHtml })));
  document.querySelectorAll("[data-view-course-plans]").forEach(button => button.addEventListener("click", () => showUpgradeModal({ trigger: "portal_plans_link" })));
  queueUniversityIntroduction();
  document.querySelectorAll("[data-route]").forEach(button => button.addEventListener("click", () => navigate(button.dataset.route)));
  document.querySelectorAll("[data-install-app]").forEach(button => button.addEventListener("click", installApp));
  document.querySelectorAll("[data-switch-mode]").forEach(button => {
    button.addEventListener("click", () => handleModeSwitch(button.dataset.switchMode));
  });
  document.querySelectorAll("#sidebar-calc-toggle, #session-calc-toggle, #mobile-calc-fab").forEach(btn => {
    btn.addEventListener("click", () => jambCalculator.toggle());
  });
  bindDailyTasksDock();
}

async function installApp() {
  if (isStandalone()) {
    showToast("Seomtorch is already installed as an app.");
    return;
  }
  const promptEvent = deferredInstallPrompt || window.__deferredInstallPrompt;
  if (promptEvent) {
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice && choice.outcome === "accepted") {
        deferredInstallPrompt = null;
        window.__deferredInstallPrompt = null;
        showToast("Installing Seomtorch...");
      }
      return;
    } catch (err) {
      console.warn("Direct install prompt error:", err);
    }
  }
  if (isIos()) {
    showToast("Tap Safari Share (square with arrow), then 'Add to Home Screen'");
    return;
  }
  showToast("Preparing direct app installation... Tap again in a moment.");
}

function lastTopic() {
  const last = [...attempts].sort((a, b) => b.timestamp - a.timestamp)[0];
  return last ? questionById(last.questionId) : null;
}

function subjectStats(subjectId) {
  const list = attempts.filter(item => item.subject === subjectId);
  return { count: list.length, accuracy: accuracy(list) };
}

function renderUniHome() { return renderHomeDesk(true); }

function renderHome() { return renderHomeDesk(getActiveMode() === "university"); }

function renderHomeDesk(university) {
  const now = new Date();
  const greeting = now.getHours() < 12 ? "Good morning" : now.getHours() < 17 ? "Good afternoon" : "Good evening";
  const last = lastTopic();
  const recent = last && SUBJECTS.some(subject => subject.id === last.subject)
    ? { ...last, subjectLabel: subjectName(last.subject) } : null;
  const urgentChallenge = challengesData?.find(item => item.can_respond) || challengesData?.find(item => item.can_start);
  const subjects = SUBJECTS.map(subject => ({ ...subject, stats: subjectStats(subject.id) }));
  app.innerHTML = shell(homePage({
    university, name: firstName(), greeting, now, profile, attempts, recent, subjects,
    questionCount: questions.length, savedCount: bookmarks.length,
    sprintDone: dailySprintCompleted, challenge: urgentChallenge, academic: currentUser?.university_profile || {},
  }));
  bindShell();
  document.querySelector("#continue-study")?.addEventListener("click", () => { selectedSubject = recent?.subject || null; route = "practice"; render(); });
  document.querySelector("#home-saved")?.addEventListener("click", () => { selectedSubject = "saved"; route = "practice"; render(); });
  document.querySelector("#start-sprint")?.addEventListener("click", () => { if (!dailySprintCompleted) { route = "daily-sprint"; render(); } });
  document.querySelector("#open-urgent-challenge")?.addEventListener("click", () => { challengeComposerOpen = false; selectedChallengeId = urgentChallenge.id; route = "challenges"; renderChallenges(); });
  const search = document.querySelector("#home-subject-query");
  document.querySelector("#home-subject-search")?.addEventListener("submit", event => event.preventDefault());
  search?.addEventListener("input", () => {
    const list = document.querySelector("#home-subjects");
    list.innerHTML = homeSubjectRows(subjects, search.value);
    const count = list.querySelectorAll("[data-home-subject]").length;
    document.querySelector("#home-subject-count").textContent = count + (count === 1 ? " subject" : " subjects");
  });
  document.querySelector("#home-subjects")?.addEventListener("click", event => {
    const button = event.target.closest("[data-home-subject]");
    if (!button) return;
    selectedSubject = button.dataset.homeSubject; route = "practice"; render();
  });
  document.querySelector("#uni-home-open-courses")?.addEventListener("click", () => {
    route = "university"; uniRoute = "departments"; uniDeptId = null; render();
  });
  document.querySelector("#uni-home-jump-ana201")?.addEventListener("click", () => {
    route = "university"; uniRoute = "course"; uniDeptId = "anatomy"; uniLevel = 200; uniCourseId = "ana201"; render();
  });
  document.querySelector("#uni-home-edit-profile")?.addEventListener("click", () => showUniversityRegistrationModal(() => render()));
  document.querySelectorAll("[data-uni-browse-dept]").forEach(button => button.addEventListener("click", () => {
    route = "university"; uniRoute = "levels"; uniDeptId = button.dataset.uniBrowseDept; render();
  }));
}

function topicAccuracy(subject, topic) {
  const list = attempts.filter(item => item.subject === subject && questionById(item.questionId)?.topic === topic);
  return list.length ? `${accuracy(list)}% accuracy · ${list.length} attempts` : "Not attempted yet";
}

function renderPractice() {
  if (!selectedSubject) {
    const content = `<section class="page">
      <p class="eyebrow">Practice</p>
      <h1>Choose your focus.</h1>

      <div class="practice-modes" aria-label="Choose a practice mode">
        <button class="mode-card ${selectedPracticeMode === 'timed' ? 'selected' : ''}" data-mode="timed" aria-pressed="${selectedPracticeMode === 'timed'}">
          <span class="mode-kicker">01 · Exam conditions</span>
          <h3>Timed Practice</h3>
          <p>Answer the complete paper before viewing your score and solutions.</p>
          <span class="mode-badge exam">Custom questions & time</span>
        </button>
        <button class="mode-card ${selectedPracticeMode === 'normal' ? 'selected' : ''}" data-mode="normal" aria-pressed="${selectedPracticeMode === 'normal'}">
          <span class="mode-kicker">02 · Learn as you go</span>
          <h3>Normal Practice</h3>
          <p>Work question by question with immediate answers and explanations.</p>
          <span class="mode-badge study">Untimed study</span>
        </button>
        <button class="mode-card sprint-mode-card" data-route="daily-sprint">
          <span class="mode-kicker">03 · Daily challenge</span>
          <h3>5-Minute Sprint</h3>
          <p>Five quick questions, one attempt each day, and up to 25 XP.</p>
          <span class="mode-badge sprint-badge">${dailySprintCompleted ? 'Completed today ✓' : 'Ready today'}</span>
        </button>
      </div>

      <div class="review-entry"><div><span class="review-entry-count">${bookmarks.length}</span><div><p class="eyebrow">Your review library</p><h2>Saved for review</h2><p>${bookmarks.length ? `${bookmarks.length} question${bookmarks.length === 1 ? " is" : "s are"} ready to revisit.` : "Save useful or difficult questions during practice and they will appear here."}</p></div></div><button class="button ${bookmarks.length ? "" : "outline"}" data-subject="saved">${bookmarks.length ? "Open saved questions" : "View review library"} →</button></div>
      <div class="section-head"><h2>Subjects</h2><p>Choose a subject for ${selectedPracticeMode} practice</p></div>
      <div class="subject-list">
        <button class="subject-row all-subject-row" data-subject="all"><span class="subject-num">ALL</span><span><span class="subject-title">All subjects</span><span class="subject-meta">Balanced, grouped sections across all four available subjects</span></span><span class="mini-progress"><i style="width:${accuracy()}%"></i></span><span class="row-arrow">→</span></button>
        ${SUBJECTS.map((subject, index) => `<button class="subject-row" data-subject="${subject.id}"><span class="subject-num">0${index + 1}</span><span><span class="subject-title">${subject.name}</span><span class="subject-meta">${subject.description}</span></span><span class="mini-progress"><i style="width:${subjectStats(subject.id).accuracy}%"></i></span><span class="row-arrow">→</span></button>`).join("")}
      </div>
    </section>`;
    app.innerHTML = shell(content); bindShell();
    document.querySelectorAll("[data-mode]").forEach(button => button.addEventListener("click", () => { selectedPracticeMode = button.dataset.mode; render(); }));
    document.querySelectorAll("[data-subject]").forEach(button => button.addEventListener("click", () => { selectedSubject = button.dataset.subject; render(); }));
    return;
  }
  if (selectedSubject === "saved") return renderSavedReview();
  const allSubjects = selectedSubject === "all";
  const subject = allSubjects ? { name: "All subjects" } : SUBJECTS.find(item => item.id === selectedSubject);
  const topics = allSubjects ? [] : [...new Set(questions.filter(item => item.subject === selectedSubject).map(item => item.topic))];
  const settings = `<section class="session-builder" aria-label="Session settings"><div class="session-input"><label for="question-count">Questions</label><div><input id="question-count" type="number" min="10" max="100" step="1" value="${selectedQuestionCount}" inputmode="numeric" required><span>10–100</span></div><small>Choose any whole number from 10 to 100.</small></div>${selectedPracticeMode === "timed" ? `<div class="session-input"><label for="study-minutes">Study time</label><div><input id="study-minutes" type="number" min="1" max="600" step="1" value="${selectedStudyMinutes}" inputmode="numeric" required><span>minutes</span></div><small>Choose any whole number from 1 to 600 minutes.</small></div>` : `<div class="session-input"><label>Study time</label><div><strong>Untimed</strong></div><small>Work at your own pace with feedback after every answer.</small></div>`}</section>`;
  const content = `<section class="page"><button class="button outline" id="back-subjects">← Practice modes</button><div class="practice-heading"><p class="eyebrow">${subject.name}</p><h1>Build your session.</h1><p class="lede">Choose how many questions you want.${selectedPracticeMode === "timed" ? " Set the study time, then begin when you are ready." : " Guided practice has no countdown."}${allSubjects ? " Seomtorch will divide the questions into balanced subject sections." : " Then choose the topic you want to practise."}</p></div>${settings}${allSubjects ? `<section class="grouped-preview"><div class="section-head"><h2>Subject sections</h2><p>${selectedPracticeMode === "timed" ? "One timer for the complete session" : "Grouped guided practice"}</p></div><div class="section-plan" id="section-plan"></div><button class="button start-session-button" id="start-all-session">Start grouped session →</button></section>` : `<div class="section-head"><h2>Choose a topic</h2><p>${selectedPracticeMode === "timed" ? "The timer begins when questions open" : "Feedback appears after each answer"}</p></div><div class="topic-grid"><button class="topic-card" data-topic=""><strong>All topics</strong><span>Balanced mix · ${questions.filter(q => q.subject === selectedSubject).length} available</span></button>${topics.map(topic => `<button class="topic-card" data-topic="${escapeHtml(topic)}"><strong>${escapeHtml(topic)}</strong><span>${topicAccuracy(selectedSubject, topic)}</span></button>`).join("")}</div>`}</section>`;
  app.innerHTML = shell(content); bindShell();
  document.querySelector("#back-subjects").addEventListener("click", () => { selectedSubject = null; render(); });
  const questionInput = document.querySelector("#question-count");
  const timeInput = document.querySelector("#study-minutes");
  const persistConfiguration = () => { if (questionInput?.validity.valid) selectedQuestionCount = Number(questionInput.value); if (timeInput?.validity.valid) selectedStudyMinutes = Number(timeInput.value); if (allSubjects) renderSectionPlan(selectedQuestionCount); };
  questionInput?.addEventListener("input", persistConfiguration); timeInput?.addEventListener("input", persistConfiguration);
  if (allSubjects) renderSectionPlan(selectedQuestionCount);
  document.querySelector("#start-all-session")?.addEventListener("click", () => { const config = readSessionConfiguration(); if (config) startSession("all", null, config.count, config.minutes); });
  document.querySelectorAll("[data-topic]").forEach(button => button.addEventListener("click", () => { const config = readSessionConfiguration(); if (config) startSession(selectedSubject, button.dataset.topic || null, config.count, config.minutes); }));
}

function readSessionConfiguration() {
  const questionInput = document.querySelector("#question-count");
  const timeInput = document.querySelector("#study-minutes");
  if (!questionInput || !questionInput.reportValidity()) return null;
  if (selectedPracticeMode === "timed" && (!timeInput || !timeInput.reportValidity())) return null;
  selectedQuestionCount = Number(questionInput.value);
  if (timeInput) selectedStudyMinutes = Number(timeInput.value);
  return { count: selectedQuestionCount, minutes: selectedStudyMinutes };
}

function renderSavedReview() {
  const saved = bookmarks.map(bookmark => ({ ...bookmark, question: questionById(bookmark.questionId) })).filter(item => item.question).sort((a, b) => b.savedAt - a.savedAt);
  const maximum = Math.min(100, saved.length);
  const reviewCount = maximum ? Math.min(Math.max(1, selectedQuestionCount), maximum) : 1;
  const groups = ALL_SUBJECT_ORDER.map(subject => ({ subject, items: saved.filter(item => item.question.subject === subject.id) })).filter(group => group.items.length);
  const content = `<section class="page"><button class="button outline" id="back-subjects">← Practice modes</button><div class="practice-heading"><p class="eyebrow">Review library</p><h1>Saved for review.</h1><p class="lede">A synchronized collection of the questions you chose to revisit. Remove anything you no longer need, or turn the collection into a focused timed session.</p></div>${saved.length ? `<section class="session-builder review-builder" aria-label="Review session settings"><div class="session-input"><label for="question-count">Questions to review</label><div><input id="question-count" type="number" min="1" max="${maximum}" step="1" value="${reviewCount}" inputmode="numeric" required><span>of ${saved.length}</span></div><small>Up to 100 saved questions per session.</small></div><div class="session-input"><label for="study-minutes">Study time</label><div><input id="study-minutes" type="number" min="1" max="600" step="1" value="${selectedStudyMinutes}" inputmode="numeric" required><span>minutes</span></div><small>One timer covers the complete review session.</small></div><button class="button start-review-button" id="start-review-session">Start saved review →</button></section><div class="section-head"><h2>Your saved questions</h2><p>${saved.length} synchronized</p></div><div class="saved-groups">${groups.map(group => `<section class="saved-group"><div class="saved-group-head"><h3>${group.subject.name}</h3><span>${group.items.length}</span></div>${group.items.map((item, index) => `<article class="saved-question"><span class="saved-index">${String(index + 1).padStart(2, "0")}</span><div><small>${escapeHtml(item.question.topic)}</small><p>${escapeHtml(item.question.text)}</p></div><button class="saved-remove" data-review-remove="${escapeHtml(item.questionId)}" aria-label="Remove question from saved review">Remove</button></article>`).join("")}</section>`).join("")}</div>` : `<div class="review-empty"><span class="empty-brand-symbol" aria-hidden="true"><img src="assets/seomtorch_logo.png" alt=""></span><h2>Your review library is ready.</h2><p>While answering questions, select <strong>Save for review</strong>. The question will synchronize to this account and appear here on every device.</p><button class="button" id="find-questions">Find questions to practise →</button></div>`}</section>`;
  app.innerHTML = shell(content); bindShell();
  document.querySelector("#back-subjects").addEventListener("click", () => { selectedSubject = null; render(); });
  document.querySelector("#find-questions")?.addEventListener("click", () => { selectedSubject = null; render(); });
  document.querySelector("#start-review-session")?.addEventListener("click", () => { const config = readSessionConfiguration(); if (config) startSession("saved", null, config.count, config.minutes); });
  document.querySelectorAll("[data-review-remove]").forEach(button => button.addEventListener("click", () => toggleBookmark(button.dataset.reviewRemove)));
  document.querySelector("#question-count")?.addEventListener("input", event => { if (event.target.validity.valid) selectedQuestionCount = Number(event.target.value); });
  document.querySelector("#study-minutes")?.addEventListener("input", event => { if (event.target.validity.valid) selectedStudyMinutes = Number(event.target.value); });
}

function weightedQuestions(subject, topic, limit = 10) {
  const pool = questions.filter(question => question.subject === subject && (!topic || question.topic === topic));
  const stats = new Map();
  for (const attempt of attempts) {
    const value = stats.get(attempt.questionId) || { total: 0, correct: 0, last: 0 };
    value.total++; if (attempt.correct) value.correct++; value.last = Math.max(value.last, attempt.timestamp);
    stats.set(attempt.questionId, value);
  }
  return pool.map(question => {
    const stat = stats.get(question.id);
    let weight = stat ? 2 + (1 - stat.correct / stat.total) * 5 : 9;
    if (stat && Date.now() - stat.last < 86400000) weight *= .35;
    return { question, key: Math.pow(Math.random(), 1 / weight) };
  }).sort((a, b) => b.key - a.key).slice(0, Math.min(limit, pool.length)).map(item => item.question);
}

function balancedSubjectCounts(limit) {
  const counts = new Map(ALL_SUBJECT_ORDER.map(subject => [subject.id, 0]));
  const available = new Map(ALL_SUBJECT_ORDER.map(subject => [subject.id, questions.filter(question => question.subject === subject.id).length]));
  let allocated = 0;
  while (allocated < limit) {
    let progressed = false;
    for (const subject of ALL_SUBJECT_ORDER) {
      if (counts.get(subject.id) < available.get(subject.id) && allocated < limit) {
        counts.set(subject.id, counts.get(subject.id) + 1); allocated++; progressed = true;
      }
    }
    if (!progressed) break;
  }
  return counts;
}

function renderSectionPlan(limit) {
  const target = document.querySelector("#section-plan");
  if (!target) return;
  const allocation = balancedSubjectCounts(limit);
  target.innerHTML = ALL_SUBJECT_ORDER.map((subject, index) => `<article><span>Section ${String(index + 1).padStart(2, "0")}</span><strong>${subject.name}</strong><small>${allocation.get(subject.id)} questions</small></article>`).join("");
}

function weightedAllSubjects(limit) {
  const allocation = balancedSubjectCounts(limit);
  return ALL_SUBJECT_ORDER.flatMap(subject => weightedQuestions(subject.id, null, allocation.get(subject.id)));
}

function savedSessionQuestions(limit) {
  const saved = [...bookmarks].sort((a, b) => b.savedAt - a.savedAt).slice(0, limit).map(bookmark => questionById(bookmark.questionId)).filter(Boolean);
  return ALL_SUBJECT_ORDER.flatMap(subject => saved.filter(question => question.subject === subject.id));
}

function buildSessionSections(queue) {
  const sections = [];
  for (const question of queue) {
    const last = sections.at(-1);
    const subject = question.isUniversity ? `${question.subject}/${question.topicId || question.topic}` : question.subject;
    if (last?.subject === subject) last.count++;
    else sections.push({ subject, name: question.isUniversity ? question.topic || subjectName(question.subject) : subjectName(question.subject), count: 1, start: sections.reduce((total, section) => total + section.count, 0) });
  }
  return sections;
}

function topicSlug(value) {
  // Keep this in step with Django's slugify(..., allow_unicode=False), which
  // is used when the question bank is imported into the server database.
  return String(value || "")
    .normalize("NFKD")
    .replace(/[^\x00-\x7F]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9_\s-]/g, "")
    .replace(/[-\s]+/g, "-")
    .replace(/^[-_]+|[-_]+$/g, "");
}

function normalizePracticeQuestion(item) {
  const local = questionById(item.external_id);
  return {
    ...(local || {}),
    id: item.external_id,
    subject: item.subject || local?.subject || "",
    topic: item.topic || local?.topic || "",
    text: item.text || local?.text || "",
    options: Array.isArray(item.options) ? item.options : (local?.options || []),
    difficulty: item.difficulty || local?.difficulty || "standard",
    questionYear: item.questionYear ?? local?.questionYear ?? null,
    passage_id: item.passage_id || local?.passage_id || null,
    passage_title: item.passage_title || local?.passage_title || "",
    passage_body: item.passage_body || local?.passage_body || "",
    video_url: item.video_url || local?.video_url || "",
    image_url: item.image_url || local?.image_url || "",
    explanation: local?.explanation || "",
    explanationStatus: local?.explanationStatus || (item.explanation_available ? "reviewed" : "missing"),
    explanation_image_url: local?.explanation_image_url || "",
  };
}

function startSession(subject, topic, count = 10, durationMinutes = 10, mode = selectedPracticeMode) {
  const label = subject === "all" ? "All subjects" : subject === "saved" ? "Saved for review" : subjectName(subject);
  const topicLabel = topic || (subject === "all" ? "Grouped subject sections" : subject === "saved" ? "Saved question collection" : "All topics");
  const detail = `<dl class="session-confirm-summary"><div><dt>Mode</dt><dd>${mode === "normal" ? "Guided practice" : "Timed practice"}</dd></div><div><dt>Focus</dt><dd>${escapeHtml(topicLabel)}</dd></div><div><dt>Questions</dt><dd>${count}</dd></div><div><dt>Time</dt><dd>${mode === "normal" ? "Untimed" : `${durationMinutes} minutes`}</dd></div></dl>`;
  showConfirmDialog({ title: "Start this practice session?", message: mode === "normal" ? "Review your choices, then begin an untimed guided session with feedback after each answer." : "Review your choices carefully. The timer will remain paused until you press Begin session on the next screen.", detail, confirmLabel: "Proceed", cancelLabel: "Change selections", onConfirm: () => createSession(subject, topic, count, durationMinutes, mode) });
}

async function createSession(subject, topic, count = 10, durationMinutes = 10, mode = selectedPracticeMode) {
  showLoadingOverlay("Preparing practice", "Selecting questions for your session...");
  try {
    let queue = subject === "all" ? weightedAllSubjects(count) : subject === "saved" ? savedSessionQuestions(count) : weightedQuestions(subject, topic, count);
    let remoteId = null;
    if (authToken && navigator.onLine) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 45000);
        let remote;
        try {
          remote = await api.startSession(authToken, {
            subject,
            topic: topic ? topicSlug(topic) : null,
            topic_name: topic || null,
            limit: count,
            duration_minutes: durationMinutes,
            mode,
          }, { signal: controller.signal });
        } finally {
          clearTimeout(timeout);
        }
        remoteId = remote?.session_id || null;
        const remoteQuestions = Array.isArray(remote?.questions) ? remote.questions : [];
        const selected = remoteQuestions.map(normalizePracticeQuestion).filter(question => question.id && question.text && question.options.length);
        if (!remoteId || selected.length !== remoteQuestions.length || !selected.length) {
          throw new Error("The server could not prepare this session. Please try again.");
        }
        queue = selected;
      } catch (error) {
        showToast(error instanceof ApiError ? error.message : "The practice server could not prepare your session. Please try again.");
        return;
      }
    }
    if (!queue || queue.length === 0) {
      queue = questions.filter(q => subject === "all" || q.subject === subject).slice(0, count);
    }
    if (!queue || queue.length === 0) {
      showToast("No questions found for this selection.");
      route = "practice";
      render();
      return;
    }
    if (queue.length < count) {
      showToast(`${queue.length} question${queue.length === 1 ? "" : "s"} available in this selection.`);
    }
    const sections = buildSessionSections(queue);
    if (mode === "normal") durationMinutes = 0;

    activeSession = {
      subject,
      topic,
      requestedCount: count,
      durationMinutes,
      deadline: null,
      started: false,
      finished: false,
      queue,
      sections,
      answers: queue.map(() => ({ selected: null, confirmed: false, correct: false })),
      remoteId,
      localOnly: !remoteId,
      startedAt: null,
      index: 0,
      correct: 0,
      questionStartedAt: null,
      reportedComplete: false,
      timedOut: false,
      timeUpAcknowledged: false,
      mode
    };
    saveActiveSession();
    route = "session";
    render();
  } finally {
    hideLoadingOverlay();
  }
}

function formatTime(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  return `${String(Math.floor(safe / 60)).padStart(2, "0")}:${String(safe % 60).padStart(2, "0")}`;
}

function runSessionTimer() {
  clearInterval(sessionTimer);
  const update = () => {
    if (!activeSession?.started || activeSession.finished || route !== "session") return clearInterval(sessionTimer);
    const remaining = Math.max(0, Math.ceil((activeSession.deadline - Date.now()) / 1000));
    const display = document.querySelector("#session-timer");
    if (display) {
      display.textContent = formatTime(remaining);
      display.closest(".session-clock")?.classList.toggle("urgent", remaining <= 60);
    }
    if (remaining === 0) {
      clearInterval(sessionTimer);
      finalizeSelectedAnswers(true);
    }
  };
  update();
  sessionTimer = setInterval(update, 1000);
}

function currentSection() {
  return activeSession?.sections.find(section => activeSession.index >= section.start && activeSession.index < section.start + section.count) || activeSession?.sections[0];
}

function renderSessionStart() {
  const mode = activeSession.isMixed ? `${activeSession.courseCode || activeSession.subject} · Mixed Timed Practice` : activeSession.subject === "all" ? "All subjects" : activeSession.subject === "saved" ? "Saved for review" : subjectName(activeSession.subject);
  const isNormal = activeSession.mode === "normal";
  const content = `<section class="page page-narrow"><div class="session-ready"><p class="eyebrow">Ready when you are</p><h1>Your session is prepared.</h1><p class="lede">${isNormal ? "This guided session is untimed. You will see feedback after each answer." : "The countdown has not started. Once you begin, you may skip between questions and return using the numbered navigator."}</p>${activeSession.localOnly ? '<p class="session-local-note">Device-only practice · This session will be saved on this device and will not update an account.</p>' : ""}<div class="ready-summary"><article><span>Focus</span><strong>${escapeHtml(mode)}</strong></article><article><span>Questions</span><strong>${activeSession.queue.length}</strong></article><article><span>Study time</span><strong>${isNormal ? "Untimed" : `${activeSession.durationMinutes} minutes`}</strong></article></div>${activeSession.sections.length > 1 ? `<div class="ready-sections">${activeSession.sections.map((section, index) => `<div><span>${String(index + 1).padStart(2, "0")}</span><strong>${escapeHtml(section.name)}</strong><small>${section.count} questions</small></div>`).join("")}</div>` : ""}<div class="button-row"><button class="button" id="begin-session">Begin session →</button><button class="button outline" id="cancel-session">Change selections</button></div></div></section>`;
  app.innerHTML = shell(content); bindShell();
  document.querySelector("#begin-session").addEventListener("click", async event => {
    const button = event.currentTarget;
    button.disabled = true;
    const originalLabel = button.textContent;
    button.textContent = "Starting…";
    try {
      let beganAt = Date.now();
      if (activeSession.remoteId) {
        const response = await api.beginSession(authToken, activeSession.remoteId);
        beganAt = response.began_at ? new Date(response.began_at).getTime() : beganAt;
      }
      activeSession.startedAt = beganAt;
      activeSession.started = true;
      activeSession.deadline = isNormal ? null : beganAt + activeSession.durationMinutes * 60000;
      activeSession.questionStartedAt = Date.now();
      saveActiveSession();
      render();
    } catch (error) {
      button.disabled = false;
      button.textContent = originalLabel;
      showToast(error instanceof ApiError ? error.message : "Could not begin this session. Check your connection and try again.");
    }
  });
  document.querySelector("#cancel-session").addEventListener("click", () => { const wasUni = activeSession?.isUniversity; activeSession = null; clearActiveSession(); route = wasUni ? "university" : "practice"; render(); });
}

function renderSession() {
  if (!activeSession) { route = "practice"; return render(); }
  if (activeSession.finished) { if (!activeSession.timedOut || activeSession.timeUpAcknowledged) return renderResult(); showSessionTimeUp(activeSession); return; }
  if (!activeSession.started) return renderSessionStart();
  if (activeSession.mode === 'normal') return renderNormalSession();
  const question = activeSession.queue[activeSession.index];
  const answer = activeSession.answers[activeSession.index];
  const section = currentSection();
  const sectionIndex = activeSession.sections.indexOf(section);
  const isBookmarked = bookmarks.some(item => item.questionId === question.id);
  const confirmed = activeSession.answers.filter(item => item.selected !== null).length;
  const passage = questionPassage(question);
  const imageUrl = questionImage(question);
  const content = `<section class="page session-page"><aside class="question-navigator"><div><p class="eyebrow">Question navigator</p><strong>${confirmed} of ${activeSession.queue.length} answered</strong><span>Select any number to move between questions.</span></div><div class="question-number-grid">${activeSession.answers.map((item, index) => `<button class="question-number ${index === activeSession.index ? "current" : ""} ${item.selected !== null ? "selected" : ""}" data-question-index="${index}" aria-label="Question ${index + 1}${item.selected !== null ? ", selected" : ", unanswered"}">${index + 1}</button>`).join("")}</div><div class="navigator-key"><span><i class="selected"></i>Selected</span><span><i class="unanswered"></i>Unanswered</span></div><button class="button outline finish-session" id="finish-session">Finish session</button></aside><div class="session-workspace">${activeSession.sections.length > 1 ? `<div class="active-section"><span>Section ${sectionIndex + 1} of ${activeSession.sections.length}</span><strong>${escapeHtml(section.name)}</strong><small>${activeSession.index - section.start + 1} of ${section.count} in this section</small></div>` : ""}<div class="question-header"><div class="question-topline"><span>${subjectName(question.subject)} · ${escapeHtml(question.topic)}${question.questionYear ? ` · ${question.questionYear} source` : ""}</span><div class="session-status"><span>${activeSession.index + 1} of ${activeSession.queue.length}</span><span class="session-clock" role="timer" aria-label="Session time remaining"><small>Time left</small><strong id="session-timer">${formatTime(Math.ceil((activeSession.deadline - Date.now()) / 1000))}</strong></span><button class="session-calculator-btn" id="session-calc-toggle" type="button" aria-label="JAMB Calculator" title="JAMB Calculator (Alt+C)"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="16" y1="14" x2="16" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></svg><span>Calculator</span></button></div></div><div class="question-progress"><i style="width:${confirmed / activeSession.queue.length * 100}%"></i></div></div><article class="question-paper" style="${passage ? 'display:flex; flex-direction:column; gap:1rem;' : ''}">
  ${passage ? `<details class="passage-details"><summary>View reading passage</summary><div class="passage-content">${renderMath(escapeHtml(passage))}</div></details>` : ""}
  ${renderQuestionImage(question)}
  <div><p class="eyebrow">Question ${String(activeSession.index + 1).padStart(2, "0")}</p><h2>${renderMath(escapeHtml(question.text))}</h2></div><div class="options">${question.options.map((option, index) => { let state = ""; if (activeSession.mode === "challenge" && answer.confirmed && index === answer.selected) state = "selected"; else if (answer.confirmed && index === question.correct) state = "correct"; else if (answer.confirmed && index === answer.selected) state = "incorrect"; else if (!answer.confirmed && index === answer.selected) state = "selected"; return `<button class="option ${state}" data-option="${index}" ${answer.confirmed ? "disabled" : ""}><span class="option-letter">${String.fromCharCode(65 + index)}</span><span>${renderMath(escapeHtml(option))}</span></button>`; }).join("")}</div>${answer.confirmed && activeSession.mode !== "challenge" ? `<div class="feedback"><div class="feedback-head"><div class="feedback-label ${answer.correct ? "" : "wrong"}">${answer.correct ? "Correct" : "Review this"}</div>${answer.correct ? '<span class="xp-earned">+5 XP</span>' : ""}</div>${renderExplanation(question)}</div>` : answer.confirmed ? '<p class="selection-note">This answer was already recorded and is locked.</p>' : answer.selected !== null ? '<p class="selection-note">Your selection is not recorded until you finish the session.</p>' : ""}<div class="question-actions"><button class="button outline" id="previous-question" ${activeSession.index === 0 ? "disabled" : ""}>← Previous</button><button class="button outline" id="bookmark">${isBookmarked ? "Remove from saved" : "Save for review"}</button><button class="button" id="next-question">${activeSession.index === activeSession.queue.length - 1 ? "Review session" : answer.selected !== null ? "Next question →" : "Skip for now →"}</button></div></article></div><button class="mobile-calc-fab" id="mobile-calc-fab" type="button" aria-label="Open JAMB Calculator" title="JAMB Calculator"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="16" y1="14" x2="16" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></svg><span>Calculator</span></button></section>`;
  app.innerHTML = shell(content); bindShell();
  bindQuestionMedia();
  runSessionTimer();
  document.querySelectorAll("[data-question-index]").forEach(button => button.addEventListener("click", () => goToQuestion(Number(button.dataset.questionIndex))));
  document.querySelectorAll("[data-option]").forEach(button => {
    button.disabled = Boolean(answer.confirmed || answer.submitting);
    button.addEventListener("click", () => selectAnswer(Number(button.dataset.option)));
  });
  document.querySelector("#bookmark").addEventListener("click", () => toggleBookmark(question.id));
  document.querySelector("#previous-question").addEventListener("click", () => goToQuestion(activeSession.index - 1));
  document.querySelector("#next-question").addEventListener("click", () => activeSession.index === activeSession.queue.length - 1 ? confirmFinishSession() : goToQuestion(activeSession.index + 1));
  document.querySelector("#finish-session").addEventListener("click", confirmFinishSession);
}

function goToQuestion(index) {
  if (index < 0 || index >= activeSession.queue.length) return;
  activeSession.index = index; activeSession.questionStartedAt = Date.now(); saveActiveSession(); render();
}

function selectAnswer(selected) {
  const answer = activeSession.answers[activeSession.index];
  if (answer.confirmed || answer.submitting) return;
  const question = activeSession.queue[activeSession.index];
  answer.selected = selected;
  saveActiveSession();
  if (activeSession.mode === 'timed' || activeSession.mode === 'sprint' || activeSession.mode === 'challenge') {
    render(); // Deferred grading
  } else {
    // Normal mode: immediate feedback
    submitConfirmedAnswer(activeSession.index);
  }
}

async function submitConfirmedAnswer(questionIndex, shouldRender = true, syncNow = true) {
  if (!activeSession || activeSession.finished) return;
  const answer = activeSession.answers[questionIndex];
  if (answer.confirmed || answer.submitting || answer.selected === null) return answer.confirmed;
  const question = activeSession.queue[questionIndex];
  const selected = answer.selected;
  answer.submitting = true;
  answer.clientId ||= crypto.randomUUID();
  saveActiveSession();
  if (shouldRender) render();
  const attemptSubject = question.subject || activeSession?.subject || "general";
  const attemptTopic = question.topic || question.section || activeSession?.topic || "";
  let attempt = attempts.find(item => item.clientId === answer.clientId);
  if (!attempt) {
    attempt = { questionId: question.id, subject: attemptSubject, topic: attemptTopic, correct: null, selected, timestamp: Date.now(), durationMs: Date.now() - activeSession.questionStartedAt, clientId: answer.clientId, sessionId: activeSession.remoteId, synced: false };
    attempt.id = await add("attempts", attempt);
    attempts.push(attempt);
  }
  let correct = selected === question.correct;
  if (authToken && activeSession.remoteId && syncNow) {
    const response = await syncAttemptRecord(attempt);
    if (!response) {
      answer.submitting = false;
      saveActiveSession();
      if (shouldRender) render();
      showToast("Your answer could not be verified yet. Check your connection and try again.");
      return false;
    }
    if (typeof response.correct === "boolean") correct = response.correct;
    if (typeof response.correct_index === "number") question.correct = response.correct_index;
  }
  answer.submitting = false;
  answer.confirmed = true;
  answer.correct = correct;
  if (correct) activeSession.correct++;
  attempt.correct = correct;
  await put("attempts", attempt);
  if (!authToken) {
    profile.xp = (profile.xp || 0) + (correct ? 5 : 0);
    await put("profile", profile);
    await registerStudyDay();
    if (localDemoMode) runLocalDailyTasks({ autoPeek: false });
  }
  saveActiveSession();
  if (shouldRender) render();
  return true;
}

function confirmFinishSession() {
  const answered = activeSession.answers.filter(item => item.selected !== null).length;
  const unanswered = activeSession.queue.length - answered;
  showConfirmDialog({ title: "Finish this session?", message: unanswered ? `${unanswered} question${unanswered === 1 ? " is" : "s are"} still unanswered. You can return to them using the numbered navigator.` : "Every question has a selected answer.", detail: `<div class="finish-summary"><span><strong>${answered}</strong> answered</span><span><strong>${unanswered}</strong> unanswered</span></div>`, confirmLabel: "Finish and view results", cancelLabel: "Continue session", onConfirm: () => activeSession.mode === "normal" ? finishNormalSession() : finalizeSelectedAnswers(false) });
}

function recordCompletedSessionToHistory(session) {
  if (!session || session.recordedToLocalHistory) return;
  const answered = session.answers ? session.answers.filter(item => item.confirmed || item.selected !== null).length : 0;
  if (answered === 0) return;
  session.recordedToLocalHistory = true;
  const correct = typeof session.correct === "number" ? session.correct : (session.answers ? session.answers.filter(item => item.correct).length : 0);
  const total = session.queue ? session.queue.length : answered;
  const score = total ? Math.round((correct / total) * 100) : 0;
  const localRecordId = session.remoteId || `test-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  session.localRecordId = localRecordId;
  const isAlreadySynced = Boolean(session.remoteId && !String(session.remoteId).startsWith("test-"));
  const completedRecord = {
    id: localRecordId,
    remoteId: isAlreadySynced ? session.remoteId : null,
    focus: session.isUniversity
      ? `${session.subject} · ${session.topic || "Practice"}`
      : (session.topic ? `${subjectName(session.subject)} · ${session.topic}` : (subjectName(session.subject) || "General Practice")),
    subject: session.subject || "general",
    topic: session.topic || "",
    score,
    correct,
    answered,
    total,
    completed_at: new Date().toISOString(),
    duration_minutes: session.durationMinutes || 0,
    mode: session.mode || "normal",
    mode_label: session.mode === "timed" ? "Timed Practice" : (session.mode === "sprint" ? "Daily Sprint" : (session.mode === "challenge" ? "Friend Challenge" : "Guided Practice")),
    isUniversity: Boolean(session.isUniversity),
    syncedToBackend: isAlreadySynced
  };
  completedTests = [completedRecord, ...completedTests.filter(t => t.id !== completedRecord.id)].slice(0, 100);
  put("meta", { key: "completed_tests", list: completedTests }).catch(() => {});
  if (profile && !authToken) {
    profile.tests = {
      tests_taken: completedTests.length,
      average_score: Math.round(completedTests.reduce((s, t) => s + (Number(t.score) || 0), 0) / completedTests.length)
    };
    put("profile", profile).catch(() => {});
    if (localDemoMode) runLocalDailyTasks({ autoPeek: false });
  }
}

function finishNormalSession() {
  recordCompletedSessionToHistory(activeSession);
  activeSession.finished = true;
  clearActiveSession();
  render();
}

function showSessionTimeUp(session) {
  showConfirmDialog({ title: "Time’s up.", message: "Your study time has ended. Selected answers have been recorded; questions without a selection remain unanswered.", confirmLabel: "View results", tone: "timeup", dismissible: false, onConfirm: () => { if (activeSession !== session) return; session.timeUpAcknowledged = true; saveActiveSession(); render(); } });
}

async function finalizeSelectedAnswers(timedOut = false) {
  const session = activeSession, token = authToken;
  if (!session || session.finalizing) return;
  const challenge = session.mode === "challenge";
  session.finalizing = true;
  const selected = session.answers.map((answer, index) => answer.selected !== null && !answer.confirmed ? index : -1).filter(index => index >= 0);
  if (token && session.remoteId && selected.length) {
    showLoadingOverlay(challenge ? "Analysing your challenge" : "Preparing your review", "Recording your answers and preparing your results. Please keep this page open…");
    try {
      const pending = [];
      for (const index of selected) {
        const answer = session.answers[index];
        const question = session.queue[index];
        answer.clientId ||= crypto.randomUUID();
        let attempt = attempts.find(item => item.clientId === answer.clientId);
        if (!attempt) {
          attempt = {
            questionId: question.id,
            subject: question.subject || session.subject || "general",
            topic: question.topic || question.section || session.topic || "",
            correct: null,
            selected: answer.selected,
            timestamp: Date.now(),
            durationMs: null,
            clientId: answer.clientId,
            sessionId: session.remoteId,
            synced: false,
          };
          attempt.id = await add("attempts", attempt);
          attempts.push(attempt);
        }
        answer.submitting = true;
        pending.push({ index, answer, question, attempt });
      }
      saveActiveSession();
      const result = await api.syncAttemptsBulk(token, {
        session_id: session.remoteId,
        attempts: pending.map(({ question, answer, attempt }) => ({
          question_id: question.id,
          selected_index: answer.selected,
          client_id: attempt.clientId,
          duration_ms: attempt.durationMs,
        })),
      });
      if (activeSession !== session || authToken !== token) { hideLoadingOverlay(); return; }
      const resultsByClientId = new Map((result.results || []).map(item => [item.client_id, item]));
      if (resultsByClientId.size !== pending.length) throw new Error("The server returned an incomplete answer review.");
      for (const { answer, question, attempt } of pending) {
        const verified = resultsByClientId.get(attempt.clientId);
        if (!verified || verified.question_id !== question.id || (challenge ? verified.accepted !== true : typeof verified.correct !== "boolean")) {
          throw new Error("The server could not verify every selected answer. Please retry.");
        }
        answer.submitting = false;
        answer.confirmed = true;
        answer.correct = challenge ? null : verified.correct;
        if (!challenge) {
          question.correct = verified.correct_index;
          question.explanation = verified.explanation || "";
          question.explanationStatus = verified.explanation_status || question.explanationStatus;
          question.explanation_image_url = verified.explanation_image_url || question.explanation_image_url || "";
        }
        attempt.correct = challenge ? null : verified.correct;
        attempt.synced = true;
        attempt.syncError = null;
        await put("attempts", attempt);
      }
      session.correct = session.answers.filter(answer => answer.confirmed && answer.correct).length;
      if (result.stats) {
        applyRemoteStats(result.stats);
        await put("profile", profile);
      }
      if (result.daily_tasks) handleDailyTaskUpdates(result.daily_tasks);
      if (result.badges_earned?.length) handleEarnedBadges(result.badges_earned);
    } catch (error) {
      if (activeSession !== session || authToken !== token) { hideLoadingOverlay(); return; }
      for (const index of selected) session.answers[index].submitting = false;
      session.finalizing = false;
      saveActiveSession();
      hideLoadingOverlay();
      showToast(error instanceof ApiError ? error.message : "Your answers could not be verified yet. Please try finishing again.");
      return;
    }
    hideLoadingOverlay();
  } else {
    for (const index of selected) {
      const recorded = await submitConfirmedAnswer(index, false, true);
      if (!recorded) {
        session.finalizing = false;
        showToast("Reconnect and finish recording your selected answers before viewing the result.");
        return;
      }
    }
  }
  if (activeSession !== session || token !== authToken) return;
  session.timedOut = timedOut;
  session.finished = true;
  session.finalizing = false;
  if (challenge) saveActiveSession();
  else clearActiveSession();
  if (!authToken || !session.remoteId) syncPendingAttempts();
  if (timedOut) {
    showSessionTimeUp(session);
  } else {
    render();
  }
}

async function syncAttemptRecord(attempt) {
  if (!authToken || attempt.synced) return attempt.synced ? { correct: attempt.correct } : null;
  if (!attempt.sessionId) {
    attempt.syncError = "This offline answer is stored on this device and is not included in verified account progress.";
    await put("attempts", attempt);
    return null;
  }
  if (!attempt.clientId) attempt.clientId = crypto.randomUUID();
  try {
    const response = await api.syncAttempt(authToken, { question_id: attempt.questionId, selected_index: attempt.selected, client_id: attempt.clientId, session_id: attempt.sessionId || null, duration_ms: attempt.durationMs || null });
    attempt.synced = true; if (typeof response.correct === "boolean") attempt.correct = response.correct;
    const localQuestion = questionById(attempt.questionId) || activeSession?.queue?.find(item => item.id === attempt.questionId);
    if (localQuestion && typeof response.correct_index === "number") localQuestion.correct = response.correct_index;
    if (localQuestion && response.explanation !== undefined) {
      localQuestion.explanation = response.explanation || "";
      localQuestion.explanationStatus = response.explanation_status || localQuestion.explanationStatus;
      localQuestion.explanation_image_url = response.explanation_image_url || localQuestion.explanation_image_url || "";
    }
    await put("attempts", attempt);
    applyRemoteStats(response.stats); await put("profile", profile);
    handleEarnedBadges(response.badges_earned || []);
    if (response.daily_tasks) handleDailyTaskUpdates(response.daily_tasks);
    return response;
  } catch (error) {
    if (error instanceof ApiError && error.status >= 400 && error.status < 500 && error.status !== 401 && error.fields?.code !== "email_verification_required") {
      attempt.syncError = error.message;
      await put("attempts", attempt);
    }
    return null;
  }
}

function applyRemoteStats(stats = {}) {
  profile.xp = stats.xp ?? 0;
  profile.rhythm = stats.current_streak ?? 0;
  profile.bestRhythm = stats.best_streak ?? 0;
  profile.lastStudyDate = stats.last_study_date || null;
  if (stats.tests) profile.tests = stats.tests;
  if (currentUser) {
    currentUser.stats = { ...(currentUser.stats || {}), ...stats };
    localStorage.setItem("seomtorch-auth-user", JSON.stringify(currentUser));
  }
}

async function syncPendingAttempts() {
  if (!authToken || !navigator.onLine) return false;
  if (syncPromise) return syncPromise;
  pendingSyncCount = attempts.filter(item => !item.synced && !item.syncError).length;
  if (pendingSyncCount > 0) render();
  syncPromise = (async () => {
    for (const attempt of attempts.filter(item => !item.synced && !item.syncError)) await syncAttemptRecord(attempt);
    if (attempts.some(item => item.sessionId && !item.synced)) return false;
    const remote = await api.attempts(authToken);
    const unresolved = attempts.filter(item => !item.synced);
    const canonical = remote.attempts.map(item => ({
      questionId: item.question_id,
      subject: item.subject,
      topic: item.topic || questionById(item.question_id)?.topic || "",
      correct: item.is_correct,
      selected: item.selected_index,
      timestamp: new Date(item.answered_at).getTime(),
      durationMs: item.duration_ms,
      clientId: item.client_id,
      synced: true
    }));
    const known = new Set(canonical.map(item => item.clientId));
    await clearStore("attempts"); attempts = [];
    for (const item of [...canonical, ...unresolved.filter(item => !known.has(item.clientId))]) { const clean = { ...item }; delete clean.id; clean.id = await add("attempts", clean); attempts.push(clean); }
    applyRemoteStats(remote.stats); await put("profile", profile);

    const pendingBookmarks = await syncBookmarkQueue();
    const remoteBookmarks = await api.bookmarks(authToken);
    await clearStore("bookmarks"); bookmarks = [];
    for (const item of remoteBookmarks) { const bookmark = { questionId: item.question_id, savedAt: new Date(item.created_at).getTime() }; await put("bookmarks", bookmark); bookmarks.push(bookmark); }
    for (const item of pendingBookmarks) {
      if (item.action === "add" && !bookmarks.some(bookmark => bookmark.questionId === item.questionId)) { const bookmark = { questionId: item.questionId, savedAt: item.queuedAt }; await put("bookmarks", bookmark); bookmarks.push(bookmark); }
      if (item.action === "remove") { await storeAction("bookmarks", "readwrite", store => store.delete(item.questionId)); bookmarks = bookmarks.filter(bookmark => bookmark.questionId !== item.questionId); }
    }
    await syncPendingCompletedTests();
  })().then(synced => { pendingSyncCount = 0; if (route !== "session") render(); return synced !== false; }).catch(() => false).finally(() => { syncPromise = null; });
  return syncPromise;
}

async function syncPendingCompletedTests() {
  // Browser-created historical sessions remain device-local; the server now
  // counts only sessions it issued and scored from recorded answers.
}

async function queueBookmarkAction(questionId, action) {
  const record = await get("meta", "bookmarkQueue") || { key: "bookmarkQueue", actions: [] };
  record.actions = record.actions.filter(item => item.questionId !== questionId);
  record.actions.push({ questionId, action, queuedAt: Date.now() });
  await put("meta", record);
}

async function clearBookmarkAction(questionId) {
  const record = await get("meta", "bookmarkQueue") || { key: "bookmarkQueue", actions: [] };
  record.actions = record.actions.filter(item => item.questionId !== questionId);
  await put("meta", record);
}

async function syncBookmarkQueue() {
  const record = await get("meta", "bookmarkQueue") || { key: "bookmarkQueue", actions: [] };
  const remaining = [];
  for (const item of record.actions) {
    try {
      if (item.action === "add") await api.addBookmark(authToken, item.questionId);
      else await api.removeBookmark(authToken, item.questionId);
    } catch { remaining.push(item); }
  }
  await put("meta", { key: "bookmarkQueue", actions: remaining });
  return remaining;
}

async function registerStudyDay() {
  const current = today();
  if (profile.lastStudyDate === current) return;
  profile.rhythm = profile.lastStudyDate === yesterday() ? (profile.rhythm || 0) + 1 : 1;
  profile.bestRhythm = Math.max(profile.bestRhythm || 0, profile.rhythm);
  profile.lastStudyDate = current;
  await put("profile", profile);
}

function toggleBookmark(questionId) {
  const existing = bookmarks.find(item => item.questionId === questionId);
  const question = questionById(questionId);
  showConfirmDialog({ title: existing ? "Remove this saved question?" : "Save this question for review?", message: existing ? "It will be removed from your synchronized review library on every device." : "It will be added to your synchronized review library so you can return to it later.", detail: question ? `<p class="dialog-question-preview">${escapeHtml(question.text)}</p>` : "", confirmLabel: existing ? "Yes, remove it" : "Yes, save it", cancelLabel: "Keep as it is", onConfirm: () => performBookmarkToggle(questionId) });
}

async function performBookmarkToggle(questionId) {
  const existing = bookmarks.find(item => item.questionId === questionId);
  if (existing) {
    await storeAction("bookmarks", "readwrite", store => store.delete(questionId));
    bookmarks = bookmarks.filter(item => item.questionId !== questionId); showToast("Removed from review list");
    await queueBookmarkAction(questionId, "remove");
    render();
    try { await api.removeBookmark(authToken, questionId); await clearBookmarkAction(questionId); }
    catch {}
  } else {
    const item = { questionId, savedAt: Date.now() }; await put("bookmarks", item); bookmarks.push(item); showToast("Saved for later review");
    await queueBookmarkAction(questionId, "add");
    render();
    try { await api.addBookmark(authToken, questionId); await clearBookmarkAction(questionId); }
    catch {}
  }
}

function buildReviewGuidanceCard(activeSession, score, answered, unanswered) {
  const totalQ = activeSession.queue.length || 1;
  const correctCount = activeSession.correct;
  const incorrectCount = Math.max(0, answered - correctCount);

  // 1. Overall stats comparison
  const pastTests = (completedTests || []).filter(t => t.id !== activeSession.remoteId);
  const hasHistory = pastTests.length > 0;
  const historicalAvg = hasHistory
    ? Math.round(pastTests.reduce((acc, t) => acc + (Number(t.score) || 0), 0) / pastTests.length)
    : score;
  const diff = score - historicalAvg;

  let comparisonBadgeHtml = "";
  if (!hasHistory) {
    comparisonBadgeHtml = '<span class="review-diff-pill baseline">🌱 First Session Baseline</span>';
  } else if (diff > 0) {
    comparisonBadgeHtml = `<span class="review-diff-pill positive">▲ +${diff}% Above Your Average (${historicalAvg}%)</span>`;
  } else if (diff === 0) {
    comparisonBadgeHtml = `<span class="review-diff-pill neutral">● Matches Your Average (${historicalAvg}%)</span>`;
  } else {
    comparisonBadgeHtml = `<span class="review-diff-pill negative">▼ ${Math.abs(diff)}% Below Your Average (${historicalAvg}%)</span>`;
  }

  // 2. SVG Donut Chart Calculation
  const radius = 42;
  const circumference = 2 * Math.PI * radius; // ~263.89
  const pctCorrect = (correctCount / totalQ);
  const pctIncorrect = (incorrectCount / totalQ);
  const pctUnanswered = (unanswered / totalQ);

  const dashCorrect = pctCorrect * circumference;
  const dashIncorrect = pctIncorrect * circumference;
  const dashUnanswered = pctUnanswered * circumference;

  const offsetCorrect = 0;
  const offsetIncorrect = -dashCorrect;
  const offsetUnanswered = -(dashCorrect + dashIncorrect);

  const donutSvg = `
    <svg viewBox="0 0 110 110" class="review-donut-svg" aria-label="Test result breakdown chart">
      <circle cx="55" cy="55" r="${radius}" fill="none" stroke="rgba(0,0,0,0.06)" stroke-width="12"/>
      ${correctCount > 0 ? `<circle cx="55" cy="55" r="${radius}" fill="none" stroke="#10b981" stroke-width="12" stroke-dasharray="${dashCorrect} ${circumference}" stroke-dashoffset="${offsetCorrect}" transform="rotate(-90 55 55)"/>` : ""}
      ${incorrectCount > 0 ? `<circle cx="55" cy="55" r="${radius}" fill="none" stroke="#ef4444" stroke-width="12" stroke-dasharray="${dashIncorrect} ${circumference}" stroke-dashoffset="${offsetIncorrect}" transform="rotate(-90 55 55)"/>` : ""}
      ${unanswered > 0 ? `<circle cx="55" cy="55" r="${radius}" fill="none" stroke="#94a3b8" stroke-width="12" stroke-dasharray="${dashUnanswered} ${circumference}" stroke-dashoffset="${offsetUnanswered}" transform="rotate(-90 55 55)"/>` : ""}
      <text x="55" y="52" text-anchor="middle" font-size="20" font-weight="800" fill="currentColor">${score}%</text>
      <text x="55" y="68" text-anchor="middle" font-size="9" font-weight="600" fill="var(--color-muted, #64748b)" letter-spacing="0.05em">SCORE</text>
    </svg>
  `;

  // 3. Pace & Speed Diagnosis
  const elapsedSec = activeSession.startedAt
    ? Math.max(1, Math.round((Date.now() - activeSession.startedAt) / 1000))
    : (activeSession.durationMinutes ? activeSession.durationMinutes * 60 : 0);
  const secPerQ = elapsedSec > 0 ? Math.round(elapsedSec / totalQ) : null;
  let paceHtml = "";
  if (secPerQ !== null && secPerQ > 0) {
    if (secPerQ <= 40) {
      paceHtml = `<span class="review-pace-pill fast">⚡ Fast Pace: ~${secPerQ}s / question</span>`;
    } else if (secPerQ <= 65) {
      paceHtml = `<span class="review-pace-pill steady">⏱️ Steady Pace: ~${secPerQ}s / question</span>`;
    } else {
      paceHtml = `<span class="review-pace-pill deliberate">⏳ Thorough Pace: ~${secPerQ}s / question</span>`;
    }
  }

  // 4. Targeted Topic & Weak-Area Guidance
  const missedByTopic = new Map();
  activeSession.queue.forEach((q, idx) => {
    if (!activeSession.answers[idx]?.correct) {
      const topicName = q.topic || activeSession.topic || "Core Material";
      missedByTopic.set(topicName, (missedByTopic.get(topicName) || 0) + 1);
    }
  });

  const weakTopics = Array.from(missedByTopic.entries()).sort((a, b) => b[1] - a[1]);
  let focusRecommendation = "";
  if (weakTopics.length > 0) {
    const [topWeakName, errCount] = weakTopics[0];
    focusRecommendation = `Priority Focus: <strong>${escapeHtml(topWeakName)}</strong> (${errCount} missed ${errCount === 1 ? "question" : "questions"}). Review this topic's rationales before your next mock.`;
  } else {
    focusRecommendation = `Flawless accuracy! Every question in this session was answered correctly.`;
  }

  // Actionable strategic advice
  let strategicTip = "";
  if (score >= 85) {
    strategicTip = "Outstanding mastery! You have strong retention of high-yield concepts. Maintain your streak to lock in this standard for your exams.";
  } else if (score >= 65) {
    strategicTip = "Solid understanding with good grasp of main principles. Check the solutions below to eliminate tricky distractor traps.";
  } else if (score >= 50) {
    strategicTip = "Passing performance, but vulnerable on subtle edge cases. Consider a guided untimed session on this subject to solidify foundations.";
  } else {
    strategicTip = "Foundational reinforcement recommended. Study the comprehensive answer explanations and diagrams below to master the core mechanisms.";
  }

  return `
    <div class="review-guidance-card">
      <div class="review-guidance-head">
        <div>
          <span class="review-kicker">Performance Diagnostic</span>
          <h3 class="review-title">Review Guidance &amp; Quick Summary</h3>
        </div>
        ${comparisonBadgeHtml}
      </div>

      <div class="review-guidance-body">
        <div class="review-chart-col">
          <div class="review-donut-wrap">
            ${donutSvg}
          </div>
          <div class="review-legend">
            <div class="legend-item"><span class="legend-dot correct"></span><span>Correct: <strong>${correctCount}</strong> (${Math.round(pctCorrect * 100)}%)</span></div>
            <div class="legend-item"><span class="legend-dot incorrect"></span><span>Incorrect: <strong>${incorrectCount}</strong> (${Math.round(pctIncorrect * 100)}%)</span></div>
            ${unanswered > 0 ? `<div class="legend-item"><span class="legend-dot unanswered"></span><span>Unanswered: <strong>${unanswered}</strong> (${Math.round(pctUnanswered * 100)}%)</span></div>` : ""}
          </div>
        </div>

        <div class="review-insight-col">
          <div class="review-insight-callout">
            <div class="review-callout-icon">💡</div>
            <div class="review-callout-text">
              <p class="review-tip-highlight">${strategicTip}</p>
              <p class="review-focus-area">${focusRecommendation}</p>
            </div>
          </div>

          <div class="review-meta-strip">
            ${paceHtml}
            ${unanswered > 0 ? `<span class="review-pace-pill warning">⚠️ ${unanswered} unattempted questions</span>` : ""}
            <span class="review-pace-pill info">📊 ${hasHistory ? `All-Time Average: ${historicalAvg}%` : "First Session Logged"}</span>
          </div>
        </div>
      </div>
    </div>
  `;
}

function offerPostPracticeFeedback(session, stats) {
  const token = authToken;
  schedulePostPracticeFeedback({
    api, token, sessionId: session.remoteId, completedTests: Number(stats?.tests?.tests_taken || 0), escapeHtml,
    isCurrentResult: () => token === authToken && route === "session" && activeSession === session && session.finished && (!session.timedOut || session.timeUpAcknowledged) && (session.mode !== "challenge" || Boolean(session.challengeResult)),
    isBlocked: () => badgeCelebrationActive || badgeCelebrationQueue.length > 0,
  });
}

function renderResult() {
  clearInterval(sessionTimer);
  if (activeSession.mode === "challenge") return renderChallengeSubmission();
  if (activeSession.remoteId && !activeSession.reportedComplete) {
    const session = activeSession, token = authToken;
    session.reportedComplete = true;
    syncPendingAttempts().then(synced => {
      if (!synced) throw new Error("Some answers are not synchronized yet.");
      return api.completeSession(token, session.remoteId);
    }).then(async response => {
      if (token !== authToken) return;
      applyRemoteStats(response.stats);
      progressData = null;
      await put("profile", profile);
      if (token !== authToken) return;
      syncXpIndicators();
      handleEarnedBadges(response.badges_earned || []);
      if (response.daily_tasks) handleDailyTaskUpdates(response.daily_tasks);
      offerPostPracticeFeedback(session, response.stats);
    }).catch(() => { session.reportedComplete = false; });
  }
  if (activeSession.mode === "sprint" && !dailySprintCompleted) {
    dailySprintCompleted = true;
    localStorage.setItem("seomtorch-sprint-" + new Date().toISOString().slice(0, 10), "done");
  }
  const score = activeSession.queue.length ? Math.round(activeSession.correct / activeSession.queue.length * 100) : 0;
  const answered = activeSession.answers.filter(item => item.confirmed).length;
  const unanswered = activeSession.queue.length - answered;
  const note = activeSession.timedOut ? "Time is up. Review the result, then try a shorter session or return when you can give it a full window." : score >= 80 ? "A strong session. Keep the standard steady." : score >= 50 ? "Good work. Review the corrections before moving on." : "This topic needs another careful pass. That is useful information.";

  recordCompletedSessionToHistory(activeSession);

  let topicBreakdownHtml = "";
  const isUniSession = Boolean(activeSession.isUniversity);
  const userHasSessionAccess = hasCourseAccess(activeSession.subject);

  if (activeSession.isMixed && userHasSessionAccess) {
    const topicStats = new Map();
    activeSession.queue.forEach((q, idx) => {
      const topicName = q.topic || "Course Topic";
      if (!topicStats.has(topicName)) {
        topicStats.set(topicName, { total: 0, correct: 0 });
      }
      const st = topicStats.get(topicName);
      st.total++;
      if (activeSession.answers[idx]?.correct) {
        st.correct++;
      }
    });

    const rows = Array.from(topicStats.entries()).map(([tName, st]) => {
      const pct = st.total ? Math.round(st.correct / st.total * 100) : 0;
      const tone = pct >= 80 ? "good" : pct >= 50 ? "fair" : "low";
      return `<div class="uni-result-topic-row">
        <div class="uni-result-topic-info">
          <strong>${escapeHtml(tName)}</strong>
          <span>${st.correct} of ${st.total} correct</span>
        </div>
        <div class="uni-result-topic-meter">
          <div class="uni-result-topic-bar"><span style="width:${pct}%" class="${tone}"></span></div>
          <span class="uni-result-topic-pct ${tone}">${pct}%</span>
        </div>
      </div>`;
    }).join("");

    topicBreakdownHtml = `<div class="uni-result-breakdown">
      <div class="section-head compact">
        <div>
          <p class="eyebrow">Performance by Topic</p>
          <h2>Topic Mastery Breakdown</h2>
        </div>
        <p>Review which areas need focused study</p>
      </div>
      <div class="uni-result-topic-list">${rows}</div>
    </div>`;
  } else if (isUniSession && !userHasSessionAccess) {
    topicBreakdownHtml = `<div class="uni-result-breakdown locked-teaser">
      <div class="section-head compact" style="margin-bottom:12px">
        <div>
          <p class="eyebrow"><span class="teaser-lock-badge">PRO ANALYTICS</span></p>
          <h2>Topic Mastery &amp; Weak-Area Diagnostic</h2>
        </div>
      </div>
      <div class="uni-result-teaser-container">
        <div class="uni-result-topic-list blurred" aria-hidden="true">
          <div class="uni-result-topic-row">
            <div class="uni-result-topic-info"><strong>High-Yield Anatomy / Physiology Diagnostic</strong><span>3 of 8 correct</span></div>
            <div class="uni-result-topic-meter"><div class="uni-result-topic-bar"><span style="width:37%" class="low"></span></div><span class="uni-result-topic-pct low">37%</span></div>
          </div>
          <div class="uni-result-topic-row">
            <div class="uni-result-topic-info"><strong>Clinical Scenarios &amp; Mechanisms</strong><span>7 of 10 correct</span></div>
            <div class="uni-result-topic-meter"><div class="uni-result-topic-bar"><span style="width:70%" class="fair"></span></div><span class="uni-result-topic-pct fair">70%</span></div>
          </div>
          <div class="uni-result-topic-row">
            <div class="uni-result-topic-info"><strong>Weak Topic Priority Focus</strong><span>2 of 7 correct</span></div>
            <div class="uni-result-topic-meter"><div class="uni-result-topic-bar"><span style="width:28%" class="low"></span></div><span class="uni-result-topic-pct low">28%</span></div>
          </div>
        </div>
        <div class="uni-result-teaser-overlay">
          <span class="teaser-icon">🔒</span>
          <h3>Unlock Your Weak Topics</h3>
          <p>Review full performance diagnostics across all topics to target exactly what to revise before exams.</p>
          <button type="button" class="button accent" id="teaser-upgrade-btn">Unlock Full Access</button>
        </div>
      </div>
    </div>`;
  }

  const review = activeSession.answers.map((answer, index) => {
    const question = activeSession.queue[index];
    if (!answer.confirmed) return "";
    const topicTag = (activeSession.isMixed && question.topic) ? `<span class="result-topic-tag">${escapeHtml(question.topic)}</span>` : "";
    return `<article class="result-review-item ${answer.correct ? "correct" : "incorrect"}">
      <div><span>Question ${index + 1}${topicTag}</span><strong>${answer.correct ? "Correct" : "Review"}</strong></div>
      <p>${renderMath(escapeHtml(question.text))}</p>
      <small>Your answer: ${escapeHtml(question.options[answer.selected] || "—")}</small>
      ${answer.correct ? "" : `<small>Correct answer: ${escapeHtml(question.options[question.correct] || "—")}</small>`}
      ${renderExplanation(question)}
    </article>`;
  }).join("");

  const returnLabel = activeSession.isUniversity ? "Back to Course" : "Choose another topic";
  const retryLabel = activeSession.isUniversity ? "Practise again" : "Practise this again";
  const content = `<section class="page page-narrow">
    <div class="session-result">
      <p class="eyebrow">${activeSession.timedOut ? "Time expired" : "Session complete"}</p>
      <div class="result-score">${score}%</div>
      <h2>${activeSession.correct} of ${activeSession.queue.length} correct</h2>
      <p class="lede" style="margin-inline:auto">${note}</p>
      <div class="result-meta">
        <span>${answered} answered</span>
        <span>${unanswered} unanswered</span>
        <span>${activeSession.mode === "normal" ? "Untimed practice" : `${activeSession.durationMinutes} minute timer`}</span>
      </div>
      <div class="button-row" style="justify-content:center;margin-top:28px">
        <button class="button outline" id="return-practice">${returnLabel}</button>
        ${activeSession.mode === "sprint" ? "" : `<button class="button" id="retry-session">${retryLabel}</button>`}
      </div>
    </div>
    ${buildReviewGuidanceCard(activeSession, score, answered, unanswered)}
    ${topicBreakdownHtml}
    ${review ? `<div class="result-review"><div class="section-head"><h2>Solutions</h2><p>Review every recorded answer</p></div>${review}</div>` : ""}
  </section>`;
  app.innerHTML = shell(content); bindShell();
  bindQuestionMedia();
  const sessionCopy = { ...activeSession };
  document.querySelector("#teaser-upgrade-btn")?.addEventListener("click", () => {
    api.logMonetizationEvent(authToken, "analytics_teaser_viewed", { course: activeSession?.subject }).catch(() => {});
    showUpgradeModal({ trigger: "result_analytics_teaser", courseCode: activeSession?.subject });
  });
  document.querySelector("#return-practice").addEventListener("click", () => {
    const wasUni = sessionCopy.isUniversity;
    activeSession = null;
    route = wasUni ? "university" : "practice";
    render();
  });
  document.querySelector("#retry-session")?.addEventListener("click", () => {
    if (sessionCopy.isUniversity) {
      if (sessionCopy.isMixed && sessionCopy.courseData) {
        startUniMixedPractice(sessionCopy.courseData, sessionCopy.requestedCount, sessionCopy.durationMinutes);
      } else {
        startUniPractice(sessionCopy.subject, sessionCopy.topic, sessionCopy.dataFile, sessionCopy.requestedCount, sessionCopy.durationMinutes);
      }
    } else {
      startSession(sessionCopy.subject, sessionCopy.topic, sessionCopy.requestedCount, sessionCopy.durationMinutes, sessionCopy.mode);
    }
  });
}

function renderChallengeSubmission() {
  const session = activeSession, token = authToken;
  const result = activeSession.challengeResult;
  const shareBtn = result?.results_unlocked ? `<button class="button outline challenge-share-btn" id="share-submission-win"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg><span>Share Win</span></button>` : "";
  const content = result ? `<section class="page page-narrow"><div class="challenge-submitted"><span class="submission-mark"><i></i><i></i><i></i></span><p class="eyebrow">Challenge submitted</p><h1>${escapeHtml(activeSession.challengeTitle)}</h1><div class="submitted-score"><strong>${result.my_result?.correct ?? activeSession.correct}<small> / ${result.question_count}</small></strong><span>${result.my_result?.accuracy ?? Math.round(activeSession.correct / result.question_count * 100)}% accuracy</span></div><p class="lede">${result.results_unlocked ? "The private group result is ready. See how everyone progressed and the recognition each participant earned." : "Your work is recorded. Other scores remain hidden until everyone finishes or the challenge deadline passes."}</p><div class="button-row"><button class="button" id="view-challenge-result">${result.results_unlocked ? "View group result" : "Return to challenges"} →</button>${shareBtn}<button class="button outline" data-route="home">Return home</button></div></div></section>` : challengeAnalysisPanel(session.challengeCompletionError || "");
  app.innerHTML = shell(content); bindShell();
  document.querySelector("#view-challenge-result")?.addEventListener("click", () => { challengesData = challengesData ? challengesData.map(item => item.id === result.id ? result : item) : [result]; selectedChallengeId = result.id; activeSession = null; route = "challenges"; renderChallenges(); });
  document.querySelector("#share-submission-win")?.addEventListener("click", () => openChallengeShareModal(result));
  document.querySelector("#retry-challenge-submission")?.addEventListener("click", () => {
    session.challengeCompletionError = "";
    renderChallengeSubmission();
  });
  if (result || session.challengeCompletionStarted || session.challengeCompletionError) return;
  session.challengeCompletionStarted = true;
  // Answers were acknowledged by the batch endpoint. Do not download the
  // entire account history, bookmarks and stats before sealing this paper.
  api.completeSession(token, session.remoteId)
    .then(async response => {
      if (token !== authToken || activeSession !== session) return null;
      session.feedbackPromptStats = response.stats;
      applyRemoteStats(response.stats); progressData = null; await put("profile", profile);
      if (token !== authToken || activeSession !== session) return null;
      handleEarnedBadges(response.badges_earned || []);
      return api.challenge(token, session.challengeId);
    })
    .then(challenge => {
      if (!challenge || token !== authToken || activeSession !== session) return;
      session.challengeResult = challenge; session.correct = challenge.my_result?.correct ?? 0;
      clearActiveSession();
      applyRemoteStats(challenge.stats); put("profile", profile);
      challengesData = null; achievementsData = null; renderChallengeSubmission();
      offerPostPracticeFeedback(session, session.feedbackPromptStats);
    })
    .catch(error => {
      session.challengeCompletionStarted = false;
      if (token !== authToken || activeSession !== session) return;
      session.challengeCompletionError = error instanceof ApiError ? error.message : "The server couldn’t finish your submission. Check your connection, then try again.";
      saveActiveSession();
      renderChallengeSubmission();
    });
}

function handleEarnedBadges(badges) {
  if (!badges?.length) return;
  const fresh = badges.filter(item => !badgeCelebrationKnown.has(item.code));
  fresh.forEach(item => badgeCelebrationKnown.add(item.code));
  badgeCelebrationQueue.push(...fresh);
  achievementsData = null;
  showNextBadgeCelebration();
}

function showNextBadgeCelebration() {
  if (badgeCelebrationActive || !badgeCelebrationQueue.length) return;
  badgeCelebrationActive = true;
  const badge = badgeCelebrationQueue.shift();
  const overlay = document.createElement("div");
  overlay.className = "badge-unlock-backdrop";
  overlay.innerHTML = `<section class="badge-unlock" role="dialog" aria-modal="true" aria-labelledby="badge-unlock-title">${badgeArtwork(badge, "badge-unlock-art") }<p class="eyebrow">Achievement earned</p><h2 id="badge-unlock-title">${escapeHtml(badge.name)}</h2><p>${escapeHtml(badge.description)}</p><button class="button">Keep going</button></section>`;
  document.body.appendChild(overlay);
  overlay.querySelector("button").addEventListener("click", async () => { overlay.classList.add("leaving"); await api.markBadgesSeen(authToken, [badge.code]).catch(() => {}); setTimeout(() => { overlay.remove(); badgeCelebrationActive = false; showNextBadgeCelebration(); }, 220); });
}

function getSynthesizedProgressData() {
  const remoteTests = Array.isArray(progressData?.tests?.recent_tests) ? progressData.tests.recent_tests : [];
  const testMap = new Map();
  remoteTests.forEach(t => {
    testMap.set(String(t.id), {
      id: String(t.id),
      focus: t.focus || "Practice",
      score: Number(t.score) || 0,
      correct: Number(t.correct) || 0,
      answered: Number(t.answered) || Number(t.total) || 0,
      total: Number(t.total) || 0,
      completed_at: t.completed_at || new Date().toISOString(),
      duration_minutes: t.duration_minutes || 0,
      mode: t.mode || "normal",
      mode_label: t.mode_label || "Practice"
    });
  });

  if (!authToken) completedTests.forEach(t => {
    const key = String(t.id);
    if (!testMap.has(key)) {
      testMap.set(key, {
        id: key,
        focus: t.focus || "Practice",
        score: Number(t.score) || 0,
        correct: Number(t.correct) || 0,
        answered: Number(t.answered) || Number(t.total) || 0,
        total: Number(t.total) || 0,
        completed_at: t.completed_at || new Date().toISOString(),
        duration_minutes: t.duration_minutes || 0,
        mode: t.mode || "normal",
        mode_label: t.mode_label || (t.mode === "timed" ? "Timed Practice" : "Guided Practice")
      });
    }
  });

  let allTests = Array.from(testMap.values()).sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at));

  const scores = allTests.map(t => t.score);
  const remoteSummary = authToken ? (progressData?.tests || {}) : null;
  const testsTaken = remoteSummary ? (Number(remoteSummary.tests_taken) || 0) : allTests.length;
  const avgScore = remoteSummary ? (Number(remoteSummary.average_score) || 0) : (testsTaken ? Math.round(scores.reduce((a, b) => a + b, 0) / testsTaken) : 0);
  const bestScore = remoteSummary ? (Number(remoteSummary.best_score) || 0) : (testsTaken ? Math.max(...scores) : 0);

  const newest = scores.slice(0, 3);
  const previous = scores.slice(3, 6);
  const improvement = remoteSummary ? remoteSummary.improvement : ((newest.length === 3 && previous.length === 3)
    ? Math.round((newest.reduce((a, b) => a + b, 0) / 3) - (previous.reduce((a, b) => a + b, 0) / 3))
    : null);

  const modeGroups = {};
  allTests.forEach(t => {
    const m = t.mode || "normal";
    if (!modeGroups[m]) modeGroups[m] = { count: 0, totalScore: 0, label: t.mode_label || m };
    modeGroups[m].count++;
    modeGroups[m].totalScore += t.score;
  });
  const byMode = Object.entries(modeGroups).map(([mode, data]) => ({
    mode,
    label: data.label,
    count: data.count,
    average_score: Math.round(data.totalScore / data.count)
  }));

  const trend = allTests.slice(0, 8).reverse().map((t, index, list) => ({
    id: t.id,
    focus: t.focus,
    score: t.score,
    completed_at: t.completed_at,
    mode_label: t.mode_label || "Practice",
    answered: t.answered,
    total: t.total,
    change: index ? t.score - list[index - 1].score : null
  }));

  // Build Subjects & Topics comprehensively from attempts + remote
  const subjectMap = new Map();
  const topicMap = new Map();

  // 1. Populate from remote progressData if present
  (progressData?.subjects || []).forEach(s => {
    subjectMap.set(s.name, { name: s.name, total: Number(s.total) || 0, correct: Number(s.correct) || 0 });
  });
  (progressData?.topics || []).forEach(t => {
    topicMap.set(t.name, { name: t.name, subject: t.subject || "Course", total: Number(t.total) || 0, correct: Number(t.correct) || 0 });
  });

  // 2. Aggregate local attempts (whether synced or unsynced, university or aspirant)
  if (!authToken) attempts.forEach(att => {
    const rawSubj = att.subject || "general";
    const displayName = subjectName(rawSubj);
    
    // If backend hasn't provided this subject, or if backend count is 0, initialize
    if (!subjectMap.has(displayName)) {
      subjectMap.set(displayName, { name: displayName, total: 0, correct: 0 });
    }
    const sObj = subjectMap.get(displayName);
    const backendSubjectTotal = (progressData?.subjects || []).find(s => s.name === displayName)?.total || 0;
    // Count local attempt if it's unsynced OR if backend has 0 recorded for this subject
    if (!att.synced || backendSubjectTotal === 0) {
      sObj.total++;
      if (att.correct) sObj.correct++;
    }

    const questionObj = questionById(att.questionId);
    let tName = att.topic ? String(att.topic).trim() : (questionObj?.topic ? String(questionObj.topic).trim() : "");
    if (!tName && att.questionId) {
      const parts = String(att.questionId).split("-");
      if (parts.length >= 2) {
        tName = parts[1].replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase());
      }
    }

    if (tName) {
      if (!topicMap.has(tName)) {
        topicMap.set(tName, { name: tName, subject: rawSubj, total: 0, correct: 0 });
      }
      const tObj = topicMap.get(tName);
      const backendTopicTotal = (progressData?.topics || []).find(t => t.name === tName)?.total || 0;
      if (!att.synced || backendTopicTotal === 0) {
        tObj.total++;
        if (att.correct) tObj.correct++;
      }
    }
  });

  const subjectsList = Array.from(subjectMap.values())
    .filter(s => s.total > 0)
    .map(s => ({
      name: s.name,
      total: s.total,
      correct: s.correct,
      accuracy: Math.round((s.correct / s.total) * 100)
    }));

  const topicsList = Array.from(topicMap.values())
    .filter(t => t.total > 0)
    .map(t => ({
      name: t.name,
      subject: t.subject,
      total: t.total,
      correct: t.correct,
      accuracy: Math.round((t.correct / t.total) * 100)
    }));

  const totalAttempts = authToken ? (progressData?.stats?.total_attempts || 0) : attempts.length;
  const correctAttempts = attempts.filter(a => a.correct).length;
  const overallAcc = authToken ? (progressData?.stats?.accuracy || 0) : (attempts.length ? Math.round((correctAttempts / attempts.length) * 100) : 0);
  const weeklyAccuracy = authToken && Array.isArray(progressData?.weekly_accuracy)
    ? progressData.weekly_accuracy
    : getLocalWeeklyPracticeAccuracy();

  return {
    tests: {
      tests_taken: testsTaken,
      average_score: avgScore,
      best_score: bestScore,
      improvement,
      completion_rate: remoteSummary ? (Number(remoteSummary.completion_rate) || 0) : (testsTaken ? 100 : 0),
      questions_in_tests: remoteSummary ? (Number(remoteSummary.questions_in_tests) || 0) : allTests.reduce((sum, t) => sum + (Number(t.answered) || 0), 0),
      trend,
      by_mode: remoteSummary?.by_mode || byMode,
      recent_tests: allTests.slice(0, 10)
    },
    subjects: subjectsList,
    topics: topicsList,
    weekly_accuracy: weeklyAccuracy,
    stats: {
      total_attempts: totalAttempts,
      accuracy: overallAcc
    }
  };
}

function getLocalWeeklyPracticeAccuracy(weekCount = 8) {
  const startOfWeek = value => {
    const date = new Date(value.getFullYear(), value.getMonth(), value.getDate());
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    return date;
  };
  const weekKey = date => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const currentWeek = startOfWeek(new Date());
  const firstWeek = new Date(currentWeek);
  firstWeek.setDate(firstWeek.getDate() - (weekCount - 1) * 7);
  const totals = new Map();

  attempts.forEach(attempt => {
    if (typeof attempt.correct !== "boolean") return;
    const timestamp = attempt.timestamp ?? attempt.answered_at;
    if (timestamp === undefined || timestamp === null) return;
    const answeredAt = new Date(timestamp);
    if (Number.isNaN(answeredAt.getTime())) return;
    const week = startOfWeek(answeredAt);
    const key = weekKey(week);
    const bucket = totals.get(key) || { answered: 0, correct: 0 };
    bucket.answered += 1;
    if (attempt.correct) bucket.correct += 1;
    totals.set(key, bucket);
  });

  return Array.from({ length: weekCount }, (_, index) => {
    const week = new Date(firstWeek);
    week.setDate(week.getDate() + index * 7);
    const weekStart = weekKey(week);
    const bucket = totals.get(weekStart) || { answered: 0, correct: 0 };
    return {
      week_start: weekStart,
      answered: bucket.answered,
      correct: bucket.correct,
      accuracy: bucket.answered ? Math.round(bucket.correct / bucket.answered * 100) : null
    };
  });
}

function renderWeeklyAccuracyChart(series = []) {
  const weeks = Array.isArray(series) ? series : [];
  if (!weeks.some(item => Number(item.answered) > 0)) {
    return `<div class="weekly-accuracy-empty"><strong>No weekly trend yet</strong><span>Answer a few practice questions and your accuracy will appear here, week by week.</span></div>`;
  }

  const width = Math.max(690, 114 + (weeks.length - 1) * 82);
  const height = 258;
  const left = 52;
  const right = width - 26;
  const top = 30;
  const bottom = 166;
  const xFor = index => left + (right - left) * (weeks.length > 1 ? index / (weeks.length - 1) : 0.5);
  const yFor = score => bottom - (Math.max(0, Math.min(100, score)) / 100) * (bottom - top);
  const points = weeks.map((item, index) => {
    const answered = Math.max(0, Number(item.answered) || 0);
    const score = item.accuracy === null || item.accuracy === undefined ? null : Number(item.accuracy);
    const weekDate = new Date(`${item.week_start}T12:00:00`);
    return {
      answered,
      accuracy: Number.isFinite(score) ? Math.max(0, Math.min(100, score)) : null,
      x: xFor(index),
      y: Number.isFinite(score) ? yFor(score) : null,
      label: Number.isNaN(weekDate.getTime()) ? "—" : weekDate.toLocaleDateString(undefined, { day: "numeric", month: "short" }),
      fullDate: Number.isNaN(weekDate.getTime()) ? "Date unavailable" : `Week of ${weekDate.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}`
    };
  });
  const paths = [];
  let segment = [];
  const flushSegment = () => {
    if (segment.length > 1) paths.push(`<path class="weekly-accuracy-line" d="${segment.map((point, index) => `${index ? "L" : "M"} ${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ")}"/>`);
    segment = [];
  };
  points.forEach((point, index) => {
    if (point.answered >= 5 && point.accuracy !== null) {
      if (segment.length && segment[segment.length - 1].index !== index - 1) flushSegment();
      segment.push({ ...point, index });
    } else flushSegment();
  });
  flushSegment();

  const grid = [0, 25, 50, 75, 100].map(value => {
    const y = yFor(value);
    return `<g class="weekly-accuracy-grid"><line x1="${left}" x2="${right}" y1="${y}" y2="${y}"/><text x="5" y="${y + 3}">${value}%</text></g>`;
  }).join("");
  const markers = points.map(point => {
    if (!point.answered || point.accuracy === null) {
      return `<g class="weekly-accuracy-week"><text class="weekly-accuracy-week-label" x="${point.x}" y="${bottom + 24}" text-anchor="middle">${escapeHtml(point.label)}</text><text class="weekly-accuracy-count no-answers" x="${point.x}" y="${bottom + 43}" text-anchor="middle">No answers</text><title>${escapeHtml(point.fullDate)}: no answers recorded</title></g>`;
    }
    const smallSample = point.answered < 5;
    return `<g class="weekly-accuracy-week ${smallSample ? "small-sample" : ""}"><circle cx="${point.x}" cy="${point.y}" r="${smallSample ? 5 : 4}"/><text class="weekly-accuracy-value" x="${point.x}" y="${point.y - 11}" text-anchor="middle">${point.accuracy}%</text><text class="weekly-accuracy-week-label" x="${point.x}" y="${bottom + 24}" text-anchor="middle">${escapeHtml(point.label)}</text><text class="weekly-accuracy-count" x="${point.x}" y="${bottom + 43}" text-anchor="middle">${point.answered} answer${point.answered === 1 ? "" : "s"}</text><title>${escapeHtml(point.fullDate)}: ${point.accuracy}% accuracy from ${point.answered} answer${point.answered === 1 ? "" : "s"}${smallSample ? "; small sample" : ""}</title></g>`;
  }).join("");
  const summary = points.map(point => `<li>${escapeHtml(point.fullDate)}: ${point.answered ? `${point.accuracy}% accuracy from ${point.answered} answer${point.answered === 1 ? "" : "s"}${point.answered < 5 ? ", a small sample" : ""}` : "no answers recorded"}.</li>`).join("");

  return `<div class="weekly-accuracy-visual">
    <div class="weekly-accuracy-chart-scroll" role="region" aria-label="Weekly practice accuracy chart. Scroll horizontally to review all eight weeks." tabindex="0">
      <svg class="weekly-accuracy-svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="weekly-accuracy-svg-title weekly-accuracy-svg-desc"><title id="weekly-accuracy-svg-title">Weekly practice accuracy over the last eight weeks</title><desc id="weekly-accuracy-svg-desc">Each point shows the percentage of answered questions that were correct. The number of answers is listed below each week. The trend line only connects weeks with at least five answers.</desc>${grid}${paths.join("")}${markers}</svg>
    </div>
    <div class="weekly-accuracy-legend"><span><i class="legend-line"></i>Accuracy trend <small>(weeks with 5+ answers)</small></span><span><i class="legend-small-sample"></i>Small sample <small>(under 5 answers)</small></span></div>
    <ol class="weekly-accuracy-accessible-summary">${summary}</ol>
  </div>`;
}

function renderProgress() {
  if (authToken && !progressData && !progressDataLoading) {
    loadProgress();
  }
  if (!progressData && !completedTests.length && !attempts.length) {
    app.innerHTML = shell(`<section class="page progress-page"><p class="eyebrow">Progress</p><h1>Insights</h1><p class="lede">Preparing completed papers, score trends and subject analysis.</p>${renderSkeleton("progress", "Loading insights")}</section>`);
    bindShell(); loadProgress(); return;
  }
  const xp = xpState();
  const data = getSynthesizedProgressData();
  const tests = data.tests;
  const movement = tests.improvement === null ? "Need 6 tests" : `${tests.improvement >= 0 ? "+" : ""}${tests.improvement}`;
  const hasAnyActivity = data.stats.total_attempts > 0 || tests.tests_taken > 0;
  const zeroStateHtml = !hasAnyActivity ? `
    <div class="insights-empty-state">
      <span class="insights-empty-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18V6m0 12h16M7 15l4-4 3 2 5-6"/><path d="M16 7h3v3"/></svg></span>
      <div><p class="eyebrow">Getting started</p><h2>Your first test will give you a useful starting point.</h2><p>Finish a practice test to see your score, subject accuracy, and topics you may want to revisit.</p></div>
      <button class="button" data-route="practice">Start practising <span aria-hidden="true">&rarr;</span></button>
    </div>
  ` : "";

  const content = `<section class="page progress-page">
    <header class="insights-header">
      <div><p class="eyebrow">Your learning report</p><h1>Insights</h1><p class="lede">Review your test scores, see where you’re strongest, and decide what to study next.</p></div>
      <div class="insights-update-note"><span aria-hidden="true"></span><div><strong>Updated from your practice</strong><small>Tests and questions completed</small></div></div>
    </header>
    ${zeroStateHtml}
    <div class="metric-strip four test-metrics insights-metrics" aria-label="Test performance summary">
      <div class="metric insight-metric"><span>Completed tests</span><strong>${tests.tests_taken}</strong><small>Finished practice sessions</small></div>
      <div class="metric insight-metric"><span>Average score</span><strong>${tests.average_score}<small>%</small></strong><small>Across your completed tests</small></div>
      <div class="metric insight-metric"><span>Personal best</span><strong>${tests.best_score}<small>%</small></strong><small>Your highest test score</small></div>
      <div class="metric insight-metric insight-movement ${tests.improvement !== null && tests.improvement >= 0 ? "positive" : ""}"><span>Recent movement</span><strong>${tests.improvement === null ? "—" : `${movement}<small> pts</small>`}</strong><small>${tests.improvement === null ? "After six completed tests" : "Latest 3 compared with previous 3"}</small></div>
    </div>
    <div class="test-analysis-grid">
      <section class="report-panel test-trend insight-panel">
        <div class="insight-panel-heading"><div><p class="eyebrow">Score history · latest ${tests.trend.length}</p><h2>How your scores are moving</h2></div><span class="chart-scale-label">Scale: 0–100%</span></div>
        <p class="trend-method-note">Each column is one completed test. Compare results over time—not against other students.</p>
        ${tests.trend.length ? `<div class="trend-chart" role="img" aria-label="Scores for the last ${tests.trend.length} completed tests, on a scale from zero to one hundred percent"><div class="trend-y-axis" aria-hidden="true"><span>100%</span><span>75%</span><span>50%</span><span>25%</span><span>0%</span></div><div class="trend-chart-main"><div class="trend-grid-lines" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><div class="trend-columns">${tests.trend.map((item, index) => { const date = new Date(item.completed_at); const dateLabel = Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString(undefined, { day: "numeric", month: "short" }); return `<div class="trend-column" title="${escapeHtml(item.focus)} · ${item.score}% · ${escapeHtml(dateLabel)}"><strong>${item.score}%</strong><span class="trend-bar-track"><i style="height:${Math.max(0, Math.min(100, item.score))}%"></i></span><small>Test ${index + 1}<br>${escapeHtml(dateLabel)}</small><b>${escapeHtml(item.focus)}</b></div>`; }).join("")}</div></div></div><ol class="trend-accessible-summary">${tests.trend.map((item, index) => { const date = new Date(item.completed_at); const dateLabel = Number.isNaN(date.getTime()) ? "date unavailable" : date.toLocaleDateString(); return `<li>Test ${index + 1}: ${escapeHtml(item.focus)}, ${item.score}%, ${escapeHtml(item.mode_label)}, ${escapeHtml(dateLabel)}, ${item.answered}/${item.total} questions answered.</li>`; }).join("")}</ol>` : '<div class="empty">Your score history will appear after your first completed test.</div>'}
        <div class="trend-movement-explainer"><strong>About recent movement</strong><span>${tests.improvement === null ? `${tests.tests_taken} of 6 tests recorded. After six tests, this compares your latest three-test average with the three before them.` : `${tests.improvement >= 0 ? "Your average increased" : "Your average decreased"} by ${Math.abs(tests.improvement)} points between the latest three tests and the previous three.`}</span></div>
      </section>
      <section class="report-panel insight-panel insight-modes">
        <div class="insight-panel-heading"><div><p class="eyebrow">Your approach</p><h2>Practice formats</h2></div></div>
        <p class="insight-panel-copy">A look at the different ways you have studied.</p>
        <div class="test-mode-list">${tests.by_mode.length ? tests.by_mode.map(item => `<div><span><strong>${escapeHtml(item.label)}</strong><small>${item.count} completed test${item.count === 1 ? "" : "s"}</small></span><b>${item.average_score}<small>% avg.</small></b></div>`).join("") : '<div class="empty">Your practice formats will appear here after your first test.</div>'}</div>
        <div class="completion-note"><span>${tests.completion_rate}%</span><p><strong>Completion rate</strong><small>Completed tests compared with tests started</small></p></div>
      </section>
    </div>
    <section class="report-panel insight-panel weekly-accuracy-panel">
      <div class="insight-panel-heading"><div><p class="eyebrow">Question-level trend · last 8 weeks</p><h2>Practice accuracy over time</h2></div><span class="chart-scale-label">Correct answers ÷ answered</span></div>
      <p class="weekly-accuracy-intro">See how often your answers are correct from week to week. Each point shows the number of answers behind that result.</p>
      ${renderWeeklyAccuracyChart(data.weekly_accuracy)}
      <p class="weekly-accuracy-note">Weeks with fewer than five answers are marked as a small sample and are not joined into the trend line.</p>
    </section>
    <div class="section-head insight-section-heading"><div><p class="eyebrow">Your recent work</p><h2>Test history</h2></div><p>${tests.questions_in_tests} questions answered in completed tests</p></div>
    <div class="test-history insight-history">${tests.recent_tests.length ? tests.recent_tests.map(item => `<article><time>${new Date(item.completed_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</time><div><strong>${escapeHtml(item.focus)}</strong><small>${escapeHtml(item.mode_label)} · ${item.answered}/${item.total} questions answered</small></div><span>${item.score}<small>%</small></span></article>`).join("") : '<div class="empty">Complete a test and it will appear here.</div>'}</div>
    <div class="section-head insight-section-heading"><div><p class="eyebrow">Where to focus</p><h2>Subject &amp; topic detail</h2></div><p>${data.stats.total_attempts} individual answers recorded</p></div>
    <div class="report-grid">
      <div class="report-panel insight-panel insight-detail-panel">
        <div class="insight-panel-heading"><div><p class="eyebrow">By subject</p><h2>Performance overview</h2></div></div>
        ${data.subjects.map(item => `<div class="report-row insight-report-row"><span><strong>${escapeHtml(item.name)}</strong><small>${item.total} question${item.total === 1 ? "" : "s"} answered</small><i class="insight-progress-track" aria-hidden="true"><b style="width:${Math.max(0, Math.min(100, item.accuracy))}%"></b></i></span><strong>${item.accuracy}%</strong></div>`).join("") || '<div class="empty">Subject results will appear after you answer practice questions.</div>'}
      </div>
      <div class="report-panel insight-panel insight-detail-panel">
        <div class="insight-panel-heading"><div><p class="eyebrow">By topic</p><h2>Good next areas to revisit</h2></div></div>
        ${data.topics.filter(item => item.total >= 1).sort((a, b) => a.accuracy - b.accuracy).slice(0, 8).map(item => `<div class="report-row insight-report-row"><span><strong>${escapeHtml(item.name)}</strong><small>${subjectName(item.subject)} · ${item.total} question${item.total === 1 ? "" : "s"}</small><i class="insight-progress-track" aria-hidden="true"><b class="${item.accuracy < 50 ? "low" : ""}" style="width:${Math.max(0, Math.min(100, item.accuracy))}%"></b></i></span><strong class="${item.accuracy < 50 ? "attention" : ""}">${item.accuracy}%</strong></div>`).join("") || '<div class="empty">Answer questions across topics to see which ones may benefit from another look.</div>'}
      </div>
    </div>
    <div class="supporting-stat insight-supporting-stat"><span>Practice activity</span><strong>${data.stats.total_attempts} questions answered <i>·</i> ${data.stats.accuracy}% answer accuracy <i>·</i> ${xp.xp} XP earned</strong></div>
  </section>`;
  app.innerHTML = shell(content); bindShell();
}

async function loadProgress() {
  if (progressDataLoading) return;
  progressDataLoading = true;
  try {
    progressData = await api.progress(authToken);
    applyRemoteStats(progressData.stats);
    await put("profile", profile);
    if (route === "progress") renderProgress();
  } catch { if (route === "progress" && !completedTests.length && !attempts.length) showToast("Test analysis could not be loaded"); }
  finally { progressDataLoading = false; }
}

function renderProfile(filter = "") {
  if (!communityLoaded && authToken && !communityLoading) {
    loadCommunityData();
  }
  const normalized = filter.trim().toLowerCase();
  const matches = FAQS.filter(item => !normalized || `${item.q} ${item.a} ${item.group}`.toLowerCase().includes(normalized));
  const groups = [...new Set(matches.map(item => item.group))];
  const faqResultsHtml = groups.length
    ? groups.map(group => `<section class="faq-group"><h3>${escapeHtml(group)}</h3>${matches.filter(item => item.group === group).map(item => `<div class="faq-item"><button class="faq-question" aria-expanded="false"><span>${item.q}</span><span aria-hidden="true">+</span></button><div class="faq-answer">${item.a}</div></div>`).join("")}</section>`).join("")
    : `<div class="empty">No help entries match that search.</div>`;
  const joined = currentUser?.date_joined ? new Date(currentUser.date_joined).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : "—";
  const displayName = currentUser?.username || profile.name;
  const displayEmail = currentUser?.email || profile.email || "";
  const profileId = currentUser?.public_id || "";
  const profileIdLabel = profileId ? escapeHtml(profileId) : "Not assigned";
  const faqDetailsOpen = normalized ? "open" : "";
  const profileIdCopyButton = profileId ? `<button type="button" class="profile-copy-id" id="copy-profile-id" aria-label="Copy student ID">Copy ID</button>` : "";
  const communityCounts = communityNetworkData?.counts || getCachedCommunityNetwork()?.counts || {};
  const activeMode = getActiveMode();
  const xp = xpState();
  const aspirantRegistered = hasAspirantProfile();
  const universityRegistered = hasUniversityProfile();
  const universityProfile = currentUser?.university_profile || {};
  const aspirantProfile = currentUser?.aspirant_profile || {};
  const activeManageId = activeMode === "university" ? "profile-manage-university" : "profile-manage-aspirant";
  const activePortalTitle = activeMode === "university" ? "University Student" : "Exam Aspirant";
  const activePortalSummary = activeMode === "university"
    ? (universityRegistered
      ? `${universityProfile.university_name || "University"} · ${universityProfile.department || "Department"} · ${universityProfile.level || 200} Level`
      : "Add your institution and course to personalize your study space.")
    : (aspirantRegistered
      ? `${String(aspirantProfile.exam_type || "JAMB").replaceAll("_", " ").toUpperCase()} ${aspirantProfile.target_year || ""}`.trim()
      : "Add your target examination to personalize your study space.");
  const academicFields = activeMode === "university"
    ? [
      ["University", universityProfile.university_name || "Not added yet"],
      ["Department", universityProfile.department || "Not added yet"],
      ["Academic level", universityProfile.level ? `${universityProfile.level} Level` : "Not added yet"],
    ]
    : [
      ["Target examination", String(aspirantProfile.exam_type || "JAMB").replaceAll("_", " ").toUpperCase()],
      ["Target year", aspirantProfile.target_year || "Not added yet"],
      ["Preferred subjects", Array.isArray(aspirantProfile.preferred_subjects) && aspirantProfile.preferred_subjects.length ? aspirantProfile.preferred_subjects.length : "Not selected"],
    ];
  const academicFieldsHtml = academicFields.map(([label, value]) => `<div><span>${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong></div>`).join("");
  const portalCard = (mode, registered) => {
    const isUniversity = mode === "university";
    const isActive = activeMode === mode;
    const title = isUniversity ? "University student" : "Exam aspirant";
    const summary = isUniversity
      ? (registered ? `${universityProfile.university_name || "University"} · ${universityProfile.department || "Department"} · ${universityProfile.level || 200} Level` : "Set your institution, department and academic level.")
      : (registered ? `${String(aspirantProfile.exam_type || "JAMB").replaceAll("_", " ").toUpperCase()} ${aspirantProfile.target_year || ""}`.trim() : "Choose your target exam, year and preferred subjects.");
    const action = isActive
      ? registered
        ? ""
        : `<button type="button" class="button outline small" data-portal-setup="${mode}">Complete setup</button>`
      : registered
        ? `<button type="button" class="button outline small" data-portal-switch="${mode}">Switch to ${isUniversity ? "University" : "Aspirant"}</button>`
        : `<button type="button" class="button outline small" data-portal-setup="${mode}">Set up ${isUniversity ? "University" : "Aspirant"} details</button>`;
    const icon = isUniversity
      ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 3 10 4v2H2V7l10-4Z"/><path d="M4 11v7m4-7v7m8-7v7m4-7v7M2 21h20M3 18h18"/></svg>`
      : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10 12 5l9 5-9 5-9-5Z"/><path d="M6 12v5c3.5 3 8.5 3 12 0v-5M4 10v6"/></svg>`;
    return `<article class="profile-portal-option ${isActive ? "is-active" : ""} ${registered ? "is-ready" : "is-incomplete"}"><div class="profile-portal-option-top"><span class="profile-portal-icon">${icon}</span></div><h3>${title}</h3><p>${escapeHtml(summary)}</p>${action ? `<div class="profile-portal-option-action">${action}</div>` : ""}</article>`;
  };
  const security = currentUser?.account_security || {};
  const emailVerified = Boolean(security.email_verified);
  const verificationMarkup = emailVerified
    ? `<span class="profile-status-pill verified"><i aria-hidden="true"></i>Email verified</span>`
    : security.enabled
      ? `<button type="button" class="button outline small" data-verify-account>Verify email</button>`
      : `<span class="profile-status-pill pending"><i aria-hidden="true"></i>Not verified</span>`;
  const content = `
    <section class='page profile-page profile-design'>
      <header class='profile-design-heading'>
        <p class='eyebrow'>Your account</p>
        <h1>My Profile</h1>
        <p class='lede'>Manage your identity, academic details, and account preferences.</p>
      </header>

      <section class='profile-identity-card' aria-label='Student identity'>
        <button type='button' class='profile-avatar-wrap' id='profile-avatar-trigger' aria-label='Change profile picture' title='Change profile picture'>
          ${renderAvatarMarkup(profile.avatar, 86)}
          <span class='profile-avatar-edit-badge' aria-hidden='true'><svg viewBox='0 0 24 24' width='14' height='14' fill='none' stroke='currentColor' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'><path d='M12 20h9'/><path d='M16.5 3.5a2.1 2.1 0 0 1 3 3L9 17l-4 1 1-4z'/></svg></span>
        </button>
        <div class='profile-identity-copy'>
          <h2>${escapeHtml(displayName)}</h2>
          <p class='profile-identity-email'>${escapeHtml(displayEmail)}</p>
          <p class='profile-identity-academic'>${escapeHtml(activePortalSummary)}</p>
          <p class='profile-identity-member'>Member since ${escapeHtml(joined)}</p>
        </div>
        <button type='button' class='button profile-edit-button' id='profile-edit-current'>Edit Profile</button>
      </section>

      <section class='profile-design-panel profile-community-panel'>
        <div class='profile-design-section-heading'><div><h2>Community &amp; Connections</h2><p>Connect with other learners and build your study community.</p></div></div>
        <div class='profile-social-strip' aria-label='Community connections'>
          <button type='button' class='profile-social-btn' data-goto-buddies='followers'><strong>${communityCounts.followers || 0}</strong><span>Followers</span></button>
          <button type='button' class='profile-social-btn' data-goto-buddies='following'><strong>${communityCounts.following || 0}</strong><span>Following</span></button>
          <button type='button' class='profile-social-btn' data-goto-buddies='buddies'><strong>${communityCounts.buddies || 0}</strong><span>Study buddies</span></button>
        </div>
        <div class='profile-community-footer'><p>Find learners and grow your study circle.</p><button type='button' class='button' data-route='buddies'>View Community <span aria-hidden='true'>→</span></button></div>
      </section>

      <section class='profile-id-card' aria-label='Student ID'>
        <div><span>Student ID</span><strong>${profileIdLabel}</strong></div>
        ${profileIdCopyButton || '<span class="profile-id-unavailable">Your ID will appear here when your account is connected.</span>'}
      </section>

      <section class='profile-level-card' aria-label='Learning level and XP'>
        <div class='profile-level-main'><div class='profile-level-mark' aria-hidden='true'>${xp.level}</div><div class='profile-level-copy'><span>Learning level</span><h2>Level ${xp.level}</h2><p>${xp.remaining} XP to Level ${xp.level + 1}</p></div><strong class='profile-total-xp'>${xp.xp.toLocaleString()}<small> XP earned</small></strong></div>
        <div class='profile-level-track' role='progressbar' aria-label='Progress to Level ${xp.level + 1}' aria-valuemin='0' aria-valuemax='250' aria-valuenow='${xp.levelProgress}'><i style='width:${xp.percent}%'></i></div>
        <div class='profile-level-foot'><span>${xp.levelProgress} / 250 XP toward your next level</span><span>Keep practising to move up</span></div>
      </section>

      ${renderProfileDailyTasksSummary({ tasksData: dailyTasksData, isUniversity: activeMode === "university", loading: dailyTasksLoading, open: profileDailyTasksOpen })}

      <section class='profile-design-panel profile-academic-panel'>
        <div class='profile-design-section-heading'><div><h2>Academic Profile</h2><p>These details help tailor your study space.</p></div><span class='profile-portal-badge'>${activePortalTitle}</span></div>
        <div class='profile-academic-fields'>${academicFieldsHtml}</div>
        <div class='profile-academic-actions'><button type='button' class='button outline' id='${activeManageId}'>${activeMode === 'university' ? universityRegistered ? 'Update details' : 'Add academic details' : aspirantRegistered ? 'Update details' : 'Add exam details'}</button></div>
      </section>

      <section class='profile-design-panel profile-portals-panel'>
        <div class='profile-design-section-heading'><div><h2>Your learning portals</h2><p>Set up both paths under this account, then switch whenever your goals change. Your progress stays with you.</p></div></div>
        <div class='profile-portals-grid'>${portalCard("aspirant", aspirantRegistered)}${portalCard("university", universityRegistered)}</div>
      </section>

      ${renderAchievementSummary()}

      <section class='profile-design-panel profile-account-panel'>
        <div class='profile-design-section-heading'><div><h2>Account &amp; Security</h2><p>Keep your account details current and your learning record safe.</p></div></div>
        <div class='profile-action-list'>
          <div class='profile-action-row profile-email-row'>
            <div><strong>Email address</strong><small>${escapeHtml(displayEmail)}</small></div>
            <div class='profile-action-controls'>${verificationMarkup}${security.email_change_available ? '<button type="button" class="profile-text-link" id="change-account-email">Change email</button>' : ''}</div>
          </div>
          <div class='profile-action-row'>
            <div><strong>Change password</strong><small>Update the password you use to sign in.</small></div>
            <button type='button' class='profile-text-link' id='profile-change-password'>Update password <span aria-hidden='true'>→</span></button>
          </div>
          <details class='profile-data-details'>
            <summary><span><strong>Backup &amp; device data</strong><small>Manage your offline copy and saved backup.</small></span><span class='profile-detail-action'>Manage data <i aria-hidden='true'></i></span></summary>
            <div class='profile-data-details-body'>
              <p>Your account is securely stored online. This device also keeps an offline copy and syncs queued answers when your connection returns.</p>
              <div class='profile-data-actions'><button type='button' class='button outline small' id='export-data'>Export backup</button><label class='button outline small' for='import-data'>Restore backup</label><input class='file-input' id='import-data' type='file' accept='application/json'><button type='button' class='button outline small' id='clear-cache'>Refresh device cache</button><button type='button' class='button outline small' id='refresh-account'>Sync now</button></div>
              <small class='profile-data-note'>You can export or restore a copy of your learning data at any time.</small>
            </div>
          </details>
          <div class='profile-action-row profile-signout-row'><div><strong>Sign out</strong><small>Sign out of your account on this device.</small></div><button type='button' class='profile-text-link danger-link' id='sign-out'>Sign out</button></div>
        </div>
      </section>

      <section class='profile-design-panel profile-help-panel'>
        <div class='profile-design-section-heading'><div><h2>Help &amp; Support</h2><p>Find an answer or tell us how we can improve your learning experience.</p></div></div>
        <div class='profile-action-list'>
          <details class='profile-help-details profile-disclosure' ${faqDetailsOpen}>
            <summary><span><strong>Help Center</strong><small>Answers to common questions about Seomtorch.</small></span><span class='profile-detail-action'>Browse FAQs <i aria-hidden='true'></i></span></summary>
            <div class='profile-disclosure-body'><div class='search-wrap'><svg viewBox='0 0 24 24' aria-hidden='true'><circle cx='11' cy='11' r='7'/><path d='m16 16 5 5'/></svg><input type='search' id='faq-search' value='${escapeHtml(filter)}' placeholder='Search help topics' aria-label='Search help topics'></div><div id='faq-results'>${faqResultsHtml}</div></div>
          </details>
          <div class='profile-action-row'><div><strong>Send feedback</strong><small>Share a suggestion or report an issue privately.</small></div><button type='button' class='profile-text-link' data-open-feedback>Share your thoughts <span aria-hidden='true'>→</span></button></div>
          <div class='profile-action-row'><div><strong>Legal &amp; Policies</strong><small>Terms &amp; Conditions, Refund Policy, and Privacy Policy.</small></div><div class='profile-policy-links'><button type='button' class='profile-text-link' data-open-policy='terms'>Terms</button><button type='button' class='profile-text-link' data-open-policy='refund'>Refund Policy</button><button type='button' class='profile-text-link' data-open-policy='privacy'>Privacy</button></div></div>
          <div class='profile-action-row'><div><strong>Install Seomtorch</strong><small>Keep your study space close on this device.</small></div>${isStandalone() ? '<span class="profile-status-pill verified"><i aria-hidden="true"></i>Installed</span>' : '<button type="button" class="profile-text-link" data-install-app>Install app <span aria-hidden="true">→</span></button>'}</div>
        </div>
      </section>
    </section>
  `;
  app.innerHTML = shell(content);
  bindShell(); bindProfile(); bindProfileDailyTasksSection();
  document.querySelector("#profile-avatar-trigger")?.addEventListener("click", () => {
    openAvatarPickerModal(() => renderProfile(filter));
  });
  document.querySelector("#profile-manage-aspirant")?.addEventListener("click", () => {
    showAspirantRegistrationModal(() => renderProfile(filter));
  });
  document.querySelector("#profile-manage-university")?.addEventListener("click", () => {
    showUniversityRegistrationModal(() => renderProfile(filter));
  });
  document.querySelectorAll("[data-portal-setup]").forEach(button => button.addEventListener("click", () => {
    const target = button.dataset.portalSetup;
    if (target === "university") showUniversityRegistrationModal(() => renderProfile(filter), { activateOnSave: false });
    else showAspirantRegistrationModal(() => renderProfile(filter), { activateOnSave: false });
  }));
  document.querySelectorAll("[data-portal-switch]").forEach(button => button.addEventListener("click", () => handleModeSwitch(button.dataset.portalSwitch)));
  if (!achievementsData) loadAchievements(filter);
  const currentTrack = getActiveMode() === "university" ? "university" : "aspirant";
  if (!dailyTasksData || dailyTasksLoadedMode !== currentTrack) loadDailyTasks({ autoPeek: false, force: true });
}

function localDateTimeValue(date) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function challengeTime(value) {
  return new Date(value).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

function ensureChallengeDraft() {
  const track = getActiveMode();
  if (!challengeDraft || challengeDraft.track !== track) challengeDraft = {
    track, title: "", subject: track === "university" ? "" : "all", topic: "", question_count: "20", duration_minutes: "20", message: "",
    starts_at: localDateTimeValue(new Date(Date.now() + 30 * 60000)),
    ends_at: localDateTimeValue(new Date(Date.now() + 24 * 60 * 60000)),
  };
  return challengeDraft;
}

function captureChallengeDraft() {
  const form = document.querySelector("#challenge-form");
  if (form) challengeDraft = Object.fromEntries(new FormData(form));
  return challengeDraft;
}

function refreshChallengeSummary() {
  captureChallengeDraft();
  const summary = document.querySelector("#challenge-setup-summary");
  if (summary && challengeDraft) summary.innerHTML = challengeSetupSummary(challengeDraft, challengeDraft.track === "university" ? challengeCatalog || [] : SUBJECTS, challengeInvitees.length);
}

async function loadChallengeCatalog() {
  if (challengeCatalogLoading || !authToken) return;
  const token = authToken;
  challengeCatalogLoading = true; challengeCatalogError = "";
  try {
    const data = await api.challengeCatalog(token);
    if (token === authToken) challengeCatalog = data;
  } catch (error) {
    if (token === authToken) challengeCatalogError = error instanceof ApiError ? error.message : "Courses could not be loaded. Please try again.";
  } finally {
    if (token === authToken) {
      challengeCatalogLoading = false;
      if (route === "challenges" && challengeComposerOpen) renderChallenges();
    }
  }
}

function renderChallenges(skipDraftCapture = false) {
  clearTimeout(challengeRefreshTimer);
  const selected = challengesData?.find(item => String(item.id) === String(selectedChallengeId));
  if (challengeComposerOpen) {
    if (!skipDraftCapture) captureChallengeDraft();
    const draft = ensureChallengeDraft();
    const university = draft.track === "university";
    app.innerHTML = shell(challengeComposerPage({ draft, subjects: university ? challengeCatalog || [] : SUBJECTS, invitees: challengeInvitees, saving: challengeCreating, catalogLoading: university && !challengeCatalog && !challengeCatalogError, catalogError: university ? challengeCatalogError : "" }));
    if (university && !challengeCatalog && !challengeCatalogError) loadChallengeCatalog();
    bindShell(); bindChallenges(); renderInviteeList(); return;
  }
  if (selected) {
    app.innerHTML = shell(challengeDetailPage({ item: selected, studentId: currentUser.public_id }));
    bindShell(); bindChallengeDetail(selected);
  } else {
    app.innerHTML = shell(challengeHubPage({ items: challengesData, filter: challengeFilter, loading: challengesLoading || (!challengesData && !challengesError), error: challengesError, studentId: currentUser.public_id }));
    bindShell(); bindChallenges();
  }
  if (!challengesData && !challengesLoading && !challengesError) loadChallenges();
  // Refresh once at the next opening/deadline, not continuously while editing.
  const nextBoundary = (challengesData || []).flatMap(item => [Date.parse(item.starts_at), Date.parse(item.ends_at)]).filter(time => time > Date.now()).sort((a, b) => a - b)[0];
  if (nextBoundary) challengeRefreshTimer = setTimeout(() => { if (route === "challenges" && !challengeComposerOpen) loadChallenges(); }, Math.min(2147483647, nextBoundary - Date.now() + 1000));
}

async function loadChallenges() {
  if (challengesLoading || !authToken) return;
  const ownerToken = authToken;
  challengesLoading = true; challengesError = "";
  try {
    const data = await api.challenges(ownerToken);
    if (authToken !== ownerToken) return;
    challengesData = data;
    if (data.at(-1)?.stats) { applyRemoteStats(data.at(-1).stats); put("profile", profile); }
  } catch (error) {
    if (authToken === ownerToken) challengesError = error instanceof ApiError ? error.message : "Check your connection and try again.";
  } finally {
    if (authToken === ownerToken) {
      challengesLoading = false;
      if (route === "challenges") renderChallenges();
      else if (route === "home") renderHome();
    }
  }
}

function bindChallenges() {
  document.querySelector("#toggle-challenge-composer")?.addEventListener("click", () => {
    if (getActiveMode() !== "university" && !hasAllAccess()) {
      api.logMonetizationEvent(authToken, "upgrade_screen_viewed", { trigger: "create_challenge" }).catch(() => {});
      showUpgradeModal({ trigger: "create_challenge" }); return;
    }
    selectedChallengeId = null; challengeComposerOpen = true; renderChallenges();
    document.querySelector("#challenge-title")?.focus();
  });
  document.querySelector("#close-composer")?.addEventListener("click", () => {
    captureChallengeDraft();
    // Keep the in-memory draft so returning to the creator doesn't discard work.
    challengeComposerOpen = false; renderChallenges();
  });
  document.querySelectorAll("[data-challenge-id]").forEach(button => button.addEventListener("click", () => {
    selectedChallengeId = button.dataset.challengeId; renderChallenges();
    document.querySelector(".duel-detail-head")?.scrollIntoView({ block: "start" });
  }));
  document.querySelectorAll("[data-challenge-filter]").forEach(button => button.addEventListener("click", () => {
    challengeFilter = button.dataset.challengeFilter; renderChallenges();
    document.querySelector(`[data-challenge-filter="${challengeFilter}"]`)?.focus({ preventScroll: true });
  }));
  document.querySelectorAll("[data-refresh-challenges]").forEach(button => button.addEventListener("click", () => {
    if (challengesLoading) return;
    const refresh = loadChallenges(); renderChallenges(); refresh.catch(() => {});
  }));
  document.querySelector("#add-friend")?.addEventListener("click", addChallengeFriend);
  document.querySelector("#open-buddies-picker")?.addEventListener("click", showBuddiesPickerModal);
  document.querySelector("#friend-id")?.addEventListener("keydown", event => {
    if (event.key === "Enter") { event.preventDefault(); addChallengeFriend(); }
  });
  bindInviteeRemoval();
  const form = document.querySelector("#challenge-form");
  document.querySelector("#retry-challenge-catalog")?.addEventListener("click", () => { loadChallengeCatalog(); renderChallenges(); });
  document.querySelector("#challenge-subject")?.addEventListener("change", () => {
    if (getActiveMode() !== "university") return;
    captureChallengeDraft();
    const course = challengeCatalog?.find(item => item.id === challengeDraft.subject);
    challengeDraft.topic = course?.full_access ? "" : course?.topics.find(item => item.accessible)?.id || "";
    renderChallenges(true);
  });
  form?.addEventListener("submit", reviewChallengeForm);
  form?.addEventListener("input", refreshChallengeSummary);
  form?.addEventListener("change", refreshChallengeSummary);
}

async function addChallengeFriend() {
  const input = document.querySelector("#friend-id");
  const error = document.querySelector("#challenge-error");
  const button = document.querySelector("#add-friend");
  if (!input || !button || button.disabled) return;
  const publicId = input.value.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(publicId)) { error.textContent = "Enter the six-character Student ID."; return; }
  if (challengeInvitees.some(item => item.public_id === publicId)) { error.textContent = "That friend is already included."; return; }
  if (challengeInvitees.length >= 9) { error.textContent = "A challenge can include up to nine invited friends."; return; }
  const ownerToken = authToken;
  button.disabled = true; button.textContent = "Finding…";
  try {
    const student = await api.lookupStudent(ownerToken, publicId);
    if (authToken !== ownerToken) return;
    if (!challengeInvitees.some(item => item.public_id === student.public_id) && challengeInvitees.length < 9) challengeInvitees.push(student);
    input.value = ""; error.textContent = ""; renderInviteeList();
  } catch (caught) { if (authToken === ownerToken) error.textContent = caught instanceof ApiError ? caught.message : "That student could not be found."; }
  finally { if (button.isConnected) { button.disabled = false; button.textContent = "Add friend"; } }
}

function bindInviteeRemoval() {
  document.querySelectorAll("[data-remove-invitee]").forEach(button => button.addEventListener("click", () => { challengeInvitees = challengeInvitees.filter(item => item.public_id !== button.dataset.removeInvitee); renderInviteeList(); }));
}

function renderInviteeList() {
  const list = document.querySelector(".invitee-list");
  if (!list) return;
  list.innerHTML = challengeInvitees.length ? challengeInvitees.map(item => `<span>${escapeHtml(item.username)} <small>${item.public_id}</small><button type="button" data-remove-invitee="${item.public_id}" aria-label="Remove ${escapeHtml(item.username)}">×</button></span>`).join("") : '<p>No friends added yet.</p>';
  bindInviteeRemoval();
  refreshChallengeSummary();
}

function reviewChallengeForm(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = Object.fromEntries(new FormData(form));
  const error = document.querySelector("#challenge-error");
  if (challengeCreating) return;
  challengeDraft = values;
  const start = Date.parse(values.starts_at), end = Date.parse(values.ends_at);
  const count = Number(values.question_count), minutes = Number(values.duration_minutes);
  if (!values.title.trim() || values.title.trim().length < 3) { error.textContent = "Give the challenge a name of at least 3 characters."; return; }
  if (values.track === "university" && !values.subject) { error.textContent = "Choose a university course for this challenge."; return; }
  if (!Number.isInteger(count) || count < 10 || count > 100 || !Number.isInteger(minutes) || minutes < 1 || minutes > 180) { error.textContent = "Choose 10–100 questions and a timer of 1–180 minutes."; return; }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < Date.now() - 120000) { error.textContent = "Choose a valid opening time, now or later."; return; }
  if (end - start < minutes * 60000) { error.textContent = "The study window must be at least as long as the attempt timer."; return; }
  if (!challengeInvitees.length) { error.textContent = "Add at least one friend before sending the challenge."; return; }
  const body = { ...values, question_count: Number(values.question_count), duration_minutes: Number(values.duration_minutes), starts_at: new Date(values.starts_at).toISOString(), ends_at: new Date(values.ends_at).toISOString(), participant_ids: challengeInvitees.map(item => item.public_id) };
  const course = values.track === "university" ? challengeCatalog?.find(item => item.id === values.subject) : null;
  const focus = course ? `${course.name} · ${course.topics.find(item => item.id === values.topic)?.name || "All course topics"}` : values.subject === "all" ? "All subjects" : subjectName(values.subject);
  const detail = `<dl class="session-confirm-summary"><div><dt>Focus</dt><dd>${escapeHtml(focus)}</dd></div><div><dt>Paper</dt><dd>${body.question_count} questions · ${body.duration_minutes} minutes</dd></div><div><dt>Friends</dt><dd>${challengeInvitees.map(item => escapeHtml(item.username)).join(", ")}</dd></div><div><dt>Opens</dt><dd>${challengeTime(body.starts_at)}</dd></div><div><dt>Deadline</dt><dd>${challengeTime(body.ends_at)}</dd></div></dl>`;
  showConfirmDialog({ title: "Send this challenge?", message: "The question set will be frozen after sending, so everyone receives the same paper.", detail, confirmLabel: "Send invitations", cancelLabel: "Keep editing", onConfirm: () => createChallenge(body) });
}

async function createChallenge(body) {
  if (challengeCreating) return;
  challengeCreating = true;
  const ownerToken = authToken;
  const submit = document.querySelector('#challenge-form button[type="submit"]');
  if (submit) { submit.disabled = true; submit.textContent = "Sending invitations…"; }
  try {
    const challenge = await api.createChallenge(ownerToken, body);
    if (ownerToken !== authToken) return;
    challengesData = [challenge, ...(challengesData || [])]; challengeInvitees = []; challengeDraft = null; challengeComposerOpen = false; selectedChallengeId = challenge.id;
    showToast("Challenge invitations sent");
    if (route === "challenges") renderChallenges();
  } catch (caught) {
    if (ownerToken !== authToken) return;
    const message = caught instanceof ApiError ? caught.message : "The challenge could not be created";
    const error = document.querySelector("#challenge-error");
    if (error) { error.textContent = message; error.scrollIntoView({ block: "center" }); }
    else showToast(message);
  } finally {
    if (ownerToken === authToken) {
      challengeCreating = false;
      const currentSubmit = document.querySelector('#challenge-form button[type="submit"]');
      if (currentSubmit) { currentSubmit.disabled = false; currentSubmit.textContent = "Review challenge →"; }
    }
  }
}

function bindChallengeDetail(item) {
  document.querySelector("#back-challenges")?.addEventListener("click", () => { selectedChallengeId = null; renderChallenges(); });
  document.querySelectorAll("[data-share-challenge]").forEach(button => button.addEventListener("click", () => openChallengeShareModal(item)));
  document.querySelectorAll("[data-challenge-response]").forEach(button => button.addEventListener("click", () => { const response = button.dataset.challengeResponse; showConfirmDialog({ title: `${response === "accept" ? "Accept" : "Decline"} this challenge?`, message: response === "accept" ? "It will be added to your study schedule. Your timer starts only when you begin inside the challenge window." : "The creator will see that you declined, but no academic score will be recorded.", confirmLabel: response === "accept" ? "Accept invitation" : "Decline invitation", tone: response === "decline" ? "warning" : "default", onConfirm: () => respondToChallenge(item.id, response) }); }));
  document.querySelector("#begin-challenge")?.addEventListener("click", () => showConfirmDialog({ title: item.my_status === "started" ? "Continue your attempt?" : "Begin your challenge attempt?", message: item.my_status === "started" ? "Your original timer is still running. Return to your paper with the time remaining." : `Your ${item.duration_minutes}-minute timer will start immediately. You have one attempt at the shared paper.`, detail: `<p class="dialog-question-preview">${item.question_count} questions · ${escapeHtml(item.subject_label)} · results stay private until the group finishes.</p>`, confirmLabel: item.my_status === "started" ? "Continue attempt" : "Begin challenge", cancelLabel: "Not yet", onConfirm: () => beginChallenge(item) }));
  document.querySelector("#remove-challenge")?.addEventListener("click", () => {
    const cancelling = item.removal_mode === "cancel";
    const abandoning = item.removal_mode === "abandon";
    showConfirmDialog({
      title: cancelling ? "Cancel and leave this challenge?" : abandoning ? "Leave this challenge?" : "Remove this challenge?",
      message: cancelling
        ? "The challenge will be cancelled if no friend has started. Your copy will be removed from this list."
        : abandoning
          ? "You will leave the study circle and any active challenge attempt will end. Confirmed answers remain in your learning record."
          : "This removes the challenge from your list. Existing academic results and group records remain safely stored.",
      confirmLabel: cancelling ? "Cancel challenge" : abandoning ? "Leave challenge" : "Remove challenge",
      cancelLabel: "Keep challenge",
      tone: "warning",
      onConfirm: () => removeChallenge(item.id),
    });
  });
}

async function removeChallenge(id) {
  try {
    await api.removeChallenge(authToken, id);
    challengesData = (challengesData || []).filter(item => item.id !== id);
    selectedChallengeId = null;
    showToast("Challenge removed from your list");
    renderChallenges();
  } catch (caught) {
    showToast(caught instanceof ApiError ? caught.message : "The challenge could not be removed");
  }
}

async function respondToChallenge(id, response) {
  try { const updated = await api.respondChallenge(authToken, id, response); challengesData = challengesData.map(item => item.id === id ? updated : item); showToast(response === "accept" ? "Challenge accepted" : "Invitation declined"); renderChallenges(); }
  catch (caught) { showToast(caught instanceof ApiError ? caught.message : "The invitation could not be updated"); }
}

async function beginChallenge(item) {
  try {
    const remote = await api.startChallenge(authToken, item.id);
    const queue = remote.questions.map(question => ({ ...question, id: question.external_id, isUniversity: remote.track === "university", courseCode: remote.course_code || "", topicId: question.topic_slug })).filter(question => question.id);
    if (!queue.length) throw new Error("The shared paper could not be prepared on this device.");
    const deadline = new Date(remote.deadline_at).getTime();
    activeSession = { subject: item.subject, topic: null, requestedCount: queue.length, durationMinutes: item.duration_minutes, deadline, startedAt: new Date(remote.started_at).getTime(), started: true, finished: false, queue, sections: buildSessionSections(queue), answers: queue.map(question => remote.answers?.[question.id] === undefined ? ({ selected: null, confirmed: false, correct: false }) : ({ selected: remote.answers[question.id], confirmed: true, correct: false })), remoteId: remote.session_id, challengeId: item.id, challengeTitle: item.title, index: 0, correct: 0, questionStartedAt: Date.now(), reportedComplete: false, timedOut: false, timeUpAcknowledged: false, mode: "challenge" };
    activeSession.isUniversity = remote.track === "university";
    activeSession.courseCode = remote.course_code || "";
    saveActiveSession();
    route = "session"; render();
  } catch (caught) { showToast(caught instanceof ApiError ? caught.message : caught.message); challengesData = null; renderChallenges(); }
}

async function generateChallengeShareCard(item) {
  const canvas = document.createElement("canvas");
  const width = 800;
  const height = 1000;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  function drawRoundRect(x, y, w, h, r) {
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }
  }

  // 1. Deep brand gradient background
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, "#05201a");
  bgGrad.addColorStop(0.5, "#081d27");
  bgGrad.addColorStop(1, "#04141d");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Ambient radial glows
  const glow1 = ctx.createRadialGradient(700, 100, 10, 700, 100, 450);
  glow1.addColorStop(0, "rgba(16, 185, 129, 0.22)");
  glow1.addColorStop(1, "rgba(16, 185, 129, 0)");
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, width, height);

  const glow2 = ctx.createRadialGradient(100, 900, 10, 100, 900, 400);
  glow2.addColorStop(0, "rgba(217, 119, 6, 0.16)");
  glow2.addColorStop(1, "rgba(217, 119, 6, 0)");
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  // Outer border frame
  drawRoundRect(24, 24, width - 48, height - 48, 28);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // 2. Header: Logo & Branding
  let logoDrawn = false;
  try {
    const logoImg = new Image();
    logoImg.crossOrigin = "anonymous";
    logoImg.src = "assets/seomtorch_logo.png";
    await new Promise(resolve => {
      if (logoImg.complete && logoImg.naturalWidth) return resolve();
      logoImg.onload = resolve;
      logoImg.onerror = resolve;
      setTimeout(resolve, 350);
    });
    if (logoImg.naturalWidth) {
      drawRoundRect(52, 52, 44, 44, 12);
      ctx.save();
      ctx.clip();
      ctx.drawImage(logoImg, 52, 52, 44, 44);
      ctx.restore();
      logoDrawn = true;
    }
  } catch {}

  if (!logoDrawn) {
    drawRoundRect(52, 52, 44, 44, 12);
    ctx.fillStyle = "#10b981";
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "800 20px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("S", 74, 74);
  }

  // Brand Name & Subtitle
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 22px 'Plus Jakarta Sans', sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("SEOMTORCH", 108, 64);

  ctx.fillStyle = "#fbbf24";
  ctx.font = "700 10.5px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText("STUDY CIRCLE CHALLENGE", 108, 84);

  // Focus Category Pill at top right
  const pillText = (item.subject_label || "Exam Focus").toUpperCase();
  ctx.font = "700 11px 'Plus Jakarta Sans', sans-serif";
  const pillW = ctx.measureText(pillText).width + 24;
  const pillX = width - 52 - pillW;
  drawRoundRect(pillX, 56, pillW, 32, 16);
  ctx.fillStyle = "rgba(16, 185, 129, 0.2)";
  ctx.fill();
  ctx.strokeStyle = "rgba(16, 185, 129, 0.4)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = "#34d399";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(pillText, pillX + pillW / 2, 72);

  // Header Divider
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(52, 116);
  ctx.lineTo(width - 52, 116);
  ctx.stroke();

  // 3. Challenge Title & Format Info
  ctx.fillStyle = "#ffffff";
  ctx.font = "700 30px 'Newsreader', 'Plus Jakarta Sans', serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";

  let title = item.title || "Study Circle Challenge";
  if (ctx.measureText(title).width > 680) {
    while (title.length > 5 && ctx.measureText(title + "...").width > 680) {
      title = title.slice(0, -1);
    }
    title += "...";
  }
  ctx.fillText(title, 52, 134);

  ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
  ctx.font = "500 13px 'DM Sans', sans-serif";
  ctx.fillText(`${item.question_count || 20} Questions · ${item.duration_minutes || 20} Min Timer · Shared Paper`, 52, 174);

  // 4. User Spotlight Box
  const myRow = item.results?.find(r => r.public_id === currentUser?.public_id) || item.my_result;
  const myPos = myRow?.position || 1;
  const myScore = myRow?.correct ?? item.my_result?.correct ?? 0;
  const myTotal = myRow?.total ?? item.my_result?.total ?? item.question_count ?? 20;
  const myAcc = myRow?.accuracy ?? item.my_result?.accuracy ?? Math.round((myScore / myTotal) * 100);
  const myXp = myRow?.bonus_xp ?? item.my_result?.bonus_xp ?? 0;

  const boxX = 52;
  const boxY = 210;
  const boxW = width - 104;
  const boxH = 205;

  drawRoundRect(boxX, boxY, boxW, boxH, 20);
  const boxGrad = ctx.createLinearGradient(boxX, boxY, boxX + boxW, boxY + boxH);
  boxGrad.addColorStop(0, "rgba(16, 185, 129, 0.16)");
  boxGrad.addColorStop(1, "rgba(6, 38, 31, 0.65)");
  ctx.fillStyle = boxGrad;
  ctx.fill();
  ctx.strokeStyle = myPos === 1 ? "rgba(251, 191, 36, 0.6)" : "rgba(16, 185, 129, 0.4)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Rank / Placement Tag
  let rankTag = "STUDY CIRCLE PARTICIPANT";
  let rankColor = "#34d399";
  if (myPos === 1) {
    rankTag = "🏆 1ST PLACE WINNER";
    rankColor = "#fbbf24";
  } else if (myPos === 2) {
    rankTag = "🥈 2ND PLACE FINISHER";
    rankColor = "#e2e8f0";
  } else if (myPos === 3) {
    rankTag = "🥉 3RD PLACE FINISHER";
    rankColor = "#fed7aa";
  } else if (myPos) {
    rankTag = `RANK #${myPos} IN CIRCLE`;
    rankColor = "#34d399";
  }

  ctx.font = "800 11px 'Plus Jakarta Sans', sans-serif";
  const rankW = ctx.measureText(rankTag).width + 20;
  drawRoundRect(boxX + 26, boxY + 22, rankW, 26, 13);
  ctx.fillStyle = myPos === 1 ? "rgba(251, 191, 36, 0.18)" : "rgba(16, 185, 129, 0.18)";
  ctx.fill();
  ctx.strokeStyle = myPos === 1 ? "rgba(251, 191, 36, 0.45)" : "rgba(16, 185, 129, 0.45)";
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = rankColor;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(rankTag, boxX + 36, boxY + 35);

  // User Name
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 24px 'Plus Jakarta Sans', sans-serif";
  ctx.textBaseline = "top";
  ctx.fillText(currentUser?.username || "Student", boxX + 26, boxY + 60);

  // Subtitle / Recognition
  const recog = myRow?.recognition || (myPos === 1 ? "Top accuracy & speed" : "Challenge completed");
  ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
  ctx.font = "500 13px 'DM Sans', sans-serif";
  ctx.fillText(recog, boxX + 26, boxY + 95);

  // Bonus XP badge if any
  if (myXp) {
    const xpText = `+${myXp} BONUS XP`;
    ctx.font = "800 11px 'Plus Jakarta Sans', sans-serif";
    const xpW = ctx.measureText(xpText).width + 18;
    drawRoundRect(boxX + 26, boxY + 128, xpW, 26, 13);
    ctx.fillStyle = "rgba(251, 191, 36, 0.18)";
    ctx.fill();
    ctx.fillStyle = "#fbbf24";
    ctx.textBaseline = "middle";
    ctx.fillText(xpText, boxX + 35, boxY + 141);
  }

  // Large Score on Right of Box
  ctx.textAlign = "right";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 56px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(`${myScore}`, boxX + boxW - 84, boxY + 30);

  ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
  ctx.font = "600 26px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(`/${myTotal}`, boxX + boxW - 28, boxY + 54);

  ctx.fillStyle = "#34d399";
  ctx.font = "700 18px 'Plus Jakarta Sans', sans-serif";
  ctx.fillText(`${myAcc}% Accuracy`, boxX + boxW - 28, boxY + 102);

  // 5. Group Leaderboard Section
  const boardY = 440;
  ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
  ctx.font = "800 11px 'Plus Jakarta Sans', sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillText("GROUP LEADERBOARD", 52, boardY);

  const results = item.results || [];
  const displayResults = results.slice(0, 5);
  const rowStartY = boardY + 24;
  const rowHeight = 58;

  displayResults.forEach((row, i) => {
    const curY = rowStartY + i * (rowHeight + 8);
    const isMe = row.public_id === currentUser?.public_id;

    drawRoundRect(52, curY, width - 104, rowHeight, 14);
    if (isMe) {
      ctx.fillStyle = "rgba(16, 185, 129, 0.16)";
      ctx.fill();
      ctx.strokeStyle = "rgba(16, 185, 129, 0.35)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Rank Medal / Number
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "800 15px 'Plus Jakarta Sans', sans-serif";
    if (row.position === 1) {
      ctx.fillStyle = "#fbbf24";
      ctx.fillText("🥇", 80, curY + rowHeight / 2);
    } else if (row.position === 2) {
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText("🥈", 80, curY + rowHeight / 2);
    } else if (row.position === 3) {
      ctx.fillStyle = "#fed7aa";
      ctx.fillText("🥉", 80, curY + rowHeight / 2);
    } else {
      ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
      ctx.fillText(String(row.position).padStart(2, "0"), 80, curY + rowHeight / 2);
    }

    // Participant Name + Badge
    ctx.textAlign = "left";
    ctx.font = "700 15px 'Plus Jakarta Sans', sans-serif";
    ctx.fillStyle = isMe ? "#34d399" : "#ffffff";
    const nameX = 114;
    let dispName = row.username;
    while (dispName.length > 3 && ctx.measureText(dispName).width > 320) {
      dispName = dispName.slice(0, -1);
    }
    if (dispName !== row.username) dispName += "…";
    ctx.fillText(dispName, nameX, curY + 22);

    if (isMe) {
      const nameW = ctx.measureText(dispName).width;
      drawRoundRect(nameX + nameW + 8, curY + 12, 42, 18, 9);
      ctx.fillStyle = "rgba(16, 185, 129, 0.25)";
      ctx.fill();
      ctx.fillStyle = "#34d399";
      ctx.font = "800 9px 'Plus Jakarta Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("YOU", nameX + nameW + 29, curY + 21);
    }

    // Recognition
    ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
    ctx.font = "500 11px 'DM Sans', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(row.recognition || "Completed", nameX, curY + 40);

    // Score on Right
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 15px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(`${row.correct}/${row.total}`, width - 126, curY + rowHeight / 2);

    // Accuracy pill
    const accText = `${row.accuracy}%`;
    ctx.font = "800 11px 'Plus Jakarta Sans', sans-serif";
    drawRoundRect(width - 114, curY + 16, 52, 26, 13);
    ctx.fillStyle = isMe ? "rgba(16, 185, 129, 0.22)" : "rgba(255, 255, 255, 0.08)";
    ctx.fill();
    ctx.fillStyle = isMe ? "#34d399" : "rgba(255, 255, 255, 0.8)";
    ctx.textAlign = "center";
    ctx.fillText(accText, width - 88, curY + 29);
  });

  if (results.length > 5) {
    const extraCount = results.length - 5;
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.font = "600 11.5px 'DM Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillText(`+ ${extraCount} more participant${extraCount === 1 ? "" : "s"} in study circle`, width / 2, rowStartY + 5 * (rowHeight + 8) + 6);
  }

  // 6. Footer & Watermark
  const footY = height - 88;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(52, footY);
  ctx.lineTo(width - 52, footY);
  ctx.stroke();

  ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
  ctx.font = "600 12.5px 'DM Sans', sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("Prepare with purpose · Challenge your circle", 52, footY + 36);

  ctx.fillStyle = "#34d399";
  ctx.font = "800 13px 'Plus Jakarta Sans', sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("seomtorch.com", width - 52, footY + 36);

  const dataUrl = canvas.toDataURL("image/png");
  const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
  return { canvas, dataUrl, blob };
}

function triggerDownload(url, filename) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

async function openChallengeShareModal(item) {
  document.querySelector("#challenge-share-dialog")?.remove();
  showToast("Generating share card…");

  const { dataUrl, blob } = await generateChallengeShareCard(item);

  const myRow = item.results?.find(r => r.public_id === currentUser?.public_id) || item.my_result;
  const myPos = myRow?.position;
  const posText = myPos === 1 ? "🏆 1st place" : myPos ? `Rank #${myPos}` : "completed";
  const scoreText = myRow ? `${myRow.correct}/${myRow.total} (${myRow.accuracy}%)` : "a high score";
  const shareText = `🏆 I scored ${scoreText} in the "${item.title}" challenge on Seomtorch (${posText})! Can you beat my score? Prepare with purpose on Seomtorch.`;
  const shareUrl = window.location.origin;

  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText + "\n" + shareUrl)}`;
  const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`;

  const dialog = document.createElement("div");
  dialog.id = "challenge-share-dialog";
  dialog.className = "share-modal-backdrop";
  dialog.innerHTML = `
    <section class="share-modal" role="dialog" aria-modal="true" aria-labelledby="share-modal-title">
      <div class="share-modal-header">
        <div>
          <p class="eyebrow">Share Challenge Win</p>
          <h2 id="share-modal-title">${escapeHtml(item.title)}</h2>
        </div>
        <button class="share-modal-close" aria-label="Close share dialog">×</button>
      </div>

      <div class="share-card-preview-wrap">
        <img src="${dataUrl}" alt="Challenge win card" class="share-card-preview-img" />
      </div>

      <div class="share-modal-actions">
        <button class="button share-primary-btn" id="btn-share-native">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/></svg>
          <span>Share Photo to Social</span>
        </button>
        <button class="button outline share-download-btn" id="btn-download-card">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          <span>Save Photo</span>
        </button>
        <button class="button outline share-copy-btn" id="btn-copy-share-text">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
          <span>Copy Text</span>
        </button>
      </div>

      <div class="share-social-row">
        <span class="share-social-label">Quick share:</span>
        <a href="${whatsappUrl}" target="_blank" rel="noopener noreferrer" class="social-share-pill whatsapp" aria-label="Share to WhatsApp">
          WhatsApp
        </a>
        <a href="${twitterUrl}" target="_blank" rel="noopener noreferrer" class="social-share-pill twitter" aria-label="Share to X">
          X / Twitter
        </a>
        <a href="${telegramUrl}" target="_blank" rel="noopener noreferrer" class="social-share-pill telegram" aria-label="Share to Telegram">
          Telegram
        </a>
      </div>
    </section>
  `;

  document.body.appendChild(dialog);

  const close = () => {
    dialog.remove();
    document.removeEventListener("keydown", onKeyDown);
  };
  const onKeyDown = (e) => { if (e.key === "Escape") close(); };
  dialog.querySelector(".share-modal-close").addEventListener("click", close);
  dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });
  document.addEventListener("keydown", onKeyDown);

  const baseFileName = `seomtorch-${(item.title || "challenge").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-win.png`;

  // Native Web Share API
  dialog.querySelector("#btn-share-native").addEventListener("click", async () => {
    try {
      const file = new File([blob], baseFileName, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Challenge Win: ${item.title}`,
          text: shareText,
          files: [file]
        });
        showToast("Card shared successfully!");
      } else if (navigator.share) {
        await navigator.share({
          title: `Challenge Win: ${item.title}`,
          text: shareText,
          url: shareUrl
        });
        showToast("Shared successfully!");
      } else {
        triggerDownload(dataUrl, baseFileName);
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`).catch(() => {});
        showToast("Photo saved & message copied to clipboard!");
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        triggerDownload(dataUrl, baseFileName);
        showToast("Photo saved to downloads!");
      }
    }
  });

  // Download Card Photo
  dialog.querySelector("#btn-download-card").addEventListener("click", () => {
    triggerDownload(dataUrl, baseFileName);
    showToast("Challenge card photo saved!");
  });

  // Copy Text
  dialog.querySelector("#btn-copy-share-text").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      showToast("Score & challenge text copied!");
    } catch {
      showToast("Unable to copy to clipboard");
    }
  });
}

// ── Study Buddies & Contacts ────────────────────────────────────────────────

function buddyInitials(name) {
  return (name || "").trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "ST";
}

function whatsappInviteUrl(phone, text) {
  let clean = (phone || "").replace(/[^0-9]/g, "");
  if (clean.startsWith("0")) clean = "234" + clean.slice(1);
  const msg = text || `Hey! Join me on Seomtorch to practice past questions, track progress, and take timed challenges together. My Student ID is ${currentUser?.public_id || ""}: https://seomtorch.vercel.app`;
  return clean ? `https://wa.me/${clean}?text=${encodeURIComponent(msg)}` : `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
}

function smsInviteUrl(phone, text) {
  let clean = (phone || "").replace(/[^\+0-9]/g, "");
  const msg = text || `Join me on Seomtorch to study and take private challenges together! My Student ID is ${currentUser?.public_id || ""}: https://seomtorch.vercel.app`;
  return `sms:${clean}?body=${encodeURIComponent(msg)}`;
}

async function handleScanContacts(onComplete) {
  if (!("contacts" in navigator && "ContactsManager" in window)) {
    showToast("Contact picker is not available on this browser. Use manual search or share your invite link.");
    return;
  }
  try {
    buddiesLoading = true;
    if (route === "buddies") renderBuddies();
    const props = ["name", "tel", "email"];
    const contacts = await navigator.contacts.select(props, { multiple: true });
    if (!contacts || !contacts.length) {
      buddiesLoading = false;
      if (route === "buddies") renderBuddies();
      return;
    }
    await processContactsList(contacts);
    buddiesLoading = false;
    showToast(`Processed ${contacts.length} contact${contacts.length === 1 ? "" : "s"}`);
    if (onComplete) onComplete();
    else if (route === "buddies") renderBuddies();
  } catch (err) {
    buddiesLoading = false;
    if (route === "buddies") renderBuddies();
    if (err.name !== "AbortError") {
      showToast("Could not access contacts: " + (err.message || "Unknown error"));
    }
  }
}

async function processContactsList(contacts) {
  const phones = [];
  const emails = [];
  const contactMap = new Map();

  for (const c of contacts) {
    const name = c.name?.[0] || "";
    const cPhones = c.tel || [];
    const cEmails = c.email || [];
    for (const p of cPhones) {
      if (typeof p === "string" && p.trim()) {
        const clean = p.trim();
        phones.push(clean);
        contactMap.set("tel:" + clean, { name, tel: clean, email: cEmails[0] || "" });
      }
    }
    for (const e of cEmails) {
      if (typeof e === "string" && e.trim()) {
        const clean = e.trim().toLowerCase();
        emails.push(clean);
        contactMap.set("email:" + clean, { name, tel: cPhones[0] || "", email: clean });
      }
    }
  }

  try {
    const res = await api.matchContacts(authToken, phones, emails);
    const matchedUsers = res.matches || [];
    const matchedKeys = new Set();

    // Find and merge with saved buddies
    const currentSaved = getSavedBuddies();
    const savedIds = new Set(currentSaved.map(item => item.public_id));
    for (const m of matchedUsers) {
      if (!savedIds.has(m.public_id)) {
        currentSaved.push(m);
        savedIds.add(m.public_id);
      }
    }
    saveBuddies(currentSaved);

    // Identify non-registered contacts to invite
    const invites = [];
    const seenInviteKeys = new Set();
    for (const [key, contact] of contactMap.entries()) {
      if (!seenInviteKeys.has(key)) {
        seenInviteKeys.add(key);
        invites.push(contact);
      }
    }

    buddiesMatches = {
      onApp: currentSaved,
      invites: invites.slice(0, 50)
    };
  } catch (err) {
    showToast("Contact matching failed: " + (err.message || "Server error"));
  }
}

function localPreviewChatApi() {
  const buddies = communityNetworkData?.buddies || [];
  if (!window.__seomtorchLocalChatStore) {
    const now = Date.now();
    window.__seomtorchLocalChatStore = {
      PREVW1: [
        { id: 101, body: "Hey! Did you get a chance to look at the Anatomy upper limb practice set?", mine: false, created_at: new Date(now - 600000).toISOString(), read_at: new Date(now - 540000).toISOString() },
        { id: 102, body: "Not yet, but I'm open to go through it now if you're free?", mine: true, created_at: new Date(now - 420000).toISOString(), read_at: new Date(now - 360000).toISOString() },
        { id: 103, body: "Yes, let's do it! Want to compare answers after?", mine: false, created_at: new Date(now - 180000).toISOString(), read_at: null },
      ],
      PREVW2: [
        { id: 201, body: "Can you send the topic summary notes later?", mine: false, created_at: new Date(now - 7200000).toISOString(), read_at: new Date(now - 7000000).toISOString() },
      ],
      PREVW3: [
        { id: 301, body: "See you at the study group.", mine: false, created_at: new Date(now - 3600000).toISOString(), read_at: new Date(now - 3500000).toISOString() },
      ],
    };
  }
  const store = window.__seomtorchLocalChatStore;
  let seq = 400;
  return {
    buddyInbox: async () => {
      const conversations = buddies.map(b => {
        const list = store[b.public_id] || [];
        const last = list[list.length - 1];
        const unread = list.filter(m => !m.mine && !m.read_at).length;
        return { ...b, preview: last?.body || "", latest_at: last?.created_at || null, unread };
      });
      return { conversations, unread: conversations.reduce((s, c) => s + (c.unread || 0), 0) };
    },
    buddyMessages: async (_token, id, cursor = {}) => {
      const list = store[id] || [];
      const after = Number(cursor.after || 0);
      return { messages: after ? list.filter(m => m.id > after) : list, has_more: false, receipts: [] };
    },
    sendBuddyMessage: async (_token, id, payload) => {
      const list = store[id] ||= [];
      const existing = list.find(m => m.client_id === payload.client_id);
      if (existing) return existing;
      const msg = { id: ++seq, body: payload.body, mine: true, client_id: payload.client_id, created_at: new Date().toISOString(), read_at: null };
      list.push(msg);
      return msg;
    },
    readBuddyMessages: async (_token, id, ids = []) => {
      const nowIso = new Date().toISOString();
      const read = [];
      for (const m of store[id] || []) {
        if (ids.includes(m.id) && !m.read_at) {
          m.read_at = nowIso;
          read.push({ id: m.id, read_at: nowIso });
        }
      }
      return { read };
    },
  };
}

function renderBuddies() {
  if (!communityLoaded && authToken && !communityLoading) loadCommunityData();
  else if (communityActiveTab === "find" && authToken && !communitySuggestionsLoaded && !communityLoading) {
    communitySuggestionsLoaded = true;
    api.communitySuggestions(authToken).then(data => {
      if (data?.results) {
        communityFindSuggestions = data.results;
        if (route === "buddies" && communityActiveTab === "find") renderBuddies();
      }
    }).catch(() => { communitySuggestionsLoaded = false; });
  }
  unmountBuddyChat();
  const net = communityNetworkData || getCachedCommunityNetwork() || { counts: {}, buddies: [], followers: [], following: [] };
  const leaderboard = (communityLeaderboardData || getCachedCommunityLeaderboard())?.leaderboard || [];
  app.innerHTML = shell(communityPage({
    university: getActiveMode() === "university",
    net, leaderboard, tab: communityActiveTab, query: communitySearchQuery,
    results: communitySearchResults, suggestions: communityFindSuggestions, findFilter: communityFindFilter,
    myDepartment: currentUser?.university_profile?.department || "",
    myUniversity: currentUser?.university_profile?.university_name || "",
    searching: communitySearching, loading: communityLoading,
    error: communityError, myId: currentUser?.public_id || "", unread: communityInboxData?.unread || 0,
    hasPhone: Boolean(currentUser?.phone_number), canPickContacts: "contacts" in navigator && "ContactsManager" in window, escapeHtml, getAvatarSrc, buddyInitials,
  }));
  bindShell();
  bindBuddies();
  if (communityActiveTab === "messages") mountBuddyChat(document.querySelector("#buddy-messenger"), {
    api: localDemoMode ? localPreviewChatApi() : api, token: authToken, selectedPeer: communityChatPeer, escapeHtml, getAvatarSrc,
    onPeer: peer => { communityChatPeer = peer; },
    onInbox: data => {
      communityInboxData = data;
      const button = document.querySelector('[data-community-tab="messages"]');
      if (!button) return;
      let badge = button.querySelector("span");
      if (!data.unread) { badge?.remove(); return; }
      if (!badge) { badge = document.createElement("span"); button.appendChild(badge); }
      badge.className = "unread"; badge.textContent = String(data.unread);
    },
    onChallenge: peer => {
      const buddy = { public_id: peer.public_id, username: peer.username || "Friend" };
      if (!challengeInvitees.some(item => item.public_id === buddy.public_id)) challengeInvitees.push(buddy);
      challengeComposerOpen = true; route = "challenges"; selectedChallengeId = null; render();
    },
    onReport: message => showFeedbackPanel({ api, token: authToken, escapeHtml, reportMessage: message }),
    onBlock: peer => blockStudyBuddy(peer.public_id, peer.username),
  });
}

function blockStudyBuddy(publicId, username) {
  showConfirmDialog({
    title: `Block ${username || publicId}?`,
    message: "This removes both follows and stops messages in either direction. You can unblock them later from Connections, but follows will not be restored automatically.",
    confirmLabel: "Block account", cancelLabel: "Keep connection", tone: "warning",
    onConfirm: async () => {
      try {
        await api.blockBuddy(authToken, publicId);
        removeLocalCommunityConnection(publicId, true);
        communityChatPeer = null;
        communityActiveTab = "buddies";
        communitySearchResults = communitySearchResults.filter(item => item.public_id !== publicId);
        await loadCommunityData(true);
        if (route === "buddies") renderBuddies();
        showToast("Account blocked.");
      } catch (error) { showToast(error.message); }
    },
  });
}

async function showBlockedStudyAccounts() {
  const { overlay } = openStudentDialog({
    title: "Blocked accounts.", eyebrow: "Your study circle", escapeHtml,
    content: '<p class="student-dialog-lede">Blocked accounts cannot message you or appear in your circle. Unblocking does not restore follows.</p><div data-blocked-list role="status">Loading…</div>',
  });
  try {
    const data = await api.blockedBuddies(authToken);
    if (!overlay.isConnected) return;
    const list = overlay.querySelector("[data-blocked-list]");
    list.innerHTML = data.blocked.length ? data.blocked.map(item => `<div class="blocked-account-row"><div><strong>${escapeHtml(item.username)}</strong><small>${escapeHtml(item.public_id)}</small></div><button type="button" class="button outline small" data-unblock-account="${escapeHtml(item.public_id)}">Unblock</button></div>`).join("") : "<p>You haven’t blocked anyone.</p>";
    list.addEventListener("click", async event => {
      const button = event.target.closest("[data-unblock-account]");
      if (!button) return;
      button.disabled = true;
      try {
        await api.unblockBuddy(authToken, button.dataset.unblockAccount);
        button.closest(".blocked-account-row").remove();
        if (!list.querySelector(".blocked-account-row")) list.textContent = "You haven’t blocked anyone.";
        showToast("Account unblocked. You can find and follow them again.");
      } catch (error) { button.disabled = false; showToast(error.message); }
    });
  } catch (error) { if (overlay.isConnected) overlay.querySelector("[data-blocked-list]").textContent = error.message; }
}

function bindBuddies() {
  document.querySelectorAll("[data-community-tab]").forEach(button => button.addEventListener("click", () => {
    communityActiveTab = button.dataset.communityTab === "connections" ? "followers" : button.dataset.communityTab;
    renderBuddies();
  }));
  document.querySelector("#btn-copy-my-id")?.addEventListener("click", async () => {
    const id = currentUser?.public_id || "";
    try { await navigator.clipboard.writeText(id); showToast("Student ID copied."); }
    catch { showToast("Your Student ID: " + id); }
  });
  document.querySelector("#btn-share-my-id")?.addEventListener("click", async () => {
    const text = `Study with me on Seomtorch. Find me using Student ID ${currentUser?.public_id || ""}.`;
    try {
      if (navigator.share) await navigator.share({ title: "Join my Seomtorch study circle", text, url: location.origin });
      else { await navigator.clipboard.writeText(text + " " + location.origin); showToast("Invite copied. Share it with a classmate."); }
    } catch (error) { if (error.name !== "AbortError") showToast("Share your Student ID: " + currentUser?.public_id); }
  });
  document.querySelector("#btn-refresh-community")?.addEventListener("click", async event => {
    event.currentTarget.disabled = true;
    await loadCommunityData(true);
    if (route === "buddies") renderBuddies();
  });
  document.querySelectorAll("[data-follow-student]").forEach(button => button.addEventListener("click", async () => {
    const label = button.textContent;
    button.disabled = true; button.textContent = "Following…";
    await handleFollowStudent(button.dataset.followStudent, button.dataset.studentName);
    if (button.isConnected) { button.disabled = false; button.textContent = label; }
  }));
  document.querySelectorAll("[data-unfollow-student]").forEach(button => button.addEventListener("click", () => {
    showConfirmDialog({
      title: `Unfollow ${button.dataset.studentName || button.dataset.unfollowStudent}?`,
      message: "You will no longer be mutual buddies. Messaging will pause unless you follow each other again.",
      confirmLabel: "Unfollow", cancelLabel: "Keep following",
      onConfirm: () => handleUnfollowStudent(button.dataset.unfollowStudent, button.dataset.studentName),
    });
  }));
  document.querySelectorAll("[data-message-buddy]").forEach(button => button.addEventListener("click", () => {
    const buddyId = button.dataset.messageBuddy;
    const match = (communityNetworkData?.buddies || getCachedCommunityNetwork()?.buddies || []).find(item => item.public_id === buddyId);
    communityChatPeer = match || { public_id: buddyId, username: button.dataset.studentName || "Buddy" };
    communityActiveTab = "messages";
    renderBuddies();
  }));
  document.querySelectorAll("[data-block-buddy]").forEach(button => button.addEventListener("click", () => blockStudyBuddy(button.dataset.blockBuddy, button.dataset.studentName)));
  document.querySelectorAll("[data-manage-blocks]").forEach(button => button.addEventListener("click", showBlockedStudyAccounts));
  document.querySelectorAll("[data-challenge-buddy]").forEach(button => button.addEventListener("click", () => {
    const buddy = { public_id: button.dataset.challengeBuddy, username: button.dataset.buddyName || "Friend" };
    if (!challengeInvitees.some(item => item.public_id === buddy.public_id)) challengeInvitees.push(buddy);
    challengeComposerOpen = true; route = "challenges"; selectedChallengeId = null; render();
  }));
  document.querySelector("#circle-create-challenge")?.addEventListener("click", () => {
    if (getActiveMode() !== "university" && !hasAllAccess()) {
      api.logMonetizationEvent(authToken, "upgrade_screen_viewed", { trigger: "create_challenge" }).catch(() => {});
      showUpgradeModal({ trigger: "create_challenge" }); return;
    }
    challengeComposerOpen = true; route = "challenges"; selectedChallengeId = null; render();
    document.querySelector("#challenge-title")?.focus();
  });
  document.querySelector("#form-community-search")?.addEventListener("submit", async event => {
    event.preventDefault();
    const query = document.querySelector("#input-community-search").value.trim();
    if (query.length < 2) return;
    const token = authToken;
    communitySearchQuery = query; communitySearching = true; communitySearchResults = [];
    renderBuddies();
    if (localDemoMode && !token) {
      const needle = query.toLowerCase();
      communitySearchResults = communityFindSuggestions.filter(s => `${s.username} ${s.public_id} ${s.study_focus || ""} ${s.department || ""}`.toLowerCase().includes(needle));
      communitySearching = false;
      if (route === "buddies") renderBuddies();
      return;
    }
    try {
      const response = await api.communitySearch(token, query);
      if (token === authToken && query === communitySearchQuery) communitySearchResults = response.results || [];
    } catch (error) { if (token === authToken) showToast(error.message); }
    finally {
      if (token === authToken) {
        communitySearching = false;
        if (route === "buddies") renderBuddies();
      }
    }
  });
  document.querySelector("#input-community-search")?.addEventListener("input", event => {
    if (!event.target.value.trim() && communitySearchQuery) {
      communitySearchQuery = "";
      communitySearchResults = [];
      renderBuddies();
    }
  });
  document.querySelectorAll("[data-find-filter]").forEach(button => button.addEventListener("click", () => {
    communityFindFilter = button.dataset.findFilter || "all";
    renderBuddies();
  }));
  document.querySelectorAll("[data-copy-id-trigger]").forEach(button => button.addEventListener("click", async () => {
    const id = currentUser?.public_id || "";
    try { await navigator.clipboard.writeText(id); showToast("Student ID copied."); }
    catch { showToast("Your Student ID: " + id); }
  }));
  document.querySelectorAll("[data-share-invite-trigger]").forEach(button => button.addEventListener("click", () => {
    document.querySelector("#btn-share-my-id")?.click();
  }));
  document.querySelector("#btn-scan-contacts")?.addEventListener("click", handleScanContacts);
  document.querySelector("#form-link-phone")?.addEventListener("submit", async event => {
    event.preventDefault();
    const button = event.target.querySelector("button");
    button.disabled = true;
    try {
      const response = await api.updatePhone(authToken, document.querySelector("#input-link-phone").value.trim());
      if (response?.user) {
        currentUser = response.user;
        localStorage.setItem("seomtorch-auth-user", JSON.stringify(currentUser));
        if (route === "buddies") renderBuddies();
      }
      showToast("Phone number linked.");
    } catch (error) {
      const target = document.querySelector("#phone-link-error");
      if (target) target.textContent = error.message;
    } finally { if (button.isConnected) button.disabled = false; }
  });
}

function showBuddiesPickerModal() {
  document.querySelector("#buddies-picker-modal")?.remove();
  const netBuddies = (communityNetworkData?.buddies || getCachedCommunityNetwork()?.buddies || []);
  const saved = netBuddies.length ? netBuddies : getSavedBuddies();
  const hasContactPicker = "contacts" in navigator && "ContactsManager" in window;

  const modal = document.createElement("div");
  modal.id = "buddies-picker-modal";
  modal.className = "dialog-backdrop";
  modal.innerHTML = `
    <section class="confirm-dialog" style="max-width:440px;" role="dialog" aria-modal="true" aria-labelledby="picker-title">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px;">
        <h2 id="picker-title" style="margin:0; font-size:20px;">Add from Buddies</h2>
        <button type="button" class="remove-buddy-btn" id="close-buddies-picker" style="font-size:22px;">×</button>
      </div>
      <p style="color:var(--muted); font-size:13px; margin:0 0 16px;">Choose a saved study buddy to add to your challenge.</p>
      
      ${saved.length ? `
        <div class="buddies-modal-list">
          ${saved.map(b => {
            const alreadyAdded = challengeInvitees.some(i => i.public_id === b.public_id);
            return `
              <div class="buddies-modal-row ${alreadyAdded ? 'added' : ''}">
                <span class="buddy-monogram small">${buddyInitials(b.username)}</span>
                <div style="flex:1;">
                  <strong>${escapeHtml(b.username)}</strong>
                  <small style="display:block; color:var(--muted); font-size:11px;">${b.public_id}</small>
                </div>
                <button type="button" class="button small ${alreadyAdded ? 'outline' : ''}" data-modal-add-buddy="${b.public_id}" ${alreadyAdded ? 'disabled' : ''}>
                  ${alreadyAdded ? 'Added' : 'Add +'}
                </button>
              </div>
            `;
          }).join("")}
        </div>
      ` : `
        <p style="text-align:center; padding:20px 0; color:var(--muted); font-size:13px;">No saved buddies yet.</p>
      `}

      <div style="display:flex; gap:10px; margin-top:16px;">
        ${hasContactPicker ? `<button type="button" class="button outline small" id="picker-scan-btn" style="flex:1;">Select Phone Contacts</button>` : ""}
        <button type="button" class="button outline small" id="picker-done-btn" style="margin-left:auto;">Done</button>
      </div>
    </section>
  `;

  document.body.appendChild(modal);

  const close = () => modal.remove();
  modal.querySelector("#close-buddies-picker")?.addEventListener("click", close);
  modal.querySelector("#picker-done-btn")?.addEventListener("click", close);
  modal.addEventListener("click", e => { if (e.target === modal) close(); });

  modal.querySelectorAll("[data-modal-add-buddy]").forEach(btn => {
    btn.addEventListener("click", () => {
      const publicId = btn.dataset.modalAddBuddy;
      const b = saved.find(item => item.public_id === publicId);
      if (b && !challengeInvitees.some(i => i.public_id === publicId)) {
        if (challengeInvitees.length >= 9) {
          showToast("A challenge can include up to nine invited friends.");
          return;
        }
        challengeInvitees.push(b);
        btn.textContent = "Added";
        btn.classList.add("outline");
        btn.disabled = true;
        renderInviteeList();
        showToast(`Added ${b.username}`);
      }
    });
  });

  modal.querySelector("#picker-scan-btn")?.addEventListener("click", async () => {
    close();
    await handleScanContacts(() => {
      showBuddiesPickerModal();
    });
  });
}

function badgeArtwork(item, className = "") {
  const code = /^[a-z0-9-]+$/.test(item?.code || "") ? item.code : "first-step";
  return `<svg class="badge-art ${className}" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><use href="assets/badges.svg#${code}"></use></svg>`;
}


function renderAchievementSummary() {
  if (!achievementsData) return `<section class="achievement-summary loading" role="status" aria-busy="true" aria-label="Loading achievements"><div><p class="eyebrow">Achievements</p><h2>Your record is loading.</h2></div><div class="sk-row-copy" style="min-width:140px"><span class="sk-bone sk-line md"></span><span class="sk-bone sk-line sm"></span></div></section>`;
  const earned = achievementsData.badges.filter(item => item.earned).slice(0, 7);
  return `<section class="achievement-summary"><div class="achievement-summary-copy"><p class="eyebrow">Achievements</p><h2>${achievementsData.earned_count ? `${achievementsData.earned_count} earned so far.` : "Your first badge is ahead."}</h2><p>${achievementsData.earned_count ? "A compact record of the work you have already put in." : "Every completed session moves an achievement closer."}</p></div><div class="earned-badge-strip">${earned.length ? earned.map(item => `<span class="mini-badge ${escapeHtml(item.tier)}" title="${escapeHtml(item.name)}">${badgeArtwork(item)}<small>${escapeHtml(item.name)}</small></span>`).join("") : '<span class="no-badges-yet">No badges earned yet</span>'}</div><button class="achievement-open" id="open-achievements"><span>Explore all badges</span><strong>${achievementsData.earned_count} / ${achievementsData.total_count}</strong><i aria-hidden="true">→</i></button></section>`;
}

function renderAchievements() {
  if (!achievementsData) {
    app.innerHTML = shell(`<section class="page achievements-page"><button class="button outline" data-route="profile">← Profile</button><div class="achievement-page-head"><p class="eyebrow">Personal record</p><h1>Achievements.</h1><p class="lede">A clear record of consistency, learning habits and milestones—not a public ranking.</p></div>${renderSkeleton("list", "Loading achievements")}</section>`);
    bindShell(); loadAchievements(); return;
  }
  const categories = [...new Set(achievementsData.badges.map(item => item.category))];
  const content = `<section class="page achievements-page"><button class="button outline" data-route="profile">← Profile</button><div class="achievement-page-head"><div><p class="eyebrow">Personal record</p><h1>Achievements.</h1><p class="lede">A clear record of consistency, learning habits and milestones—not a public ranking.</p></div><div class="achievement-tally"><strong>${achievementsData.earned_count}</strong><span>earned from ${achievementsData.total_count}</span></div></div>${categories.map(category => { const items = achievementsData.badges.filter(item => item.category === category); return `<section class="badge-category"><div class="section-head"><h2>${escapeHtml(category)}</h2><p>${items.filter(item => item.earned).length} of ${items.length} earned</p></div><div class="badge-ledger">${items.map(item => `<button class="badge-ledger-row ${item.earned ? `earned ${escapeHtml(item.tier)}` : "locked"}" data-badge-code="${escapeHtml(item.code)}">${badgeArtwork(item, "badge-ledger-art")}<span><strong>${escapeHtml(item.name)}</strong><small>${item.earned ? `Earned ${new Date(item.earned_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}` : `${item.current} of ${item.target}`}</small></span><span class="badge-ledger-progress"><i style="width:${item.percent}%"></i></span><span class="badge-ledger-arrow" aria-hidden="true">→</span></button>`).join("")}</div></section>`; }).join("")}</section>`;
  app.innerHTML = shell(content); bindShell();
  document.querySelectorAll("[data-badge-code]").forEach(button => button.addEventListener("click", () => showBadgeDetail(button.dataset.badgeCode)));
}

function showBadgeDetail(code) {
  const badge = achievementsData?.badges.find(item => item.code === code);
  if (!badge) return;
  document.querySelector("#badge-detail")?.remove();
  const overlay = document.createElement("div");
  overlay.id = "badge-detail"; overlay.className = "badge-detail-backdrop";
  overlay.innerHTML = `<section class="badge-detail" role="dialog" aria-modal="true" aria-labelledby="badge-detail-title"><button class="badge-detail-close" aria-label="Close badge details">×</button>${badgeArtwork(badge, `badge-detail-art ${badge.earned ? "earned" : "locked"}`)}<p class="eyebrow">${escapeHtml(badge.category)}</p><h2 id="badge-detail-title">${escapeHtml(badge.name)}</h2><p>${escapeHtml(badge.description)}</p><div class="badge-detail-status"><span>${badge.earned ? "Earned" : "Progress"}</span><strong>${badge.earned ? new Date(badge.earned_at).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }) : `${badge.current} of ${badge.target}`}</strong></div>${badge.earned ? "" : `<div class="badge-progress detail"><i style="width:${badge.percent}%"></i></div>`}<button class="button" data-close-badge>Done</button></section>`;
  document.body.appendChild(overlay);
  const onKeydown = event => { if (event.key === "Escape") close(); };
  const close = () => {
    document.removeEventListener("keydown", onKeydown);
    overlay.classList.add("leaving");
    setTimeout(() => overlay.remove(), 180);
  };
  overlay.querySelector(".badge-detail-close").addEventListener("click", close);
  overlay.querySelector("[data-close-badge]").addEventListener("click", close);
  overlay.addEventListener("click", event => { if (event.target === overlay) close(); });
  document.addEventListener("keydown", onKeydown);
  overlay.querySelector(".badge-detail-close").focus();
}

async function loadAchievements(filter = "") {
  try {
    achievementsData = await api.achievements(authToken);
    if (route === "profile") renderProfile(filter);
    if (route === "achievements") renderAchievements();
    const unseen = achievementsData.badges.filter(item => item.unseen);
    if (unseen.length) handleEarnedBadges(unseen);
  } catch {
    if (route === "profile") document.querySelector(".achievement-summary")?.classList.add("unavailable");
  }
}

function bindProfile() {
  document.querySelector("#change-account-email")?.addEventListener("click", () => { pendingEmailChange = null; route = "change-email"; render(); });
  document.querySelector("#profile-edit-current")?.addEventListener("click", () => {
    if (getActiveMode() === "university") showUniversityRegistrationModal(() => renderProfile());
    else showAspirantRegistrationModal(() => renderProfile());
  });
  document.querySelector("#profile-change-password")?.addEventListener("click", () => navigate("change-password"));
  document.querySelectorAll("[data-goto-buddies]").forEach(btn => {
    btn.addEventListener("click", () => {
      communityActiveTab = btn.dataset.gotoBuddies || "buddies";
      route = "buddies";
      render();
    });
  });
  document.querySelectorAll(".faq-question").forEach(button => button.addEventListener("click", () => { const item = button.closest(".faq-item"); item.classList.toggle("open"); button.setAttribute("aria-expanded", item.classList.contains("open")); }));
  let timer;
  document.querySelector("#faq-search")?.addEventListener("input", event => {
    const value = event.currentTarget.value;
    const cursor = event.currentTarget.selectionStart ?? value.length;
    clearTimeout(timer);
    timer = setTimeout(() => {
      renderProfile(value);
      const nextSearch = document.querySelector("#faq-search");
      nextSearch?.focus({ preventScroll: true });
      nextSearch?.setSelectionRange(cursor, cursor);
    }, 180);
  });
  document.querySelector("#export-data")?.addEventListener("click", exportData);
  document.querySelector("#import-data")?.addEventListener("change", event => importData(event.target.files[0]));
  document.querySelector("#refresh-account")?.addEventListener("click", async (event) => {
    const button = event.currentTarget;
    const label = button.querySelector("span");
    button.disabled = true;
    if (label) label.textContent = "Syncing…";
    try {
      const synced = await syncPendingAttempts();
      showToast(synced ? "Account is up to date" : "Could not reach the account server");
    } catch {
      showToast("Could not reach the account server");
    } finally {
      if (button.isConnected) {
        button.disabled = false;
        if (label) label.textContent = "Sync now";
      }
      if (route === "profile" && button.isConnected) renderProfile();
    }
  });
  document.querySelector("#copy-profile-id")?.addEventListener("click", async () => {
    const id = currentUser?.public_id || "";
    if (!id) return;
    try {
      await navigator.clipboard.writeText(id);
      showToast("Student ID copied");
    } catch {
      showToast(`Student ID: ${id}`);
    }
  });
  document.querySelector("#clear-cache")?.addEventListener("click", refreshDeviceCache);
  document.querySelector("#sign-out")?.addEventListener("click", signOut);
  document.querySelector("#open-achievements")?.addEventListener("click", () => navigate("achievements"));
}

function renderPasswordChange(required = false) {
  const content = `<section class="page page-narrow"><div class="password-change-card"><p class="eyebrow">${required ? "Security step required" : "Account security"}</p><h1>${required ? "Create your new password." : "Change your password."}</h1><p class="lede">${required ? "You signed in with a temporary password issued by an administrator. Replace it before continuing to your account." : "Enter your current password, then choose a strong new one."}</p><form id="change-password-form" class="auth-form"><div class="field"><label for="current-password">Current password</label><input id="current-password" name="current_password" type="password" autocomplete="current-password" required></div><div class="field"><label for="new-password">New password</label><input id="new-password" name="new_password" type="password" minlength="8" autocomplete="new-password" required></div><div class="field"><label for="confirm-password">Confirm new password</label><input id="confirm-password" name="confirm_password" type="password" minlength="8" autocomplete="new-password" required></div><div id="password-change-error" class="auth-error" role="alert"></div><div class="button-row"><button class="button" type="submit">Save new password</button>${required ? '<button class="button outline" type="button" id="password-change-signout">Sign out</button>' : '<button class="button outline" type="button" id="cancel-password-change">Cancel</button>'}</div></form></div></section>`;
  app.innerHTML = shell(content);
  bindShell();
  document.querySelector("#cancel-password-change")?.addEventListener("click", () => navigate("profile"));
  document.querySelector("#password-change-signout")?.addEventListener("click", signOut);
  document.querySelector("#change-password-form").addEventListener("submit", async event => {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('button[type="submit"]');
    const error = document.querySelector("#password-change-error");
    const values = Object.fromEntries(new FormData(form));
    if (values.new_password !== values.confirm_password) { error.textContent = "The new passwords do not match."; return; }
    submit.disabled = true; submit.textContent = "Saving…"; error.textContent = "";
    try {
      const response = await api.changePassword(authToken, { current_password: values.current_password, new_password: values.new_password });
      if (response.token) {
        authToken = response.token;
        localStorage.setItem("seomtorch-auth-token", authToken);
      }
      currentUser = response.user;
      localStorage.setItem("seomtorch-auth-user", JSON.stringify(currentUser));
      await syncPendingAttempts();
      route = required ? "home" : "profile";
      showToast("Password changed successfully");
      render();
    } catch (caught) {
      error.textContent = caught instanceof ApiError ? caught.message : "The password could not be changed.";
      submit.disabled = false; submit.textContent = "Save new password";
    }
  });
}

function exportData() {
  const blob = new Blob([JSON.stringify({ format: "seomtorch-backup", version: 1, exportedAt: new Date().toISOString(), profile, attempts, bookmarks }, null, 2)], { type: "application/json" });
  const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `seomtorch-backup-${today()}.json`; link.click(); URL.revokeObjectURL(link.href); showToast("Backup downloaded");
}

async function importData(file) {
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (data.format !== "seomtorch-backup" || !data.profile || !Array.isArray(data.attempts)) throw new Error("Invalid backup");
    if (data.profile.remoteId && data.profile.remoteId !== currentUser?.public_id) throw new Error("Backup belongs to another account");
    await clearStore("profile"); await clearStore("attempts"); await clearStore("bookmarks");
    await put("profile", data.profile);
    for (const attempt of data.attempts) { const clean = { ...attempt }; delete clean.id; await add("attempts", clean); }
    for (const bookmark of data.bookmarks || []) { await put("bookmarks", bookmark); await queueBookmarkAction(bookmark.questionId, "add"); }
    await loadData(); await syncPendingAttempts(); showToast("Backup restored"); renderProfile();
  } catch { showToast("That file is not a valid Seomtorch backup"); }
}

async function refreshDeviceCache() {
  if (!confirm("Refresh this device from your online account? Any answers that have not synchronized yet will be retried first.")) return;
  const synced = await syncPendingAttempts();
  showToast(synced ? "Device cache refreshed" : "Could not refresh while offline"); renderProfile();
}

function renderAuth() {
  const register = authMode === "register";
  const partnerReferral = partnerReferralFromLocation();
  app.innerHTML = `<main class="onboarding auth-screen ${authPortal ? `auth-${authPortal}` : "auth-general"} ${register ? "auth-register" : "auth-signin"}"><section class="onboard-brand"><span class="brand"><span class="brand-symbol" aria-hidden="true"><img src="assets/seomtorch_logo.png" alt=""></span><span class="brand-name">Seomtorch<small>Prepare with purpose</small></span></span><div><blockquote>${authPortal === "university" ? "Make every course count." : authPortal === "aspirant" ? "Your next result starts here." : "Your progress should follow you."}</blockquote><p>${authPortal === "university" ? "Build confidence across your university courses with focused practice and clear progress." : authPortal === "aspirant" ? "Prepare for your next examination with purposeful practice and clear explanations." : "Sign in to keep every answer, streak and milestone connected to your account."}</p></div><small>Prepare. Practise. Progress.</small></section><section class="onboard-form"><div><a class="auth-home-link" href="/" data-auth-home>← Back to Seomtorch</a><div class="auth-tabs"><button class="${!register ? "active" : ""}" data-auth-mode="signin">Sign in</button><button class="${register ? "active" : ""}" data-auth-mode="register">Create account</button></div><p class="eyebrow">${register ? "Your learning journey" : "Welcome back"}</p><h1>${register ? (authPortal === "university" ? "Start your university journey." : "Get ready for what’s next.") : "Good to have you back."}</h1><p class="lede">${register ? "Create your account and set up your study space." : "Sign in to pick up where your learning left off."}</p><form id="auth-form" class="auth-form">${register ? '<div class="field"><label for="auth-username">Username</label><input id="auth-username" name="username" type="text" maxlength="150" autocomplete="username" required></div>' : ""}<div class="field"><label for="auth-email">Email address</label><input id="auth-email" name="email" type="email" autocomplete="email" required></div><div class="field"><label for="auth-password">Password</label><input id="auth-password" name="password" type="password" minlength="8" autocomplete="${register ? "new-password" : "current-password"}" required></div>${register ? `<div class="field"><label style="font-weight:700;margin-bottom:8px;display:block;">Gender:</label><div class="reg-gender-selector"><label class="reg-gender-option"><input type="radio" name="gender" value="male" checked><div class="reg-gender-card"><span class="reg-gender-symbol">♂</span><div><strong>Male</strong><small>Allocates male avatar</small></div></div></label><label class="reg-gender-option"><input type="radio" name="gender" value="female"><div class="reg-gender-card female"><span class="reg-gender-symbol">♀</span><div><strong>Female</strong><small>Allocates female avatar</small></div></div></label></div></div><div class="field"><label style="font-weight:700;margin-bottom:8px;display:block;">Choose your primary portal:</label><div class="reg-path-selector"><label class="reg-path-option"><input type="radio" name="user_type" value="aspirant" checked><div class="reg-path-card"><strong>Exam Aspirant</strong><small>JAMB, WAEC, NECO & Post-UTME</small></div></label><label class="reg-path-option"><input type="radio" name="user_type" value="university"><div class="reg-path-card uni-path"><strong>University Student</strong><small>Undergraduate degree study</small></div></label></div></div><div id="reg-aspirant-fields"><div class="field"><label for="auth-exam-type">Target Examination</label><select id="auth-exam-type" name="exam_type"><option value="jamb">JAMB UTME</option><option value="waec">WAEC SSCE</option><option value="neco">NECO SSCE</option><option value="post_utme">POST-UTME</option></select></div><div class="field"><label for="auth-target-year">Target Year</label><input id="auth-target-year" name="target_year" type="number" min="2024" max="2035" value="2026"></div></div><div id="reg-uni-fields" style="display:none;"><div class="field"><label for="auth-uni-name">University / Institution *</label><input id="auth-uni-name" name="university_name" type="text" placeholder="e.g. University of Lagos (UNILAG)"></div><div class="field"><label for="auth-uni-dept">Department *</label><input id="auth-uni-dept" name="department" type="text" placeholder="e.g. Anatomy"></div><div class="field"><label for="auth-uni-level">Level</label><select id="auth-uni-level" name="level"><option value="100">100 Level</option><option value="200" selected>200 Level</option><option value="300">300 Level</option><option value="400">400 Level</option><option value="500">500 Level</option><option value="600">600 Level</option></select></div></div>` : ""}<div id="auth-error" class="auth-error" role="alert"></div><button class="button auth-submit" type="submit">${register ? "Create my account" : "Sign in"} →</button></form><p class="auth-switch-prompt">${register ? "Already have a Seomtorch account?" : "New to Seomtorch?"} <button type="button" data-auth-mode="${register ? "signin" : "register"}">${register ? "Sign in" : "Create your account"}</button></p></div></section></main>${!isStandalone() ? '<button class="pwa-install-fab" data-install-app>Install app</button>' : ''}`;
  app.insertAdjacentHTML("afterbegin", landingNavigation(true));
  const brandPanel = app.querySelector(".onboard-brand");
  if (brandPanel) brandPanel.innerHTML = `<span class="brand"><span class="brand-symbol"><img src="assets/seomtorch_logo.png" alt=""></span><span class="brand-name">Seomtorch<small>Prepare with purpose</small></span></span><div class="auth-story"><p class="landing-eyebrow">${authPortal === "university" ? "For university students" : authPortal === "aspirant" ? "For exam aspirants" : "A better way to prepare"}</p><h2>${register ? "Make your next step a confident one." : "Your learning, in one place."}</h2><p>${register ? "Set up your learning space once, then build steady momentum with practice shaped around your goals." : "Return to your study desk and keep your practice, progress and plans moving forward."}</p><div class="auth-story-points"><span><i>01</i><b>Focused practice</b><small>Work through topics at your pace.</small></span><span><i>02</i><b>Clear progress</b><small>See what is improving over time.</small></span></div><small class="auth-story-signoff">Prepare with purpose.</small></div>`;
  const authMenu = app.querySelector(".landing-menu-toggle");
  const authNav = app.querySelector(".landing-nav");
  const setAuthNavOpen = open => {
    authMenu?.setAttribute("aria-expanded", String(open));
    authMenu?.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    authNav?.classList.toggle("is-open", open);
  };
  authMenu?.addEventListener("click", () => setAuthNavOpen(authMenu.getAttribute("aria-expanded") !== "true"));
  app.querySelectorAll(".landing-header [data-public-auth]").forEach(link => link.addEventListener("click", event => {
    event.preventDefault();
    const action = link.dataset.publicAuth;
    if (action === "sign-in") return openPublicAuth("signin");
    if (action === "register") return openPublicAuth("register");
  }));
  authNav?.querySelectorAll("a").forEach(link => link.addEventListener("click", () => setAuthNavOpen(false)));
  authMotionController?.abort();
  authMotionController = new AbortController();
  let pointerFrame = 0;
  const moveGlow = event => {
    if (pointerFrame) return;
    pointerFrame = requestAnimationFrame(() => {
      document.documentElement.style.setProperty("--auth-pointer-x", `${event.clientX}px`);
      document.documentElement.style.setProperty("--auth-pointer-y", `${event.clientY}px`);
      pointerFrame = 0;
    });
  };
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) window.addEventListener("pointermove", moveGlow, { passive: true, signal: authMotionController.signal });
  app.querySelector("[data-auth-home]")?.addEventListener("click", event => { event.preventDefault(); history.pushState({}, "", "/"); render(); });
  const genderField = app.querySelector(".reg-gender-selector")?.closest(".field");
  if (genderField) genderField.innerHTML = '<label for="auth-gender">Gender</label><select id="auth-gender" name="gender" required><option value="" disabled selected>Select gender</option><option value="male">Male</option><option value="female">Female</option></select>';
  app.querySelectorAll(".reg-path-card").forEach((card, index) => {
    const symbol = index === 0
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 9 12 4l10 5-10 5L2 9Zm4 3v5c3 3 9 3 12 0v-5M22 9v6"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21h18M4 10h16M12 3 2 8h20l-10-5ZM6 10v8m4-8v8m4-8v8m4-8v8"/></svg>';
    card.insertAdjacentHTML("afterbegin", symbol);
  });
  const departmentInput = app.querySelector("#auth-uni-dept");
  if (departmentInput) {
    const departmentSelect = document.createElement("select");
    departmentSelect.id = departmentInput.id;
    departmentSelect.name = departmentInput.name;
    departmentSelect.required = true;
    departmentSelect.innerHTML = '<option value="" selected disabled>e.g. Physiology</option><option>Anatomy</option><option>Physiology</option><option>Biochemistry</option><option>Medicine and Surgery</option><option>Nursing</option><option>Pharmacy</option><option>Microbiology</option><option>Computer Science</option><option>Engineering</option><option>Law</option><option>Education</option><option>Business Administration</option><option>Other</option>';
    departmentInput.replaceWith(departmentSelect);
  }
  const levelSelect = app.querySelector("#auth-uni-level");
  if (levelSelect) {
    levelSelect.required = true;
    levelSelect.insertAdjacentHTML("afterbegin", '<option value="" selected disabled>Select academic level</option>');
    levelSelect.querySelector('option[value="200"]')?.removeAttribute("selected");
    levelSelect.value = "";
  }
  const formTitle = app.querySelector(".onboard-form h1");
  if (formTitle) formTitle.textContent = register ? "Create your account" : "Welcome back";
  const intro = app.querySelector(".onboard-form .lede");
  if (intro) intro.textContent = register ? "Set up your learning profile to access courses, practice questions and track your progress." : "Sign in to continue your learning journey.";
  if (register) {
    const personal = document.createElement("div");
    personal.className = "auth-personal-heading";
    personal.innerHTML = "<h2>Personal Information</h2><p>Tell us a little about yourself</p>";
    app.querySelector("#auth-form")?.prepend(personal);
  }
  if (register && partnerReferral) {
    const aspirantChoice = app.querySelector('input[name="user_type"][value="aspirant"]');
    if (aspirantChoice) aspirantChoice.closest(".reg-path-option").hidden = true;
    const universityChoice = app.querySelector('input[name="user_type"][value="university"]');
    if (universityChoice) universityChoice.checked = true;
    const portalField = app.querySelector(".reg-path-selector")?.closest(".field");
    const referralNote = document.createElement("p");
    referralNote.className = "auth-portal-context";
    referralNote.textContent = "You’re joining through an institute partner link. This registration will be added to its university cohort.";
    portalField?.append(referralNote);
  }
  if (authPortal) {
    const context = document.createElement("p");
    context.className = "auth-portal-context";
    context.innerHTML = `${authPortal === "university" ? "University student access" : "Exam aspirant access"}<span>${register ? "This is your primary portal. You can add the other one later from your Profile." : "Sign in to the account linked to this learning path. You can switch portals from your Profile."}</span>`;
    app.querySelector(".auth-tabs")?.before(context);
  }
  if (!authPortal && !register) {
    const portalField = document.createElement("div");
    portalField.className = "field auth-learning-path-field";
    portalField.innerHTML = '<label for="auth-portal">Learning path</label><select id="auth-portal" name="portal" required><option value="" selected disabled>Select your learning path</option><option value="aspirant">Exam aspirant</option><option value="university">University student</option></select>';
    app.querySelector("#auth-password")?.closest(".field")?.after(portalField);
  }
  document.querySelectorAll("[data-auth-mode]").forEach(button => button.addEventListener("click", () => openPublicAuth(button.dataset.authMode, authPortal)));
  document.querySelectorAll("[data-install-app]").forEach(button => button.addEventListener("click", installApp));
  if (register) {
    const radioInputs = document.querySelectorAll("input[name=user_type]");
    const aspFields = document.querySelector("#reg-aspirant-fields");
    const uniFields = document.querySelector("#reg-uni-fields");
    if (authPortal === "university") {
      const universityChoice = document.querySelector('input[name="user_type"][value="university"]');
      if (universityChoice) universityChoice.checked = true;
    }
    radioInputs.forEach(r => r.addEventListener("change", () => {
      const isUni = document.querySelector("input[name=user_type]:checked")?.value === "university";
      authPortal = isUni ? "university" : "aspirant";
      if (aspFields) aspFields.style.display = isUni ? "none" : "block";
      if (uniFields) uniFields.style.display = isUni ? "block" : "none";
    }));
    if (authPortal === "university" || partnerReferral) document.querySelector('input[name="user_type"][value="university"]')?.dispatchEvent(new Event("change"));
  }
  document.querySelector("#auth-form").addEventListener("submit", submitAuth);
}


async function finishSignIn(data) {
  emailChangeCleanup?.(); emailChangeCleanup = null; pendingEmailChange = null;
  authToken = data.token; currentUser = data.user;
  history.replaceState({}, "", "/");
  pendingEmailApproval = null; pendingAuthRegistration = null;
  emailApprovalCleanup?.(); emailApprovalCleanup = null;
  localStorage.setItem("seomtorch-auth-token", authToken);
  localStorage.setItem("seomtorch-auth-user", JSON.stringify(currentUser));
  localStorage.setItem("seomtorch-active-mode", currentUser.active_mode || "aspirant");
  await prepareLocalUser(currentUser);
  await loadSubscriptionState();
  dailyTasksData = null;
  dailyTasksLoadedMode = null;
  dailyTasksDrawerOpen = false;
  universityIntroductionPending = true;
  await syncPendingAttempts();
  route = "home"; render();
  loadDailyTasks({ autoPeek: true, force: true });
}

async function saveInitialAuthProfile(data, body) {
  const university = body.user_type === "university";
  const payload = university ? {
    university_name: body.university_name || "University", faculty: body.department || "Faculty",
    department: body.department || "General Studies", level: Number(body.level || 200), current_courses: [],
  } : { exam_type: body.exam_type || "jamb", target_year: Number(body.target_year || 2026), preferred_subjects: [] };
  try {
    const response = university ? await api.saveUniversityProfile(data.token, payload) : await api.saveAspirantProfile(data.token, payload);
    if (response?.user) data.user = response.user;
    else {
      data.user[university ? "has_university_profile" : "has_aspirant_profile"] = true;
      data.user[university ? "university_profile" : "aspirant_profile"] = payload;
    }
  } catch { /* Account remains valid; students can finish academic details in Profile. */ }
}

function renderEmailApproval() {
  emailApprovalCleanup?.();
  unmountBuddyChat(); closeStudentDialogs(); cancelPostPracticeFeedback();
  clearTimeout(universityIntroductionTimer);
  const challenge = pendingEmailApproval, token = authToken;
  app.innerHTML = emailApprovalPage({ challenge, security: currentUser?.account_security || {}, signedIn: Boolean(token) });
  const root = app.firstElementChild;
  emailApprovalCleanup = mountEmailApproval({
    root, api, challenge, token,
    onChangeEmail: () => { pendingEmailApproval = null; pendingEmailChange = null; route = "change-email"; render(); },
    isCurrent: () => root.isConnected && authToken === token,
    onChallenge: next => { pendingEmailApproval = next; renderEmailApproval(); },
    onVerified: async data => {
      if (pendingAuthRegistration) await saveInitialAuthProfile(data, pendingAuthRegistration);
      await finishSignIn(data);
    },
    onCancel: () => {
      pendingEmailApproval = null; pendingAuthRegistration = null;
      if (token && !currentUser?.account_security?.verification_required) { route = "profile"; render(); }
      else if (token) signOut();
      else renderAuth();
    },
  });
}

function renderEmailChange() {
  emailApprovalCleanup?.(); emailApprovalCleanup = null; emailChangeCleanup?.();
  unmountBuddyChat(); closeStudentDialogs(); cancelPostPracticeFeedback(); clearTimeout(universityIntroductionTimer);
  const token = authToken;
  app.innerHTML = emailChangePage({ email: currentUser.email, pending: pendingEmailChange, available: Boolean(currentUser.account_security?.email_change_available) });
  const root = app.firstElementChild;
  emailChangeCleanup = mountEmailChange({ root, api, token, pending: pendingEmailChange,
    isCurrent: () => root.isConnected && token === authToken,
    onBusy: value => {
      emailChangeBusy = value;
      if (!value && deferredEmailAuthExpiry) {
        const expiredToken = deferredEmailAuthExpiry; deferredEmailAuthExpiry = null;
        queueMicrotask(() => {
          if (authToken === expiredToken && !emailChangeBusy) window.dispatchEvent(new CustomEvent("seomtorch-auth-expired", { detail: { token: expiredToken } }));
        });
      }
    },
    onPending: next => { pendingEmailChange = next; renderEmailChange(); },
    onComplete: async data => { await finishSignIn(data); route = "profile"; render(); showToast("Email updated and verified. Use your new email to sign in."); },
    onCancel: () => { pendingEmailChange = null; pendingEmailApproval = null; route = currentUser.account_security?.verification_required ? "email-verification" : "profile"; render(); },
  });
}

async function submitAuth(event) {
  event.preventDefault();
  const form = event.currentTarget, button = form.querySelector('button[type=submit]'), error = document.querySelector("#auth-error");
  const body = Object.fromEntries(new FormData(form));
  if (authPortal) {
    if (authMode === "register") body.user_type = document.querySelector('input[name="user_type"]:checked')?.value || authPortal;
    else body.portal = authPortal;
  }
  button.disabled = true; button.textContent = "Please wait…"; error.textContent = "";
  try {
    body.browser_key = trustedBrowserKey();
    let data;
    if (authMode === "register") {
      data = await api.register({ email: body.email, username: body.username, password: body.password,
        user_type: body.user_type || "aspirant", gender: (body.gender || "male").toLowerCase(), browser_key: body.browser_key,
        ...(partnerReferralFromLocation() ? { partner_referral: partnerReferralFromLocation() } : {}) });
      if (data.verification_required) {
        const { password, ...registration } = body;
        pendingAuthRegistration = registration; pendingEmailApproval = data; renderEmailApproval(); return;
      }
      await saveInitialAuthProfile(data, body);
    } else data = await api.login(body);
    if (data.verification_required) { pendingEmailApproval = data; renderEmailApproval(); return; }
    await finishSignIn(data);
  } catch (caught) {
    error.textContent = caught instanceof ApiError ? caught.message : "Couldn’t sign in. Check that site storage is enabled and try again.";
    if (authMode === "register" && caught?.status === 503) error.textContent += " If your account was created, use Sign in to request another code.";
    button.disabled = false; button.textContent = authMode === "register" ? "Create account →" : "Sign in →";
  }
}

async function prepareLocalUser(user) {
  if (communityOwnerId !== user.public_id) {
    clearTimeout(challengeRefreshTimer);
    challengesData = null; challengesLoading = false; challengesError = "";
    challengeDraft = null; challengeInvitees = []; challengeComposerOpen = false; challengeCreating = false; challengeFilter = "all"; selectedChallengeId = null;
  challengeCatalog = null; challengeCatalogLoading = false; challengeCatalogError = "";
    cancelPostPracticeFeedback();
    unmountBuddyChat(); closeStudentDialogs();
    communityOwnerId = user.public_id; communityRequestNonce++;
    communityNetworkData = null; communityLeaderboardData = null; communityInboxData = null;
    communityChatPeer = null; communityLoaded = false; communityLoading = false; communityError = "";
    communitySearchResults = []; communitySearchQuery = ""; communityFindFilter = "all"; communityFindSuggestions = []; communitySuggestionsLoaded = false; communitySearching = false; communityActiveTab = "buddies";
    localStorage.removeItem("seomtorch-community-network"); localStorage.removeItem("seomtorch-community-leaderboard");
  }
  if (profile && profile.remoteId !== user.public_id) {
    await clearStore("profile"); await clearStore("attempts"); await clearStore("bookmarks"); await put("meta", { key: "bookmarkQueue", actions: [] }); await put("meta", { key: "completed_tests", list: [] });
  completedTests = []; attempts = []; bookmarks = [];
  }
  const stats = user.stats || {};
  profile = { id: "local-user", remoteId: user.public_id, name: user.username, email: user.email, gender: user.gender || profile?.gender || "", avatar: user.avatar || profile?.avatar || getRandomAvatarId(user.gender), xp: stats.xp ?? 0, rhythm: stats.current_streak ?? 0, bestRhythm: stats.best_streak ?? 0, lastStudyDate: stats.last_study_date || null, tests: stats.tests || profile?.tests || null, createdAt: profile?.createdAt || Date.now() };
  await put("profile", profile);
}

async function restoreAuth() {
  if (!authToken) return false;
  try { currentUser = await api.me(authToken); localStorage.setItem("seomtorch-auth-user", JSON.stringify(currentUser)); await prepareLocalUser(currentUser); await loadSubscriptionState(); universityIntroductionPending = true; return true; }
  catch (error) {
    if (error instanceof ApiError && error.status === 401) { authToken = null; currentUser = null; localStorage.removeItem("seomtorch-auth-token"); localStorage.removeItem("seomtorch-auth-user"); return false; }
    if (currentUser) { await prepareLocalUser(currentUser); return true; }
    return false;
  }
}

async function signOut() {
  emailChangeCleanup?.(); emailChangeCleanup = null; pendingEmailChange = null;
  clearTimeout(challengeRefreshTimer);
  clearTimeout(subscriptionExpiryTimer);
  subscriptionRequestSequence++;
  challengesLoading = false; challengesError = ""; challengeDraft = null; challengeInvitees = []; challengeComposerOpen = false; challengeCreating = false;
  challengeCatalog = null; challengeCatalogLoading = false; challengeCatalogError = "";
  cancelPostPracticeFeedback();
  unmountBuddyChat(); closeStudentDialogs(); clearTimeout(universityIntroductionTimer);
  universityIntroductionPending = false; subscriptionStateReady = false; subscriptionConfig = null;
  communityRequestNonce++; communityOwnerId = null;
  communityNetworkData = null; communityLeaderboardData = null; communityInboxData = null; communityChatPeer = null;
  communityLoaded = false; communityLoading = false; communitySearchResults = []; communitySearchQuery = ""; communityFindFilter = "all"; communityFindSuggestions = []; communitySuggestionsLoaded = false;
  try { await syncBookmarkQueue(); await api.logout(authToken); } catch {}
  userAccessData = { has_all_access: false, unlocked_courses: [], limited_access_active: false, limited_access_days_remaining: 0, limited_access_expires_at: null, access_percentage: 0, access_status: "not_applicable", semester_price: 3000, single_course_price: 1500, expires_at: null };
  await clearStore("profile"); await clearStore("attempts"); await clearStore("bookmarks"); await put("meta", { key: "bookmarkQueue", actions: [] }); await put("meta", { key: "completed_tests", list: [] });
  completedTests = [];
  authToken = null; currentUser = null; profile = null; attempts = []; bookmarks = []; challengesData = null; achievementsData = null; progressData = null; selectedChallengeId = null; badgeCelebrationKnown.clear(); badgeCelebrationQueue = []; uniContentCache = {}; dailyTasksData = null; dailyTasksLoadedMode = null; dailyTasksDrawerOpen = false; dailyTasksLoading = false; localStorage.removeItem("seomtorch-auth-token"); localStorage.removeItem("seomtorch-auth-user"); renderAuth();
}


// ─── University Module ──────────────────────────────────────────────────────

function getDeptIconSvg(deptId) {
  if (deptId === "anatomy") {
    return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="1"/><path d="m9 20 3-6 3 6M6 8l6 2 6-2M12 10v4"/></svg>`;
  }
  if (deptId === "physiology") {
    return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>`;
  }
  return `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-0-5.5H20"/></svg>`;
}

function uniShell(content, breadcrumbs = []) {
  const crumbHtml = breadcrumbs.length ? `<nav class="uni-breadcrumb" aria-label="University navigation">${breadcrumbs.map((c, i) => i < breadcrumbs.length - 1 ? `<button data-uni-crumb="${i}">${escapeHtml(c.label)}</button><span aria-hidden="true">›</span>` : `<span class="current">${escapeHtml(c.label)}</span>`).join("")}</nav>` : "";
  return shell(`<section class="uni-page"><div class="uni-header"><div class="uni-header-inner"><span class="uni-badge"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c0 2 2 3 6 3s6-1 6-3v-5"/></svg> University Mode</span><h1 class="uni-title">${breadcrumbs.length ? escapeHtml(breadcrumbs[breadcrumbs.length - 1].label) : "University"}</h1>${crumbHtml}</div></div><div class="uni-body">${content}</div></section>`);
}

function bindUniCrumbs(breadcrumbs) {
  document.querySelectorAll("[data-uni-crumb]").forEach(button => {
    button.addEventListener("click", () => {
      const idx = Number(button.dataset.uniCrumb);
      const target = breadcrumbs[idx];
      if (target.action) target.action();
      window.scrollTo({ top: 0, behavior: "smooth" });
      render();
    });
  });
}

async function fetchUniJson(path) {
  const cacheOwner = currentUser?.public_id || "guest";
  if (uniContentCacheOwner !== cacheOwner) {
    uniContentCache = {};
    uniContentCacheOwner = cacheOwner;
  }
  if (uniContentCache[path]) return uniContentCache[path];
  try {
    if (localDemoMode) {
      const safePath = String(path).replace(/^\/+/, "");
      if (!safePath.startsWith("data/university/") || safePath.split("/").includes("..")) throw new Error("Invalid local course path");
      const response = await fetch(safePath, { cache: "no-store" });
      if (!response.ok) throw new Error(`Course file returned ${response.status}`);
      const data = await response.json();
      uniContentCache[path] = data;
      return data;
    }
    if (!authToken) throw new Error("Sign in to open university course materials.");
    const data = await api.universityContent(authToken, path);
    uniContentCache[path] = data;
    return data;
  } catch (error) {
    console.error("University fetch error:", error);
    return null;
  }
}

async function renderUniversity() {
  if (authToken && navigator.onLine) syncPendingCompletedTests().catch(() => {});
  if (uniRoute === "levels" && uniDeptId) return renderUniLevels();
  if (uniRoute === "courses" && uniDeptId && uniLevel) return renderUniCourses();
  if (uniRoute === "course" && uniDeptId && uniLevel && uniCourseId) return renderUniCourse();
  if (uniRoute === "note" && uniDeptId && uniLevel && uniCourseId && uniNoteFile) return renderUniNote();
  return renderUniDepartments();
}

async function renderUniDepartments() {
  const indexPath = "data/university/index.json";
  if (!uniContentCache[indexPath]) {
    app.innerHTML = uniShell(renderSkeleton("uni-departments", "Loading departments"), [{ label: "University" }]);
    bindShell();
  }
  const data = await fetchUniJson(indexPath);
  if (!data) {
    app.innerHTML = uniShell(`<div class="uni-empty"><h2>Unable to load departments</h2><p>Please check your connection and try again.</p><button class="button uni-btn" id="uni-retry">Retry</button></div>`);
    bindShell();
    document.querySelector("#uni-retry")?.addEventListener("click", () => renderUniDepartments());
    return;
  }
  uniDepartments = data.departments;
  const cards = data.departments.map(dept => {
    const prefixes = ({ anatomy: ["ANA"], physiology: ["PIO"], biochemistry: ["BCH", "BIOC"], pharmacology: ["PHA", "PHM"] })[dept.id] || [];
    const departmentTests = completedTests.filter(test => test.isUniversity && prefixes.some(prefix => String(test.subject || test.focus || "").toUpperCase().includes(prefix)));
    const departmentScore = departmentTests.length
      ? Math.round(departmentTests.reduce((sum, test) => sum + (Number(test.score) || 0), 0) / departmentTests.length)
      : null;
    return `<button class="uni-dept-card" data-uni-dept="${dept.id}" style="--dept-color:${dept.color};--dept-accent:${dept.accentColor}"><span class="uni-dept-icon">${getDeptIconSvg(dept.id)}</span><div class="uni-dept-info"><h3>${escapeHtml(dept.name)}</h3><p>${escapeHtml(dept.tagline)}</p></div><span class="uni-dept-meta"><span class="uni-dept-levels">${dept.levels.length} level${dept.levels.length === 1 ? "" : "s"} available</span><span class="uni-dept-score">${departmentScore === null ? "No score yet" : `${departmentScore}% score`}</span><span class="row-arrow" aria-hidden="true">→</span></span></button>`;
  }).join("");

  const breadcrumbs = [{ label: "University" }];
  app.innerHTML = uniShell(`<header class="uni-catalog-heading"><p class="uni-catalog-kicker">Your course library</p><h1>Explore your departments.</h1><p>Choose a study area to browse available levels, courses, materials, and practice.</p></header><div class="uni-dept-list">${cards}</div>`, breadcrumbs);
  bindShell();
  document.querySelectorAll("[data-uni-dept]").forEach(button => {
    button.addEventListener("click", () => {
      uniDeptId = button.dataset.uniDept;
      uniRoute = "levels";
      window.scrollTo({ top: 0, behavior: "smooth" });
      render();
    });
  });
}

async function renderUniLevels() {
  const dept = uniDepartments?.find(d => d.id === uniDeptId);
  if (!dept) { uniRoute = "departments"; return renderUniDepartments(); }

  const metaPath = `data/university/${uniDeptId}/meta.json`;
  if (!uniContentCache[metaPath]) {
    const loadingBreadcrumbs = [
      { label: "University", action: () => { uniRoute = "departments"; uniDeptId = null; } },
      { label: dept.name }
    ];
    app.innerHTML = uniShell(renderSkeleton("uni-levels", `Loading ${dept.name} levels`), loadingBreadcrumbs);
    bindShell();
    bindUniCrumbs(loadingBreadcrumbs);
  }
  const meta = await fetchUniJson(metaPath);
  const description = meta?.description || dept.tagline;
  const levels = dept.levels;

  const levelCards = levels.map(level => `<button class="uni-level-card" data-uni-level="${level}"><span class="uni-level-num">${level}</span><span class="uni-level-label">${level} Level</span></button>`).join("");

  const breadcrumbs = [
    { label: "University", action: () => { uniRoute = "departments"; uniDeptId = null; } },
    { label: dept.name }
  ];

  app.innerHTML = uniShell(`<div class="uni-dept-hero" style="--dept-color:${dept.color};--dept-accent:${dept.accentColor}"><span class="uni-dept-icon-lg">${getDeptIconSvg(dept.id)}</span><p class="uni-dept-desc">${escapeHtml(description)}</p><span class="uni-dept-faculty-tag">${escapeHtml(dept.faculty)}</span></div><h2 class="uni-section-title">Select your level</h2><div class="uni-level-grid">${levelCards}</div>`, breadcrumbs);
  bindShell();
  bindUniCrumbs(breadcrumbs);

  document.querySelectorAll("[data-uni-level]").forEach(button => {
    button.addEventListener("click", () => {
      uniLevel = Number(button.dataset.uniLevel);
      uniRoute = "courses";
      window.scrollTo({ top: 0, behavior: "smooth" });
      render();
    });
  });
}

async function renderUniCourses() {
  const dept = uniDepartments?.find(d => d.id === uniDeptId);
  if (!dept) { uniRoute = "departments"; return renderUniDepartments(); }

  const coursesPath = `data/university/${uniDeptId}/${uniLevel}/courses.json`;
  if (!uniContentCache[coursesPath]) {
    const loadingBreadcrumbs = [
      { label: "University", action: () => { uniRoute = "departments"; uniDeptId = null; uniLevel = null; } },
      { label: dept.name, action: () => { uniRoute = "levels"; uniLevel = null; } },
      { label: `${uniLevel} Level` }
    ];
    app.innerHTML = uniShell(renderSkeleton("uni-courses", "Loading courses"), loadingBreadcrumbs);
    bindShell();
    bindUniCrumbs(loadingBreadcrumbs);
  }
  const data = await fetchUniJson(coursesPath);
  if (!data || !data.courses.length) {
    const breadcrumbs = [
      { label: "University", action: () => { uniRoute = "departments"; uniDeptId = null; uniLevel = null; } },
      { label: dept.name, action: () => { uniRoute = "levels"; uniLevel = null; } },
      { label: `${uniLevel} Level` }
    ];
    app.innerHTML = uniShell(`<div class="uni-empty"><h2>No courses yet</h2><p>Courses for ${escapeHtml(dept.name)} ${uniLevel} Level are being prepared. Check back soon!</p><button class="button uni-btn" id="uni-back-levels">← Back to levels</button></div>`, breadcrumbs);
    bindShell(); bindUniCrumbs(breadcrumbs);
    document.querySelector("#uni-back-levels")?.addEventListener("click", () => { uniRoute = "levels"; uniLevel = null; render(); });
    return;
  }

  const courseCards = data.courses.map(course => `<button class="uni-course-card" data-uni-course="${course.id}"><span class="uni-course-code">${escapeHtml(course.code)}</span><span class="uni-course-info"><strong>${escapeHtml(course.title)}</strong><span>${escapeHtml(course.description)}</span></span><span class="uni-course-open" aria-hidden="true">Open course <span>→</span></span></button>`).join("");

  const breadcrumbs = [
    { label: "University", action: () => { uniRoute = "departments"; uniDeptId = null; uniLevel = null; } },
    { label: dept.name, action: () => { uniRoute = "levels"; uniLevel = null; } },
    { label: `${uniLevel} Level` }
  ];

  app.innerHTML = uniShell(`<header class="uni-catalog-heading uni-catalog-heading-compact"><p class="uni-catalog-kicker">${escapeHtml(dept.name)} · ${uniLevel} level</p><h1>Course catalog</h1><p>Choose a course to open its materials, topic notes, and practice questions.</p></header><div class="uni-course-list">${courseCards}</div>`, breadcrumbs);
  bindShell(); bindUniCrumbs(breadcrumbs);

  document.querySelectorAll("[data-uni-course]").forEach(button => {
    button.addEventListener("click", () => {
      uniCourseId = button.dataset.uniCourse;
      uniRoute = "course";
      window.scrollTo({ top: 0, behavior: "smooth" });
      render();
    });
  });
}

async function renderUniCourse() {
  const dept = uniDepartments?.find(d => d.id === uniDeptId);
  if (!dept) { uniRoute = "departments"; return renderUniDepartments(); }

  const coursePath = `data/university/${uniDeptId}/${uniLevel}/${uniCourseId}.json`;
  if (!uniContentCache[coursePath]) {
    const loadingBreadcrumbs = [
      { label: "University", action: () => { uniRoute = "departments"; uniDeptId = null; uniLevel = null; uniCourseId = null; } },
      { label: dept.name, action: () => { uniRoute = "levels"; uniCourseId = null; } },
      { label: `${uniLevel} Level`, action: () => { uniRoute = "courses"; uniCourseId = null; } },
      { label: "Opening course" }
    ];
    app.innerHTML = uniShell(renderSkeleton("uni-course", `Opening ${String(uniCourseId || "course").toUpperCase()}`), loadingBreadcrumbs);
    bindShell(); bindUniCrumbs(loadingBreadcrumbs);
  }

  const data = await fetchUniJson(coursePath);
  if (!data) {
    const breadcrumbs = [
      { label: "University", action: () => { uniRoute = "departments"; uniDeptId = null; uniLevel = null; uniCourseId = null; } },
      { label: dept.name, action: () => { uniRoute = "levels"; uniLevel = null; uniCourseId = null; } },
      { label: `${uniLevel} Level`, action: () => { uniRoute = "courses"; uniCourseId = null; } },
      { label: "Course" }
    ];
    app.innerHTML = uniShell(`<div class="uni-empty"><h2>Unable to load course</h2><p>Please check your connection and try again.</p><button class="button uni-btn" id="uni-back-courses">← Back to courses</button></div>`, breadcrumbs);
    bindShell(); bindUniCrumbs(breadcrumbs);
    document.querySelector("#uni-back-courses")?.addEventListener("click", () => { uniRoute = "courses"; uniCourseId = null; render(); });
    return;
  }

  const sections = data.sections || [];
  const hasCourse = hasCourseAccess(data.code);
  const hasLimitedAccess = Boolean(userAccessData?.limited_access_active);
  const samplePercentage = Number(userAccessData?.access_percentage) || 5;
  const courseTopicNoteFiles = new Set(sections.flatMap(section => section.topics.map(topic => topic.noteFile).filter(Boolean)));
  const displayedTopicNoteFiles = new Set();
  const displayedSectionNoteFiles = new Set();
  const topicsHtml = sections.map((section, sIdx) => {
    const isNoteUnlocked = hasCourse || hasLimitedAccess;
    let noteBtnHtml = "";
    if (section.notes && section.notes.length > 0) {
      noteBtnHtml = `
        <div class="uni-section-notes-shelf">
          ${section.notes.map(n => `
            <button class="uni-notebook-btn ${isNoteUnlocked ? "" : "locked-note"}" type="button" data-uni-note-file="${escapeHtml(n.noteFile)}" data-uni-note-title="${escapeHtml(n.title)}" data-uni-course-code="${escapeHtml(data.code)}" data-note-locked="${isNoteUnlocked ? "0" : "1"}" aria-label="Open ${escapeHtml(n.title)} Notebook">
              <svg class="uni-notebook-btn-icon" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-0-5.5H20"/>
                <path d="M8 7h8M8 11h8M8 15h4"/>
              </svg>
              <span class="uni-notebook-btn-label">${escapeHtml(n.title)}</span>
              <span class="uni-notebook-btn-badge">${isNoteUnlocked ? (!hasCourse ? `${samplePercentage}% note sample` : "Study Note") : "🔒 Locked"}</span>
            </button>
          `).join("")}
        </div>`;
    } else if (section.noteFile) {
      noteBtnHtml = `
        <button class="uni-notebook-btn ${isNoteUnlocked ? "" : "locked-note"}" type="button" data-uni-note-file="${escapeHtml(section.noteFile)}" data-uni-note-title="${escapeHtml(section.noteTitle || section.title + ' Notebook')}" data-uni-course-code="${escapeHtml(data.code)}" data-note-locked="${isNoteUnlocked ? "0" : "1"}" aria-label="Open ${escapeHtml(section.title)} Notebook">
          <svg class="uni-notebook-btn-icon" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-0-5.5H20"/>
            <path d="M8 7h8M8 11h8M8 15h4"/>
          </svg>
          <span class="uni-notebook-btn-label">Notebook</span>
          <span class="uni-notebook-btn-badge">${isNoteUnlocked ? (!hasCourse ? `${samplePercentage}% note sample` : "Study Note") : "🔒 Locked"}</span>
        </button>`;
    }

    const sectionNotes = [...(section.notes || [])];
    if (section.noteFile && !sectionNotes.some(note => note.noteFile === section.noteFile)) {
      sectionNotes.push({ noteFile: section.noteFile, title: section.noteTitle || `${section.title} notes` });
    }
    const additionalSectionNotes = sectionNotes.filter(note => {
      if (!note.noteFile || courseTopicNoteFiles.has(note.noteFile) || displayedSectionNoteFiles.has(note.noteFile)) return false;
      displayedSectionNoteFiles.add(note.noteFile);
      return true;
    });
    noteBtnHtml = additionalSectionNotes.length ? `
      <div class="uni-section-notes-shelf" aria-label="Additional section notes">
        ${additionalSectionNotes.map(note => `
          <button class="uni-notebook-btn uni-section-note-link ${isNoteUnlocked ? "" : "locked-note"}" type="button" data-uni-note-file="${escapeHtml(note.noteFile)}" data-uni-note-title="${escapeHtml(note.title)}" data-uni-course-code="${escapeHtml(data.code)}" data-note-locked="${isNoteUnlocked ? "0" : "1"}">
            <span>${escapeHtml(note.title)}</span>
            <span class="uni-section-note-access">${isNoteUnlocked ? (sIdx === 0 && !hasCourse ? "Preview" : "Study notes") : "Full access"}</span>
          </button>
        `).join("")}
      </div>` : "";

    const topicItems = section.topics.map((topic, topicIdx) => {
      const isAvailable = topic.status !== "coming-soon";
      const hasLimitedSample = hasLimitedUniversityAccess();
      const isUnlocked = hasCourse || hasLimitedSample;
      const statusIcon = isAvailable ? `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>` : `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>`;

      const topicHasNote = Boolean(topic.noteFile) && !displayedTopicNoteFiles.has(topic.noteFile);
      if (topicHasNote) displayedTopicNoteFiles.add(topic.noteFile);
      const isTopicNoteUnlocked = hasCourse || hasLimitedAccess;
      const topicNoteBtnHtml = topicHasNote ? `
        <button class="uni-notebook-btn uni-topic-note-link ${isTopicNoteUnlocked ? "" : "locked-note"}" type="button" data-uni-note-file="${escapeHtml(topic.noteFile)}" data-uni-note-title="${escapeHtml(topic.noteTitle || topic.title + ' Notebook')}" data-uni-course-code="${escapeHtml(data.code)}" data-note-locked="${isTopicNoteUnlocked ? "0" : "1"}" aria-label="Read study notes for ${escapeHtml(topic.title)}">
          <svg class="uni-notebook-btn-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-0-5.5H20"/>
            <path d="M8 7h8M8 11h8M8 15h4"/>
          </svg>
          <span>Read study notes</span>
          <span class="uni-topic-note-access">${isTopicNoteUnlocked && !hasCourse ? `About ${samplePercentage}% available` : ""}</span>
        </button>` : "";

      if (!isAvailable) {
        return `<article class="uni-topic-item coming-soon">
          <span class="uni-topic-status">${statusIcon}</span>
          <div class="uni-topic-info">
            <h4>${escapeHtml(topic.title)}</h4>
            <div class="uni-topic-meta"><span class="uni-topic-tag">Coming soon</span>${topicNoteBtnHtml}</div>
          </div>
        </article>`;
      }

      if (!isUnlocked) {
        return `<article class="uni-topic-item locked">
          <span class="uni-topic-status locked"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg></span>
          <div class="uni-topic-info">
            <h4>${escapeHtml(topic.title)}</h4>
            <div class="uni-topic-meta"><span class="uni-topic-tag locked-tag">Full course access</span>${topicNoteBtnHtml}</div>
          </div>
          <div class="uni-topic-actions">
            <button class="uni-topic-unlock-btn" type="button" data-uni-topic-title="${escapeHtml(topic.title)}" data-uni-course-code="${escapeHtml(data.code)}">Unlock topic</button>
          </div>
        </article>`;
      }

      return `<article class="uni-topic-item available">
        <span class="uni-topic-status">${statusIcon}</span>
        <div class="uni-topic-info">
          <h4>${escapeHtml(topic.title)}</h4>
          <div class="uni-topic-meta">${hasLimitedSample && !hasCourse ? '<span class="uni-topic-tag free-tag">Limited question sample</span>' : ""}${topicNoteBtnHtml}</div>
        </div>
        <div class="uni-topic-actions">
          <button class="uni-topic-target-btn uni-topic-practice-btn" type="button" data-uni-data-file="${escapeHtml(topic.dataFile || "")}" data-uni-topic-title="${escapeHtml(topic.title)}" data-uni-topic-id="${escapeHtml(topic.id || "")}" aria-label="Set up practice for ${escapeHtml(topic.title)}">
            <span>Practice</span>
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </button>
        </div>
      </article>`;
    }).join("");

    return `<div class="uni-section">
      <div class="uni-section-header">
        <div class="uni-section-title-wrap">
          <h3 class="uni-section-heading">${escapeHtml(section.title)}</h3>
          <span class="uni-section-count-badge">${section.topics.length} ${section.topics.length === 1 ? "topic" : "topics"}</span>
        </div>
        ${noteBtnHtml}
      </div>
      <div class="uni-topic-list">${topicItems}</div>
    </div>`;
  }).join("");

  const totalTopics = sections.reduce((sum, s) => sum + s.topics.length, 0);
  const availableTopics = sections.reduce((sum, s) => sum + s.topics.filter(t => t.status !== "coming-soon").length, 0);

  const breadcrumbs = [
    { label: "University", action: () => { uniRoute = "departments"; uniDeptId = null; uniLevel = null; uniCourseId = null; } },
    { label: dept.name, action: () => { uniRoute = "levels"; uniLevel = null; uniCourseId = null; } },
    { label: `${uniLevel} Level`, action: () => { uniRoute = "courses"; uniCourseId = null; } },
    { label: data.code }
  ];

  const monthlyLabel = Number(subscriptionConfig?.monthly_price ?? userAccessData?.monthly_price ?? 850) || 850;
  const heroAccessBadge = hasCourse
    ? `<span class="uni-course-access-state">University pass active · ends ${escapeHtml(new Date(userAccessData?.expires_at || Date.now()).toLocaleDateString())}</span><button type="button" class="button small outline uni-course-upgrade-btn" id="uni-hero-upgrade-btn">Extend pass</button>`
    : hasLimitedAccess
      ? `<span class="uni-course-access-state">${userAccessData?.access_status === "preview" ? `Preview · ${samplePercentage}% access · ${escapeHtml(userAccessData?.limited_access_days_remaining ?? 0)} days left` : `${samplePercentage}% ongoing free sample`}</span><button type="button" class="button small accent uni-course-upgrade-btn" id="uni-hero-upgrade-btn">Unlock full access · From ₦${monthlyLabel.toLocaleString()}</button>`
      : `<button type="button" class="button small accent uni-course-upgrade-btn" id="uni-hero-upgrade-btn">Unlock full access · From ₦${monthlyLabel.toLocaleString()}</button>`;
  const statsHtml = `<div class="uni-course-stats"><div class="uni-stat"><strong>${totalTopics}</strong><span>Topics</span></div><div class="uni-stat"><strong>${availableTopics}</strong><span>Published</span></div><div class="uni-stat"><strong>${totalTopics - availableTopics}</strong><span>Coming soon</span></div></div>`;

  let mixedCardHtml = "";
  if (availableTopics > 0) {
    mixedCardHtml = `<div class="uni-mixed-practice-card collapsed" id="uni-mixed-card">
      <div class="uni-mixed-card-header" id="uni-mixed-toggle-btn" role="button" tabindex="0" aria-expanded="false" aria-controls="uni-mixed-body">
        <div class="uni-mixed-header-left">
          <div class="uni-mixed-icon-badge" aria-hidden="true">
            <img src="assets/seomtorch_logo.png" alt="Seomtorch" class="uni-mixed-logo-img">
          </div>
          <div class="uni-mixed-title-group">
            <h3 class="uni-mixed-heading">Mixed Timed Practice</h3>
            <div class="uni-mixed-subline">
              <span class="uni-mixed-badge">Multi-Topic</span>
              <span class="uni-mixed-topics-pill">${availableTopics} Topics · Timed</span>
            </div>
          </div>
        </div>
        <div class="uni-mixed-expand-indicator">
          <span class="uni-mixed-expand-label" id="uni-mixed-expand-label">Set Target</span>
          <svg class="uni-mixed-chevron" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
        </div>
      </div>

      <div class="uni-mixed-card-body" id="uni-mixed-body">
        <p class="uni-mixed-desc">Test yourself across all ${availableTopics} available topics in ${escapeHtml(data.code)}. Questions are sampled evenly from each topic and shuffled under timed conditions.</p>

        <div class="uni-target-config-grid">
          <div class="uni-target-card">
            <div class="uni-target-label">
              <span class="uni-target-name">Question Target</span>
              <span class="uni-target-hint">5 – 100 questions</span>
            </div>
            <div class="uni-stepper-wrap">
              <button type="button" class="uni-stepper-btn" id="uni-q-dec" aria-label="Decrease question count">−</button>
              <div class="uni-stepper-val">
                <input type="number" id="uni-target-q" min="5" max="100" step="5" value="25" inputmode="numeric" aria-label="Number of questions">
                <span class="uni-stepper-unit">questions</span>
              </div>
              <button type="button" class="uni-stepper-btn" id="uni-q-inc" aria-label="Increase question count">+</button>
            </div>
            <div class="uni-target-pills" id="uni-q-pills">
              <button type="button" class="uni-target-pill" data-val="10">10</button>
              <button type="button" class="uni-target-pill" data-val="20">20</button>
              <button type="button" class="uni-target-pill active" data-val="25">25</button>
              <button type="button" class="uni-target-pill" data-val="30">30</button>
              <button type="button" class="uni-target-pill" data-val="50">50</button>
            </div>
          </div>

          <div class="uni-target-card">
            <div class="uni-target-label">
              <span class="uni-target-name">Time Limit</span>
              <span class="uni-target-hint">1 – 180 minutes</span>
            </div>
            <div class="uni-stepper-wrap">
              <button type="button" class="uni-stepper-btn" id="uni-m-dec" aria-label="Decrease time limit">−</button>
              <div class="uni-stepper-val">
                <input type="number" id="uni-target-m" min="1" max="180" step="1" value="15" inputmode="numeric" aria-label="Time limit in minutes">
                <span class="uni-stepper-unit">minutes</span>
              </div>
              <button type="button" class="uni-stepper-btn" id="uni-m-inc" aria-label="Increase time limit">+</button>
            </div>
            <div class="uni-target-pills" id="uni-m-pills">
              <button type="button" class="uni-target-pill" data-val="5">5m</button>
              <button type="button" class="uni-target-pill" data-val="10">10m</button>
              <button type="button" class="uni-target-pill active" data-val="15">15m</button>
              <button type="button" class="uni-target-pill" data-val="20">20m</button>
              <button type="button" class="uni-target-pill" data-val="30">30m</button>
            </div>
          </div>
        </div>

        <div class="uni-mixed-footer">
          <div class="uni-mixed-meta">
            <span class="uni-mixed-meta-dot"></span>
            <span id="uni-mixed-pace-text">Pace: ~36s per question · Auto-submits on timer expiry</span>
          </div>
          <button class="button accent uni-mixed-start-btn" id="uni-start-mixed-practice">
            <span>Begin Practice</span>
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
          </button>
        </div>
      </div>
    </div>`;
  }

  app.innerHTML = uniShell(`<div class="uni-course-page"><header class="uni-course-hero"><div class="uni-course-hero-heading"><div><p class="uni-course-kicker">${escapeHtml(data.code)} · ${escapeHtml(uniLevel)} Level</p><h1 class="uni-course-title">${escapeHtml(data.title || data.code)}</h1></div><div class="uni-course-access">${heroAccessBadge}</div></div><p class="uni-course-desc">${escapeHtml(data.description || "Course materials and practice")}</p>${statsHtml}</header>${mixedCardHtml}<div class="uni-course-sections">${topicsHtml}</div></div>`, breadcrumbs);
  bindShell(); bindUniCrumbs(breadcrumbs);

  const mixedCard = document.querySelector("#uni-mixed-card");
  const mixedToggleBtn = document.querySelector("#uni-mixed-toggle-btn");
  const expandLabel = document.querySelector("#uni-mixed-expand-label");

  const toggleMixedCard = () => {
    if (!mixedCard) return;
    const isCollapsed = mixedCard.classList.toggle("collapsed");
    mixedToggleBtn?.setAttribute("aria-expanded", String(!isCollapsed));
    if (expandLabel) {
      expandLabel.textContent = isCollapsed ? "Set Target" : "Hide";
    }
  };

  mixedToggleBtn?.addEventListener("click", toggleMixedCard);
  mixedToggleBtn?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleMixedCard();
    }
  });

  const inputQ = document.querySelector("#uni-target-q");
  const inputM = document.querySelector("#uni-target-m");
  const paceText = document.querySelector("#uni-mixed-pace-text");
  const qPills = document.querySelectorAll("#uni-q-pills .uni-target-pill");
  const mPills = document.querySelectorAll("#uni-m-pills .uni-target-pill");

  const updatePace = () => {
    const qVal = Math.max(5, Math.min(100, parseInt(inputQ?.value, 10) || 25));
    const mVal = Math.max(1, Math.min(180, parseInt(inputM?.value, 10) || 15));
    const secPerQ = Math.round((mVal * 60) / qVal);
    if (paceText) {
      paceText.textContent = `Pace: ~${secPerQ}s per question · Auto-submits on timer expiry`;
    }
  };

  const syncQPills = (val) => {
    qPills.forEach(p => p.classList.toggle("active", Number(p.dataset.val) === val));
  };

  const syncMPills = (val) => {
    mPills.forEach(p => p.classList.toggle("active", Number(p.dataset.val) === val));
  };

  document.querySelector("#uni-q-dec")?.addEventListener("click", () => {
    if (!inputQ) return;
    const current = parseInt(inputQ.value, 10) || 25;
    const next = Math.max(5, current - 5);
    inputQ.value = next;
    syncQPills(next);
    updatePace();
  });

  document.querySelector("#uni-q-inc")?.addEventListener("click", () => {
    if (!inputQ) return;
    const current = parseInt(inputQ.value, 10) || 25;
    const next = Math.min(100, current + 5);
    inputQ.value = next;
    syncQPills(next);
    updatePace();
  });

  qPills.forEach(p => {
    p.addEventListener("click", () => {
      if (!inputQ) return;
      const val = Number(p.dataset.val);
      inputQ.value = val;
      syncQPills(val);
      updatePace();
    });
  });

  inputQ?.addEventListener("input", () => {
    const val = parseInt(inputQ.value, 10);
    syncQPills(val);
    updatePace();
  });

  document.querySelector("#uni-m-dec")?.addEventListener("click", () => {
    if (!inputM) return;
    const current = parseInt(inputM.value, 10) || 15;
    const step = current <= 10 ? 1 : 5;
    const next = Math.max(1, current - step);
    inputM.value = next;
    syncMPills(next);
    updatePace();
  });

  document.querySelector("#uni-m-inc")?.addEventListener("click", () => {
    if (!inputM) return;
    const current = parseInt(inputM.value, 10) || 15;
    const step = current < 10 ? 1 : 5;
    const next = Math.min(180, current + step);
    inputM.value = next;
    syncMPills(next);
    updatePace();
  });

  mPills.forEach(p => {
    p.addEventListener("click", () => {
      if (!inputM) return;
      const val = Number(p.dataset.val);
      inputM.value = val;
      syncMPills(val);
      updatePace();
    });
  });

  inputM?.addEventListener("input", () => {
    const val = parseInt(inputM.value, 10);
    syncMPills(val);
    updatePace();
  });

  document.querySelector("#uni-hero-upgrade-btn")?.addEventListener("click", () => {
    showUpgradeModal({ trigger: "course_hero", courseCode: data.code });
  });

  document.querySelector("#uni-start-mixed-practice")?.addEventListener("click", () => {
    if (!hasCourseAccess(data.code)) {
      api.logMonetizationEvent(authToken, "upgrade_screen_viewed", { trigger: "mixed_mock_practice", course: data.code }).catch(() => {});
      showUpgradeModal({ trigger: "mixed_mock_practice", courseCode: data.code });
      return;
    }
    const qCount = Math.max(5, Math.min(100, parseInt(inputQ?.value, 10) || 25));
    const mCount = Math.max(1, Math.min(180, parseInt(inputM?.value, 10) || 15));
    startUniMixedPractice(data, qCount, mCount);
  });

  document.querySelectorAll(".uni-notebook-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (btn.dataset.noteLocked === "1") {
        showUpgradeModal({ trigger: "locked_note", courseCode: btn.dataset.uniCourseCode || data.code });
        return;
      }
      uniNoteFile = btn.dataset.uniNoteFile;
      uniNoteTitle = btn.dataset.uniNoteTitle;
      uniNoteActiveBlock = 1;
      uniNoteRevealedMap = {};
      uniNoteTranscriptOpenMap = {};
      uniRoute = "note";
      window.scrollTo({ top: 0, behavior: "smooth" });
      render();
    });
  });

  document.querySelectorAll(".uni-topic-unlock-btn").forEach(button => {
    const launchUpgrade = (e) => {
      e?.stopPropagation?.();
      const courseCode = button.dataset.uniCourseCode || data.code;
      const topicTitle = button.dataset.uniTopicTitle;
      api.logMonetizationEvent(authToken, "locked_topic_tapped", { course: courseCode, topic: topicTitle }).catch(() => {});
      showUpgradeModal({ trigger: "locked_topic", courseCode, topicTitle });
    };
    button.addEventListener("click", launchUpgrade);
  });

  document.querySelectorAll(".uni-topic-practice-btn").forEach(button => {
    button.addEventListener("click", (e) => {
      e.stopPropagation();
      const dataFile = button.dataset.uniDataFile;
      const topicTitle = button.dataset.uniTopicTitle;
      const topicId = button.dataset.uniTopicId || null;
      if (!dataFile) return;
      showTopicConfigModal(data.code || "ANA 201", topicTitle, dataFile, topicId);
    });
  });
}

function sampleStratifiedCourseQuestions(topicSets, targetCount) {
  if (!topicSets || !topicSets.length || targetCount <= 0) return [];

  const pools = topicSets.map(s => ({
    topic: s.topic,
    pool: [...s.questions]
  }));

  const numTopics = pools.length;
  const quotas = new Array(numTopics).fill(Math.floor(targetCount / numTopics));
  let remainder = targetCount % numTopics;

  const indices = pools.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  for (let i = 0; i < remainder; i++) {
    quotas[indices[i]]++;
  }

  let deficit = 0;
  for (let i = 0; i < numTopics; i++) {
    if (quotas[i] > pools[i].pool.length) {
      deficit += quotas[i] - pools[i].pool.length;
      quotas[i] = pools[i].pool.length;
    }
  }

  while (deficit > 0) {
    const availableIndices = pools
      .map((p, i) => (quotas[i] < p.pool.length ? i : -1))
      .filter(i => i >= 0);
    if (!availableIndices.length) break;
    const luckyIdx = availableIndices[Math.floor(Math.random() * availableIndices.length)];
    quotas[luckyIdx]++;
    deficit--;
  }

  const selected = [];
  for (let i = 0; i < numTopics; i++) {
    const qCount = quotas[i];
    if (qCount <= 0) continue;
    const pool = pools[i].pool;
    for (let j = pool.length - 1; j > 0; j--) {
      const k = Math.floor(Math.random() * (j + 1));
      [pool[j], pool[k]] = [pool[k], pool[j]];
    }
    selected.push(...pool.slice(0, qCount));
  }

  for (let i = selected.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [selected[i], selected[j]] = [selected[j], selected[i]];
  }

  return selected;
}

function buildUniversitySections(queue) {
  const groups = new Map();
  queue.forEach(question => {
    const name = question.topic || "Course practice";
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(question);
  });
  const arranged = [];
  const sections = [];
  for (const [name, group] of groups) {
    sections.push({ subject: name, name, count: group.length, start: arranged.length });
    arranged.push(...group);
  }
  return { queue: arranged, sections };
}

async function createUniversitySession({ courseCode, topicTitle, topicId = null, questions, durationMinutes, courseData = null, isMixed = false }) {
  if (!authToken || !navigator.onLine) {
    showToast("Connect to the internet to start a university practice session.");
    return;
  }
  showLoadingOverlay("Preparing practice", "Securing your question set and starting your session…");
  try {
    const sampled = [...questions].sort(() => Math.random() - 0.5).slice(0, Math.min(questions.length, 100));
    const arranged = isMixed ? buildUniversitySections(sampled) : { queue: sampled, sections: [{ subject: courseCode, name: `${courseCode} · ${topicTitle}`, count: sampled.length, start: 0 }] };
    const mode = durationMinutes > 0 ? "timed" : "normal";
    const remote = await api.startSession(authToken, {
      subject: topicSlug(courseCode),
      topic: topicId || null,
      topic_name: topicTitle || null,
      limit: arranged.queue.length,
      ...(durationMinutes > 0 ? { duration_minutes: durationMinutes } : {}),
      mode,
      question_ids: arranged.queue.map(question => question.id || question.external_id),
    });
    const localById = new Map(arranged.queue.map(question => [String(question.id || question.external_id), question]));
    const queue = (remote.questions || []).map(item => {
      const source = localById.get(String(item.external_id));
      if (!source) return null;
      return {
        ...source,
        id: item.external_id,
        subject: courseCode,
        courseCode,
        topic: source.topic || item.topic || topicTitle,
        topicId: source.topicId || topicId || "",
        text: item.text,
        options: item.options,
      };
    }).filter(Boolean);
    if (!remote.session_id || queue.length !== arranged.queue.length) {
      throw new Error("The server could not verify every selected question. Refresh the course and try again.");
    }
    const finalArrangement = isMixed ? buildUniversitySections(queue) : { queue, sections: arranged.sections };
    activeSession = {
      subject: courseCode,
      topic: isMixed ? "Mixed Practice" : topicTitle,
      courseTitle: courseData?.title || "",
      courseCode,
      isUniversity: true,
      isMixed,
      courseData,
      requestedCount: finalArrangement.queue.length,
      durationMinutes: durationMinutes || 0,
      deadline: null,
      started: false,
      startedAt: null,
      finished: false,
      queue: finalArrangement.queue,
      sections: finalArrangement.sections,
      answers: finalArrangement.queue.map(() => ({ selected: null, confirmed: false, correct: false })),
      remoteId: remote.session_id,
      index: 0,
      correct: 0,
      questionStartedAt: null,
      reportedComplete: false,
      timedOut: false,
      timeUpAcknowledged: false,
      mode,
    };
    saveActiveSession();
    route = "session";
    render();
  } catch (error) {
    showToast(error instanceof ApiError ? error.message : error.message || "The university practice session could not be prepared.");
  } finally {
    hideLoadingOverlay();
  }
}

async function startUniMixedPractice(courseData, requestedCount, durationMinutes) {
  showLoadingOverlay("Preparing Mixed Practice", "Loading course questions...");
  try {
    const availableTopics = (courseData.sections || [])
      .flatMap(s => s.topics || [])
      .filter(t => t.status !== "coming-soon" && t.dataFile);

    if (!availableTopics.length) {
      showToast("No practice topics available for this course yet.");
      return;
    }

    const topicQuestionSets = await Promise.all(
      availableTopics.map(async t => {
        try {
          const fileData = await fetchUniJson(t.dataFile);
          const qs = (fileData && fileData.questions) || [];
          return {
            topic: t.title,
            topicId: t.id,
            questions: qs.map(q => ({
              ...q,
              topic: t.title,
              topicId: t.id,
              subject: courseData.code,
              courseCode: courseData.code,
              isUniversity: true
            }))
          };
        } catch (e) {
          return { topic: t.title, topicId: t.id, questions: [] };
        }
      })
    );

    const validSets = topicQuestionSets.filter(s => s.questions.length > 0);
    const totalAvailable = validSets.reduce((sum, s) => sum + s.questions.length, 0);

    if (totalAvailable === 0) {
      showToast("Questions not available yet for this course.");
      return;
    }

    const targetK = Math.min(requestedCount, totalAvailable);
    const sampledQuestions = sampleStratifiedCourseQuestions(validSets, targetK);

    if (!sampledQuestions.length) {
      showToast("Unable to sample questions.");
      return;
    }

    const detail = `<dl class="session-confirm-summary">
      <div><dt>Course</dt><dd>${escapeHtml(courseData.code)} (${escapeHtml(courseData.title || "")})</dd></div>
      <div><dt>Format</dt><dd>Mixed Timed Practice (Hard-stop)</dd></div>
      <div><dt>Questions</dt><dd>${sampledQuestions.length} Questions across ${validSets.length} topics</dd></div>
      <div><dt>Time Limit</dt><dd>${durationMinutes} Minutes (~${Math.round((durationMinutes * 60) / sampledQuestions.length)}s per question)</dd></div>
    </dl>`;

    showConfirmDialog({
      title: `Start ${escapeHtml(courseData.code)} Mixed Practice?`,
      message: `You are about to begin a mixed timed session. Questions are drawn almost equally from all ${validSets.length} available topics and shuffled. Answers will automatically submit when the timer ends.`,
      detail,
      confirmLabel: "Begin Practice",
      cancelLabel: "Back to Course",
      onConfirm: () => createUniversitySession({ courseCode: courseData.code, topicTitle: "Mixed Timed Practice", questions: sampledQuestions, durationMinutes, courseData, isMixed: true })
    });
  } catch (err) {
    showToast("Error preparing mixed practice session.");
  } finally {
    hideLoadingOverlay();
  }
}

async function showTopicConfigModal(courseCode, topicTitle, dataFile, topicId = null) {
  showLoadingOverlay("Loading topic", "Preparing question bank...");
  let data = null;
  try {
    data = await fetchUniJson(dataFile);
  } catch (err) {
    // handled below
  } finally {
    hideLoadingOverlay();
  }

  if (!data || !data.questions || !data.questions.length) {
    showToast("Questions not available yet for this topic.");
    return;
  }

  const totalQuestions = data.questions.length;
  const defaultPillTargets = [10, 20, 25, 30, 50].filter(v => v < totalQuestions);
  const qPillValues = [...defaultPillTargets, totalQuestions];
  let defaultQ = Math.min(25, totalQuestions);
  if (!qPillValues.includes(defaultQ) && qPillValues.length) {
    defaultQ = qPillValues[0];
  }

  document.querySelector("#uni-topic-config-backdrop")?.remove();

  const backdrop = document.createElement("div");
  backdrop.id = "uni-topic-config-backdrop";
  backdrop.className = "uni-topic-config-backdrop";

  const qPillsHtml = qPillValues.map(v => {
    const label = v === totalQuestions ? `${v} (All)` : `${v}`;
    const isActive = v === defaultQ;
    return `<button type="button" class="uni-target-pill ${isActive ? "active" : ""}" data-val="${v}">${label}</button>`;
  }).join("");

  backdrop.innerHTML = `
    <div class="uni-topic-config-card" role="dialog" aria-modal="true" aria-labelledby="uni-modal-topic-title">
      <div class="uni-topic-config-header">
        <div class="uni-topic-config-badge-group">
          <span class="uni-topic-modal-code">${escapeHtml(courseCode)}</span>
          <span class="uni-topic-modal-badge">${totalQuestions} Questions in Bank</span>
        </div>
        <button class="uni-topic-config-close" id="uni-config-close" aria-label="Close dialog">✕</button>
      </div>

      <div class="uni-topic-config-title-wrap">
        <h2 id="uni-modal-topic-title">${escapeHtml(topicTitle)}</h2>
        <p class="uni-topic-config-desc">Select your target question count and practice mode. Untimed mode gives immediate anatomical feedback after each question, while timed mode simulates exam pressure.</p>
      </div>

      <div class="uni-target-config-grid">
        <div class="uni-target-card">
          <div class="uni-target-label">
            <span class="uni-target-name">Question Target</span>
            <span class="uni-target-hint">5 – ${totalQuestions} questions</span>
          </div>
          <div class="uni-stepper-wrap">
            <button type="button" class="uni-stepper-btn" id="uni-modal-q-dec" aria-label="Decrease question count">−</button>
            <div class="uni-stepper-val">
              <input type="number" id="uni-modal-target-q" min="5" max="${totalQuestions}" step="5" value="${defaultQ}" inputmode="numeric" aria-label="Number of questions">
              <span class="uni-stepper-unit">questions</span>
            </div>
            <button type="button" class="uni-stepper-btn" id="uni-modal-q-inc" aria-label="Increase question count">+</button>
          </div>
          <div class="uni-target-pills" id="uni-modal-q-pills">
            ${qPillsHtml}
          </div>
        </div>

        <div class="uni-target-card">
          <div class="uni-target-label">
            <span class="uni-target-name">Time Limit</span>
            <span class="uni-target-hint">0 = Untimed (∞) · up to 180m</span>
          </div>
          <div class="uni-stepper-wrap">
            <button type="button" class="uni-stepper-btn" id="uni-modal-m-dec" aria-label="Decrease time limit">−</button>
            <div class="uni-stepper-val">
              <input type="number" id="uni-modal-target-m" min="0" max="180" step="1" value="15" inputmode="numeric" aria-label="Time limit in minutes">
              <span class="uni-stepper-unit" id="uni-modal-m-unit">minutes</span>
            </div>
            <button type="button" class="uni-stepper-btn" id="uni-modal-m-inc" aria-label="Increase time limit">+</button>
          </div>
          <div class="uni-target-pills" id="uni-modal-m-pills">
            <button type="button" class="uni-target-pill" data-val="0" title="Untimed (No time limit)" aria-label="Untimed">∞</button>
            <button type="button" class="uni-target-pill" data-val="5">5m</button>
            <button type="button" class="uni-target-pill" data-val="10">10m</button>
            <button type="button" class="uni-target-pill active" data-val="15">15m</button>
            <button type="button" class="uni-target-pill" data-val="20">20m</button>
            <button type="button" class="uni-target-pill" data-val="30">30m</button>
          </div>
        </div>
      </div>

      <div class="uni-config-pace-banner" id="uni-modal-pace-banner">
        <div class="uni-config-pace-icon" id="uni-modal-pace-icon">⏱️</div>
        <div class="uni-config-pace-text">
          <strong id="uni-modal-pace-head">Timed Practice Mode</strong>
          <span id="uni-modal-pace-sub">Pace: ~36s per question · Exam countdown timer · Auto-submits on timer expiry</span>
        </div>
      </div>

      <div class="uni-topic-config-actions">
        <button type="button" class="button outline" id="uni-config-cancel-btn">Cancel</button>
        <button type="button" class="button accent uni-config-start-btn" id="uni-config-confirm-btn">
          <span>Start Practice</span>
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(backdrop);

  const inputQ = backdrop.querySelector("#uni-modal-target-q");
  const inputM = backdrop.querySelector("#uni-modal-target-m");
  const unitM = backdrop.querySelector("#uni-modal-m-unit");
  const paceBanner = backdrop.querySelector("#uni-modal-pace-banner");
  const paceIcon = backdrop.querySelector("#uni-modal-pace-icon");
  const paceHead = backdrop.querySelector("#uni-modal-pace-head");
  const paceSub = backdrop.querySelector("#uni-modal-pace-sub");
  const qPills = backdrop.querySelectorAll("#uni-modal-q-pills .uni-target-pill");
  const mPills = backdrop.querySelectorAll("#uni-modal-m-pills .uni-target-pill");

  const closeModal = () => {
    backdrop.remove();
  };

  backdrop.querySelector("#uni-config-close")?.addEventListener("click", closeModal);
  backdrop.querySelector("#uni-config-cancel-btn")?.addEventListener("click", closeModal);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });

  const updateModalPace = () => {
    const qVal = Math.max(5, Math.min(totalQuestions, parseInt(inputQ?.value, 10) || defaultQ));
    const mVal = Math.max(0, Math.min(180, parseInt(inputM?.value, 10) || 0));

    if (mVal === 0) {
      if (unitM) unitM.textContent = "guided (∞)";
      paceBanner?.classList.add("untimed");
      if (paceIcon) paceIcon.textContent = "📖";
      if (paceHead) paceHead.textContent = "Guided Untimed Practice (∞)";
      if (paceSub) paceSub.textContent = `No time pressure · ${qVal} questions · Immediate rationale & answers after each question.`;
    } else {
      if (unitM) unitM.textContent = "minutes";
      paceBanner?.classList.remove("untimed");
      const secPerQ = Math.round((mVal * 60) / qVal);
      if (paceIcon) paceIcon.textContent = "⏱️";
      if (paceHead) paceHead.textContent = `Timed Practice · ${mVal} Minutes`;
      if (paceSub) paceSub.textContent = `Pace: ~${secPerQ}s per question · Countdown timer · Auto-submits on timer expiry`;
    }
  };

  const syncModalQPills = (val) => {
    qPills.forEach(p => p.classList.toggle("active", Number(p.dataset.val) === val));
  };

  const syncModalMPills = (val) => {
    mPills.forEach(p => p.classList.toggle("active", Number(p.dataset.val) === val));
  };

  backdrop.querySelector("#uni-modal-q-dec")?.addEventListener("click", () => {
    if (!inputQ) return;
    const current = parseInt(inputQ.value, 10) || defaultQ;
    const next = Math.max(5, current - 5);
    inputQ.value = next;
    syncModalQPills(next);
    updateModalPace();
  });

  backdrop.querySelector("#uni-modal-q-inc")?.addEventListener("click", () => {
    if (!inputQ) return;
    const current = parseInt(inputQ.value, 10) || defaultQ;
    const next = Math.min(totalQuestions, current + 5);
    inputQ.value = next;
    syncModalQPills(next);
    updateModalPace();
  });

  qPills.forEach(p => {
    p.addEventListener("click", () => {
      if (!inputQ) return;
      const val = Number(p.dataset.val);
      inputQ.value = val;
      syncModalQPills(val);
      updateModalPace();
    });
  });

  inputQ?.addEventListener("input", () => {
    const val = parseInt(inputQ.value, 10);
    syncModalQPills(val);
    updateModalPace();
  });

  backdrop.querySelector("#uni-modal-m-dec")?.addEventListener("click", () => {
    if (!inputM) return;
    const current = parseInt(inputM.value, 10) || 0;
    const step = current <= 10 ? 1 : 5;
    const next = Math.max(0, current - step);
    inputM.value = next;
    syncModalMPills(next);
    updateModalPace();
  });

  backdrop.querySelector("#uni-modal-m-inc")?.addEventListener("click", () => {
    if (!inputM) return;
    const current = parseInt(inputM.value, 10) || 0;
    const step = current < 10 ? 1 : 5;
    const next = Math.min(180, current + step);
    inputM.value = next;
    syncModalMPills(next);
    updateModalPace();
  });

  mPills.forEach(p => {
    p.addEventListener("click", () => {
      if (!inputM) return;
      const val = Number(p.dataset.val);
      inputM.value = val;
      syncModalMPills(val);
      updateModalPace();
    });
  });

  inputM?.addEventListener("input", () => {
    const val = parseInt(inputM.value, 10);
    syncModalMPills(val);
    updateModalPace();
  });

  updateModalPace();

  backdrop.querySelector("#uni-config-confirm-btn")?.addEventListener("click", () => {
    const qCount = Math.max(5, Math.min(totalQuestions, parseInt(inputQ?.value, 10) || defaultQ));
    const mCount = Math.max(0, Math.min(180, parseInt(inputM?.value, 10) || 0));
    closeModal();
    startUniConfiguredPractice(courseCode, topicTitle, data, qCount, mCount, dataFile, topicId);
  });
}

function startUniConfiguredPractice(courseCode, topicTitle, data, requestedCount, durationMinutes, dataFile = null, topicId = null) {
  const allQuestions = Array.isArray(data?.questions) ? data.questions : [];
  if (!allQuestions.length) {
    showToast("No questions available for this topic.");
    return;
  }

  const shuffled = [...allQuestions].sort(() => Math.random() - 0.5);
  const queue = shuffled.slice(0, Math.min(requestedCount, allQuestions.length));
  const isTimed = durationMinutes > 0;

  const sections = [{
    subject: courseCode,
    name: `${courseCode} - ${topicTitle}`,
    count: queue.length,
    start: 0
  }];

  const detail = `<dl class="session-confirm-summary">
    <div><dt>Course</dt><dd>${escapeHtml(courseCode)}</dd></div>
    <div><dt>Focus</dt><dd>${escapeHtml(topicTitle)}</dd></div>
    <div><dt>Questions</dt><dd>${queue.length} of ${allQuestions.length}</dd></div>
    <div><dt>Format</dt><dd>${isTimed ? `${durationMinutes} Minutes (~${Math.round((durationMinutes * 60) / queue.length)}s per question)` : "Guided practice (Untimed)"}</dd></div>
  </dl>`;

  showConfirmDialog({
    title: `Start ${escapeHtml(courseCode)} Practice?`,
    message: isTimed
      ? `You are about to begin a timed session on "${escapeHtml(topicTitle)}". Answers will automatically submit when the timer ends.`
      : `Begin guided untimed practice on "${escapeHtml(topicTitle)}". You'll get immediate anatomical rationale and answers after each question.`,
    detail,
    confirmLabel: "Begin Practice",
    cancelLabel: "Change Settings",
    onConfirm: () => createUniversitySession({ courseCode, topicTitle, topicId, questions: queue, durationMinutes: isTimed ? durationMinutes : 0 }),
    onCancel: () => {
      if (dataFile) {
        showTopicConfigModal(courseCode, topicTitle, dataFile, topicId);
      }
    }
  });
}

async function startUniPractice(courseCode, topicTitle, dataFile, requestedCount = null, durationMinutes = null, topicId = null) {
  if (requestedCount === null || durationMinutes === null) {
    showTopicConfigModal(courseCode, topicTitle, dataFile, topicId);
    return;
  }

  showLoadingOverlay("Preparing practice", "Loading questions...");
  try {
    const data = await fetchUniJson(dataFile);
    if (!data || !data.questions || !data.questions.length) {
      showToast("Questions not available yet for this topic.");
      return;
    }
    startUniConfiguredPractice(courseCode, topicTitle, data, requestedCount, durationMinutes, dataFile, topicId);
  } catch (err) {
    showToast("Error loading question bank.");
  } finally {
    hideLoadingOverlay();
  }
}

// ─── End University Module ──────────────────────────────────────────────────

function render() {
  if (authToken && currentUser && route === "change-email" && !currentUser.must_change_password) {
    if (!document.querySelector(".email-change-screen")) renderEmailChange();
    return;
  }
  emailChangeCleanup?.(); emailChangeCleanup = null;
  if (pendingEmailApproval || (authToken && currentUser?.account_security?.verification_required) || (authToken && route === "email-verification")) {
    if (!document.querySelector(".email-security-screen")) renderEmailApproval();
    return;
  }
  emailApprovalCleanup?.(); emailApprovalCleanup = null;
  if (route !== "challenges") clearTimeout(challengeRefreshTimer);
  if (route !== "session") cancelPostPracticeFeedback();
  if (route !== "buddies" || communityActiveTab !== "messages") unmountBuddyChat();
  updateScreenWatermark();
  if (!localDemoMode && (!authToken || !currentUser || !profile)) {
    const publicRoute = publicRouteFromLocation();
    if (publicRoute.page === "landing") return renderPublicLanding();
    authMode = publicRoute.mode;
    authPortal = publicRoute.portal;
    return renderAuth();
  }
  if (currentUser.must_change_password) return renderPasswordChange(true);
  // Background account sync must not replace a live chat or an edited form.
  // These views update themselves; intentional navigation uses their renderers.
  if (route === "buddies" && communityActiveTab === "messages" && document.querySelector("#buddy-messenger")) return;
  if (route === "challenges" && challengeComposerOpen && document.querySelector("#challenge-form")) return;
  const viewKey = [getActiveMode(), route, route === "university" ? uniRoute : "", route === "university" ? uniDeptId || "" : "", route === "university" ? uniLevel || "" : "", route === "university" ? uniCourseId || "" : "", route === "university" ? (uniNoteFile?.id || uniNoteFile?.filename || "") : ""].join(":");
  pageTransitionPending = Boolean(lastRenderedViewKey && lastRenderedViewKey !== viewKey);
  lastRenderedViewKey = viewKey;
  if (route === "daily-sprint") return renderDailySprint();
  if (route === "home") return renderHome();
  if (route === "practice") return renderPractice();
  if (route === "challenges") return renderChallenges();
  if (route === "buddies") return renderBuddies();
  if (route === "session") return renderSession();
  if (route === "progress") return renderProgress();
  if (route === "university") return renderUniversity();
  if (route === "profile") return renderProfile();
  if (route === "achievements") return renderAchievements();
  if (route === "change-password") return renderPasswordChange(false);
}

function updateScreenProtectionState() {
  if (!screenshotProtectionEnabled) {
    document.body.classList.remove("shield-active");
    const watermarkLayer = document.getElementById("screen-watermark-layer");
    if (watermarkLayer) watermarkLayer.innerHTML = "";
  } else {
    updateScreenWatermark();
  }
}

function enableLocalDemoAccount() {
  // UI-only preview account: no token is created or sent to the hosted API.
  authToken = null;
  const mode = localStorage.getItem("seomtorch-active-mode") || "university";
  currentUser = {
    public_id: "LOCAL01", username: profile?.name || "Local Student", email: "local-preview@seomtorch.test",
    active_mode: mode, user_type: null, has_aspirant_profile: true, has_university_profile: true,
    university_profile: { university_name: "University of Ilorin", faculty: "Basic Medical Sciences", department: "Physiology", level: 400 },
    aspirant_profile: { exam_type: "jamb", target_year: new Date().getFullYear() },
  };
  profile = {
    ...(profile || {}), id: profile?.id || "local-preview", remoteId: "LOCAL01",
    name: profile?.name || "Local Student", email: "local-preview@seomtorch.test",
    avatar: profile?.avatar || "varsity-male", xp: Number(profile?.xp) || 0,
    rhythm: Number(profile?.rhythm) || 0, bestRhythm: Number(profile?.bestRhythm) || 0,
    tests: profile?.tests || { tests_taken: completedTests.length, average_score: 0, tests_today: 0 },
  };
  challengesData = [];
  if (!communityNetworkData) {
    const previewBuddies = [
      { public_id: "PREVW1", username: "Aisha M.", avatar: "scholar-female", xp: 120, level: 2, streak: 3, active_today: true, study_focus: mode === "university" ? "Human Anatomy" : "Mathematics · JAMB", university_name: "Lagos State University", department: "Anatomy", is_mutual: true },
      { public_id: "PREVW2", username: "Leo K.", avatar: "varsity-male", xp: 85, level: 1, streak: 5, active_today: false, study_focus: mode === "university" ? "Medical Physiology" : "Chemistry · JAMB", university_name: "University of Ilorin", department: "Physiology", is_mutual: true },
      { public_id: "PREVW3", username: "Elena R.", avatar: "medic-female", xp: 145, level: 2, streak: 5, active_today: true, study_focus: mode === "university" ? "Neuroanatomy" : "Physics · JAMB", university_name: "University of Ilorin", department: "Physiology", is_mutual: true },
    ];
    communityNetworkData = { counts: { buddies: 3, followers: 3, following: 3 }, buddies: previewBuddies, followers: [], following: [] };
    communityLeaderboardData = { leaderboard: [{ public_id: "LOCAL01", username: profile.name, avatar: profile.avatar, xp: profile.xp || 0, level: xpState().level, streak: profile.rhythm || 0, is_you: true }, ...previewBuddies] };
    communityFindSuggestions = [
      { public_id: "FIND01", username: "Zainab A.", avatar: "hijab-female", xp: 210, level: 3, streak: 3, active_today: true, study_focus: mode === "university" ? "Human Anatomy · 400L" : "Biology · JAMB", university_name: "Lagos State University", department: "Anatomy", follow_state: "followed_by" },
      { public_id: "FIND02", username: "Tomi O.", avatar: "audio-male", xp: 165, level: 2, streak: 5, active_today: false, study_focus: mode === "university" ? "Medical Physiology · 400L" : "Chemistry · JAMB", university_name: "University of Ilorin", department: "Physiology", follow_state: "none" },
      { public_id: "FIND03", username: "Chidi N.", avatar: "scholar-male", xp: 290, level: 3, streak: 5, active_today: true, study_focus: mode === "university" ? "Intro to Physiology" : "Physics · JAMB", university_name: "University of Ilorin", department: "Physiology", follow_state: "none" },
    ];
    communitySuggestionsLoaded = true;
  }
  achievementsData = { badges: [], earned_count: 0, total_count: 0 };
  progressData = {};
  subscriptionStateReady = true;
  userAccessData = { has_all_access: true, unlocked_courses: ["ALL"], limited_access_active: false };
  localStorage.setItem("seomtorch-active-mode", mode);
}

function updateScreenWatermark() {
  const watermarkLayer = document.getElementById("screen-watermark-layer");
  if (!watermarkLayer) return;
  if (!screenshotProtectionEnabled) {
    watermarkLayer.innerHTML = "";
    return;
  }
  const now = new Date();
  const day = String(now.getDate()).padStart(2, "0");
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const dateFormatted = `${day} ${months[now.getMonth()]} ${now.getFullYear()}`;
  const stampText = `SEOMTORCH | FP | ${dateFormatted}`;
  let html = "";
  for (let i = 0; i < 40; i++) {
    html += `<span class="watermark-stamp">${escapeHtml(stampText)}</span>`;
  }
  watermarkLayer.innerHTML = html;
}

function initScreenProtection() {
  const shield = document.getElementById("screen-privacy-shield");
  let shieldTimer = null;

  function showShield() {
    if (!screenshotProtectionEnabled) return;
    document.body.classList.add("shield-active");
  }

  function hideShield() {
    document.body.classList.remove("shield-active");
  }

  // Defeat Snipping Tool (Win+Shift+S), external screen recorders & screenshot utilities:
  // When window loses focus or document becomes hidden, immediately frost and obscure the screen
  window.addEventListener("blur", () => {
    showShield();
  });

  window.addEventListener("focus", () => {
    hideShield();
    updateScreenWatermark();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      showShield();
    } else {
      hideShield();
      updateScreenWatermark();
    }
  });

  // Auto-refresh watermark date daily (every hour for midnight rollover)
  setInterval(updateScreenWatermark, 60 * 60 * 1000);

  // Mobile Screenshot Gesture Trapping (e.g. 3-Finger Swipe Down on Android / MIUI / ColorOS / OneUI)
  // Two fingers are allowed for pinch-to-zoom and natural navigation
  window.addEventListener("touchstart", (e) => {
    if (!screenshotProtectionEnabled) return;
    if (e.touches && e.touches.length >= 3) {
      e.preventDefault();
      e.stopPropagation();
      showShield();
      triggerPrintScreenBlock("Three-finger screenshot gesture detected.");
      return false;
    }
  }, { capture: true, passive: false });

  window.addEventListener("touchmove", (e) => {
    if (!screenshotProtectionEnabled) return;
    if (e.touches && e.touches.length >= 3) {
      e.preventDefault();
      e.stopPropagation();
      showShield();
      return false;
    }
  }, { capture: true, passive: false });

  window.addEventListener("touchend", (e) => {
    if (!screenshotProtectionEnabled) return;
    if (e.touches && e.touches.length >= 3) {
      showShield();
    }
  }, { capture: true, passive: false });

  // Screen recording API blocker
  if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
    const origGetDisplayMedia = navigator.mediaDevices.getDisplayMedia.bind(navigator.mediaDevices);
    navigator.mediaDevices.getDisplayMedia = function (...args) {
      if (!screenshotProtectionEnabled) {
        return origGetDisplayMedia(...args);
      }
      showShield();
      triggerPrintScreenBlock("Screen recording is strictly prohibited on Seomtorch.");
      return Promise.reject(new DOMException("Screen recording is disabled for exam integrity", "NotAllowedError"));
    };
  }

  // Clicking or tapping the shield returns focus immediately
  if (shield) {
    shield.addEventListener("click", () => {
      hideShield();
      window.focus();
    });
    shield.addEventListener("touchend", (e) => {
      if (!e.touches || e.touches.length === 0) {
        hideShield();
        window.focus();
      }
    });
  }

  // Intercept PrintScreen and flash the security shield
  function triggerPrintScreenBlock(customMsg) {
    if (!screenshotProtectionEnabled) return;
    showShield();
    if (shieldTimer) clearTimeout(shieldTimer);
    shieldTimer = setTimeout(() => {
      hideShield();
    }, 2000);

    // Overwrite system clipboard
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText("Screenshots and screen capture are strictly prohibited on Seomtorch.").catch(() => {});
    }
    showToast(customMsg || "Screenshots are restricted for exam and content security.");
  }

  window.addEventListener("keyup", (e) => {
    if (!screenshotProtectionEnabled) return;
    if (e.key === "PrintScreen" || e.keyCode === 44) {
      e.preventDefault();
      triggerPrintScreenBlock();
    }
  });

  window.addEventListener("keydown", (e) => {
    if (!screenshotProtectionEnabled) return;
    if (e.key === "PrintScreen" || e.keyCode === 44) {
      e.preventDefault();
      triggerPrintScreenBlock();
      return false;
    }

    // Hardware screenshot key detection (e.g. Volume Down + Power button on mobile)
    if (e.key === "AudioVolumeDown" || e.key === "AudioVolumeUp" || e.keyCode === 24 || e.keyCode === 25) {
      showShield();
      triggerPrintScreenBlock("Hardware screenshot attempt blocked.");
    }

    const isCtrlOrCmd = e.ctrlKey || e.metaKey;

    // Block Print dialog (Ctrl+P / Cmd+P)
    if (isCtrlOrCmd && (e.key === "p" || e.key === "P" || e.keyCode === 80)) {
      e.preventDefault();
      showToast("Printing is prohibited on Seomtorch.");
      return false;
    }

    // Block Webpage Save (Ctrl+S / Cmd+S)
    if (isCtrlOrCmd && (e.key === "s" || e.key === "S" || e.keyCode === 83)) {
      e.preventDefault();
      return false;
    }

    // Block Source view (Ctrl+U / Cmd+U)
    if (isCtrlOrCmd && (e.key === "u" || e.key === "U" || e.keyCode === 85)) {
      e.preventDefault();
      return false;
    }

    // Block DevTools shortcuts
    if (e.key === "F12" || e.keyCode === 123) {
      e.preventDefault();
      return false;
    }
    if (isCtrlOrCmd && e.shiftKey && (e.key === "I" || e.key === "i" || e.key === "J" || e.key === "j" || e.key === "C" || e.key === "c")) {
      e.preventDefault();
      return false;
    }
  });

  // Block context menu (right click) except inside inputs / textareas
  document.addEventListener("contextmenu", (e) => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") {
      return true;
    }
    e.preventDefault();
    return false;
  });

  // Prevent drag & drop
  document.addEventListener("dragstart", (e) => {
    if (e.target.tagName !== "INPUT" && e.target.tagName !== "TEXTAREA") {
      e.preventDefault();
    }
  });

  // Block copying of questions or test content
  document.addEventListener("copy", (e) => {
    const isInput = e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA";
    if (!isInput) {
      e.preventDefault();
      if (e.clipboardData) {
        e.clipboardData.setData("text/plain", "Screenshots and content copying are restricted on Seomtorch.");
      }
      showToast("Content copying is disabled for test security.");
    }
  });

  updateScreenWatermark();
}

async function init() {
  try {
    db = await openDatabase();
    await Promise.all([loadQuestions(), loadData()]);
    if (localDemoMode) {
      enableLocalDemoAccount();
      render();
      loadDailyTasks({ autoPeek: true, force: true });
    } else if (authToken && currentUser) {
      await prepareLocalUser(currentUser);
      const savedSession = restoreActiveSession();
      if (savedSession) {
        activeSession = savedSession;
        route = "session";
        if (activeSession.started && activeSession.mode !== "normal" && activeSession.deadline) {
          if (Date.now() >= activeSession.deadline) {
            activeSession.timedOut = true;
            activeSession.finished = true;
            clearActiveSession();
          }
        }
        showToast("Resumed your active practice session.");
      }
      render();
    } else render();
    dismissAppLoader();
    if (!localDemoMode) await loadSubscriptionState();
    const authenticated = localDemoMode ? false : await restoreAuth();
    render();
    if (authenticated) {
      syncPendingAttempts();
      loadChallenges();
      loadDailyTasks({ autoPeek: true });
    }
    window.addEventListener("online", async () => { if (authToken) { await syncPendingAttempts(); render(); } });
    window.addEventListener("offline", () => { if (route !== "session") render(); });
    document.addEventListener("visibilitychange", async () => { if (document.visibilityState === "visible" && authToken && route !== "session") { await syncPendingAttempts(); render(); } });
    window.addEventListener("beforeunload", (e) => {
      if (activeSession?.started && !activeSession.finished && route === "session") {
        saveActiveSession();
        e.preventDefault();
        e.returnValue = "";
      }
    });
    if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
  } catch (error) {
    console.error(error);
    app.innerHTML = '<main class="boot-recovery"><h1>Let’s try that again.</h1><p>We couldn’t finish opening your study space. Check your connection and reload. If this keeps happening, check that your browser allows site storage.</p><button type="button" class="boot-retry" id="retry-app-start">Reload Seomtorch</button></main>';
    document.querySelector("#retry-app-start").addEventListener("click", () => location.reload());
  } finally {
    dismissAppLoader();
    initScreenProtection();
  }
}

let securityHeartbeatBusy = false;
async function refreshUniversityAccess() {
  if (subscriptionRefreshBusy || !authToken || !currentUser || !navigator.onLine || document.hidden || route !== "university") return;
  subscriptionRefreshBusy = true;
  try { await loadSubscriptionState({ refreshCurrentUniversity: true }); }
  finally { subscriptionRefreshBusy = false; }
}
async function refreshAccountSecurity() {
  if (route === "change-email") return;
  if (securityHeartbeatBusy || !authToken || !currentUser || !navigator.onLine || document.hidden) return;
  const token = authToken;
  securityHeartbeatBusy = true;
  try {
    const state = await api.accountSecurity(token);
    if (token !== authToken || !currentUser) return;
    const changed = JSON.stringify(currentUser.account_security) !== JSON.stringify(state);
    currentUser.account_security = state;
    localStorage.setItem("seomtorch-auth-user", JSON.stringify(currentUser));
    if (state.verification_required || (changed && ["home", "profile"].includes(route))) render();
  } catch { /* Offline/temporary delivery issues must not discard local progress. */ }
  finally { securityHeartbeatBusy = false; }
}
window.addEventListener("seomtorch-auth-expired", event => {
  if (event.detail?.token !== authToken) return;
  if (emailChangeBusy) { deferredEmailAuthExpiry = event.detail.token; return; }
  emailChangeCleanup?.(); emailChangeCleanup = null; pendingEmailChange = null;
  const savedToken = localStorage.getItem("seomtorch-auth-token");
  if (savedToken && savedToken !== authToken) { authToken = savedToken; restoreAuth().then(() => render()); return; }
  emailApprovalCleanup?.(); pendingEmailApproval = null; pendingAuthRegistration = null;
  unmountBuddyChat(); closeStudentDialogs(); cancelPostPracticeFeedback();
  clearTimeout(challengeRefreshTimer); clearTimeout(universityIntroductionTimer);
  clearInterval(sessionTimer); route = "home";
  clearTimeout(subscriptionExpiryTimer); subscriptionRequestSequence++;
  authToken = null; currentUser = null; subscriptionStateReady = false;
  dailyTasksData = null; dailyTasksLoadedMode = null; dailyTasksDrawerOpen = false; dailyTasksLoading = false;
  uniContentCache = {}; universityIntroductionPending = false;
  localStorage.removeItem("seomtorch-auth-token"); localStorage.removeItem("seomtorch-auth-user");
  renderAuth();
  document.querySelector("#auth-error").textContent = "Your sign-in expired or was moved to another browser. Sign in again to continue. Your account progress is safe.";
});
window.addEventListener("seomtorch-email-required", event => {
  if (event.detail?.token !== authToken || !currentUser) return;
  currentUser.account_security = { ...currentUser.account_security, enabled: true, verification_required: true };
  if (!document.querySelector(".email-security-screen")) renderEmailApproval();
});
setInterval(refreshAccountSecurity, 60000);
window.addEventListener("focus", refreshAccountSecurity);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshAccountSecurity(); });
subscriptionRefreshTimer = setInterval(refreshUniversityAccess, 5 * 60 * 1000);
window.addEventListener("focus", refreshUniversityAccess);
document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshUniversityAccess(); });
window.addEventListener("storage", event => {
  if (event.key !== "seomtorch-auth-token" || event.newValue === authToken) return;
  emailChangeCleanup?.(); emailChangeCleanup = null; pendingEmailChange = null;
  authToken = event.newValue; pendingEmailApproval = null; pendingAuthRegistration = null;
  emailApprovalCleanup?.(); unmountBuddyChat(); clearInterval(sessionTimer); route = "home";
  if (authToken) restoreAuth().then(() => render());
  else { currentUser = null; renderAuth(); }
});
init();


async function renderDailySprint() {
  const content = `<section class="page"><div class="session-ready"><p class="eyebrow">Daily Challenge</p><h1>5-Minute Sprint</h1><p class="lede">Loading your daily sprint questions...</p></div></section>`;
  app.innerHTML = shell(content); bindShell();
  showLoadingOverlay("Daily Sprint", "Loading your 5-minute sprint questions...");

  try {
    let sprintQuestions = [];
    let remoteId = null;
    let serverBeganAt = null;
    try {
      const sprintPromise = api.dailySprint(authToken);
      const timeoutPromise = new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), 6000));
      const remote = await Promise.race([sprintPromise, timeoutPromise]);
      remoteId = remote?.session_id || null;
      serverBeganAt = remote?.began_at ? new Date(remote.began_at).getTime() : null;
      sprintQuestions = (remote?.questions || []).map(item => questionById(item.external_id)).filter(Boolean);
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        dailySprintCompleted = true;
        localStorage.setItem("seomtorch-sprint-" + new Date().toISOString().slice(0, 10), "done");
        throw e;
      }
      // Offline fallback: pick 5 random questions across subjects
      const shuffled = [...questions].sort(() => 0.5 - Math.random());
      sprintQuestions = shuffled.slice(0, 5);
    }

    if (sprintQuestions.length > 0) {
      const beganAt = serverBeganAt || Date.now();
      activeSession = { subject: 'sprint', topic: null, requestedCount: 5, durationMinutes: 5, deadline: beganAt + 5 * 60000, startedAt: beganAt, started: true, finished: false, queue: sprintQuestions, sections: [{subject: 'sprint', name: 'Sprint', count: sprintQuestions.length, start: 0}], answers: sprintQuestions.map(() => ({ selected: null, confirmed: false, correct: false })), remoteId, index: 0, correct: 0, questionStartedAt: Date.now(), reportedComplete: false, timedOut: false, timeUpAcknowledged: false, mode: 'sprint' };
      saveActiveSession();
      route = "session"; render();
    } else {
      throw new Error("No questions available");
    }
  } catch (err) {
    if (err instanceof ApiError && err.status === 409) {
      dailySprintCompleted = true;
      localStorage.setItem("seomtorch-sprint-" + new Date().toISOString().slice(0, 10), "done");
    }
    const message = err instanceof ApiError ? err.message : "Could not load the sprint. Check your connection and try again.";
    app.innerHTML = shell(`<section class="page page-narrow"><div class="session-ready"><p class="eyebrow">Daily challenge</p><h1>${dailySprintCompleted ? "Sprint already started." : "Sprint unavailable."}</h1><p class="lede">${escapeHtml(message)}</p><button class="button" data-route="home">Return home</button></div></section>`);
    bindShell();
  } finally {
    hideLoadingOverlay();
  }
}

function showReportModal(questionId) {
  document.querySelector("#app-dialog")?.remove();
  const dialog = document.createElement("div");
  dialog.id = "app-dialog"; dialog.className = "dialog-backdrop";
  dialog.innerHTML = `<section class="confirm-dialog default" role="dialog">
    <h2>Report an issue</h2>
    <p>Help us improve by selecting a reason below.</p>
    <div style="display:flex; flex-direction:column; gap:0.5rem; margin:1rem 0;">
      <label><input type="radio" name="reportReason" value="typo" checked> Typo</label>
      <label><input type="radio" name="reportReason" value="wrong_key"> Wrong Answer Key</label>
      <label><input type="radio" name="reportReason" value="broken_math"> Broken Math/Formula</label>
      <label><input type="radio" name="reportReason" value="unclear"> Unclear Explanation</label>
      <label><input type="radio" name="reportReason" value="other"> Other</label>
    </div>
    <textarea id="reportDetails" placeholder="Optional details..." style="width:100%; min-height:60px; margin-bottom:1rem; padding:0.5rem;"></textarea>
    <div class="button-row">
      <button class="button outline" data-dialog-cancel>Cancel</button>
      <button class="button" data-dialog-confirm>Submit Report</button>
    </div>
  </section>`;
  document.body.appendChild(dialog);
  const close = () => dialog.remove();
  dialog.querySelector("[data-dialog-cancel]")?.addEventListener("click", close);
  dialog.querySelector("[data-dialog-confirm]")?.addEventListener("click", async () => {
    const reason = dialog.querySelector('input[name="reportReason"]:checked').value;
    const details = dialog.querySelector('#reportDetails').value;
    try {
      await api.reportQuestion(authToken, questionId, reason, details);
      showToast("Issue reported. Thank you.");
      close();
    } catch (error) {
      showToast(error instanceof ApiError ? error.message : "Could not submit the report");
    }
  });
}

function renderNormalSession() {
  const question = activeSession.queue[activeSession.index];
  const answer = activeSession.answers[activeSession.index];
  const isBookmarked = bookmarks.some(item => item.questionId === question.id);
  const confirmed = activeSession.answers.filter(item => item.confirmed).length;
  const passage = questionPassage(question);
  const videoUrl = questionVideo(question);

  const content = `<section class="page normal-session-page">
    <div class="session-workspace">
      <div class="question-header">
        <div class="question-topline">
          <span>${subjectName(question.subject)} · ${escapeHtml(question.topic)}${question.questionYear ? ` · ${question.questionYear} source` : ""}</span>
          <div class="session-status"><span>${activeSession.index + 1} of ${activeSession.queue.length}</span><button class="session-calculator-btn" id="session-calc-toggle" type="button" aria-label="JAMB Calculator" title="JAMB Calculator (Alt+C)"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="16" y1="14" x2="16" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></svg><span>Calculator</span></button></div>
        </div>
        <div class="question-progress"><i style="width:${confirmed / activeSession.queue.length * 100}%"></i></div>
      </div>

      <article class="question-paper normal-question-paper" style="${passage ? 'display:flex; flex-direction:column; gap:1rem;' : ''}">
        ${passage ? `<details class="passage-details"><summary>View reading passage</summary><div class="passage-content">${renderMath(escapeHtml(passage))}</div></details>` : ""}
        ${renderQuestionImage(question)}

        <div><p class="eyebrow">Question ${String(activeSession.index + 1).padStart(2, "0")}</p>
        <h2>${renderMath(escapeHtml(question.text))}</h2></div>

        <div class="options">
          ${question.options.map((option, index) => {
            let state = "";
            if (answer.confirmed && index === question.correct) state = "correct";
            else if (answer.confirmed && index === answer.selected) state = "incorrect";
            else if (!answer.confirmed && index === answer.selected) state = "selected";
            return `<button class="option ${state}" data-option="${index}" ${answer.confirmed ? "disabled" : ""}><span class="option-letter">${String.fromCharCode(65 + index)}</span><span>${renderMath(escapeHtml(option))}</span></button>`;
          }).join("")}
        </div>

        ${answer.confirmed ? `
          <div class="feedback">
            <div class="feedback-head">
              <div class="feedback-label ${answer.correct ? "" : "wrong"}">${answer.correct ? "Correct" : "Review this"}</div>
              ${answer.correct ? '<span class="xp-earned">+5 XP</span>' : ""}
            </div>
            ${renderExplanation(question)}
            ${videoUrl ? `<div class="question-video"><iframe src="${escapeHtml(videoUrl)}" title="Video explanation" loading="lazy" allowfullscreen></iframe></div>` : ""}

            <div style="margin-top:2rem; border-top:1px solid var(--border); padding-top:1rem;">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
                <h3>Comments & Discussion</h3>
                <button class="button outline" id="report-question">Report issue</button>
              </div>
              <div id="comments-container" style="display:flex; flex-direction:column; gap:1rem; margin-bottom:1rem;">
                <p>Loading comments...</p>
              </div>
              <div style="display:flex; gap:0.5rem;">
                <input type="text" id="new-comment-text" placeholder="Add a comment..." style="flex:1; padding:0.5rem; border-radius:4px; border:1px solid var(--border);">
                <button class="button" id="post-comment-btn">Post</button>
              </div>
            </div>
          </div>
        ` : ''}

        <div class="question-actions" style="margin-top:2rem; padding-top:1rem; border-top:1px solid var(--border);">
          <button class="button outline" id="previous-question" ${activeSession.index === 0 ? "disabled" : ""}>← Previous</button>
          <button class="button outline" id="bookmark">${isBookmarked ? "Remove from saved" : "Save for review"}</button>
          <button class="button" id="next-question">${activeSession.index === activeSession.queue.length - 1 ? "Finish practice" : "Next question →"}</button>
        </div>
      </article>
    </div>
    <button class="mobile-calc-fab" id="mobile-calc-fab" type="button" aria-label="Open JAMB Calculator" title="JAMB Calculator"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="16" y1="14" x2="16" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></svg><span>Calculator</span></button>
  </section>`;

  app.innerHTML = shell(content); bindShell();
  bindQuestionMedia();

  document.querySelectorAll("[data-option]").forEach(button => button.addEventListener("click", () => selectAnswer(Number(button.dataset.option))));
  document.querySelector("#bookmark").addEventListener("click", () => toggleBookmark(question.id));
  document.querySelector("#previous-question").addEventListener("click", () => goToQuestion(activeSession.index - 1));
  document.querySelector("#next-question").addEventListener("click", () => activeSession.index === activeSession.queue.length - 1 ? confirmFinishSession() : goToQuestion(activeSession.index + 1));
  document.querySelector("#report-question")?.addEventListener("click", () => showReportModal(question.id));

  if (answer.confirmed) {
    // Load comments
    const container = document.getElementById('comments-container');
    if (api.questionComments) {
      api.questionComments(authToken, question.id).then(comments => {
        if (!comments || comments.length === 0) {
          container.innerHTML = "<p>No comments yet. Be the first to discuss!</p>";
        } else {
          container.innerHTML = comments.map(c => `<div style="background:var(--surface-light); padding:0.75rem; border-radius:4px;"><strong style="font-size:0.85rem;">${escapeHtml(c.username)}</strong> <span style="font-size:0.75rem; opacity:0.7;">${new Date(c.created_at).toLocaleString()}</span><p style="margin-top:0.25rem;">${escapeHtml(c.text)}</p></div>`).join("");
        }
      }).catch(err => {
        container.innerHTML = "<p>Could not load comments.</p>";
      });
    } else {
      container.innerHTML = "<p>Comments unavailable.</p>";
    }

    document.getElementById('post-comment-btn')?.addEventListener("click", async () => {
      const input = document.getElementById('new-comment-text');
      const text = input.value.trim();
      if (!text) return;
      try {
        if (api.addComment) await api.addComment(authToken, question.id, text);
        showToast("Comment posted");
        input.value = "";
        renderNormalSession(); // Reload to show new comment
      } catch {
        showToast("Could not post comment");
      }
    });
  }
}



/* ─── Upgrade Modal & Paystack Checkout ────────────────────────────────── */

function showUpgradeModal(options = {}) {
  document.querySelector("#upgrade-modal-backdrop")?.remove();
  const trigger = options.trigger || "general";
  api.logMonetizationEvent(authToken, "upgrade_screen_viewed", { trigger, course: "all university courses" }).catch(() => {});
  const backdrop = document.createElement("div");
  backdrop.id = "upgrade-modal-backdrop";
  backdrop.className = "upgrade-modal-backdrop";
  const monthlyPrice = Number(subscriptionConfig?.monthly_price ?? userAccessData?.monthly_price ?? 850) || 850;
  const quarterlyPrice = Number(subscriptionConfig?.quarterly_price ?? userAccessData?.quarterly_price ?? 2500) || 2500;
  const currentExpiry = userAccessData?.has_all_access && userAccessData?.expires_at
    ? new Date(userAccessData.expires_at).toLocaleDateString()
    : null;
  backdrop.innerHTML = `
    <div class="upgrade-modal" role="dialog" aria-modal="true" aria-labelledby="upgrade-modal-title">
      <div class="upgrade-header"><div><div class="eyebrow">University access</div><h2 id="upgrade-modal-title">${currentExpiry ? "Extend your access" : "Choose your plan"}</h2><p>${currentExpiry ? `Active until ${escapeHtml(currentExpiry)}. New days stack onto your remaining access.` : "Both plans unlock all university courses, notes, and practice banks."}</p></div><button type="button" class="uni-topic-config-close" id="upgrade-modal-close" aria-label="Close dialog">×</button></div>
      <div class="upgrade-plan-choice" role="radiogroup" aria-label="University access plan">
        <button type="button" class="upgrade-plan-option selected" data-plan="monthly" aria-pressed="true"><span><strong>Monthly Pass</strong><small>30 days · Full access to all courses</small></span><b>₦${monthlyPrice.toLocaleString()}<small> / month</small></b></button>
        <button type="button" class="upgrade-plan-option" data-plan="quarterly" aria-pressed="false"><span><strong>3-Month Pass</strong><small>90 days · Full access to all courses</small></span><b>₦${quarterlyPrice.toLocaleString()}<small> / 3 months</small></b></button>
      </div>
      <div class="upgrade-discount-row"><label for="upgrade-discount-code">Discount code <span>(optional)</span></label><div><input id="upgrade-discount-code" type="text" autocomplete="off" maxlength="40" placeholder="Enter code"><button type="button" class="button outline small" id="upgrade-validate-code">Apply</button></div><p id="upgrade-discount-message" aria-live="polite"></p></div>
      <p class="upgrade-access-note">Free preview: 20% for the period set by Seomtorch, then a 5% sample remains. Renewals stack onto your remaining active days, and your progress is always retained.</p>
      ${policyConsentMarkup("upgrade-accept-policies")}
      <button type="button" class="button accent" id="upgrade-checkout-btn" disabled style="width:100%;padding:14px;font-size:15px;font-weight:800;"></button>
      <div class="upgrade-security-badge"><span>Payment secured and verified by Paystack</span></div>
    </div>`;
  document.body.appendChild(backdrop);
  bindPolicyTriggers(backdrop);

  let plan = "monthly";
  let validatedCode = null;
  const codeInput = backdrop.querySelector("#upgrade-discount-code");
  const codeMessage = backdrop.querySelector("#upgrade-discount-message");
  const consentCheckbox = backdrop.querySelector("#upgrade-accept-policies");
  const checkoutButton = backdrop.querySelector("#upgrade-checkout-btn");
  consentCheckbox?.addEventListener("change", () => {
    checkoutButton.disabled = !consentCheckbox.checked;
  });
  const amountForPlan = () => validatedCode?.amount || (plan === "quarterly" ? quarterlyPrice : monthlyPrice);
  const updatePlan = () => {
    backdrop.querySelectorAll("[data-plan]").forEach(card => {
      const chosen = card.dataset.plan === plan;
      card.classList.toggle("selected", chosen);
      card.setAttribute("aria-pressed", String(chosen));
    });
    checkoutButton.textContent = `Pay ₦${Number(amountForPlan()).toLocaleString()} with Paystack →`;
  };
  const invalidateCode = () => {
    validatedCode = null;
    codeMessage.textContent = "";
    codeMessage.className = "";
    updatePlan();
  };
  backdrop.querySelectorAll("[data-plan]").forEach(card => card.addEventListener("click", () => {
    if (plan === card.dataset.plan) return;
    plan = card.dataset.plan;
    invalidateCode();
  }));
  codeInput?.addEventListener("input", invalidateCode);
  backdrop.querySelector("#upgrade-validate-code")?.addEventListener("click", async event => {
    const button = event.currentTarget;
    const code = codeInput.value.trim().toUpperCase();
    if (!code) { invalidateCode(); codeMessage.textContent = "Enter a code first."; return; }
    if (!authToken) { codeMessage.textContent = "Sign in to validate a code."; return; }
    button.disabled = true;
    codeMessage.textContent = "Checking code…";
    try {
      validatedCode = await api.validateDiscountCode(authToken, { code, access_type: plan });
      codeMessage.textContent = `${validatedCode.label || validatedCode.code} applied${validatedCode.partner ? ` · ${validatedCode.partner}` : ""}.`;
      codeMessage.className = "is-success";
      updatePlan();
    } catch (error) {
      validatedCode = null;
      codeMessage.textContent = error.message || "This code could not be applied.";
      codeMessage.className = "is-error";
      updatePlan();
    } finally { button.disabled = false; }
  });
  const close = () => backdrop.remove();
  backdrop.querySelector("#upgrade-modal-close")?.addEventListener("click", close);
  backdrop.addEventListener("click", event => { if (event.target === backdrop) close(); });
  updatePlan();

  checkoutButton.addEventListener("click", async () => {
    if (!consentCheckbox?.checked) { showToast("Please accept the Terms & Conditions and Refund Policy first."); consentCheckbox?.focus(); return; }
    if (!authToken) { close(); showToast("Sign in to purchase university access."); return; }
    checkoutButton.disabled = true;
    checkoutButton.textContent = "Connecting to Paystack…";
    try {
      api.logMonetizationEvent(authToken, "upgrade_button_tapped", { plan, course: "all", amount: amountForPlan() }).catch(() => {});
      const initRes = await api.initPayment(authToken, { access_type: plan, course_code: "all", discount_code: codeInput.value.trim().toUpperCase() });
      if (!window.PaystackPop || !initRes.public_key || initRes.public_key.startsWith("test_dummy")) throw new Error("Payment is temporarily unavailable. Please try again later.");
      const paystack = window.PaystackPop.setup({
        key: initRes.public_key, email: initRes.email || currentUser?.email, amount: Number(initRes.amount_kobo), currency: "NGN", ref: initRes.reference,
        callback: function(response) {
          (async () => {
            showLoadingOverlay("Verifying payment", "Confirming your purchase with Paystack…");
            try {
              const result = await api.verifyPayment(authToken, response?.reference || initRes.reference);
              userAccessData = result.user_access;
              await loadSubscriptionState();
              close();
              showToast("Payment confirmed. Your university access is now unlocked.");
              render();
            } catch (error) { showToast(error.message || "Payment verification failed. Contact support if you were charged."); }
            finally { hideLoadingOverlay(); }
          })();
        },
        onClose: function() { checkoutButton.disabled = !consentCheckbox?.checked; updatePlan(); }
      });
      paystack.openIframe();
    } catch (error) {
      checkoutButton.disabled = !consentCheckbox?.checked;
      updatePlan();
      showToast(error.message || "Could not start checkout.");
    }
  });
}


window.showUpgradeModal = showUpgradeModal;

/* ==========================================================================
   University Notebook (Study Notes) Functions
   ========================================================================== */

function stopUniNoteAudio() {
  if ("speechSynthesis" in window) {
    try { window.speechSynthesis.cancel(); } catch {}
  }
  uniNotePlayingBlockId = null;
}

function toggleUniNoteAudio(blockId, textToSpeak) {
  if (!("speechSynthesis" in window)) {
    showToast("Audio guide is not supported on this browser.");
    return;
  }
  if (uniNotePlayingBlockId === blockId) {
    stopUniNoteAudio();
    render();
    return;
  }
  stopUniNoteAudio();
  const utterance = new SpeechSynthesisUtterance(textToSpeak);
  utterance.rate = Number(uniNoteSpeechRate) || 1.0;
  utterance.pitch = 1.0;
  utterance.onend = () => {
    uniNotePlayingBlockId = null;
    render();
  };
  utterance.onerror = () => {
    uniNotePlayingBlockId = null;
    render();
  };
  uniNotePlayingBlockId = blockId;
  window.speechSynthesis.speak(utterance);
  render();
}

function showDiagramLightbox(src, title) {
  const existing = document.querySelector("#uni-diagram-lightbox");
  if (existing) existing.remove();

  const modal = document.createElement("div");
  modal.id = "uni-diagram-lightbox";
  modal.className = "uni-lightbox-modal";
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-label", title || "Anatomical Diagram");
  modal.innerHTML = `
    <div class="uni-lightbox-content">
      <button class="uni-lightbox-close" type="button" aria-label="Close diagram">✕</button>
      <img src="${escapeHtml(src)}" alt="${escapeHtml(title)}" class="uni-lightbox-img">
      <div class="uni-lightbox-title">${escapeHtml(title)}</div>
    </div>
  `;
  document.body.appendChild(modal);

  const close = () => modal.remove();
  modal.querySelector(".uni-lightbox-close")?.addEventListener("click", close);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) close();
  });
  const handleKey = (e) => {
    if (e.key === "Escape") {
      close();
      window.removeEventListener("keydown", handleKey);
    }
  };
  window.addEventListener("keydown", handleKey);
}

async function renderUniNote() {
  const dept = uniDepartments?.find(d => d.id === uniDeptId);
  if (!dept) { uniRoute = "departments"; return renderUniDepartments(); }

  if (!uniContentCache[uniNoteFile]) {
    const loadingBreadcrumbs = [
      { label: "University", action: () => { uniRoute = "departments"; uniDeptId = null; uniLevel = null; uniCourseId = null; uniNoteFile = null; stopUniNoteAudio(); } },
      { label: dept.name, action: () => { uniRoute = "levels"; uniLevel = null; uniCourseId = null; uniNoteFile = null; stopUniNoteAudio(); } },
      { label: `${uniLevel} Level`, action: () => { uniRoute = "courses"; uniCourseId = null; uniNoteFile = null; stopUniNoteAudio(); } },
      { label: uniCourseId ? uniCourseId.toUpperCase() : "Course", action: () => { uniRoute = "course"; uniNoteFile = null; stopUniNoteAudio(); } },
      { label: "Notebook" }
    ];
    app.innerHTML = uniShell(renderSkeleton("uni-note", "Loading notebook"), loadingBreadcrumbs);
    bindShell(); bindUniCrumbs(loadingBreadcrumbs);
  }
  const noteData = await fetchUniJson(uniNoteFile);
  if (!noteData) {
    const breadcrumbs = [
      { label: "University", action: () => { uniRoute = "departments"; uniDeptId = null; uniLevel = null; uniCourseId = null; uniNoteFile = null; stopUniNoteAudio(); } },
      { label: dept.name, action: () => { uniRoute = "levels"; uniLevel = null; uniCourseId = null; uniNoteFile = null; stopUniNoteAudio(); } },
      { label: `${uniLevel} Level`, action: () => { uniRoute = "courses"; uniCourseId = null; uniNoteFile = null; stopUniNoteAudio(); } },
      { label: uniCourseId ? uniCourseId.toUpperCase() : "Course", action: () => { uniRoute = "course"; uniNoteFile = null; stopUniNoteAudio(); } },
      { label: "Notebook" }
    ];
    app.innerHTML = uniShell(`<div class="uni-empty"><h2>Unable to load notebook</h2><p>Please check your connection and try again.</p><button class="button uni-btn" id="uni-back-course">← Back to course</button></div>`, breadcrumbs);
    bindShell(); bindUniCrumbs(breadcrumbs);
    document.querySelector("#uni-back-course")?.addEventListener("click", () => { uniRoute = "course"; uniNoteFile = null; stopUniNoteAudio(); render(); });
    return;
  }

  const breadcrumbs = [
    { label: "University", action: () => { uniRoute = "departments"; uniDeptId = null; uniLevel = null; uniCourseId = null; uniNoteFile = null; stopUniNoteAudio(); } },
    { label: dept.name, action: () => { uniRoute = "levels"; uniLevel = null; uniCourseId = null; uniNoteFile = null; stopUniNoteAudio(); } },
    { label: `${uniLevel} Level`, action: () => { uniRoute = "courses"; uniCourseId = null; uniNoteFile = null; stopUniNoteAudio(); } },
    { label: noteData.courseCode || (uniCourseId ? uniCourseId.toUpperCase() : "Course"), action: () => { uniRoute = "course"; uniNoteFile = null; stopUniNoteAudio(); } },
    { label: noteData.noteTitle || "Notebook" }
  ];

  const visibleBlocks = noteData.blocks || [];
  const allBlocks = [...visibleBlocks, ...(noteData.lockedBlocks || [])].sort((a, b) => Number(a.number || 0) - Number(b.number || 0));
  const totalBlocks = Number(noteData.totalBlocks) || allBlocks.length;
  const accessibleBlocks = Number(noteData.accessibleBlocks) || visibleBlocks.length;
  const accessPercentage = Number(noteData.accessPercentage) || Number(userAccessData?.access_percentage) || 5;
  const unlockedNoteBlockIds = new Set(visibleBlocks.map(block => String(block.id)));
  const categories = ["all", ...new Set(allBlocks.map(b => b.category))];
  const filteredBlocks = uniNoteCategoryFilter === "all" ? allBlocks : allBlocks.filter(b => b.category === uniNoteCategoryFilter);

  // Check monetization access level for this course notebook
  const courseCode = noteData.courseCode || (uniCourseId ? uniCourseId.toUpperCase() : "ANA 201");
  const isNoteFullyUnlocked = hasCourseAccess(courseCode);

  // Ensure active block exists
  let activeBlock = allBlocks.find(b => b.number === uniNoteActiveBlock);
  if (!activeBlock && allBlocks.length > 0) {
    activeBlock = allBlocks[0];
    uniNoteActiveBlock = activeBlock.number;
  }

  // Saved checklist items
  const checklistKey = `seomtorch_note_check_${noteData.id || "upper_limb"}`;
  let savedChecks = {};
  try { savedChecks = JSON.parse(localStorage.getItem(checklistKey) || "{}"); } catch {}
  const checklistItems = noteData.checklist || [];
  const checkedCount = checklistItems.filter((_, idx) => Boolean(savedChecks[idx])).length;

  // Helper to render locked block card for free tier students
  const renderLockedBlockCardHtml = (b) => {
    return `
      <article class="uni-block-card locked-block-card" id="${escapeHtml(b.id)}">
        <header class="uni-block-header">
          <div>
            <div class="uni-block-badges">
              <span class="uni-block-num-pill">BLOCK ${String(b.number).padStart(2, "0")}</span>
              <span class="uni-block-cat-pill">${escapeHtml(b.category)}</span>
              <span class="uni-block-lock-pill">🔒 Included in university pass</span>
            </div>
            <h2 class="uni-block-title">${escapeHtml(b.title)}</h2>
          </div>
        </header>

        <div class="uni-block-locked-body">
          <div class="uni-block-blurred-skeleton" aria-hidden="true">
            <div class="skeleton-diagram-box">
              <div class="skeleton-shape circle"></div>
              <div class="skeleton-shape bar"></div>
            </div>
            <div class="skeleton-text-lines">
              <div class="skeleton-line" style="width: 90%;"></div>
              <div class="skeleton-line" style="width: 78%;"></div>
              <div class="skeleton-line" style="width: 86%;"></div>
              <div class="skeleton-line" style="width: 65%;"></div>
            </div>
            <div class="skeleton-podcast-box">
              <div class="skeleton-icon"></div>
              <div class="skeleton-line" style="width: 48%;"></div>
            </div>
          </div>

          <div class="uni-block-locked-overlay">
            <div class="locked-shield-icon">
              <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
            </div>
            <h3 class="locked-cta-title">Unlock Block ${b.number}: ${escapeHtml(b.title)}</h3>
            <p class="locked-cta-desc">
              The remaining ${Math.max(0, totalBlocks - accessibleBlocks)} blocks are locked. Unlock full access starting at ₦${Number(subscriptionConfig?.monthly_price ?? 850).toLocaleString()}/month or ₦${Number(subscriptionConfig?.quarterly_price ?? 2500).toLocaleString()} for 3 months.
            </p>
            <div class="locked-feature-tags">
              <span class="locked-tag">✓ All ${totalBlocks} Illustrated Blocks</span>
              <span class="locked-tag">✓ Audio Podcasts on Every Block</span>
              <span class="locked-tag">✓ Quick Recall Answer Guides</span>
            </div>
            <div class="locked-cta-actions">
              <button type="button" class="button uni-btn locked-upgrade-trigger" data-course-code="${escapeHtml(courseCode)}" style="background:linear-gradient(135deg, #d97706, #b45309); color:#fff; font-weight:700; padding:12px 24px;">
                <span>View access options</span>
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
              <button type="button" class="button outline small" id="uni-return-free-block" style="border-color:#cedbd1; color:var(--ink);">
                ← Back to available notes
              </button>
            </div>
          </div>
        </div>
      </article>
    `;
  };

  // Helper to render blurred preview card in continuous mode
  const renderBlurredBlockPreviewHtml = (b) => {
    if (!b) return "";
    return `
      <article class="uni-block-card blurred-preview-card" style="margin-bottom:16px;">
        <header class="uni-block-header">
          <div>
            <div class="uni-block-badges">
              <span class="uni-block-num-pill">BLOCK ${String(b.number).padStart(2, "0")}</span>
              <span class="uni-block-cat-pill">${escapeHtml(b.category)}</span>
            </div>
            <h2 class="uni-block-title">${escapeHtml(b.title)}</h2>
          </div>
        </header>
        <div class="skeleton-diagram-box" style="height:140px; margin:12px 0;"></div>
        <div class="skeleton-text-lines" style="gap:8px;">
          <div class="skeleton-line" style="width: 90%; height:12px;"></div>
          <div class="skeleton-line" style="width: 80%; height:12px;"></div>
          <div class="skeleton-line" style="width: 70%; height:12px;"></div>
        </div>
      </article>
    `;
  };

  // Helper to render a block
  const renderBlockCardHtml = (b) => {
    const isPlaying = uniNotePlayingBlockId === b.id;
    const podcastJoined = (b.podcast || []).join(" ");
    const isRecallRevealed = Boolean(uniNoteRevealedMap[b.id]);

    const notesListHtml = (b.notes || []).map(noteText => {
      return `<li class="uni-notes-item">
        <svg class="uni-notes-bullet" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>
        <span>${escapeHtml(noteText)}</span>
      </li>`;
    }).join("");

    const isTranscriptOpen = Boolean(uniNoteTranscriptOpenMap[b.id]);
    let podcastSubtitle = "Interactive dialogue & voice walkthrough";
    if (isPlaying) {
      podcastSubtitle = `Audio guide playing (${uniNoteSpeechRate}x) • Tap Stop to pause`;
    } else if (isTranscriptOpen) {
      podcastSubtitle = "Transcript visible • Tap Play to listen";
    }

    const podcastHtml = (b.podcast && b.podcast.length) ? `
      <div class="uni-podcast-card ${isTranscriptOpen ? "has-transcript" : ""} ${isPlaying ? "is-playing" : ""}">
        <div class="uni-podcast-header">
          <div class="uni-podcast-title-wrap">
            <span class="uni-podcast-icon-badge ${isPlaying ? "pulse-badge" : ""}">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 18v-6a9 9 0 0 1 18 0v6"/>
                <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>
              </svg>
            </span>
            <div>
              <h4 class="uni-podcast-title">Conversational Audio Guide &amp; Podcast</h4>
              <span class="uni-podcast-subtitle">${escapeHtml(podcastSubtitle)}</span>
            </div>
          </div>
          <div class="uni-podcast-controls">
            <button class="uni-audio-speed-btn" data-audio-speed-toggle="true" type="button" title="Playback speed (tap to cycle: 1x, 1.25x, 1.5x)">${uniNoteSpeechRate}x</button>
            <button class="uni-audio-btn ${isPlaying ? "playing" : ""}" type="button" data-audio-block-id="${escapeHtml(b.id)}" data-audio-text="${escapeHtml(podcastJoined)}" aria-label="${isPlaying ? "Stop audio guide" : "Play audio guide"}">
              ${isPlaying ? `
                <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1"/></svg>
                <span>Stop</span>
              ` : `
                <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                <span>Play</span>
              `}
            </button>
            <button class="uni-podcast-transcript-btn ${isTranscriptOpen ? "active" : ""}" type="button" data-transcript-toggle="${escapeHtml(b.id)}" aria-expanded="${isTranscriptOpen}" aria-label="${isTranscriptOpen ? "Hide transcript" : "Show transcript"}">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
              </svg>
              <span>${isTranscriptOpen ? "Hide Transcript" : "Transcript"}</span>
              <svg class="uni-transcript-chevron ${isTranscriptOpen ? "rotated" : ""}" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="${isTranscriptOpen ? "M18 15l-6-6-6 6" : "M6 9l6 6 6-6"}"/>
              </svg>
            </button>
          </div>
        </div>
        ${isTranscriptOpen ? `
          <div class="uni-podcast-text">
            <div class="uni-transcript-banner">
              <span class="uni-transcript-badge">Full Transcript</span>
              <span class="uni-transcript-hint">Read along with the conversational audio walkthrough</span>
            </div>
            ${b.podcast.map(pText => `<p>${escapeHtml(pText)}</p>`).join("")}
            <div class="uni-podcast-footer-listen">
              <button class="uni-audio-btn ${isPlaying ? "playing" : ""}" type="button" data-audio-block-id="${escapeHtml(b.id)}" data-audio-text="${escapeHtml(podcastJoined)}">
                ${isPlaying ? `
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1"/></svg>
                  <span>Stop Audio Guide</span>
                ` : `
                  <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                  <span>Play Audio Guide (${uniNoteSpeechRate}x)</span>
                `}
              </button>
            </div>
          </div>
        ` : ""}
      </div>
    ` : "";

    const recallQuestionsHtml = (b.quickRecall && b.quickRecall.length) ? `
      <div class="uni-recall-card">
        <div class="uni-recall-header">
          <div class="uni-recall-title-group">
            <span class="uni-recall-badge">Quick Recall</span>
            <span style="font-size:12px; font-weight:600; color:var(--muted);">Self-Test Active Recall</span>
          </div>
          <button class="uni-recall-reveal-btn" data-recall-toggle="${escapeHtml(b.id)}">
            ${isRecallRevealed ? "Hide Answer Guide" : "Reveal Answer Guide"}
          </button>
        </div>
        <div class="uni-recall-q-list">
          ${b.quickRecall.map(q => `<div class="uni-recall-q-item">❓ ${escapeHtml(q)}</div>`).join("")}
        </div>
        ${isRecallRevealed ? `
          <div class="uni-recall-answer-box">
            <strong>Key takeaway for this block:</strong>
            <ul style="margin:6px 0 0 16px; padding:0;">
              ${(b.notes || []).slice(0, 3).map(n => `<li>${escapeHtml(n)}</li>`).join("")}
            </ul>
          </div>
        ` : ""}
      </div>
    ` : "";

    return `
      <article class="uni-block-card" id="${escapeHtml(b.id)}">
        <header class="uni-block-header">
          <div>
            <div class="uni-block-badges">
              <span class="uni-block-num-pill">BLOCK ${String(b.number).padStart(2, "0")}</span>
              <span class="uni-block-cat-pill">${escapeHtml(b.category)}</span>
            </div>
            <h2 class="uni-block-title">${escapeHtml(b.title)}</h2>
          </div>
        </header>

        ${b.image ? `
          <div class="uni-diagram-frame" data-diagram-src="${escapeHtml(b.image)}" data-diagram-title="${escapeHtml(b.title)}">
            <img src="${escapeHtml(b.image)}" alt="${escapeHtml(b.title)} anatomical diagram" class="uni-diagram-img" loading="lazy">
            <span class="uni-diagram-caption">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
              Click diagram to expand full size
            </span>
          </div>
        ` : ""}

        <div class="uni-notes-section">
          <h3 class="uni-section-subhead">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
            Key Anatomical Facts &amp; Landmarks
          </h3>
          <ul class="uni-notes-list">
            ${notesListHtml}
          </ul>
        </div>

        ${podcastHtml}
        ${recallQuestionsHtml}
      </article>
    `;
  };

  // Filter Bar HTML
  const filterPillsHtml = categories.map(cat => {
    const label = cat === "all" ? `All Blocks (${totalBlocks})` : cat;
    const isActive = uniNoteCategoryFilter === cat;
    return `<button class="uni-note-filter-pill ${isActive ? "active" : ""}" data-category-filter="${escapeHtml(cat)}">${escapeHtml(label)}</button>`;
  }).join("");

  // Glossary HTML
  const glossaryHtml = (noteData.glossary && noteData.glossary.length && uniNoteGlossaryOpen) ? `
    <section class="uni-glossary-card">
      <div class="uni-glossary-header">
        <div class="uni-glossary-title-group">
          <h3 class="uni-glossary-title">Essential Anatomical Terms</h3>
          <span class="uni-glossary-badge">${noteData.glossary.length} Defined Terms</span>
        </div>
        <button class="uni-note-tool-btn" id="uni-glossary-close-btn" style="padding:4px 10px;">Close ✕</button>
      </div>
      <div class="uni-glossary-grid">
        ${noteData.glossary.map(termObj => `
          <div class="uni-term-card">
            <span class="uni-term-name">${escapeHtml(termObj.term)}</span>
            <span class="uni-term-def">${escapeHtml(termObj.definition)}</span>
          </div>
        `).join("")}
      </div>
    </section>
  ` : "";

  // Content body depending on view mode
  let contentBodyHtml = "";

  if (uniNoteViewMode === "step") {
    const isCurrentBlockUnlocked = isNoteFullyUnlocked || !activeBlock.isLocked;
    const progressPercent = Math.round((activeBlock.number / totalBlocks) * 100);
    const selectOptionsHtml = allBlocks.map(b => {
      const isBlockUnlocked = isNoteFullyUnlocked || !b.isLocked;
      return `
        <option value="${b.number}" ${b.number === activeBlock.number ? "selected" : ""}>
          Block ${String(b.number).padStart(2, "0")}: ${escapeHtml(b.title)}${isBlockUnlocked ? "" : " 🔒 (Locked)"}
        </option>
      `;
    }).join("");

    const blockCardContent = isCurrentBlockUnlocked
      ? renderBlockCardHtml(activeBlock)
      : renderLockedBlockCardHtml(activeBlock);

    contentBodyHtml = `
      <div class="uni-note-step-tracker">
        <div class="uni-step-info">
          <span class="uni-step-number-badge">Step ${activeBlock.number} of ${totalBlocks}</span>
          <span class="uni-step-title-text">${escapeHtml(activeBlock.title)}</span>
        </div>
        <div class="uni-step-progress-outer" title="${progressPercent}% completed">
          <div class="uni-step-progress-fill" style="width: ${progressPercent}%;"></div>
        </div>
        <select class="uni-step-select" id="uni-block-step-selector" aria-label="Jump to specific block">
          ${selectOptionsHtml}
        </select>
      </div>

      ${(!isNoteFullyUnlocked && accessibleBlocks > 0 && activeBlock.number === 1) ? `
        <div class="uni-free-showcase-banner">
          <span><strong>Limited notes</strong> · ${accessibleBlocks} of ${totalBlocks} blocks available during your access period</span>
          <button type="button" class="locked-upgrade-trigger" data-course-code="${escapeHtml(courseCode)}">Unlock all notes</button>
        </div>
      ` : ""}

      ${blockCardContent}

      <div class="uni-step-nav-footer">
        <button class="uni-step-nav-btn prev" id="uni-step-prev" ${activeBlock.number <= 1 ? "disabled" : ""}>
          ← Previous Block
        </button>
        <span style="font-size:12px; font-weight:600; color:var(--muted);">Block ${activeBlock.number} / ${totalBlocks}</span>
        <button class="uni-step-nav-btn next" id="uni-step-next">
          ${activeBlock.number >= totalBlocks ? "Review Checklist ✓" : "Next Block →"}
        </button>
      </div>
    `;
  } else {
    // Continuous Full Document View
    if (isNoteFullyUnlocked) {
      const blocksHtml = filteredBlocks.map(b => renderBlockCardHtml(b)).join("");
      contentBodyHtml = `
        <div class="uni-note-continuous-stack">
          ${blocksHtml}
        </div>
      `;
    } else {
      const openFilteredBlocks = filteredBlocks.filter(block => !block.isLocked);
      const lockedFilteredBlocks = filteredBlocks.filter(block => block.isLocked);
      const previewBlocks = lockedFilteredBlocks.slice(0, 2);

      contentBodyHtml = `
        <div class="uni-note-continuous-stack">
          ${openFilteredBlocks.length ? `
            <div class="uni-free-showcase-banner">
              <span><strong>Limited notes</strong> · ${accessibleBlocks} of ${totalBlocks} blocks available</span>
              <button type="button" class="locked-upgrade-trigger" data-course-code="${escapeHtml(courseCode)}">Unlock all notes</button>
            </div>
            ${openFilteredBlocks.map(block => renderBlockCardHtml(block)).join("")}
          ` : ""}

          <div class="uni-continuous-locked-barrier">
            <div class="uni-continuous-blurred-preview" aria-hidden="true">
              ${previewBlocks.map(block => renderBlurredBlockPreviewHtml(block)).join("")}
            </div>
            <div class="uni-continuous-lock-overlay">
              <div class="locked-shield-icon">
                <svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                  <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
                </svg>
              </div>
              <h3>Unlock Remaining ${totalBlocks - accessibleBlocks} Blocks</h3>
              <p>
                Your current access includes about ${accessPercentage}% of these study notes. A university pass unlocks all ${totalBlocks} blocks, diagrams, audio guides and other university features.
              </p>
              <div class="locked-feature-tags">
                <span class="locked-tag">✓ Full continuous notebook reading</span>
                <span class="locked-tag">✓ All ${totalBlocks} High-Yield Diagrams</span>
                <span class="locked-tag">✓ Conversational Audio Podcasts</span>
                <span class="locked-tag">✓ Self-assessment checklist</span>
              </div>
              <button type="button" class="button uni-btn locked-upgrade-trigger" data-course-code="${escapeHtml(courseCode)}" style="background:linear-gradient(135deg, #d97706, #b45309); color:#fff; font-weight:700; padding:13px 28px; font-size:15px;">
                <span>View access options</span>
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
            </div>
          </div>
        </div>
      `;
    }
  }

  // Checklist Card HTML
  const checklistHtml = checklistItems.length ? `
    <section class="uni-checklist-card" id="checklist">
      <div class="uni-checklist-header">
        <h3 class="uni-checklist-title">Self-Assessment Mastery Checklist</h3>
        <span class="uni-checklist-score-pill" id="uni-checklist-score-pill">${checkedCount} / ${checklistItems.length} Mastered</span>
      </div>
      <p style="margin:0; font-size:13.5px; color:var(--muted);">Check off each anatomical concept you are confident explaining before attempting the quiz:</p>
      <div class="uni-checklist-items">
        ${checklistItems.map((itemText, idx) => {
          const isChecked = Boolean(savedChecks[idx]);
          return `
            <div class="uni-check-row ${isChecked ? "checked" : ""}" data-check-index="${idx}" role="checkbox" aria-checked="${isChecked}" tabindex="0">
              <span class="uni-check-box">${isChecked ? "✓" : ""}</span>
              <span class="uni-check-text">${escapeHtml(itemText)}</span>
            </div>
          `;
        }).join("")}
      </div>
    </section>
  ` : "";

  // Final Practice Call to Action Card
  const practiceTitle = noteData.practiceTopic?.title || noteData.noteTitle || "Practice";
  const practiceFile = noteData.practiceTopic?.dataFile || (noteData.id?.includes("muscles") ? "data/university/anatomy/200/questions-ana201-muscles.json" : "data/university/anatomy/200/questions-ana201-bones.json");

  const siblingNote = (noteData.id === "note-ana201-ul-bones" || noteData.noteTitle?.includes("Bones"))
    ? { title: "Muscles of the Upper Limb", file: "data/university/anatomy/200/notes-ana201-ul-muscles.json", icon: "→" }
    : (noteData.id === "note-ana201-ul-muscles" || noteData.noteTitle?.includes("Muscles"))
      ? { title: "Bones of the Upper Limb", file: "data/university/anatomy/200/notes-ana201-ul-bones.json", icon: "←" }
      : null;

  const ctaCardHtml = `
    <section class="uni-note-cta-card">
      <div class="uni-note-cta-text">
        <h3>Ready to test your anatomical knowledge?</h3>
        <p>Challenge yourself with the high-yield MCQs for ${escapeHtml(practiceTitle)} in ${escapeHtml(noteData.courseCode || "ANA 201")}.</p>
      </div>
      <button class="uni-note-cta-btn" id="uni-note-start-practice">
        <span>Start Practice Quiz</span>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
      </button>
    </section>
  `;

  // Hero Card HTML
  const heroHtml = `
    <header class="uni-note-hero">
      <span class="uni-note-hero-tagline">
        <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-0-5.5H20"/><path d="M8 7h8M8 11h8M8 15h4"/></svg>
        Illustrated Notebook · ${escapeHtml(noteData.courseCode || "ANA 201")}
      </span>
      <h1 class="uni-note-hero-title">${escapeHtml(noteData.noteTitle || "Bones of the Upper Limb")}</h1>
      <p class="uni-note-hero-subtitle">${escapeHtml(noteData.subtitle || "")}</p>
      
      <div class="uni-note-hero-pills">
        <span class="uni-note-meta-pill">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
          ${totalBlocks} High-Yield Diagrams
        </span>
        <span class="uni-note-meta-pill">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/></svg>
          Audio Podcast Walkthrough
        </span>
        <span class="uni-note-meta-pill">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>
          Quick Recall Self-Tests
        </span>
      </div>

      ${siblingNote ? `
        <div style="margin-top:10px; margin-bottom:14px;">
          <button type="button" class="uni-note-switcher-btn" id="uni-note-switch-sibling" data-sibling-file="${escapeHtml(siblingNote.file)}" data-sibling-title="${escapeHtml(siblingNote.title)}" style="display:inline-flex;align-items:center;gap:6px;background:rgba(201,168,76,0.18);color:#d97706;border:1px solid rgba(201,168,76,0.4);border-radius:20px;padding:5px 14px;font-size:12px;font-weight:700;cursor:pointer;transition:all 0.18s ease;">
            <span>${siblingNote.icon} Switch to ${escapeHtml(siblingNote.title)} Notebook</span>
          </button>
        </div>
      ` : ""}

      <div class="uni-note-toolbar">
        <div class="uni-note-mode-switch" role="group" aria-label="Reading mode">
          <button type="button" class="uni-note-mode-btn ${uniNoteViewMode === "step" ? "active" : ""}" id="uni-mode-step">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
            Step-by-Step Focus
          </button>
          <button type="button" class="uni-note-mode-btn ${uniNoteViewMode === "all" ? "active" : ""}" id="uni-mode-all">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
            Continuous Reading
          </button>
        </div>

        <div class="uni-note-quick-triggers">
          <button type="button" class="uni-note-tool-btn ${uniNoteGlossaryOpen ? "active" : ""}" id="uni-glossary-toggle">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
            <span>Glossary (${noteData.glossary ? noteData.glossary.length : 8})</span>
          </button>
          <button type="button" class="uni-note-tool-btn" id="uni-toolbar-checklist-btn">
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            <span>Checklist</span>
          </button>
        </div>
      </div>
    </header>
  `;

  const isFinalStep = uniNoteViewMode === "step" ? (activeBlock.number >= totalBlocks) : true;

  const noteContainerHtml = `
    <div class="uni-note-container">
      ${heroHtml}
      ${glossaryHtml}
      <div class="uni-note-filter-bar">
        ${filterPillsHtml}
      </div>
      ${contentBodyHtml}
      ${isFinalStep ? checklistHtml : ""}
      ${isFinalStep ? ctaCardHtml : ""}
    </div>
  `;

  app.innerHTML = uniShell(noteContainerHtml, breadcrumbs);
  bindShell();
  bindUniCrumbs(breadcrumbs);
  if (uniNoteViewMode === "step" && activeBlock && (isNoteFullyUnlocked || unlockedNoteBlockIds.has(String(activeBlock.id)))) {
    recordStudyTaskActivity("note_block_read", `${courseCode}:${uniNoteFile || "note"}:${activeBlock.id}`);
  }

  // Bind Mode Toggle
  document.querySelector("#uni-mode-step")?.addEventListener("click", () => {
    uniNoteViewMode = "step";
    render();
  });
  document.querySelector("#uni-mode-all")?.addEventListener("click", () => {
    uniNoteViewMode = "all";
    render();
  });

  // Bind Glossary Toggle
  document.querySelector("#uni-glossary-toggle")?.addEventListener("click", () => {
    uniNoteGlossaryOpen = !uniNoteGlossaryOpen;
    render();
  });
  document.querySelector("#uni-glossary-close-btn")?.addEventListener("click", () => {
    uniNoteGlossaryOpen = false;
    render();
  });

  // Bind Category Filters
  document.querySelectorAll("[data-category-filter]").forEach(btn => {
    btn.addEventListener("click", () => {
      const cat = btn.dataset.categoryFilter;
      uniNoteCategoryFilter = cat;
      if (uniNoteViewMode === "step" && cat !== "all") {
        const firstInCat = allBlocks.find(b => b.category === cat);
        if (firstInCat) uniNoteActiveBlock = firstInCat.number;
      }
      render();
    });
  });

  // Bind Step Selector dropdown
  document.querySelector("#uni-block-step-selector")?.addEventListener("change", (e) => {
    uniNoteActiveBlock = Number(e.target.value) || 1;
    stopUniNoteAudio();
    render();
  });

  // Bind Step Prev / Next
  document.querySelector("#uni-step-prev")?.addEventListener("click", () => {
    if (uniNoteActiveBlock > 1) {
      uniNoteActiveBlock -= 1;
      stopUniNoteAudio();
      window.scrollTo({ top: 200, behavior: "smooth" });
      render();
    }
  });

  document.querySelector("#uni-step-next")?.addEventListener("click", () => {
    if (!isNoteFullyUnlocked && activeBlock.number === 1) {
      uniNoteActiveBlock = 2;
      stopUniNoteAudio();
      window.scrollTo({ top: 200, behavior: "smooth" });
      render();
      return;
    }
    if (uniNoteActiveBlock < totalBlocks) {
      uniNoteActiveBlock += 1;
      stopUniNoteAudio();
      window.scrollTo({ top: 200, behavior: "smooth" });
      render();
    } else {
      document.querySelector("#checklist")?.scrollIntoView({ behavior: "smooth" });
    }
  });

  // Bind Return to Free Block button
  document.querySelector("#uni-return-free-block")?.addEventListener("click", () => {
    uniNoteActiveBlock = 1;
    stopUniNoteAudio();
    window.scrollTo({ top: 200, behavior: "smooth" });
    render();
  });

  // Bind all Locked Upgrade Triggers
  document.querySelectorAll(".locked-upgrade-trigger").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const cCode = btn.dataset.courseCode || courseCode;
      api.logMonetizationEvent(authToken, "upgrade_screen_viewed", { trigger: "locked_notebook_block", course: cCode }).catch(() => {});
      showUpgradeModal({ trigger: "locked_notebook_block", courseCode: cCode });
    });
  });

  // Bind Audio Play / Stop buttons
  document.querySelectorAll("[data-audio-block-id]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e?.stopPropagation?.();
      const blockId = btn.dataset.audioBlockId;
      const textToSpeak = btn.dataset.audioText || "";
      if (!isNoteFullyUnlocked && !unlockedNoteBlockIds.has(String(blockId))) {
        showToast("🔒 Audio guide for this block is included with the university pass.");
        api.logMonetizationEvent(authToken, "locked_podcast_tapped", { course: courseCode, block: blockId }).catch(() => {});
        showUpgradeModal({ trigger: "locked_notebook_podcast", courseCode });
        return;
      }
      if (uniNotePlayingBlockId !== blockId) {
        recordStudyTaskActivity("audio_played", `${courseCode}:${blockId}`);
        recordStudyTaskActivity("note_block_read", `${courseCode}:${uniNoteFile || "note"}:${blockId}`);
      }
      toggleUniNoteAudio(blockId, textToSpeak);
    });
  });

  // Bind Audio Speed cycle (1x -> 1.25x -> 1.5x -> 1x)
  document.querySelectorAll("[data-audio-speed-toggle]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e?.stopPropagation?.();
      if (uniNoteSpeechRate === 1.0) uniNoteSpeechRate = 1.25;
      else if (uniNoteSpeechRate === 1.25) uniNoteSpeechRate = 1.5;
      else uniNoteSpeechRate = 1.0;
      showToast(`Audio speed: ${uniNoteSpeechRate}x`);
      render();
    });
  });

  // Bind Quick Recall Reveal buttons
  document.querySelectorAll("[data-recall-toggle]").forEach(btn => {
    btn.addEventListener("click", () => {
      const blockId = btn.dataset.recallToggle;
      if (!isNoteFullyUnlocked && !unlockedNoteBlockIds.has(String(blockId))) {
        showToast("🔒 Recall guide for this block is included with the university pass.");
        api.logMonetizationEvent(authToken, "locked_recall_tapped", { course: courseCode, block: blockId }).catch(() => {});
        showUpgradeModal({ trigger: "locked_recall_guide", courseCode });
        return;
      }
      uniNoteRevealedMap[blockId] = !uniNoteRevealedMap[blockId];
      if (uniNoteRevealedMap[blockId]) {
        recordStudyTaskActivity("recall_checked", `${courseCode}:${blockId}`);
        recordStudyTaskActivity("note_block_read", `${courseCode}:${uniNoteFile || "note"}:${blockId}`);
      }
      render();
    });
  });

  // Bind Diagram Lightbox Triggers
  document.querySelectorAll("[data-diagram-src]").forEach(frame => {
    frame.addEventListener("click", () => {
      const src = frame.dataset.diagramSrc;
      const title = frame.dataset.diagramTitle || "Anatomical Diagram";
      if (src) showDiagramLightbox(src, title);
    });
  });

  // Bind Checklist interactive rows
  document.querySelectorAll(".uni-check-row").forEach(row => {
    const handleCheck = () => {
      const idx = row.dataset.checkIndex;
      savedChecks[idx] = !savedChecks[idx];
      try { localStorage.setItem(checklistKey, JSON.stringify(savedChecks)); } catch {}
      const newCheckedCount = checklistItems.filter((_, i) => Boolean(savedChecks[i])).length;
      row.classList.toggle("checked", Boolean(savedChecks[idx]));
      row.setAttribute("aria-checked", String(Boolean(savedChecks[idx])));
      const box = row.querySelector(".uni-check-box");
      if (box) box.textContent = savedChecks[idx] ? "✓" : "";
      const pill = document.querySelector("#uni-checklist-score-pill");
      if (pill) pill.textContent = `${newCheckedCount} / ${checklistItems.length} Mastered`;
      if (newCheckedCount === checklistItems.length) {
        showToast("🎉 Excellent! All 7 checklist competencies mastered!");
      }
    };
    row.addEventListener("click", handleCheck);
    row.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleCheck();
      }
    });
  });

  // Bind Podcast Transcript Toggle
  document.querySelectorAll("[data-transcript-toggle]").forEach(btn => {
    const toggle = (e) => {
      e?.stopPropagation?.();
      const blockId = btn.dataset.transcriptToggle;
      if (!isNoteFullyUnlocked && !unlockedNoteBlockIds.has(String(blockId))) {
        showToast("🔒 Transcript for this block is included with the university pass.");
        showUpgradeModal({ trigger: "locked_podcast_transcript", courseCode });
        return;
      }
      uniNoteTranscriptOpenMap[blockId] = !uniNoteTranscriptOpenMap[blockId];
      render();
    };
    btn.addEventListener("click", toggle);
    btn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggle(e);
      }
    });
  });

  // Bind Toolbar Checklist button
  document.querySelector("#uni-toolbar-checklist-btn")?.addEventListener("click", () => {
    if (uniNoteViewMode === "step" && uniNoteActiveBlock < totalBlocks) {
      uniNoteActiveBlock = totalBlocks;
      render();
    }
    setTimeout(() => {
      document.querySelector("#checklist")?.scrollIntoView({ behavior: "smooth" });
    }, 40);
  });

  // Bind Practice CTA
  document.querySelector("#uni-note-start-practice")?.addEventListener("click", () => {
    stopUniNoteAudio();
    const pTitle = noteData.practiceTopic?.title || noteData.noteTitle || "Practice";
    const pFile = noteData.practiceTopic?.dataFile || (noteData.id?.includes("muscles") ? "data/university/anatomy/200/questions-ana201-muscles.json" : "data/university/anatomy/200/questions-ana201-bones.json");
    const courseCode = noteData.courseCode || "ANA 201";
    const noteId = String(noteData.id || "");
    const courseToken = topicSlug(courseCode).replace(/-/g, "");
    const prefix = `note-${courseToken}-`;
    const topicId = noteId.startsWith(prefix) ? noteId.slice(prefix.length) : null;
    showTopicConfigModal(courseCode, pTitle, pFile, topicId);
  });

  // Bind Sibling Note Switcher
  document.querySelector("#uni-note-switch-sibling")?.addEventListener("click", function() {
    stopUniNoteAudio();
    uniNoteFile = this.dataset.siblingFile;
    uniNoteTitle = this.dataset.siblingTitle;
    uniNoteActiveBlock = 1;
    uniNoteRevealedMap = {};
    uniNoteTranscriptOpenMap = {};
    window.scrollTo({ top: 0, behavior: "smooth" });
    render();
  });
}


function openAvatarPickerModal(onUpdated) {
  document.querySelector("#avatar-picker-backdrop")?.remove();
  let selectedPersona = "all";
  let selectedGender = (profile?.gender || currentUser?.gender || "all").toLowerCase();
  if (selectedGender !== "male" && selectedGender !== "female") selectedGender = "all";
  let activeAvatarId = profile?.avatar || "varsity-male";

  const backdrop = document.createElement("div");
  backdrop.id = "avatar-picker-backdrop";
  backdrop.className = "avatar-picker-backdrop";

  const renderModalContent = () => {
    let filtered = AVATAR_PRESETS;
    if (selectedGender !== "all") {
      filtered = filtered.filter(a => a.gender === selectedGender);
    }
    if (selectedPersona !== "all") {
      filtered = filtered.filter(a => a.persona.toLowerCase() === selectedPersona.toLowerCase());
    }

    const tabs = [
      { id: "all", label: "All Personas" },
      { id: "Varsity", label: "Varsity" },
      { id: "Scholar", label: "Reading" },
      { id: "Focus", label: "Focus" },
      { id: "Pre-Med", label: "Pre-Med" },
      { id: "Modest", label: "Modest" }
    ];

    const tabsHtml = tabs.map(t => {
      const isActive = selectedPersona.toLowerCase() === t.id.toLowerCase();
      return `<button type="button" class="avatar-filter-btn ${isActive ? "active" : ""}" data-tab="${t.id}"><span>${escapeHtml(t.label)}</span></button>`;
    }).join("");

    const cardsHtml = filtered.length ? filtered.map(a => {
      const isSelected = activeAvatarId === a.id;
      return `
        <div class="avatar-card ${isSelected ? "selected" : ""}" data-avatar-id="${a.id}" role="button" tabindex="0">
          <div class="avatar-card-img-wrap">
            <img src="${a.file}" alt="${escapeHtml(a.name)}" class="avatar-card-img" loading="lazy">
          </div>
          <span class="avatar-card-check">✓</span>
          <span class="avatar-card-label">${escapeHtml(a.name)}</span>
          <span class="avatar-card-persona">${escapeHtml(a.persona)} · ${a.gender === "female" ? "♀ Female" : "♂ Male"}</span>
        </div>
      `;
    }).join("") : `<div class="empty" style="grid-column: 1 / -1; padding: 28px 16px; text-align: center; color: var(--muted); font-size: 13px;">No avatars match this filter combination. Try selecting "All Personas" or "All".</div>`;

    backdrop.innerHTML = `
      <div class="avatar-picker-modal" role="dialog" aria-modal="true" aria-labelledby="avatar-picker-title">
        <div class="avatar-picker-header">
          <div>
            <span class="uni-topic-modal-code">Personalize</span>
            <h2 id="avatar-picker-title" style="margin:4px 0 0; font-size:20px; font-weight:800; color:#0C2518;">Choose Your Avatar</h2>
          </div>
          <button class="uni-topic-config-close" id="avatar-picker-close" aria-label="Close dialog">✕</button>
        </div>
        <p style="margin:0; font-size:13px; color:var(--muted); line-height:1.5;">Select a character that reflects your study persona. Your avatar displays on your profile, topbar, and leaderboards.</p>

        <div style="display:flex; flex-direction:column; gap:10px;">
          <div class="avatar-gender-pills">
            <button type="button" class="avatar-gender-pill ${selectedGender === "all" ? "active" : ""}" data-avatar-gender="all">All (${AVATAR_PRESETS.length})</button>
            <button type="button" class="avatar-gender-pill ${selectedGender === "male" ? "active" : ""}" data-avatar-gender="male">♂ Male (${AVATAR_PRESETS.filter(a => a.gender === "male").length})</button>
            <button type="button" class="avatar-gender-pill ${selectedGender === "female" ? "active" : ""}" data-avatar-gender="female">♀ Female (${AVATAR_PRESETS.filter(a => a.gender === "female").length})</button>
          </div>

          <div class="avatar-filter-tabs">
            ${tabsHtml}
          </div>
        </div>

        <div class="avatar-grid">
          ${cardsHtml}
        </div>

        <div class="avatar-picker-footer">
          <button type="button" class="button outline" id="avatar-revert-monogram">Initials Only</button>
          <button type="button" class="button accent" id="avatar-picker-save">Done</button>
        </div>
      </div>
    `;

    backdrop.querySelector("#avatar-picker-close")?.addEventListener("click", () => backdrop.remove());
    backdrop.querySelector("#avatar-picker-save")?.addEventListener("click", () => backdrop.remove());

    backdrop.querySelectorAll("[data-avatar-gender]").forEach(pill => {
      pill.addEventListener("click", () => {
        selectedGender = pill.dataset.avatarGender;
        renderModalContent();
      });
    });

    backdrop.querySelectorAll("[data-tab]").forEach(tab => {
      tab.addEventListener("click", () => {
        selectedPersona = tab.dataset.tab;
        renderModalContent();
      });
    });

    backdrop.querySelectorAll("[data-avatar-id]").forEach(card => {
      const pick = async () => {
        const id = card.dataset.avatarId;
        const match = AVATAR_PRESETS.find(p => p.id === id);
        activeAvatarId = id;
        profile.avatar = id;
        if (match?.gender) {
          profile.gender = match.gender;
          if (currentUser) currentUser.gender = match.gender;
        }
        await put("profile", profile);
        if (authToken) {
          api.updateAvatar(authToken, id, profile.gender).catch(() => {});
        }
        showToast("Avatar updated! ✨");
        renderModalContent();
        onUpdated?.();
      };
      card.addEventListener("click", pick);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          pick();
        }
      });
    });

    backdrop.querySelector("#avatar-revert-monogram")?.addEventListener("click", async () => {
      profile.avatar = "";
      activeAvatarId = "";
      await put("profile", profile);
      if (authToken) {
        api.updateAvatar(authToken, "").catch(() => {});
      }
      showToast("Reverted to monogram initials");
      backdrop.remove();
      onUpdated?.();
    });
  };

  renderModalContent();
  document.body.appendChild(backdrop);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) backdrop.remove();
  });
}

