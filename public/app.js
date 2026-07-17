// Narrative PHQ-9 content lives in a separate config file (scenes + score maps).
import { SCENES, FREQ, FRAME, INTRO, CRISIS } from "./phq9-story.config.js";
import { COUNTRIES, DEFAULT_COUNTRY } from "./countries.js";

/* ---------- Messenger-style chat bot ---------- */
const sendBtn = document.getElementById("send");
const message = document.getElementById("message");
const thread = document.getElementById("thread");
const chatForm = document.getElementById("chatForm");
const chips = document.querySelectorAll(".chip");
const companion = document.getElementById("companion");

// The most recent check-in result, shared with Milo so the chat can pick up
// where the screening left off. Null until a check-in is completed. Not stored.
let lastCheckin = null;

// Running conversation so Milo remembers earlier turns. {role:"user"|"bot", text}
const history = [];

// Add a chat bubble to the thread and scroll it into view.
function addBubble(role, text) {
  const row = document.createElement("div");
  row.className = `msg msg--${role}`;
  const bubble = document.createElement("div");
  bubble.className = "bubble";
  bubble.textContent = text;
  row.appendChild(bubble);
  thread.appendChild(row);
  thread.scrollTop = thread.scrollHeight;
  return row;
}

// Animated "Milo is typing…" bubble; caller removes it when the reply arrives.
function addTyping() {
  const row = document.createElement("div");
  row.className = "msg msg--bot";
  row.innerHTML = `<div class="bubble bubble--typing"><span></span><span></span><span></span></div>`;
  thread.appendChild(row);
  thread.scrollTop = thread.scrollHeight;
  return row;
}

// Grow the composer with its content, up to a few lines.
function autoGrow() {
  message.style.height = "auto";
  message.style.height = Math.min(message.scrollHeight, 120) + "px";
}

async function sendMessage(preset) {
  const text = (preset ?? message.value).trim();
  if (!text) { message.focus(); return; }

  addBubble("user", text);
  message.value = "";
  autoGrow();
  sendBtn.disabled = true;
  const typing = addTyping();

  try {
    const response = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text, checkin: lastCheckin, history })
    });
    const data = await response.json();
    typing.remove();
    const reply = data.text || data.error || "Hmm, no reply came through. Try again in a moment.";
    addBubble("bot", reply);
    // Only remember successful exchanges so context stays clean.
    history.push({ role: "user", text }, { role: "bot", text: reply });
  } catch (error) {
    typing.remove();
    addBubble("bot", "It looks like the server isn't reachable. Please confirm it's running at http://localhost:3000.");
  } finally {
    sendBtn.disabled = false;
    message.focus();
  }
}

// Quick-reply chips send their text immediately, like a messenger app.
chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    const text = chip.textContent.replace(/^[^\w]+/, "").trim();
    sendMessage(text);
  });
});

chatForm?.addEventListener("submit", (e) => { e.preventDefault(); sendMessage(); });
message?.addEventListener("input", autoGrow);
message?.addEventListener("keydown", (e) => {
  // Enter sends; Shift+Enter makes a new line.
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
});

// Milo greets the user as soon as the page loads.
addBubble("bot", "Hi, I'm Milo 🌱 Ask me anything, or just tell me how you're doing — I'm here to chat.");

/* ---------- PHQ-9 narrative story ("a week with Sam") ----------
   Scenes and choice-to-score mappings come from phq9-story.config.js. The score
   itself is still computed server-side in /score, never here. */
const journey = document.getElementById("journey");
const progressLabel = document.getElementById("progressLabel");
const storyProgress = document.getElementById("storyProgress");
const progressFill = document.getElementById("progressFill");
const startBtn = document.getElementById("start");

let answers = new Array(SCENES.length).fill(null);
let step = -1; // -1 = intro, 0..8 = scenes, then results

