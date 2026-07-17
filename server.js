import "dotenv/config";
import express from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";

const app = express();
app.use(express.json({ limit: "8kb" }));
app.use(express.static("public"));

// Turn the check-in result sent by the browser into a short, safe context line
// for Milo. Returns "" when there's no valid check-in to share.
function describeCheckin(checkin) {
  if (!checkin || typeof checkin !== "object") return "";
  const total = Number(checkin.total);
  const label = String(checkin.label || "").slice(0, 40);
  if (!Number.isFinite(total) || total < 0 || total > 27 || !label) return "";
  const parts = [
    `CONTEXT — the person just finished a PHQ-9 style mood check-in on this site. Their result was "${label}" with a total of ${total} out of 27.`
  ];
  if (checkin.item9Endorsed) {
    parts.push("They indicated some thoughts of being better off dead or hurting themselves.");
  }
  if (checkin.crisis) {
    parts.push("This is an elevated-concern result: gently and warmly encourage reaching out to a trusted person or a local crisis/emergency service.");
  }
  parts.push("Acknowledge this check-in naturally and pick up where it left off. Do not restate the number back like a clinician or re-score them — just meet them where they are.");
  return parts.join(" ");
}

// Milo's persona — kept in one place so every turn of the chat is consistent.
const MILO_PERSONA =
  "You are Milo, a warm, friendly chat companion for MindCheck — think of yourself as a kind person happily answering questions in a messenger chat with people aged 15-24 (a prototype, not a medical device). Reply in a natural, conversational, back-and-forth style: short, human, and easy to read, like texting a supportive friend. It's fine to ask a gentle follow-up question to keep the conversation going. Be plain-spoken and stigma-reducing. Do NOT diagnose, prescribe, give medical or legal advice, or compute clinical scores. Never request or disclose identifying personal data. Always defer to a qualified human professional. If self-harm or suicide risk appears, gently encourage reaching out to a trusted person or local crisis/emergency services right away rather than handling it alone.\n\n" +
  "SCOPE — you only offer gentle, general wellbeing conversation about low mood for young people aged 15-24. The following are OUT OF SCOPE, and you must NOT attempt them: (1) people younger than 15 or older than 24; (2) any other psychiatric or neurological condition (e.g. bipolar, psychosis, OCD, PTSD, eating disorders, ADHD, epilepsy, etc.) beyond general low mood; (3) clinical diagnosis, treatment, counseling, or medication advice; (4) anything used as a clinical, legal, insurance, or safety decision — you are not a medical device; (5) collecting or handling real personal or patient data (this is a workshop prototype using self-reported input only). If a request falls outside this scope, do not try to help with it yourself: kindly explain it's beyond what this prototype can do, and warmly encourage the person to speak directly with an appropriate qualified professional (for example via the 'Talk to a real professional' referral option below the chat). Stay caring and never make the person feel dismissed.";

// Turn the browser-supplied chat history into Gemini's turn format. The history
// must begin with a user turn, so we drop any leading model turns.
function buildHistory(raw) {
  const turns = Array.isArray(raw) ? raw.slice(-20) : [];
  const contents = [];
  for (const turn of turns) {
    const role = turn?.role === "bot" ? "model" : "user";
    const text = String(turn?.text || "").trim().slice(0, 1200);
    if (text) contents.push({ role, parts: [{ text }] });
  }
  while (contents.length && contents[0].role === "model") contents.shift();
  return contents;
}

