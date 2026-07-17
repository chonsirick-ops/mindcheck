/* MindCheck professional portal — login, dashboard, case detail.
   The server is authoritative for every access decision here. This file only
   decides what to *draw*; it never decides what a professional is allowed to
   see. Contact details are not in any payload until /reveal returns them. */

const $ = (id) => document.getElementById(id);

function escHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

async function api(path, { method = "GET", body } = {}) {
  const res = await fetch(path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "Something went wrong.");
    Object.assign(err, data, { status: res.status });
    throw err;
  }
  return data;
}

function timeAgo(iso) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const STATUS_LABEL = { new: "New", in_progress: "In progress", closed: "Closed" };

let me = null;
let currentCode = null;

/* ---------- View switching ---------- */
function show(view) {
  for (const id of ["loginView", "termsView", "dashView", "caseView"]) {
    $(id).hidden = id !== view;
  }
}

/* ---------- Session countdown ---------- */
// Mirrors the server's 20-minute idle timeout. The server is the real enforcer —
// this is just so the timeout isn't a surprise.
const IDLE_MS = 20 * 60 * 1000;
let lastActivity = Date.now();
function touch() { lastActivity = Date.now(); }

setInterval(() => {
  if (!me) return;
  const left = IDLE_MS - (Date.now() - lastActivity);
  const mins = Math.max(0, Math.ceil(left / 60000));
  const text = `⏱ ${mins}m`;
  const warn = mins <= 5;
  for (const id of ["sessionChip", "sessionChip2"]) {
    const el = $(id);
    if (!el) continue;
    el.textContent = text;
    el.title = `Session locks after 20 minutes of inactivity (${mins}m left)`;
    el.classList.toggle("session-chip--warn", warn);
  }
  if (left <= 0) signOut(true);
}, 1000);

/* ---------- Login ---------- */
$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = $("loginSubmit");
  btn.disabled = true;
  try {
    const data = await api("/api/pro/login", {
      method: "POST",
      body: { email: $("loginEmail").value, password: $("loginPassword").value }
    });
    $("loginPassword").value = "";
    showLoginError("");
    enter(data.account);
  } catch (err) {
    showLoginError(err.message);
  } finally {
    btn.disabled = false;
  }
});

function showLoginError(msg) {
  const el = $("loginError");
  el.textContent = msg;
  el.hidden = !msg;
}

$("forgotBtn").addEventListener("click", () => {
  $("forgotHint").hidden = !$("forgotHint").hidden;
});

$("ssoBtn").addEventListener("click", async () => {
  try {
    const data = await api("/api/pro/sso", { method: "POST", body: { provider: "campus" } });
    enter(data.account);
  } catch (err) {
    showLoginError(err.message);
  }
});

/* ---------- Terms gate ---------- */
$("termsCheck").addEventListener("change", (e) => {
  $("termsSubmit").disabled = !e.target.checked;
});

$("termsSubmit").addEventListener("click", async () => {
  const data = await api("/api/pro/accept-terms", { method: "POST" });
  me = data.account;
  openDashboard();
});

function enter(account) {
  me = account;
  touch();
  $("acctChip").innerHTML = `<strong>${escHtml(account.name)}</strong> · ${escHtml(account.roleLabel)}`;
  if (account.needsTerms) { show("termsView"); return; }
  openDashboard();
}

/* ---------- Sign out ---------- */
async function signOut(expired = false) {
  try { await api("/api/pro/logout", { method: "POST" }); } catch { /* already gone */ }
  me = null;
  currentCode = null;
  show("loginView");
  showLoginError(expired ? "Your session timed out after 20 minutes of inactivity. Please sign in again." : "");
}
$("logoutBtn").addEventListener("click", () => signOut());
$("logoutBtn2").addEventListener("click", () => signOut());
$("backBtn").addEventListener("click", () => openDashboard());

/* ---------- Dashboard ---------- */
async function openDashboard() {
  show("dashView");
  currentCode = null;
  await loadCases();
}

for (const id of ["fUrgency", "fStatus", "fConsent", "fSort"]) {
  $(id).addEventListener("change", () => { touch(); loadCases(); });
}

