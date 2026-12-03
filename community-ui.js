// Presentation only. Account permissions and message access are enforced by Django.
export function communityPage({ net, leaderboard, tab, query, results, suggestions = [], findFilter = "all", myDepartment = "", myUniversity = "", searching, loading, error, myId, unread, hasPhone, university = false, canPickContacts = false, escapeHtml: e, getAvatarSrc, buddyInitials }) {
  const count = net.counts || {};
  const number = value => Math.max(0, Number(value) || 0).toLocaleString();
  const avatar = student => {
    const source = getAvatarSrc(student.avatar);
    return `<span class="circle-avatar">${source ? `<img src="${e(source)}" alt="" data-fallback-display="grid"><span style="display:none">${e(buddyInitials(student.username))}</span>` : `<span>${e(buddyInitials(student.username))}</span>`}</span>`;
  };
  const empty = (title, text, action = "") => `<div class="circle-empty"><span class="circle-empty-mark" aria-hidden="true"><i></i><i></i></span><h2>${title}</h2><p>${text}</p>${action}</div>`;
  const findButton = '<button type="button" class="button" data-community-tab="find">Find a classmate</button>';
  const menu = student => `<details class="circle-row-menu"><summary aria-label="More options for ${e(student.username)}">···</summary><div><button type="button" data-unfollow-student="${e(student.public_id)}" data-student-name="${e(student.username)}">Unfollow</button><button type="button" data-block-buddy="${e(student.public_id)}" data-student-name="${e(student.username)}">Block account</button></div></details>`;
  const row = (student, context = "") => {
    const mutual = student.is_mutual || student.follow_state === "mutual" || context === "buddies";
    const state = student.follow_state;
    let actions;
    if (student.is_self || state === "self") actions = '<span class="circle-you">You</span>';
    else if (mutual) actions = `<button type="button" class="button small" data-message-buddy="${e(student.public_id)}" data-student-name="${e(student.username)}">Message</button><button type="button" class="button outline small circle-challenge-person" data-challenge-buddy="${e(student.public_id)}" data-buddy-name="${e(student.username)}" aria-label="Challenge ${e(student.username)}">Challenge</button>${menu(student)}`;
    else if (context === "following" || state === "following") actions = `<button type="button" class="button outline small" data-unfollow-student="${e(student.public_id)}" data-student-name="${e(student.username)}">Following ✓</button>`;
    else actions = `<button type="button" class="button small" data-follow-student="${e(student.public_id)}" data-student-name="${e(student.username)}">${context === "followers" || state === "followed_by" ? "Follow back" : "Follow"}</button>`;
    return `<article class="circle-person">${avatar(student)}<div class="circle-person-copy"><h3>${e(student.username)}</h3><p><span>${e(student.public_id)}</span><span>Level ${number(student.level || 1)}</span>${mutual && student.streak ? `<span>${number(student.streak)}-day streak</span>` : ""}</p></div><div class="circle-person-actions">${actions}</div></article>`;
  };
  const buddiesTabCard = student => {
    const isOnline = Boolean(student.is_online ?? student.active_today);
    const focusLabel = student.study_focus
      ? e(student.study_focus)
      : student.streak
        ? `${number(student.streak)}-day streak · Level ${number(student.level || 1)}`
        : `Level ${number(student.level || 1)}`;
    return `<article class="circle-buddy-card"><div class="circle-buddy-top">${avatar(student)}<div class="circle-buddy-ident"><h3>${e(student.username)}</h3><span class="circle-buddy-status${isOnline ? " is-online" : ""}"><i aria-hidden="true"></i>${isOnline ? "online" : "offline"}</span></div><div class="circle-buddy-tools"><button type="button" class="circle-icon-msg" data-message-buddy="${e(student.public_id)}" data-student-name="${e(student.username)}" title="Message ${e(student.username)}" aria-label="Message ${e(student.username)}"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg></button>${menu(student)}</div></div><p class="circle-buddy-focus">${focusLabel}</p><button type="button" class="button outline small circle-challenge-person circle-buddy-challenge-btn" data-challenge-buddy="${e(student.public_id)}" data-buddy-name="${e(student.username)}" aria-label="Challenge ${e(student.username)}">Challenge</button></article>`;
  };
  const findCard = student => {
    const mutual = student.is_mutual || student.follow_state === "mutual";
    const state = student.follow_state || (mutual ? "mutual" : "none");
    const isOnline = Boolean(student.is_online ?? student.active_today);
    const focusLabel = student.study_focus
      ? e(student.study_focus)
      : `Level ${number(student.level || 1)}`;
    let actions;
    if (student.is_self || state === "self") actions = '<span class="circle-you">You</span>';
    else if (mutual) actions = `<button type="button" class="button small find-primary-btn" data-message-buddy="${e(student.public_id)}" data-student-name="${e(student.username)}">Message</button><button type="button" class="button outline small" data-challenge-buddy="${e(student.public_id)}" data-buddy-name="${e(student.username)}">Challenge</button>`;
    else if (state === "following") actions = `<button type="button" class="button outline small find-full-btn" data-unfollow-student="${e(student.public_id)}" data-student-name="${e(student.username)}">Following ✓</button>`;
    else if (state === "followed_by") actions = `<button type="button" class="button small find-full-btn" data-follow-student="${e(student.public_id)}" data-student-name="${e(student.username)}">Follow Back</button>`;
    else actions = `<button type="button" class="button outline small find-full-btn" data-follow-student="${e(student.public_id)}" data-student-name="${e(student.username)}">Follow</button>`;

    return `<article class="circle-find-card">
      <div class="circle-find-card-head">
        ${avatar(student)}
        <div class="circle-find-ident">
          <h3>${e(student.username)}</h3>
          <span class="circle-buddy-status${isOnline ? " is-online" : ""}"><i aria-hidden="true"></i>${isOnline ? "online" : "offline"}</span>
        </div>
        <span class="find-id-badge">${e(student.public_id)}</span>
      </div>
      <div class="circle-find-meta">
        <span class="find-topic-chip">${focusLabel}</span>
        ${student.university_name ? `<p class="find-meta-row"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg><span>${e(student.university_name)}</span></p>` : ""}
        <p class="find-meta-row">
          <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>
          <span>${student.streak ? `${number(student.streak)}-day streak` : `Level ${number(student.level || 1)}`}</span>
          ${mutual ? '<strong class="find-mutual-tag">Mutual buddies</strong>' : ""}
        </p>
      </div>
      <div class="circle-find-actions">${actions}</div>
    </article>`;
  };
  const selected = ["followers", "following"].includes(tab) ? "connections" : tab;
  const navigation = [
    ["buddies", "My buddies", ""],
    ["messages", "Messages", unread || ""],
    ["find", "Find people", ""],
    ["connections", "Connections", ""],
    ["leaderboard", "Study board", ""],
  ];
  let body = "";
  if (tab === "messages") {
    body = '<div id="buddy-messenger" class="buddy-messenger" aria-label="Buddy messages"></div>';
  } else if (tab === "find") {
    const rawList = query ? results : suggestions;
    const deptNeedle = String(myDepartment || "").trim().toLowerCase();
    const uniNeedle = String(myUniversity || "").trim().toLowerCase();
    const filteredList = (rawList || []).filter(student => {
      if (findFilter === "active") return Boolean(student.is_online ?? student.active_today);
      if (findFilter === "course") {
        if (!deptNeedle) return true;
        return `${student.department || ""} ${student.study_focus || ""}`.toLowerCase().includes(deptNeedle);
      }
      if (findFilter === "university") {
        if (uniNeedle) return String(student.university_name || "").toLowerCase().includes(uniNeedle);
        return Boolean(student.university_name);
      }
      return true;
    });
    const filterButtons = [
      ["all", "All"],
      ["course", "Same Course"],
      ["university", "Same University"],
      ["active", "Active Today"],
    ].map(([key, label]) => `<button type="button" class="circle-find-filter-pill" data-find-filter="${key}" aria-pressed="${findFilter === key ? "true" : "false"}">${label}</button>`).join("");

    const resultsMarkup = filteredList.length
      ? `<div class="circle-find-grid">${filteredList.map(findCard).join("")}</div>`
      : searching
        ? `<div class="circle-find-grid">${Array.from({ length: 3 }, () => '<div class="sk-card"><span class="sk-bone sk-circle"></span><span class="sk-bone sk-line md"></span><span class="sk-bone sk-line sm"></span></div>').join("")}</div>`
        : query
          ? `<p class="circle-search-note">No matches for “${e(query)}”. Check the ID or try their username.</p>`
          : findFilter !== "all"
            ? '<p class="circle-search-note">No students match this filter yet. Try switching back to All or searching by username or Student ID.</p>'
            : '<p class="circle-search-note">Search by username or Student ID to connect with classmates.</p>';

    body = `<div class="circle-discovery">
      <section class="circle-find-main">
        <div class="circle-section-head"><h2>Who do you study with?</h2></div>
        <form id="form-community-search" class="circle-search-form">
          <div class="circle-search-input-wrap">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <label class="sr-only" for="input-community-search">Search by username, Student ID, or course</label>
            <input type="search" id="input-community-search" placeholder="Search by username, Student ID, or course..." value="${e(query)}" minlength="2" maxlength="100" required autocomplete="off">
          </div>
          <button class="button" type="submit" ${searching ? "disabled" : ""}>${searching ? "Searching…" : "Search"}</button>
        </form>
        <div class="circle-find-filters" role="group" aria-label="Filter classmates">${filterButtons}</div>
        <p class="circle-find-privacy">Email addresses and phone numbers are not searchable.</p>
        <div aria-live="polite">${resultsMarkup}</div>
      </section>
      <aside class="circle-how circle-find-aside">
        <div class="find-aside-card">
          <h3>Share Your ID</h3>
          <div class="find-id-row">
            <div><span>Your Student ID is</span><strong>${e(myId)}</strong></div>
            <button type="button" class="find-copy-chip" data-copy-id-trigger title="Copy your Student ID">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              Copy ID
            </button>
          </div>
          <button type="button" class="button outline small find-aside-invite" data-share-invite-trigger>+ Invite a friend</button>
        </div>
        <div class="find-aside-card">
          <div class="find-aside-row">
            <h3>Contact Discovery</h3>
            <span class="chat-toggle-track is-on" aria-hidden="true"></span>
          </div>
          <p>Follow each other to become buddies. Find your classmates.</p>
          ${!hasPhone ? '<form id="form-link-phone" class="circle-phone-form"><label for="input-link-phone">Your phone number</label><input type="tel" id="input-link-phone" placeholder="+234…" required><button class="button outline small" type="submit">Link number</button><p id="phone-link-error" class="auth-error"></p></form>' : ""}
          ${canPickContacts ? '<button type="button" class="button outline small find-aside-invite" id="btn-scan-contacts">Choose contacts to check</button>' : ""}
        </div>
        <div class="find-aside-card">
          <h3>Privacy &amp; Settings</h3>
          <div class="find-aside-links">
            <button class="circle-text-button" type="button" data-manage-blocks>Manage blocked accounts</button>
            <button class="circle-text-button" type="button" data-open-feedback>Tell the Seomtorch team →</button>
          </div>
        </div>
      </aside>
    </div>`;
  } else if (selected === "connections") {
    const kind = tab === "following" ? "following" : "followers";
    const people = net[kind] || [];
    body = `<div class="circle-section-head"><h2>Your connections</h2><p>Follow back people you know. Only mutual follows become buddies.</p></div><div class="circle-segment"><button type="button" data-community-tab="followers" aria-pressed="${kind === "followers"}">Followers <span>${number(count.followers)}</span></button><button type="button" data-community-tab="following" aria-pressed="${kind === "following"}">Following <span>${number(count.following)}</span></button></div>${people.length ? `<div class="circle-people">${people.map(student => row(student, kind)).join("")}</div>` : empty(kind === "followers" ? "No followers yet." : "You’re not following anyone yet.", kind === "followers" ? "Share your Student ID with a classmate. People who follow you will appear here." : "Find someone you know and follow their profile.", findButton)}<button class="circle-text-button" type="button" data-manage-blocks>Manage blocked accounts</button>`;
  } else if (tab === "leaderboard") {
    body = `<div class="circle-section-head"><h2>Consistency, in good company.</h2><p>A private view of the XP you and your buddies have earned. It is a record of practice, not a measure of ability.</p></div>${leaderboard.length > 1 ? `<div class="circle-board"><div class="circle-board-label"><span>Your study circle</span><span>Total XP</span></div>${leaderboard.map((student, index) => `<article class="circle-board-row ${student.is_you ? "is-you" : ""}"><span class="circle-position">${index + 1}</span>${avatar(student)}<div><strong>${e(student.username)}${student.is_you ? ' <small>You</small>' : ""}</strong><p>Level ${number(student.level || 1)}${student.streak ? ` · ${number(student.streak)}-day streak` : ""}</p></div><strong class="circle-board-xp">${number(student.xp)}<small> XP</small></strong></article>`).join("")}</div>` : empty("A little company helps.", "Your study board fills up when you and another student follow each other.", findButton)}`;
  } else {
    const buddies = [...(net.buddies || [])].sort((a, b) => a.username.localeCompare(b.username));
    const circleSkeleton = '<div class="circle-buddies-grid" role="status" aria-busy="true" aria-label="Loading your study circle">' + Array.from({ length: 3 }, () => '<div class="sk-card"><span class="sk-bone sk-circle"></span><span class="sk-bone sk-line md"></span><span class="sk-bone sk-line sm"></span></div>').join("") + '</div>';
    body = `<div class="circle-section-head"><div><h2>People in your corner</h2><p>Message a classmate, compare notes or set up your next practice challenge.</p></div></div>${buddies.length ? `<div class="circle-buddies-grid">${buddies.map(buddiesTabCard).join("")}</div>` : loading ? circleSkeleton : empty("No buddies yet.", "Find a classmate and follow each other. That is all it takes to start a conversation.", findButton)}`;
    body = `<section class="circle-challenge-callout" aria-labelledby="circle-challenge-title"><div class="circle-challenge-copy"><p class="eyebrow">${university ? "Group practice · university courses" : "Group practice"}</p><h2 id="circle-challenge-title">Challenge your buddies to a practice session.</h2><p>Choose a paper, set a time and invite a friend or group. Everyone answers independently, then you compare results.</p><div class="circle-challenge-actions"><button type="button" class="button light circle-hero-cta" id="circle-create-challenge">Set up a challenge <span aria-hidden="true">→</span></button><button type="button" class="circle-text-button circle-hero-link" data-route="challenges">Invitations &amp; challenges <span aria-hidden="true">↗</span></button></div></div><div class="circle-callout-art" aria-hidden="true"><svg viewBox="0 0 220 180" fill="none"><circle cx="148" cy="52" r="46" stroke="currentColor" stroke-width="1.5" opacity=".28"/><path d="M148 6v46h46" stroke="currentColor" stroke-width="1.5" opacity=".28"/><rect x="78" y="108" width="64" height="52" rx="8" stroke="currentColor" stroke-width="1.5" opacity=".2"/><path d="M90 124h36M90 136h26M90 148h18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" opacity=".22"/></svg></div></section>${body}`;
  }
  return `<section class="page circle-page"><header class="circle-page-head"><div><h1>Your study circle.</h1><p class="lede">Keep in touch, compare notes and practise together.</p></div><button class="button outline circle-invite-btn" type="button" id="btn-share-my-id">+ Invite a friend</button></header><div class="circle-identity"><p>Share your ID: <button type="button" id="btn-copy-my-id" title="Copy your Student ID">${e(myId)} <span aria-hidden="true">❐</span></button></p><button class="circle-text-button circle-refresh-btn" id="btn-refresh-community" type="button" ${loading ? "disabled" : ""}><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>${loading ? "Refreshing…" : "Refresh"}</button></div><nav class="circle-tabs" aria-label="Study circle">${navigation.map(([key, label, tally]) => `<button type="button" data-community-tab="${key}" aria-current="${selected === key ? "page" : "false"}">${label}${tally !== "" && tally !== undefined ? `<span class="${key === "messages" && tally ? "unread" : ""}">${number(tally)}</span>` : ""}</button>`).join("")}</nav>${error ? `<p class="circle-notice" role="status">${e(error)} Your saved circle may be out of date. Use Refresh to try again.</p>` : ""}<div class="circle-tab-body">${body}</div><footer class="circle-footer"><span>Something we could do better?</span><button type="button" class="circle-text-button" data-open-feedback>Tell the Seomtorch team →</button></footer></section>`;
}