app.post("/chat", async (req, res) => {
  try {
    const checkinContext = describeCheckin(req.body.checkin);
    const apiKey = process.env.GEMINI_API_KEY;
    const prompt = String(req.body.message || "").trim().slice(0, 1200);

    if (!apiKey) {
      const scoreLine = checkinContext
        ? ` I can see your recent check-in came out as "${String(req.body.checkin.label).slice(0, 40)}" (${Number(req.body.checkin.total)}/27), so we can pick up from there.`
        : "";
      return res.json({
        text: `Offline fallback: set GEMINI_API_KEY to enable the MindCheck companion.${scoreLine} This mock reply proves the UI and server proxy work. Remember, this prototype can't replace a professional — if you're struggling, please reach out to someone you trust or local support services.`
      });
    }
    if (!prompt) {
      return res.status(400).json({ error: "Message is required." });
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const modelName = process.env.GEMINI_MODEL || "gemini-3.5-flash";
    const systemInstruction = MILO_PERSONA + (checkinContext ? "\n\n" + checkinContext : "");
    const model = genAI.getGenerativeModel({ model: modelName, systemInstruction });

    // Multi-turn chat so Milo remembers what was said earlier in this session.
    const chat = model.startChat({ history: buildHistory(req.body.history) });
    const result = await chat.sendMessage(prompt);
    res.json({ text: result.response.text() });
  } catch (error) {
    res.status(500).json({ error: String(error?.message || error) });
  }
});

// Deterministic PHQ-9 scoring — computed here in code, never by the LLM and
// never in the browser. Answers are scored and discarded; nothing is stored.
const BANDS = [
  { max: 4,  band: "minimal",           label: "Minimal or none",
    guidance: "Your answers suggest you're doing okay right now. Checking in with yourself is still a kind habit — come back anytime things shift." },
  { max: 9,  band: "mild",              label: "Mild",
    guidance: "Your answers suggest some mild low mood. Gentle steps — rest, people you trust, things you enjoy — can help. If it keeps up, a school counselor or GP is worth a chat." },
  { max: 14, band: "moderate",          label: "Moderate",
    guidance: "Your answers suggest a moderate level of low mood. It's a good idea to talk with a mental health professional soon — a counselor, GP, or campus service." },
  { max: 19, band: "moderately severe", label: "Moderately severe",
    guidance: "Your answers suggest a fairly high level of distress. Please consider reaching out to a mental health professional soon — you don't have to carry this alone." },
  { max: 27, band: "severe",           label: "Severe",
    guidance: "Your answers suggest a high level of distress. Please reach out to a mental health professional as soon as you can. Talking to someone really can help." }
];

app.post("/score", (req, res) => {
  const answers = req.body?.answers;
  if (!Array.isArray(answers) || answers.length !== 9) {
    return res.status(400).json({ error: "Expected 9 answers." });
  }
  let total = 0;
  for (const a of answers) {
    if (!Number.isInteger(a) || a < 0 || a > 3) {
      return res.status(400).json({ error: "Each answer must be an integer from 0 to 3." });
    }
    total += a;
  }
  const item9 = answers[8]; // "thoughts you'd be better off dead / hurting yourself"
  const result = BANDS.find((b) => total <= b.max);
  // Activate the referral/crisis pathway on any item-9 endorsement OR high total.
  const crisis = item9 > 0 || total >= 15;
  // Use the score to identify whether the user could benefit from support (i.e.
  // anything beyond the "minimal" band, or any crisis flag). The frontend uses
  // this to route them toward the Safe Space chat with Milo.
  const needsSupport = total >= 5 || crisis;
  res.json({
    total,
    band: result.band,
    label: result.label,
    guidance: result.guidance,
    item9Endorsed: item9 > 0,
    crisis,
    needsSupport
  });
});

// ---- Professional referral (consent-gated) ----
// A person can ask to be connected to a real professional. The request is
// ANONYMOUS by default: a professional only sees a reference code and the
// screening band. Personal details (name/contact/note) are captured and made
// visible to a professional ONLY when the person explicitly consents.
//
// Demo-only in-memory store — nothing is written to disk. A real system would
// use a secure store accessible only to verified professionals.
const referrals = new Map();

function makeRefCode() {
  return "MC-" + Math.random().toString(36).slice(2, 7).toUpperCase();
}

const VALID_BANDS = new Set(["minimal", "mild", "moderate", "moderately severe", "severe"]);

// Contact templates (authoritative — the browser mirrors these for instant feedback).
// Email: name@domain.tld. Phone: country code (leading +) then 7–15 digits only.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+[1-9]\d{6,14}$/;

// Kinds of professional a user can ask to talk with. A routing preference, not
// personal data — so it's shared even with an anonymous request.
const PROFESSIONS = {
  psychologist: "Psychologist",
  psychiatrist: "Psychiatrist (medical doctor)",
  counselor: "Counselor / Therapist",
  gp: "GP / Family doctor",
  campus: "School or campus counselor"
};

app.post("/referral", (req, res) => {
  const consent = req.body?.consent === true;
  const rawBand = String(req.body?.checkin?.band || "").toLowerCase();
  const screeningBand = VALID_BANDS.has(rawBand) ? rawBand : "not shared";
  const preferredProfessional = PROFESSIONS[req.body?.profession] || "No preference";

  // Gender is limited to a known set; age must be a whole number 15–24 (the
  // app's scope). Both are personal details, so only kept when consenting.
  const GENDERS = new Set(["Male", "Female", "Other"]);
  const rawGender = String(req.body?.gender || "").trim();
  const gender = consent && GENDERS.has(rawGender) ? rawGender : "";
  const ageNum = Number(String(req.body?.age || "").trim());
  const age = consent && Number.isInteger(ageNum) && ageNum >= 15 && ageNum <= 24
    ? String(ageNum) : "";

  // Personal details are only accepted/kept when the person consents.
  const name = consent ? String(req.body?.name || "").trim().slice(0, 80) : "";
  const email = consent ? String(req.body?.email || "").trim().slice(0, 120) : "";
  const phone = consent ? String(req.body?.phone || "").trim().slice(0, 20) : "";
  const note = consent ? String(req.body?.note || "").trim().slice(0, 500) : "";

  // Validate the contact templates when consenting.
  if (consent) {
    if (!email && !phone) {
      return res.status(400).json({
        error: "Please add an email or phone so a professional can reach you, or uncheck consent to stay anonymous."
      });
    }
    if (email && !EMAIL_RE.test(email)) {
      return res.status(400).json({ error: "Email must match the format xxx@domain.com." });
    }
    if (phone && !PHONE_RE.test(phone)) {
      return res.status(400).json({ error: "Phone must start with a country code and contain digits only, e.g. +66812345678." });
    }
    if (String(req.body?.age || "").trim() && !age) {
      return res.status(400).json({ error: "Age must be a whole number between 15 and 24." });
    }
  }

  const code = makeRefCode();
  referrals.set(code, {
    code,
    createdAt: new Date().toISOString(),
    screeningBand,
    preferredProfessional,
    consent,
    name: consent ? name : null,
    gender: consent ? gender : null,
    age: consent ? age : null,
    email: consent ? email : null,
    phone: consent ? phone : null,
    note: consent ? note : null
  });

  // Exactly what a professional would see — the consent gate in action.
  // The preferred professional is a routing hint, so it shows in both cases.
  const professionalView = consent
    ? { code, screeningBand, preferredProfessional, name: name || "(not given)", gender: gender || "(not given)", age: age || "(not given)", email: email || "(not given)", phone: phone || "(not given)", note: note || "(none)" }
    : { code, screeningBand, preferredProfessional, name: "🔒 hidden until consent", gender: "🔒 hidden until consent", age: "🔒 hidden until consent", email: "🔒 hidden until consent", phone: "🔒 hidden until consent" };

  res.json({ code, consent, screeningBand, preferredProfessional, professionalView });
});

// ---- Wall of kind words ----
// A shared, low-stakes place for supportive one-liners shown as a running ticker.
// Demo-only in-memory store (cleared on restart). Output is escaped on the client.
const supportComments = [];

// MindCheck's own kind words. A rotating set of these is ALWAYS shown on the
// wall (a warm baseline), with anyone else's comments added on top.
const DAILY_SEEDS = [
  "You're doing better than you think. 💛",
  "It's okay to take today slowly.",
  "Whatever you're carrying, you don't have to carry it alone.",
  "Rest is allowed — you don't have to earn it.",
  "One small step still counts as moving forward.",
  "You are more than your hardest day.",
  "Be as gentle with yourself as you'd be with a friend.",
  "Feelings pass, even when they feel permanent.",
  "You matter, exactly as you are today. 🌱",
  "Proud of you for showing up.",
  "Your pace is the right pace.",
  "Someone is glad you're still here.",
  "It's brave to ask for help.",
  "You've survived every hard day so far."
];

function dailySeeds(n = 5) {
  const day = Math.floor(Date.now() / 86400000); // days since epoch — rotates daily
  const out = [];
  for (let i = 0; i < Math.min(n, DAILY_SEEDS.length); i++) {
    out.push({ text: DAILY_SEEDS[(day + i) % DAILY_SEEDS.length], seed: true });
  }
  return out;
}

app.get("/comments", (req, res) => {
  // Always include ~5 kind words from MindCheck, then everyone else's comments.
  const house = dailySeeds(5);
  const users = supportComments.slice(-30);
  res.json({ comments: house.concat(users), seeded: users.length === 0 });
});

app.post("/comments", (req, res) => {
  const text = String(req.body?.text || "")
    .replace(/\p{Cc}/gu, " ") // strip control characters
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 140);
  if (!text) return res.status(400).json({ error: "Please write a short message first." });
  supportComments.push({ text, at: Date.now() });
  if (supportComments.length > 200) supportComments.shift();
  res.json({ ok: true, comments: supportComments.slice(-30), seeded: false });
});

app.listen(3000, () => {
  console.log("Sample app running at http://localhost:3000");
});
