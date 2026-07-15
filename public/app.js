/* ---------- Companion chat (unchanged behavior) ---------- */
const sendBtn = document.getElementById("send");
const message = document.getElementById("message");
const output = document.getElementById("output");
const chips = document.querySelectorAll(".chip");
const companion = document.getElementById("companion");

chips.forEach((chip) => {
  chip.addEventListener("click", () => {
    const text = chip.textContent.replace(/^[^\w]+/, "").trim();
    message.value = message.value ? `${message.value} ${text}` : text;
    message.focus();
  });
});

async function sendMessage() {
  const text = message.value.trim();
  if (!text) { message.focus(); return; }
  output.classList.add("is-thinking");
  output.textContent = "Milo is thinking… 💭";
  sendBtn.disabled = true;
  try {
    const response = await fetch("/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: text })
    });
    const data = await response.json();
    output.classList.remove("is-thinking");
    output.textContent = data.text || data.error || "Hmm, no reply came through. Try again in a moment.";
  } catch (error) {
    output.classList.remove("is-thinking");
    output.textContent = "It looks like the server isn't reachable. Please confirm it's running at http://localhost:3000.";
  } finally {
    sendBtn.disabled = false;
  }
}
sendBtn?.addEventListener("click", sendMessage);
message?.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") sendMessage();
});

/* ---------- PHQ-9 gentle garden journey ---------- */
// Standard PHQ-9 items and answer scale — wording and 0-3 anchors are fixed so
// the score stays clinically meaningful. Scoring happens on the server.
const PHQ9 = [
  "Little interest or pleasure in doing things",
  "Feeling down, depressed, or hopeless",
  "Trouble falling or staying asleep, or sleeping too much",
  "Feeling tired or having little energy",
  "Poor appetite or overeating",
  "Feeling bad about yourself — or that you are a failure or have let yourself or your family down",
  "Trouble concentrating on things, such as reading or watching television",
  "Moving or speaking so slowly that others could notice — or the opposite, being fidgety and restless",
  "Thoughts that you would be better off dead, or of hurting yourself in some way"
];
const OPTIONS = [
  { v: 0, label: "Not at all" },
  { v: 1, label: "Several days" },
  { v: 2, label: "More than half the days" },
  { v: 3, label: "Nearly every day" }
];
// Gentle words between steps — encouragement, never tied to the answer given.
const CHEERS = ["You're doing great.", "Thanks for being honest.", "Take all the time you need.",
  "One gentle step at a time.", "I'm right here with you.", "No wrong answers here."];
// Cosmetic plants — the garden fills as steps complete, not by what you answer.
const PLANTS = ["🌷", "🌸", "🌼", "🪻", "🌻", "🌺", "🌿", "🍀", "🌾"];

const journey = document.getElementById("journey");
const garden = document.getElementById("garden");
const progressLabel = document.getElementById("progressLabel");
const startBtn = document.getElementById("start");

let answers = new Array(9).fill(null);
let step = -1; // -1 = intro, 0..8 = questions, 9 = result

function renderGarden(grown) {
  garden.innerHTML = PLANTS.map((p, i) =>
    `<span class="plant ${i < grown ? "plant--grown" : ""}">${i < grown ? p : "·"}</span>`
  ).join("");
}

function startJourney() {
  answers = new Array(9).fill(null);
  step = -1;
  renderIntro();
  document.getElementById("screening").scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderIntro() {
  progressLabel.textContent = "A little garden grows as you go 🌱";
  renderGarden(0);
  journey.innerHTML = `
    <div class="j-card j-intro">
      <p class="j-milo">🌱 <strong>Milo:</strong> Hi! We'll take this one small question at a time.
        Think about the <strong>last 2 weeks</strong> — there are no right or wrong answers.</p>
      <p class="muted">Your answers are added up privately on the server and aren't saved.</p>
      <button class="btn btn--primary" id="beginBtn">Begin the check-in</button>
    </div>`;
  document.getElementById("beginBtn").addEventListener("click", () => { step = 0; renderQuestion(); });
}

function renderQuestion() {
  const n = step + 1;
  const isItem9 = step === 8;
  progressLabel.textContent = `Step ${n} of 9`;
  renderGarden(step); // plants grown = questions completed so far
  journey.innerHTML = `
    <div class="j-card">
      <div class="j-head">
        <span class="j-count">Question ${n} of 9</span>
        <span class="j-frame">Over the last 2 weeks, how often have you been bothered by…</span>
      </div>
      <p class="j-q">${PHQ9[step]}</p>
      <div class="j-options" role="group" aria-label="Choose one">
        ${OPTIONS.map((o) => `
          <button class="j-opt ${answers[step] === o.v ? "is-picked" : ""}" data-v="${o.v}">
            <span class="j-opt-label">${o.label}</span>
          </button>`).join("")}
      </div>
      ${isItem9 ? `<p class="j-gentle">💛 This one can be heavy. Whatever you choose, support is here for you.</p>` : ""}
      <div class="j-nav">
        <button class="btn btn--ghost" id="backBtn" ${step === 0 ? "disabled" : ""}>Back</button>
        <span class="j-cheer">${CHEERS[step % CHEERS.length]}</span>
      </div>
    </div>`;

  journey.querySelectorAll(".j-opt").forEach((btn) => {
    btn.addEventListener("click", () => {
      answers[step] = Number(btn.dataset.v);
      if (step < 8) { step += 1; renderQuestion(); }
      else { submitAnswers(); }
    });
  });
  document.getElementById("backBtn").addEventListener("click", () => {
    if (step > 0) { step -= 1; renderQuestion(); }
  });
}

async function submitAnswers() {
  progressLabel.textContent = "Your garden is in full bloom 🌸";
  renderGarden(9);
  journey.innerHTML = `<div class="j-card j-loading"><p class="j-milo">🌸 <strong>Milo:</strong> Adding up your garden… one moment.</p></div>`;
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
    journey.innerHTML = `<div class="j-card"><p class="j-q">Sorry — we couldn't add up your answers just now.</p>
      <p class="muted">${err.message}</p>
      <button class="btn btn--primary" id="retryBtn">Try again</button></div>`;
    document.getElementById("retryBtn").addEventListener("click", submitAnswers);
  }
}

function renderResult(data) {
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
      <p class="muted result-note">This is a gentle screening, not a diagnosis. A caring professional can help you understand it.</p>
      <div class="j-nav j-nav--result">
        <button class="btn btn--primary" id="talkBtn">Talk it through with Milo</button>
        <button class="btn btn--ghost" id="restartBtn">Start over</button>
      </div>
    </div>`;

  document.getElementById("talkBtn").addEventListener("click", () => {
    companion.scrollIntoView({ behavior: "smooth", block: "start" });
    message.focus();
  });
  document.getElementById("restartBtn").addEventListener("click", startJourney);
}

startBtn?.addEventListener("click", startJourney);

// Show the intro on load.
renderIntro();
