const API_URL = (window.SEOMTORCH_CONFIG?.API_URL || "http://127.0.0.1:8000/api").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status = 0, fields = null) { super(message); this.status = status; this.fields = fields; }
}

async function request(path, { token, method = "GET", body, signal, timeoutMs } = {}) {
  const timeoutController = timeoutMs ? new AbortController() : null;
  const forwardAbort = () => timeoutController?.abort();
  if (timeoutController && signal) {
    if (signal.aborted) timeoutController.abort();
    else signal.addEventListener("abort", forwardAbort, { once: true });
  }
  const requestSignal = timeoutController?.signal || signal;
  const timeout = timeoutController ? setTimeout(() => timeoutController.abort(), timeoutMs) : null;
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, { method, cache: "no-store", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Token ${token}` } : {}) }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}), ...(requestSignal ? { signal: requestSignal } : {}) });
  } catch (error) {
    if (error?.name === "AbortError") throw new ApiError(timeoutMs ? "This request took too long. Please try again." : "The server took too long to prepare this session. Please try again.");
    throw new ApiError("The server could not be reached. Check your connection and try again.");
  } finally {
    clearTimeout(timeout);
    if (timeoutController && signal) signal.removeEventListener("abort", forwardAbort);
  }
  const data = response.status === 204 ? null : await response.json().catch(() => ({}));
  if (!response.ok) {
    if (token && response.status === 401) window.dispatchEvent(new CustomEvent("seomtorch-auth-expired", { detail: { token } }));
    if (token && data?.code === "email_verification_required") window.dispatchEvent(new CustomEvent("seomtorch-email-required", { detail: { token } }));
    const baseMessage = data?.non_field_errors?.[0] || data?.detail || Object.values(data || {}).flat()[0] || "The request could not be completed.";
    const message = data?.reference ? `${baseMessage} Reference: ${data.reference}` : baseMessage;
    throw new ApiError(String(message), response.status, data);
  }
  return data;
}

export const api = {
  register: body => request("/auth/register/", { method: "POST", body }),
  login: body => request("/auth/login/", { method: "POST", body }),
  requestEmailCode: (token, browser_key) => request("/auth/email/request/", { token, method: "POST", body: { browser_key }, timeoutMs: 20000 }),
  resendEmailCode: (challenge_id, browser_key) => request("/auth/email/resend/", { method: "POST", body: { challenge_id, browser_key }, timeoutMs: 20000 }),
  verifyEmailCode: (challenge_id, code, browser_key) => request("/auth/email/verify/", { method: "POST", body: { challenge_id, code, browser_key }, timeoutMs: 20000 }),
  me: token => request("/auth/me/", { token }),
  accountSecurity: token => request("/auth/security/", { token, timeoutMs: 15000 }),
  requestEmailChange: (token, body) => request("/auth/email/change/request/", { token, method: "POST", body, timeoutMs: 30000 }),
  resendEmailChange: (token, body) => request("/auth/email/change/resend/", { token, method: "POST", body, timeoutMs: 30000 }),
  confirmEmailChange: (token, body) => request("/auth/email/change/confirm/", { token, method: "POST", body, timeoutMs: 30000 }),
  cancelEmailChange: (token, body) => request("/auth/email/change/cancel/", { token, method: "POST", body, timeoutMs: 15000 }),
  changePassword: (token, body) => request("/auth/change-password/", { token, method: "POST", body }),
  logout: token => request("/auth/logout/", { token, method: "POST" }),
  startSession: (token, body, options = {}) => request("/sessions/", { ...options, token, method: "POST", body }),
  beginSession: (token, id) => request(`/sessions/${id}/begin/`, { token, method: "POST", body: {} }),
  universityContent: (token, path) => request(`/content/university/?path=${encodeURIComponent(path)}`, { token }),
  completeSession: (token, id) => request(`/sessions/${id}/complete/`, { token, method: "POST" }),
  syncAttempt: (token, body) => request("/attempts/", { token, method: "POST", body }),
  syncAttemptsBulk: (token, body) => request("/attempts/bulk/", { token, method: "POST", body }),
  attempts: token => request("/attempts/", { token }),
  progress: token => request("/progress/", { token }),
  bookmarks: token => request("/bookmarks/", { token }),
  addBookmark: (token, question_id) => request("/bookmarks/", { token, method: "POST", body: { question_id } }),
  removeBookmark: (token, question_id) => request("/bookmarks/", { token, method: "DELETE", body: { question_id } }),
  // Question comments
  questionComments: (token, questionId) => request(`/questions/${questionId}/comments/`, { token }),
  addComment: (token, questionId, text) => request(`/questions/${questionId}/comments/`, { token, method: "POST", body: { text } }),
  // Question flagging/reporting
  reportQuestion: (token, questionId, reason, details) => request(`/questions/${questionId}/report/`, { token, method: "POST", body: { reason, details } }),
  // Daily sprint
  dailySprint: token => request("/daily-sprint/", { token, method: "POST" }),
  dailyTasks: (token, track = "") => request(`/daily-tasks/${track ? `?track=${encodeURIComponent(track)}` : ""}`, { token }),
  recordDailyTaskEvent: (token, body) => request("/daily-tasks/event/", { token, method: "POST", body }),
  achievements: token => request("/achievements/", { token }),
  markBadgesSeen: (token, codes) => request("/achievements/", { token, method: "POST", body: { codes } }),
  lookupStudent: (token, publicId) => request(`/students/lookup/?id=${encodeURIComponent(publicId)}`, { token }),
  challenges: token => request("/challenges/", { token }),
  challengeCatalog: token => request("/challenges/catalog/", { token }),
  createChallenge: (token, body) => request("/challenges/", { token, method: "POST", body }),
  challenge: (token, id) => request(`/challenges/${id}/`, { token }),
  removeChallenge: (token, id) => request(`/challenges/${id}/`, { token, method: "DELETE" }),
  respondChallenge: (token, id, response) => request(`/challenges/${id}/respond/`, { token, method: "POST", body: { response } }),
  startChallenge: (token, id) => request(`/challenges/${id}/start/`, { token, method: "POST", body: {} }),
  // Segmentation
  switchMode: (token, mode) => request("/auth/switch-mode/", { token, method: "POST", body: { mode } }),
  saveAspirantProfile: (token, body) => request("/auth/aspirant-profile/", { token, method: "POST", body }),
  saveUniversityProfile: (token, body) => request("/auth/university-profile/", { token, method: "POST", body }),
  // Contacts & friends
  updatePhone: (token, phone_number) => request("/auth/update-phone/", { token, method: "POST", body: { phone_number } }),
  updateAvatar: (token, avatarOrData, gender) => {
    const body = typeof avatarOrData === "object" && avatarOrData !== null
      ? avatarOrData
      : { avatar: avatarOrData, ...(gender !== undefined ? { gender } : {}) };
    return request("/auth/update-avatar/", { token, method: "POST", body });
  },
  matchContacts: (token, phones, emails) => request("/auth/contacts/match/", { token, method: "POST", body: { phones, emails } }),
  // Community / Buddies
  followUser: (token, public_id) => request("/community/follow/", { token, method: "POST", body: { public_id } }),
  unfollowUser: (token, public_id) => request("/community/unfollow/", { token, method: "POST", body: { public_id } }),
  communityNetwork: token => request("/community/network/", { token }),
  communityLeaderboard: token => request("/community/leaderboard/", { token }),
  communitySearch: (token, query) => request(`/community/search/?q=${encodeURIComponent(query)}`, { token }),
  communitySuggestions: token => request("/community/search/?suggested=1", { token }),
  // Private buddy conversations
  readBuddyMessages: (token, id, message_ids, options = {}) => request(`/community/messages/${encodeURIComponent(id)}/read/`, { ...options, token, method: "POST", body: { message_ids } }),
  buddyInbox: (token, options = {}) => request("/community/inbox/", { ...options, token }),
  buddyMessages: (token, id, cursor = {}, options = {}) => request(`/community/messages/${encodeURIComponent(id)}/?${new URLSearchParams(cursor)}`, { ...options, token }),
  sendBuddyMessage: (token, id, body, options = {}) => request(`/community/messages/${encodeURIComponent(id)}/`, { ...options, token, method: "POST", body }),
  reportBuddyMessage: (token, id, reason) => request(`/community/message-reports/${id}/`, { token, method: "POST", body: { reason }, timeoutMs: 60000 }),
  blockedBuddies: token => request("/community/blocks/", { token }),
  blockBuddy: (token, public_id) => request("/community/blocks/", { token, method: "POST", body: { public_id } }),
  unblockBuddy: (token, id) => request(`/community/blocks/${encodeURIComponent(id)}/`, { token, method: "DELETE" }),
  feedback: token => request("/community/feedback/", { token }),
  claimFeedbackPrompt: (token, session_id) => request("/community/feedback-prompt/", { token, method: "POST", body: { session_id }, timeoutMs: 30000 }),
  submitFeedback: (token, body) => request("/community/feedback/", { token, method: "POST", body, timeoutMs: 60000 }),
  // Monetization & Subscriptions
  subscriptionConfig: token => request("/subscriptions/config/", { token }),
  validateDiscountCode: (token, body) => request("/subscriptions/validate-code/", { token, method: "POST", body }),
  initPayment: (token, body) => request("/subscriptions/initialize/", { token, method: "POST", body }),
  verifyPayment: (token, reference) => request("/subscriptions/verify/", { token, method: "POST", body: { reference } }),
  myAccess: token => request("/subscriptions/my-access/", { token }),
  logMonetizationEvent: (token, event_name, metadata) => request("/subscriptions/events/", { token, method: "POST", body: { event_name, metadata } }),
};