async function loadCases() {
  const params = new URLSearchParams({
    urgency: $("fUrgency").value,
    status: $("fStatus").value,
    consent: $("fConsent").value,
    sort: $("fSort").value
  });
  try {
    const data = await api(`/api/pro/cases?${params}`);
    $("dashSub").textContent =
      `${data.cases.length} case${data.cases.length === 1 ? "" : "s"} routed to you as ${data.roleLabel} · you only see cases matching your specialty or assigned to you.`;
    renderCases(data.cases);
  } catch (err) {
    if (err.expired) return signOut(true);
    $("caseList").innerHTML = `<div class="empty">${escHtml(err.message)}</div>`;
  }
}

function urgencyClass(u) { return u.toLowerCase(); }

function renderCases(cases) {
  if (!cases.length) {
    $("caseList").innerHTML = `<div class="empty">🌱 No cases match these filters.</div>`;
    return;
  }
  $("caseList").innerHTML = cases.map((c) => `
    <button class="case-card case-card--${urgencyClass(c.urgency)}" data-code="${escHtml(c.code)}">
      <div class="case-top">
        <span class="case-code">${escHtml(c.code)}</span>
        <span class="badge badge--${urgencyClass(c.urgency)}">${c.crisis ? "🚨 " : ""}${escHtml(c.urgency)}</span>
        <span class="badge badge--${c.consent ? "consent" : "anon"}">${c.consent ? "✅ Consented to share contact" : "🔒 Anonymous"}</span>
        <span class="badge badge--status">${escHtml(STATUS_LABEL[c.status] || c.status)}</span>
        ${c.assignedToMe ? `<span class="badge badge--mine">Assigned to you</span>` : ""}
        ${c.escalated ? `<span class="badge badge--esc">↑ Escalated</span>` : ""}
        <span class="case-time">${escHtml(timeAgo(c.submittedAt))}</span>
      </div>
      <div class="case-meta">
        <span>Band: <b>${escHtml(c.band)}</b></span>
        <span>Requested: <b>${escHtml(c.preferredProfessional)}</b></span>
        ${c.nickname ? `<span>Prefers to be called: <b>${escHtml(c.nickname)}</b></span>` : ""}
        ${c.ageRange ? `<span>Age: <b>${escHtml(c.ageRange)}</b></span>` : ""}
        ${c.gender ? `<span>Gender: <b>${escHtml(c.gender)}</b></span>` : ""}
      </div>
    </button>`).join("");

  for (const card of document.querySelectorAll(".case-card")) {
    card.addEventListener("click", () => openCase(card.dataset.code));
  }
}

/* ---------- Case detail ---------- */
async function openCase(code) {
  touch();
  currentCode = code;
  show("caseView");
  $("caseBody").innerHTML = `<div class="empty">Opening case…</div>`;
  try {
    renderCase(await api(`/api/pro/cases/${encodeURIComponent(code)}`));
  } catch (err) {
    if (err.expired) return signOut(true);
    $("caseBody").innerHTML = `<div class="empty">${escHtml(err.message)}</div>`;
  }
}