function escHtml(s) {
  return String(s ?? "").replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

function setStoryProgress(n) {
  if (n < 1) { storyProgress.hidden = true; progressLabel.textContent = "A week with Sam 📖"; return; }
  storyProgress.hidden = false;
  progressFill.style.width = `${(n / SCENES.length) * 100}%`;
  progressLabel.textContent = `Day ${n} of ${SCENES.length}`;
}

function startJourney() {
  answers = new Array(SCENES.length).fill(null);
  step = -1;
  renderIntro();
  document.getElementById("screening").scrollIntoView({ behavior: "smooth", block: "start" });
}

/* ---- Visual-novel presentation helpers ----
   Sam is drawn as an inline SVG whose expression is chosen by the scene's
   `visual.mood`. This is pure presentation; it never touches the score. */
const MOODS = {
  //           brows                                                   eyes                                          mouth
  neutral:   { brows: `<path d="M70 96 q10 -3 20 0" /><path d="M110 96 q10 -3 20 0" />`, eyes: "open",  mouth: `M84 150 q16 8 32 0` },
  flat:      { brows: `<path d="M70 97 h20" /><path d="M110 97 h20" />`,                  eyes: "open",  mouth: `M84 152 h32` },
  down:      { brows: `<path d="M70 92 q10 6 20 4" /><path d="M110 96 q10 -2 20 -4" />`,  eyes: "open",  mouth: `M84 158 q16 -9 32 0` },
  tired:     { brows: `<path d="M70 98 q10 2 20 0" /><path d="M110 98 q10 2 20 0" />`,     eyes: "half",  mouth: `M86 153 q14 3 28 0`, extra: `<text x="150" y="70" class="sam-zzz">z</text><text x="162" y="56" class="sam-zzz sam-zzz--2">z</text>` },
  worried:   { brows: `<path d="M70 90 q12 4 22 8" /><path d="M108 98 q10 -4 22 -8" />`,   eyes: "open",  mouth: `M84 154 q8 5 16 0 q8 -5 16 0` },
  distracted:{ brows: `<path d="M70 96 q10 -3 20 0" /><path d="M110 96 q10 -3 20 0" />`,   eyes: "aside", mouth: `M92 153 a8 6 0 1 0 16 0 a8 6 0 1 0 -16 0` },
  restless:  { brows: `<path d="M70 90 q10 -2 20 2" /><path d="M110 92 q10 -4 20 -2" />`,  eyes: "open",  mouth: `M90 150 q10 10 20 0`, extra: `<path class="sam-fidget" d="M40 150 q-8 -6 0 -12" /><path class="sam-fidget sam-fidget--2" d="M160 150 q8 -6 0 -12" />` },
  calm:      { brows: `<path d="M70 97 q10 -1 20 0" /><path d="M110 97 q10 -1 20 0" />`,   eyes: "soft",  mouth: `M86 151 q14 5 28 0` },
};

function samSprite(mood) {
  const m = MOODS[mood] || MOODS.neutral;
  let eyes;
  if (m.eyes === "half") {
    eyes = `<path class="sam-eye-line" d="M74 112 h16" /><path class="sam-eye-line" d="M110 112 h16" />`;
  } else if (m.eyes === "aside") {
    eyes = `<circle class="sam-eye" cx="82" cy="112" r="7"/><circle class="sam-eye" cx="118" cy="112" r="7"/>
            <circle class="sam-pupil" cx="86" cy="112" r="3.2"/><circle class="sam-pupil" cx="122" cy="112" r="3.2"/>`;
  } else {
    const soft = m.eyes === "soft" ? ' sam-eye--soft' : '';
    eyes = `<circle class="sam-eye${soft}" cx="82" cy="112" r="7"/><circle class="sam-eye${soft}" cx="118" cy="112" r="7"/>
            <circle class="sam-pupil" cx="82" cy="112" r="3.2"/><circle class="sam-pupil" cx="118" cy="112" r="3.2"/>`;
  }
  return `
    <svg class="sam" viewBox="0 0 200 240" role="img" aria-label="Sam, the character in the story">
      <g class="sam-body">
        <path d="M42 240 q0 -52 58 -52 q58 0 58 52 Z" fill="#b7a6ef"/>
        <path d="M60 240 q0 -30 40 -30 q40 0 40 30 Z" fill="#cbbcff"/>
      </g>
      <g class="sam-head">
        <ellipse cx="100" cy="112" rx="52" ry="56" fill="#ffe0cf"/>
        <path d="M48 104 q4 -60 52 -60 q48 0 52 60 q-10 -22 -52 -22 q-42 0 -52 22 Z" fill="#5b4a7a"/>
        <path d="M46 108 q-6 -34 12 -50 q-6 26 6 40 Z" fill="#5b4a7a"/>
        <circle class="sam-cheek" cx="66" cy="130" r="8"/><circle class="sam-cheek" cx="134" cy="130" r="8"/>
        <g class="sam-brows" stroke="#5b4a7a" stroke-width="4" fill="none" stroke-linecap="round">${m.brows}</g>
        ${eyes}
        <path class="sam-mouth" d="${m.mouth}" />
      </g>
      ${m.extra || ""}
    </svg>`;
}

// Reveal `text` in `el` one character at a time (skippable, reduced-motion aware).
let typingTimer = null;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function typewriter(el, text) {
  if (typingTimer) { clearInterval(typingTimer); typingTimer = null; }
  if (reduceMotion || !text) { el.textContent = text; el.classList.remove("is-typing"); return; }
  el.textContent = "";
  el.classList.add("is-typing");
  let i = 0;
  typingTimer = setInterval(() => {
    el.textContent = text.slice(0, ++i);
    if (i >= text.length) { clearInterval(typingTimer); typingTimer = null; el.classList.remove("is-typing"); }
  }, 22);
}
// Skipping fills the text instantly.
function finishTyping(el, text) {
  if (typingTimer) { clearInterval(typingTimer); typingTimer = null; }
  el.textContent = text;
  el.classList.remove("is-typing");
}

// Apply a scene's palette to the stage via CSS variables.
function applyStageTheme(el, visual) {
  const v = visual || {};
  const [a, b] = v.sky || ["#efe6ff", "#e7dcff"];
  el.style.setProperty("--vn-sky-a", a);
  el.style.setProperty("--vn-sky-b", b);
  el.style.setProperty("--vn-accent", v.accent || "#a58cff");
}

function renderIntro() {
  setStoryProgress(0);
  const v = INTRO.visual || {};
  journey.innerHTML = `
    <div class="vn-stage vn-stage--intro" id="vnStage">
      <div class="vn-motif" aria-hidden="true">${escHtml(v.motif || "🌙")}</div>
      <div class="vn-cast">${samSprite(v.mood || "neutral")}</div>
      <div class="vn-panel">
        <div class="vn-nameplate">${escHtml(INTRO.title)} 📖</div>
        <div class="vn-dialogue">
          <p class="vn-text">${escHtml(INTRO.lead)}</p>
          <p class="vn-subtext">${escHtml(INTRO.note)} Your answers are added up privately on the server and aren't saved.</p>
        </div>
        <div class="vn-actions">
          <button class="btn btn--primary" id="beginBtn">▶ Begin the week</button>
        </div>
      </div>
    </div>`;
  applyStageTheme(document.getElementById("vnStage"), v);
  document.getElementById("beginBtn").addEventListener("click", () => { step = 0; renderScene(); });
}

function renderScene() {
  const s = SCENES[step];
  const v = s.visual || {};
  setStoryProgress(step + 1);

  // A large ambient motif floats behind the scene — but item 9 is plain, so it
  // gets none (the config leaves motif empty for the direct question).
  const motif = v.motif ? `<div class="vn-motif" aria-hidden="true">${escHtml(v.motif)}</div>` : "";

  // Dialogue block: narrative for story scenes; a plain note for item 9. The
  // narrative text types out; the plain note is shown directly, undressed.
  const nameplate = s.plain ? "A direct question" : escHtml(s.day);
  const dialogue = s.plain
    ? `<p class="vn-plain-note">${escHtml(s.plainNote || "")}</p>`
    : `<p class="vn-text" id="vnText"></p>`;

  // The real PHQ-9 item is ALWAYS shown plainly so it is never obscured.
  const question = `
    <div class="scene-question ${s.plain ? "scene-question--plain" : ""}">
      <p class="scene-frame">${escHtml(FRAME)}</p>
      <p class="scene-phq9">${escHtml(s.phq9)}</p>
    </div>`;

  // Choices — narrative-flavored, each tagged with its plain frequency + score.
  const choices = s.choices.map((c) => `
    <button class="scene-choice vn-choice ${answers[step] === c.score ? "is-picked" : ""}" data-score="${c.score}">
      <span class="scene-choice-text">${escHtml(c.text)}</span>
      <span class="scene-choice-freq">${escHtml(FREQ[c.score])}</span>
    </button>`).join("");

  journey.innerHTML = `
    <div class="vn-stage ${s.plain ? "vn-stage--plain" : ""}" id="vnStage">
      ${motif}
      <div class="vn-cast vn-cast--${escHtml(v.mood || "neutral")}">${samSprite(v.mood || "neutral")}</div>
      <div class="vn-panel">
        <div class="vn-nameplate">${nameplate}</div>
        <div class="vn-progress-tag">Day ${step + 1} of ${SCENES.length}</div>
        <div class="vn-dialogue" id="vnDialogue">${dialogue}</div>
        ${question}
        <div class="scene-choices vn-choices" role="group" aria-label="Choose the answer that fits you best">${choices}</div>
        <div class="vn-actions vn-actions--nav">
          <button class="btn btn--ghost" id="backBtn" ${step === 0 ? "disabled" : ""}>← Back</button>
        </div>
      </div>
    </div>`;

  applyStageTheme(document.getElementById("vnStage"), v);

  // Type out the narrative; tapping the dialogue box reveals it all at once.
  if (!s.plain) {
    const textEl = document.getElementById("vnText");
    typewriter(textEl, s.scene);
    document.getElementById("vnDialogue").addEventListener("click", () => finishTyping(textEl, s.scene));
  }

  journey.querySelectorAll(".scene-choice").forEach((btn) => {
    btn.addEventListener("click", () => onChoose(Number(btn.dataset.score)));
  });
  document.getElementById("backBtn").addEventListener("click", () => {
    if (step > 0) { step -= 1; renderScene(); }
  });
}

function onChoose(score) {
  answers[step] = score;
  // Item 9: any non-zero answer must show crisis resources before continuing.
  if (SCENES[step].item === 9 && score > 0) {
    showCrisisInterrupt(advanceStory);
    return;
  }
  advanceStory();
}

function advanceStory() {
  if (step < SCENES.length - 1) { step += 1; renderScene(); }
  else submitAnswers();
}

/* Crisis interrupt overlay (item 9) — content comes from the config. */
const crisisOverlay = document.getElementById("crisisOverlay");
document.getElementById("crisisHeading").textContent = CRISIS.title;
document.getElementById("crisisIntro").textContent = CRISIS.intro;
document.getElementById("crisisLines").innerHTML =
  CRISIS.lines.map((l) => `<li>${escHtml(l)}</li>`).join("");

function showCrisisInterrupt(onContinue) {
  crisisOverlay.hidden = false;
  document.body.style.overflow = "hidden";
  const btn = document.getElementById("crisisContinue");
  const handler = () => {
    crisisOverlay.hidden = true;
    document.body.style.overflow = "";
    btn.removeEventListener("click", handler);
    onContinue();
  };
  btn.addEventListener("click", handler);
}

async function submitAnswers() {
  setStoryProgress(SCENES.length);
  journey.innerHTML = `<div class="scene"><p class="scene-text">Adding up the week… one moment. 🌤️</p></div>`;
  try {
    const res = await fetch("/score", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Scoring failed.");
    renderResult(data);
  } catch (err) {
    journey.innerHTML = `<div class="scene"><p class="scene-text">Sorry — we couldn't add up your answers just now.</p>
      <p class="muted">${escHtml(err.message)}</p>
      <button class="btn btn--primary" id="retryBtn">Try again</button></div>`;
    document.getElementById("retryBtn").addEventListener("click", submitAnswers);
  }
}

function renderResult(data) {
  // Remember this result so "Talk it through with Milo" carries it into the chat.
  lastCheckin = {
    total: data.total,
    band: data.band,
    label: data.label,
    item9Endorsed: data.item9Endorsed,
    crisis: data.crisis,
    // Kept client-side so a referral can attach them. /score itself still adds
    // up and discards — answers are only ever stored if you ask for a referral.
    answers: answers.slice()
  };
  setReferralGate(true);
  showCheckinBadge(data);

  const crisis = data.crisis ? `
    <div class="crisis-card" role="alert">
      <p class="crisis-title">💛 Please reach out — you deserve support right now</p>
      <p>${data.item9Endorsed
        ? "You mentioned thoughts of being better off dead or hurting yourself."
        : "Your answers show a lot of distress."}
        You don't have to face this alone.</p>
      <ul class="crisis-list">
        <li>Talk to someone you trust — a friend, family member, teacher, or counselor.</li>
        <li>Contact a local crisis line or mental-health service. <em>(Add your region's line here.)</em></li>
        <li>If you might be in immediate danger, call local emergency services now.</li>
      </ul>
    </div>` : "";

  journey.innerHTML = `
    <div class="j-card j-result">
      <div class="result-badge result-badge--${data.band.replace(/\s+/g, "-")}">
        <span class="result-emoji">🌷</span>
        <div>
          <p class="result-label">${data.label}</p>
          <p class="result-total">Check-in total: ${data.total} / 27</p>
        </div>
      </div>
      ${crisis}
      <p class="result-guidance">${data.guidance}</p>
      ${renderRecommendation(data)}
      <div class="result-disclaimer">
        <p><strong>This is a screening tool, not a diagnosis.</strong> A PHQ-9 score is a
        snapshot of the last 2 weeks, not a verdict — it can read higher or lower than how
        things really are.</p>
        <p>Please consider sharing this with a <strong>mental health professional</strong>
        (a counselor, GP, or campus service). They can help you understand what it means and
        what, if anything, to do next.</p>
      </div>
      <div class="j-nav j-nav--result">
        <button class="btn btn--primary" id="talkBtn">${data.needsSupport ? "💬 Talk to Milo in Safe Space" : "Chat with Milo"}</button>
        <button class="btn btn--ghost" id="restartBtn">Start over</button>
      </div>
    </div>`;

  document.getElementById("talkBtn").addEventListener("click", () => {
    companion.scrollIntoView({ behavior: "smooth", block: "start" });
    message.focus();
  });
  document.getElementById("restartBtn").addEventListener("click", startJourney);
}

// Turn the score into a plain-language read on whether talking things through
// might help, and point the user to the Safe Space chat accordingly.
function renderRecommendation(data) {
  if (data.crisis) {
    return `<div class="result-reco result-reco--support">
      <p>💜 You don't have to carry this alone. Milo's <strong>Safe Space</strong> is right
      here whenever you're ready — and please reach out to someone you trust too.</p>
    </div>`;
  }
  if (data.needsSupport) {
    return `<div class="result-reco result-reco--support">
      <p>💜 It looks like things have been weighing on you lately. Talking it through can
      really help — Milo's <strong>Safe Space</strong> is a private place to start whenever
      you like.</p>
    </div>`;
  }
  return `<div class="result-reco result-reco--ok">
    <p>🌱 You seem to be doing okay right now. Milo's <strong>Safe Space</strong> is always
    here if you ever feel like talking.</p>
  </div>`;
}

// Let the chat section show that Milo can see the latest check-in.
function showCheckinBadge(data) {
  const badge = document.getElementById("checkinBadge");
  if (!badge) return;
  badge.textContent = `🌱 Milo can see your check-in: ${data.label} (${data.total}/27)`;
  badge.hidden = false;
}

startBtn?.addEventListener("click", startJourney);

/* ---------- Professional referral (anonymous → consent) ---------- */
const referralForm = document.getElementById("referralForm");
const refGate = document.getElementById("refGate");

// The referral stays locked until there's a check-in to attach. The server
// enforces this too — this just means you find out before you fill the form in,
// not after.
function setReferralGate(unlocked) {
  const submit = document.getElementById("refSubmit");
  if (submit) submit.disabled = !unlocked;
  if (refGate) refGate.hidden = unlocked;
}
const refConsent = document.getElementById("refConsent");
const refDetails = document.getElementById("refDetails");
const refResult = document.getElementById("refResult");

// Reveal the personal-details fields only when the user opts in to consent.
refConsent?.addEventListener("change", () => {
  refDetails.hidden = !refConsent.checked;
});

// Escape user text before showing it back inside the professional-view preview.
function esc(s) {
  return String(s ?? "").replace(/[&<>"]/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
}

// Contact templates — kept in sync with the same checks on the server.
// Email: name@domain.tld. The country code is picked from the dropdown; the
// national number entered here must be exactly 9 or 10 digits.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_NAT_RE = /^\d{9,10}$/;

// Validate the consented contact fields in the browser for instant feedback.
// `natDigits` is the national number only (no country code). Returns an error
// string, or "" when the input is acceptable.
function validateContact(email, natDigits) {
  if (!email && !natDigits) return "Please add an email or phone so a professional can reach you.";
  if (email && !EMAIL_RE.test(email)) return "That email doesn't look right — use the format xxx@domain.com.";
  if (natDigits && !PHONE_NAT_RE.test(natDigits)) return "Phone number must be 9 or 10 digits (the country code is chosen separately).";
  return "";
}

const refError = document.getElementById("refError");
function showRefError(msg) {
  if (!refError) return;
  refError.textContent = msg;
  refError.hidden = !msg;
}

/* ---- Searchable country calling-code selector for the phone field ----
   The country code is picked from a searchable dropdown; the national number
   (9–10 digits) is typed separately. Both are joined into the hidden #refPhone
   field the form submits, so the server still receives one "+<code><digits>". */
const ccCombo = document.getElementById("ccCombo");
const ccTrigger = document.getElementById("ccTrigger");
const ccPanel = document.getElementById("ccPanel");
const ccSearch = document.getElementById("ccSearch");
const ccList = document.getElementById("ccList");
const ccEmpty = document.getElementById("ccEmpty");
const ccFlag = document.getElementById("ccFlag");
const ccDial = document.getElementById("ccDial");
const refPhoneNat = document.getElementById("refPhoneNat");
const refPhoneHidden = document.getElementById("refPhone");

// The chosen country; defaults to DEFAULT_COUNTRY, else the first entry.
let selectedCountry = COUNTRIES.find((c) => c.name === DEFAULT_COUNTRY) || COUNTRIES[0];

// Join the dial code and typed national digits into the hidden submit field
// (e.g. "+66" + "812345678" → "+66812345678"). Empty when no number is typed.
function syncPhone() {
  const digits = (refPhoneNat?.value || "").replace(/\D/g, "");
  if (refPhoneHidden) refPhoneHidden.value = digits ? selectedCountry.dial + digits : "";
}

function renderCountryTrigger() {
  if (ccFlag) ccFlag.textContent = selectedCountry.flag;
  if (ccDial) ccDial.textContent = selectedCountry.dial;
}

// Render the country options, filtered by a name or dial-code search.
function renderCountryList(query = "") {
  if (!ccList) return;
  const q = query.trim().toLowerCase();
  const digits = q.replace(/\D/g, "");
  const matches = COUNTRIES.filter((c) =>
    !q || c.name.toLowerCase().includes(q) || (digits && c.dial.replace("+", "").includes(digits))
  );
  ccList.innerHTML = matches.map((c) => `
    <li role="option" class="cc-option ${c === selectedCountry ? "is-selected" : ""}"
        data-name="${escHtml(c.name)}" ${c === selectedCountry ? 'aria-selected="true"' : ""}>
      <span class="cc-option-flag" aria-hidden="true">${c.flag}</span>
      <span class="cc-option-name">${escHtml(c.name)}</span>
      <span class="cc-option-dial">${escHtml(c.dial)}</span>
    </li>`).join("");
  if (ccEmpty) ccEmpty.hidden = matches.length > 0;
}

function openCountryPanel() {
  if (!ccPanel) return;
  ccPanel.hidden = false;
  ccTrigger?.setAttribute("aria-expanded", "true");
  renderCountryList("");
  if (ccSearch) { ccSearch.value = ""; ccSearch.focus(); }
}

function closeCountryPanel() {
  if (!ccPanel || ccPanel.hidden) return;
  ccPanel.hidden = true;
  ccTrigger?.setAttribute("aria-expanded", "false");
}

function chooseCountry(name) {
  const country = COUNTRIES.find((c) => c.name === name);
  if (country) { selectedCountry = country; renderCountryTrigger(); syncPhone(); }
  closeCountryPanel();
  refPhoneNat?.focus();
}

ccTrigger?.addEventListener("click", () => {
  if (ccPanel?.hidden) openCountryPanel(); else closeCountryPanel();
});
ccSearch?.addEventListener("input", () => renderCountryList(ccSearch.value));
ccSearch?.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { closeCountryPanel(); ccTrigger?.focus(); }
  if (e.key === "Enter") {
    e.preventDefault();
    const first = ccList?.querySelector(".cc-option");
    if (first) chooseCountry(first.dataset.name);
  }
});
ccList?.addEventListener("click", (e) => {
  const opt = e.target.closest(".cc-option");
  if (opt) chooseCountry(opt.dataset.name);
});
// Close the panel when clicking anywhere outside the combo.
document.addEventListener("click", (e) => {
  if (ccCombo && !ccCombo.contains(e.target)) closeCountryPanel();
});
// Keep the national field to digits only (max 10) and the hidden field synced.
refPhoneNat?.addEventListener("input", () => {
  const digits = refPhoneNat.value.replace(/\D/g, "").slice(0, 10);
  if (refPhoneNat.value !== digits) refPhoneNat.value = digits;
  syncPhone();
});

renderCountryTrigger();
syncPhone();

referralForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const consent = !!refConsent?.checked;
  const submitBtn = document.getElementById("refSubmit");

  if (!lastCheckin) {
    showRefError("Please finish your check-in first — a professional needs to see how you've been doing.");
    document.getElementById("screening")?.scrollIntoView({ behavior: "smooth" });
    return;
  }
  const email = (document.getElementById("refEmail")?.value || "").trim();
  const natDigits = (refPhoneNat?.value || "").replace(/\D/g, "");
  syncPhone();
  const phone = (refPhoneHidden?.value || "").trim();
  const gender = document.getElementById("refGender")?.value || "";
  const age = (document.getElementById("refAge")?.value || "").trim();

  // Only enforce contact rules when the user is consenting to share details.
  if (consent) {
    const problem = validateContact(email, natDigits);
    if (problem) { showRefError(problem); return; }
    // Age is optional, but if given it must be a whole number in the 15–24 range.
    if (age && !(Number.isInteger(Number(age)) && Number(age) >= 15 && Number(age) <= 24)) {
      showRefError("Age must be a whole number between 15 and 24.");
      return;
    }
  }
  showRefError("");

  submitBtn.disabled = true;
  try {
    const res = await fetch("/referral", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        consent,
        profession: document.getElementById("refProfession")?.value || "",
        nickname: document.getElementById("refNickname")?.value || "",
        name: document.getElementById("refName")?.value || "",
        gender,
        age,
        email,
        phone,
        note: document.getElementById("refNote")?.value || "",
        // Carries the check-in answers so the professional can see what was
        // reported. Identifying details still travel only under `consent`.
        checkin: lastCheckin
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Something went wrong.");

    const pv = data.professionalView;
    const headline = data.consent
      ? `✅ Thanks — you're all set. A professional can now see your details and will reach out to you.`
      : `✅ You're referred <strong>anonymously</strong>. A professional will see your reference code and check-in answers — no real name or contact. They can message you back against your code. Tick consent above and resubmit whenever you're ready to talk directly.`;

    refResult.innerHTML = `
      <p class="ref-headline">${headline}</p>
      <p class="ref-code">Reference: <strong>${esc(data.code)}</strong></p>
      <div class="ref-proview">
        <p class="ref-proview-title">👩‍⚕️ What the professional sees now</p>
        <ul>
          <li><span>Reference</span><span>${esc(pv.code)}</span></li>
          <li><span>Check-in band</span><span>${esc(pv.screeningBand)}</span></li>
          <li><span>Wants to talk with</span><span>${esc(pv.preferredProfessional)}</span></li>
          <li><span>Name</span><span>${esc(pv.name)}</span></li>
          <li><span>Gender</span><span>${esc(pv.gender)}</span></li>
          <li><span>Age</span><span>${esc(pv.age)}</span></li>
          <li><span>Email</span><span>${esc(pv.email)}</span></li>
          <li><span>Phone</span><span>${esc(pv.phone)}</span></li>
          ${data.consent ? `<li><span>Note</span><span>${esc(pv.note)}</span></li>` : ""}
        </ul>
      </div>`;
    refResult.hidden = false;
    refResult.scrollIntoView({ behavior: "smooth", block: "nearest" });
  } catch (err) {
    showRefError(err.message);
  } finally {
    submitBtn.disabled = false;
  }
});

/* ---------- A little note, just for you (illustrated postcard) ----------
 * An AI-curated pool of emotion-honest quotes. Every line is chosen to
 * *validate* a feeling and invite self-compassion — deliberately filtering
 * out toxic positivity ("just think happy!", "good vibes only"). Each note
 * carries emotion tags so the pick can meet a range of moods.
 */
const POSTCARD_NOTES = [
  { quote: "It's okay if today all you did was survive. That still counts.", tags: ["overwhelm", "self-compassion"] },
  { quote: "You don't have to feel grateful to be allowed to rest.", tags: ["guilt", "rest"] },
  { quote: "Your feelings make sense, even the ones you can't put into words yet.", tags: ["confusion", "validation"] },
  { quote: "Sad doesn't mean broken. Some days simply weigh more.", tags: ["sadness", "self-compassion"] },
  { quote: "You're allowed to not be okay without owing anyone an explanation.", tags: ["pressure", "boundaries"] },
  { quote: "Healing isn't a straight line. A hard day isn't a step backward.", tags: ["setback", "gentle hope"] },
  { quote: "It's fair that you're tired — you've been carrying a lot.", tags: ["exhaustion", "validation"] },
  { quote: "You can hold hope and grief in the same hand.", tags: ["grief", "complexity"] },
  { quote: "Being gentle with yourself is not the same as giving up.", tags: ["self-criticism", "self-compassion"] },
  { quote: "Anxiety is your mind trying to keep you safe, even when it gets it wrong.", tags: ["anxiety", "understanding"] },
  { quote: "You are not behind. There is no schedule you're failing.", tags: ["comparison", "pressure"] },
  { quote: "Feeling numb is still feeling something. You're not doing this wrong.", tags: ["numbness", "validation"] },
];

const postcard = document.getElementById("postcard");
const postcardQuoteEl = document.getElementById("postcardQuote");
const postcardTagsEl = document.getElementById("postcardTags");
const postcardNewBtn = document.getElementById("postcardNew");
const postcardTimerBar = document.getElementById("postcardTimerBar");
const postcardTimerFill = document.getElementById("postcardTimerFill");

let postcardIndex = -1;

// Deterministic "note of the day" so a return visit on the same day feels
// steady, while the button below draws a fresh one on demand.
function dailyNoteIndex() {
  const now = new Date();
  const daySeed = Number(`${now.getFullYear()}${now.getMonth() + 1}${now.getDate()}`);
  return daySeed % POSTCARD_NOTES.length;
}

function renderPostcard(index) {
  const note = POSTCARD_NOTES[index];
  if (!note || !postcardQuoteEl) return;
  postcardIndex = index;
  postcardQuoteEl.textContent = note.quote;
  if (postcardTagsEl) {
    postcardTagsEl.innerHTML = note.tags
      .map((t) => `<span class="postcard-tag">${escHtml(t)}</span>`)
      .join("");
  }
}

function setPostcardFlipped(flipped) {
  if (!postcard) return;
  postcard.classList.toggle("is-flipped", flipped);
  postcard.setAttribute("aria-pressed", flipped ? "true" : "false");
}

// Pick a random note, avoiding an immediate repeat of the current one.
function randomNoteIndex() {
  if (POSTCARD_NOTES.length <= 1) return 0;
  let next = postcardIndex;
  while (next === postcardIndex) next = Math.floor(Math.random() * POSTCARD_NOTES.length);
  return next;
}

// Reading time for the current note: a base pause plus dwell per word, so
// longer notes stay on screen long enough to actually read.
function readingMs(text) {
  const words = (text || "").trim().split(/\s+/).filter(Boolean).length;
  return 2500 + words * 450;
}

let postcardTimer = null;

// Animate the countdown bar from empty → full over `ms`, so you can see how
// long is left before the next note appears.
function runCountdownBar(ms) {
  if (!postcardTimerBar || !postcardTimerFill) return;
  postcardTimerBar.hidden = false;
  postcardTimerFill.classList.remove("is-counting");
  postcardTimerFill.style.transition = "none";
  // Force a reflow so the reset to width:0 takes effect before we animate.
  void postcardTimerFill.offsetWidth;
  postcardTimerFill.style.transition = `width ${ms}ms linear`;
  postcardTimerFill.classList.add("is-counting");
}

function hideCountdownBar() {
  if (!postcardTimerBar || !postcardTimerFill) return;
  postcardTimerFill.classList.remove("is-counting");
  postcardTimerFill.style.transition = "none";
  postcardTimerBar.hidden = true;
}

function clearPostcardTimer() {
  if (postcardTimer) { clearTimeout(postcardTimer); postcardTimer = null; }
}

// While the card is open, queue the next random note. The delay scales with
// how many words the current note has.
function schedulePostcardTimer() {
  clearPostcardTimer();
  const note = POSTCARD_NOTES[postcardIndex];
  if (!note) return;
  const ms = readingMs(note.quote);
  runCountdownBar(ms);
  postcardTimer = setTimeout(() => {
    renderPostcard(randomNoteIndex());
    schedulePostcardTimer();
  }, ms);
}

// Show a fresh random note on the open side and (re)start the timer.
function openRandomNote() {
  renderPostcard(randomNoteIndex());
  setPostcardFlipped(true);
  schedulePostcardTimer();
}

// Tap the postcard to flip. Opening it draws a random note and starts the
// auto-advance timer; closing it stops the timer.
postcard?.addEventListener("click", () => {
  const opening = !postcard.classList.contains("is-flipped");
  if (opening) {
    openRandomNote();
  } else {
    setPostcardFlipped(false);
    clearPostcardTimer();
    hideCountdownBar();
  }
});

// The button draws a different note, reveals it, and restarts the timer.
postcardNewBtn?.addEventListener("click", openRandomNote);

renderPostcard(dailyNoteIndex());

// Show the intro on load.
renderIntro();