function renderCase(c) {
  const contactPanel = c.contactAvailable
    ? `<div class="lock-panel" id="contactPanel">
         <p class="consent-flag">✅ This person consented to share their contact details.</p>
         <button class="btn btn--primary btn--sm" id="revealBtn">🔓 Reveal contact details</button>
         <p class="hint">Opening this is logged against your account and needs your password.</p>
       </div>`
    : `<div class="lock-panel" id="contactPanel">
         <p><strong>🔒 Anonymous referral.</strong></p>
         <p class="hint">This person did not consent to share their identity, so no name,
         email, or phone exists on this case — not hidden from you, <em>not collected</em>.
         Reach them through the anonymous channel below; they see your messages against
         their reference code.</p>
       </div>`;

  const intake = c.intake
    ? c.intake.map((row, i) => `
        <div class="item-row ${i === 8 && row.score > 0 ? "item-row--flag" : ""}">
          <span class="item-text">${i === 8 && row.score > 0 ? "⚠️ " : ""}${escHtml(row.item)}</span>
          <span class="item-score">${escHtml(row.label)} · ${row.score}</span>
        </div>`).join("")
    : `<p class="muted">No check-in answers were attached to this referral.</p>`;

  $("caseBody").innerHTML = `
    <div class="case-hero">
      <span class="case-code">${escHtml(c.code)}</span>
      <span class="badge badge--${urgencyClass(c.urgency)}">${c.crisis ? "🚨 " : ""}${escHtml(c.urgency)}</span>
      <span class="badge badge--${c.consent ? "consent" : "anon"}">${c.consent ? "✅ Consented to share contact" : "🔒 Anonymous"}</span>
      <span class="badge badge--status">${escHtml(STATUS_LABEL[c.status] || c.status)}</span>
      ${c.escalated ? `<span class="badge badge--esc">↑ Escalated</span>` : ""}
    </div>
    <p class="muted">Submitted ${escHtml(timeAgo(c.submittedAt))} · requested ${escHtml(c.preferredProfessional)}</p>

    ${c.item9Endorsed ? `
      <div class="panel" style="border-color:#ffc9d6;background:#fff5f7">
        <p style="margin:0;font-weight:700;color:#c2255c">🚨 Item 9 endorsed — thoughts of being better off dead or self-harm.</p>
        <p class="hint" style="color:#c2255c">Treat as time-sensitive. Consider escalation and same-day contact.</p>
      </div>` : ""}

    <div class="panel">
      <p class="panel-title">Case</p>
      <dl class="kv">
        <dt>Reference code</dt><dd><strong>${escHtml(c.code)}</strong></dd>
        <dt>Screening band</dt><dd>${escHtml(c.band)}${c.screeningTotal != null ? ` · PHQ-9 total ${c.screeningTotal}/27` : ""}</dd>
        <dt>Urgency</dt><dd>${escHtml(c.urgency)}</dd>
        <dt>Prefers to be called</dt><dd>${c.nickname ? escHtml(c.nickname) : `<span class="muted">not given</span>`}</dd>
        <dt>Age range</dt><dd>${c.ageRange ? escHtml(c.ageRange) : `<span class="muted">not shared</span>`}</dd>
        <dt>Gender</dt><dd>${c.gender ? escHtml(c.gender) : `<span class="muted">not shared</span>`}</dd>
        ${c.note ? `<dt>Their note</dt><dd>${escHtml(c.note)}</dd>` : ""}
      </dl>
    </div>

    <div class="panel">
      <p class="panel-title">Contact</p>
      ${contactPanel}
    </div>

    <div class="panel">
      <p class="panel-title">Intake — PHQ-9 responses</p>
      ${intake}
      <p class="hint">Self-reported screening. Decision support, not a diagnosis.</p>
    </div>

    <div class="panel">
      <p class="panel-title">Anonymous channel</p>
      <div class="thread" id="thread">
        ${c.messages.length
          ? c.messages.map((m) => `
              <div class="msg ${m.from === "pro" ? "" : "msg--user"}">
                <span class="msg-who">${escHtml(m.from === "pro" ? m.author : "Them")} · ${escHtml(timeAgo(new Date(m.at).toISOString()))}</span>
                ${escHtml(m.text)}
              </div>`).join("")
          : `<p class="muted">No messages yet. Anything you send reaches them against their reference code only.</p>`}
      </div>
      <label class="field">
        <span class="label">Message</span>
        <textarea id="msgText" placeholder="Write a short, warm first message…"></textarea>
      </label>
      <p class="form-error" id="caseError" role="alert" hidden></p>
      <div class="actions" style="margin-top:10px">
        <button class="btn btn--primary btn--sm" data-action="respond">💬 Respond</button>
        <button class="btn btn--ghost btn--sm" data-action="request-info">❓ Request more info</button>
        <button class="btn btn--ghost btn--sm" data-action="escalate">↑ Escalate</button>
        <button class="btn btn--ghost btn--sm" data-action="note">📝 Add private note</button>
        <button class="btn btn--danger btn--sm" data-action="resolve">✓ Mark resolved</button>
      </div>
    </div>

    <div class="panel">
      <p class="panel-title">Case notes ${c.shared ? "(shared — case escalated)" : "(private to you)"}</p>
      ${c.notes.length
        ? c.notes.map((n) => `
            <div class="note-item">
              <span class="note-who">${escHtml(n.authorName)}${n.mine ? " (you)" : ""} · ${escHtml(timeAgo(new Date(n.at).toISOString()))}</span>
              <div>${escHtml(n.text)}</div>
            </div>`).join("")
        : `<p class="muted">No notes yet.</p>`}
      ${!c.shared ? `<p class="hint">🔒 Your notes stay private to you unless the case is escalated or shared.</p>` : ""}
    </div>

    <div class="panel">
      <p class="panel-title">Audit trail</p>
      <ul class="audit">
        ${c.audit.slice().reverse().map((a) => `
          <li>
            <span class="audit-when">${escHtml(new Date(a.at).toLocaleString())}</span>
            <span class="audit-what"><strong>${escHtml(a.who)}</strong> ${escHtml(a.action)}${a.detail ? ` — ${escHtml(a.detail)}` : ""}</span>
          </li>`).join("")}
      </ul>
      <p class="hint">Every view and contact reveal is logged for accountability.</p>
    </div>`;

  $("revealBtn")?.addEventListener("click", () => revealContact(c.code));
  for (const btn of $("caseBody").querySelectorAll("[data-action]")) {
    btn.addEventListener("click", () => doAction(c.code, btn.dataset.action));
  }
}

function showCaseError(msg) {
  const el = $("caseError");
  if (!el) return;
  el.textContent = msg;
  el.hidden = !msg;
}

async function doAction(code, action) {
  touch();
  const text = $("msgText")?.value || "";
  if ((action === "respond" || action === "request-info" || action === "note") && !text.trim()) {
    showCaseError(action === "note" ? "Write the note first." : "Write a message first.");
    return;
  }
  if (action === "escalate" && !confirm("Escalate this case? It becomes visible to psychiatry and your notes are shared with the team.")) return;
  if (action === "resolve" && !confirm("Mark this case resolved?")) return;

  try {
    await api(`/api/pro/cases/${encodeURIComponent(code)}/action`, { method: "POST", body: { action, text } });
    showCaseError("");
    openCase(code);
  } catch (err) {
    if (err.expired) return signOut(true);
    showCaseError(err.message);
  }
}

/* ---------- Contact reveal (consent + re-auth gated) ---------- */
async function revealContact(code) {
  touch();
  try {
    renderContact(await api(`/api/pro/cases/${encodeURIComponent(code)}/reveal`, { method: "POST" }));
  } catch (err) {
    if (err.expired) return signOut(true);
    if (err.needsReauth) return openReauth(code);
    alert(err.message);
  }
}

function renderContact(contact) {
  const panel = $("contactPanel");
  if (!panel) return;
  panel.className = "lock-panel lock-panel--open";
  panel.innerHTML = `
    <p class="consent-flag">🔓 Contact info shared with your consent-based access — use it only to reach this person about their referral.</p>
    <dl class="kv">
      <dt>Name</dt><dd><strong>${escHtml(contact.name)}</strong></dd>
      <dt>Email</dt><dd>${escHtml(contact.email)}</dd>
      <dt>Phone</dt><dd>${escHtml(contact.phone)}</dd>
      <dt>Age</dt><dd>${escHtml(contact.age)}</dd>
      <dt>Gender</dt><dd>${escHtml(contact.gender)}</dd>
    </dl>
    <p class="hint">This reveal is now in the audit trail.</p>`;
}

/* ---------- Re-auth modal ---------- */
let reauthFor = null;

function openReauth(code) {
  reauthFor = code;
  $("reauthPassword").value = "";
  $("reauthError").hidden = true;
  $("reauthOverlay").hidden = false;
  $("reauthPassword").focus();
}

function closeReauth() {
  $("reauthOverlay").hidden = true;
  reauthFor = null;
}

$("reauthCancel").addEventListener("click", closeReauth);

$("reauthSubmit").addEventListener("click", async () => {
  try {
    await api("/api/pro/reauth", { method: "POST", body: { password: $("reauthPassword").value } });
    const code = reauthFor;
    closeReauth();
    revealContact(code);
  } catch (err) {
    const el = $("reauthError");
    el.textContent = err.message;
    el.hidden = false;
  }
});

$("reauthPassword").addEventListener("keydown", (e) => {
  if (e.key === "Enter") $("reauthSubmit").click();
});

/* ---------- Boot ---------- */
for (const evt of ["click", "keydown"]) document.addEventListener(evt, touch);

// Resume an existing session if the cookie is still good.
api("/api/pro/me")
  .then((data) => enter(data.account))
  .catch(() => show("loginView"));
