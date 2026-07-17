import "dotenv/config";
import crypto from "node:crypto";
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

// Age is captured exactly (15–24) but professionals only ever see a coarse band —
// a range is enough to route a case, and leaks less than a birth year.
function ageRange(age) {
  const n = Number(age);
  if (!Number.isInteger(n)) return "";
  if (n <= 17) return "15–17";
  if (n <= 20) return "18–20";
  return "21–24";
}

app.post("/referral", (req, res) => {
  const consent = req.body?.consent === true;
  const rawBand = String(req.body?.checkin?.band || "").toLowerCase();
  const screeningBand = VALID_BANDS.has(rawBand) ? rawBand : "not shared";
  const professionKey = PROFESSIONS[req.body?.profession] ? req.body.profession : "";
  const preferredProfessional = PROFESSIONS[req.body?.profession] || "No preference";

  // A nickname is NOT consent-gated: it's how a professional addresses someone who
  // is still anonymous. The intake form asks for a nickname only, never a real name.
  const nickname = String(req.body?.nickname || "")
    .replace(/\p{Cc}/gu, " ").replace(/\s+/g, " ").trim().slice(0, 40);

  // The check-in answers travel with a referral ONLY because the person chose to be
  // referred — /score itself still scores and discards. Item 9 is included, so the
  // intake copy tells the person their answers are shared with the professional.
  const rawAnswers = req.body?.checkin?.answers;
  const answers = Array.isArray(rawAnswers) && rawAnswers.length === 9 &&
    rawAnswers.every((a) => Number.isInteger(a) && a >= 0 && a <= 3)
    ? rawAnswers.slice() : null;

  const rawTotal = Number(req.body?.checkin?.total);
  const screeningTotal = Number.isInteger(rawTotal) && rawTotal >= 0 && rawTotal <= 27 ? rawTotal : null;
  const crisis = req.body?.checkin?.crisis === true;
  const item9Endorsed = req.body?.checkin?.item9Endorsed === true;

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

  // A referral has to carry something a professional can act on. Without a
  // check-in there is no band, no answers and no urgency — just an empty code,
  // which wastes the person's time and the professional's. The check-in is the
  // one thing every referral needs; everything else is genuinely optional.
  if (!answers || screeningTotal === null) {
    return res.status(400).json({
      error: "Please finish your check-in first — a professional needs to see how you've been doing before they can help.",
      needsCheckin: true
    });
  }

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
    screeningTotal,
    crisis,
    item9Endorsed,
    answers,
    professionKey,
    preferredProfessional,
    nickname: nickname || null,
    consent,
    name: consent ? name : null,
    gender: consent ? gender : null,
    age: consent ? age : null,
    email: consent ? email : null,
    phone: consent ? phone : null,
    note: consent ? note : null,
    // Case-management state used by the professional portal.
    status: "new",
    assignedTo: null,
    shared: false,
    escalated: false,
    notes: [],
    messages: [],
    audit: [{ at: Date.now(), who: "intake", action: "submitted", detail: consent ? "with consent" : "anonymous" }]
  });

  // Exactly what a professional would see — the consent gate in action.
  // The preferred professional is a routing hint, so it shows in both cases.
  const professionalView = consent
    ? { code, screeningBand, preferredProfessional, name: name || "(not given)", gender: gender || "(not given)", age: age || "(not given)", email: email || "(not given)", phone: phone || "(not given)", note: note || "(none)" }
    : { code, screeningBand, preferredProfessional, name: "🔒 hidden until consent", gender: "🔒 hidden until consent", age: "🔒 hidden until consent", email: "🔒 hidden until consent", phone: "🔒 hidden until consent" };

  res.json({ code, consent, screeningBand, preferredProfessional, professionalView });
});

// ============================================================================
// Professional portal — /pro (static) + /api/pro/* (this section)
// ============================================================================
// PROTOTYPE AUTH. This demonstrates the *shape* of a consent-gated clinical
// portal: password hashing, sessions, idle timeout, row-level access, re-auth
// for contact reveal, and an audit trail. It is NOT production security and is
// NOT HIPAA/PDPA-compliant — accounts are hardcoded demo logins, every store is
// in-memory and wiped on restart, the audit log is not tamper-evident, there is
// no license verification, no TLS, and no real SSO. Do not put real patient data
// anywhere near it.

const SESSION_IDLE_MS = 20 * 60 * 1000;  // idle timeout for a portal session
const REAUTH_WINDOW_MS = 5 * 60 * 1000;  // how long a re-auth unlocks contact reveal

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function makeAccount({ email, name, role, institution, license, sso = false }) {
  // Demo password — override with PRO_DEMO_PASSWORD. Documented in the README;
  // there are no real credentials in this repo.
  const password = process.env.PRO_DEMO_PASSWORD || "demo1234";
  const salt = crypto.randomBytes(16).toString("hex");
  return { email, name, role, institution, license, sso, salt, hash: hashPassword(password, salt), acceptedTermsAt: null };
}

const PRO_ACCOUNTS = new Map(
  [
    { email: "dr.chen@example.org",    name: "Dr. Mei Chen",    role: "psychologist", institution: "Riverside Psychology", license: "PSY-33481" },
    { email: "dr.rivera@example.org",  name: "Dr. Ana Rivera",  role: "psychiatrist", institution: "Northside Clinic",     license: "MD-90217" },
    { email: "s.okafor@example.org",   name: "Sam Okafor",      role: "counselor",    institution: "Open Door Counseling", license: "LPC-11902" },
    { email: "dr.patel@example.org",   name: "Dr. Ravi Patel",  role: "gp",           institution: "Elm Street Practice",  license: "MD-45120" },
    { email: "counseling@campus.example.edu", name: "Campus Counseling", role: "campus", institution: "NCKU Student Wellbeing", license: "INST-0041", sso: true }
  ].map((a) => [a.email, makeAccount(a)])
);

const sessions = new Map();       // token → { email, createdAt, lastSeen, reauthAt }
const loginAttempts = new Map();  // email → { count, first }

function parseCookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

function verifyPassword(account, password) {
  const candidate = Buffer.from(hashPassword(String(password || ""), account.salt), "hex");
  const known = Buffer.from(account.hash, "hex");
  return candidate.length === known.length && crypto.timingSafeEqual(candidate, known);
}

// Idle-timeout check. Any authenticated request refreshes lastSeen.
function currentSession(req) {
  const token = parseCookies(req).pro_session;
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (Date.now() - session.lastSeen > SESSION_IDLE_MS) {
    sessions.delete(token);
    return null;
  }
  session.lastSeen = Date.now();
  return { token, session, account: PRO_ACCOUNTS.get(session.email) };
}

function requirePro(req, res, next) {
  const ctx = currentSession(req);
  if (!ctx?.account) {
    return res.status(401).json({ error: "Your session has expired. Please sign in again.", expired: true });
  }
  req.pro = ctx;
  next();
}

function sessionCookie(token) {
  // `secure` is intentionally omitted: the prototype runs on http://localhost.
  // A real deployment must set Secure and serve over TLS only.
  return `pro_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_IDLE_MS / 1000}`;
}

function startSession(res, email) {
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, { email, createdAt: Date.now(), lastSeen: Date.now(), reauthAt: 0 });
  res.setHeader("Set-Cookie", sessionCookie(token));
  return token;
}

function publicAccount(account) {
  return {
    email: account.email, name: account.name, role: account.role,
    roleLabel: PROFESSIONS[account.role] || account.role,
    institution: account.institution, license: account.license,
    needsTerms: !account.acceptedTermsAt
  };
}

app.post("/api/pro/login", (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase().slice(0, 120);
  const password = String(req.body?.password || "");

  // Crude per-account throttle. A real portal would also throttle per IP and
  // add exponential backoff — this only blunts trivial guessing in the demo.
  const now = Date.now();
  const attempt = loginAttempts.get(email);
  if (attempt && now - attempt.first < 10 * 60 * 1000 && attempt.count >= 5) {
    return res.status(429).json({ error: "Too many attempts. Please wait a few minutes and try again." });
  }

  const account = PRO_ACCOUNTS.get(email);
  // Same message whether the address is unknown or the password is wrong, so the
  // form can't be used to discover which professionals have accounts.
  if (!account || !verifyPassword(account, password)) {
    const next = attempt && now - attempt.first < 10 * 60 * 1000
      ? { count: attempt.count + 1, first: attempt.first } : { count: 1, first: now };
    loginAttempts.set(email, next);
    return res.status(401).json({ error: "Email or password is incorrect." });
  }

  loginAttempts.delete(email);
  startSession(res, email);
  res.json({ account: publicAccount(account) });
});

// Mock institutional SSO. A real integration would be SAML/OIDC against the
// institution's IdP; this just signs in the demo campus account.
app.post("/api/pro/sso", (req, res) => {
  const account = PRO_ACCOUNTS.get("counseling@campus.example.edu");
  if (!account) return res.status(500).json({ error: "SSO demo account missing." });
  startSession(res, account.email);
  res.json({ account: publicAccount(account), demo: true });
});

app.post("/api/pro/logout", (req, res) => {
  const token = parseCookies(req).pro_session;
  if (token) sessions.delete(token);
  res.setHeader("Set-Cookie", "pro_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0");
  res.json({ ok: true });
});

app.get("/api/pro/me", requirePro, (req, res) => {
  res.json({ account: publicAccount(req.pro.account) });
});

app.post("/api/pro/accept-terms", requirePro, (req, res) => {
  req.pro.account.acceptedTermsAt = new Date().toISOString();
  res.json({ account: publicAccount(req.pro.account) });
});

// Re-authentication. Required before contact details are revealed, and only
// valid for REAUTH_WINDOW_MS afterwards.
app.post("/api/pro/reauth", requirePro, (req, res) => {
  if (!verifyPassword(req.pro.account, req.body?.password)) {
    return res.status(401).json({ error: "Password is incorrect." });
  }
  req.pro.session.reauthAt = Date.now();
  res.json({ ok: true, until: Date.now() + REAUTH_WINDOW_MS });
});

// ---- Row-level access ----
// A professional may see a case only when it was routed to their specialty, or
// left open to any specialty, or explicitly assigned/escalated to them.
function canAccess(referral, account) {
  if (referral.assignedTo === account.email) return true;
  if (referral.escalated && account.role === "psychiatrist") return true;
  if (!referral.professionKey) return true;            // "No preference" → open pool
  return referral.professionKey === account.role;
}

const URGENCY = {
  "severe": { level: 4, label: "High" },
  "moderately severe": { level: 3, label: "Elevated" },
  "moderate": { level: 2, label: "Moderate" },
  "mild": { level: 1, label: "Low" },
  "minimal": { level: 0, label: "Minimal" },
  "not shared": { level: 0, label: "Unknown" }
};

function urgencyOf(referral) {
  // A crisis flag outranks the band it came from — item 9 is never "just moderate".
  if (referral.crisis) return { level: 5, label: "Crisis" };
  return URGENCY[referral.screeningBand] || URGENCY["not shared"];
}

// The list row. Deliberately narrow: no name, no contact, no answers — those
// live behind the case detail and (for contact) behind consent + re-auth.
function caseRow(referral) {
  const urgency = urgencyOf(referral);
  return {
    code: referral.code,
    band: referral.screeningBand,
    urgency: urgency.label,
    urgencyLevel: urgency.level,
    crisis: referral.crisis,
    preferredProfessional: referral.preferredProfessional,
    nickname: referral.nickname,           // a nickname, never a legal name
    ageRange: referral.consent ? ageRange(referral.age) : "",
    gender: referral.consent ? referral.gender || "" : "",
    submittedAt: referral.createdAt,
    status: referral.status,
    consent: referral.consent,
    assignedToMe: false,                   // filled per-request below
    escalated: referral.escalated
  };
}

app.get("/api/pro/cases", requirePro, (req, res) => {
  const account = req.pro.account;
  const { urgency, status, consent } = req.query;
  const sort = req.query.sort === "recent" ? "recent" : "urgent";

  let rows = [...referrals.values()]
    .filter((r) => canAccess(r, account))
    .map((r) => ({ ...caseRow(r), assignedToMe: r.assignedTo === account.email }));

  if (status && status !== "all") rows = rows.filter((r) => r.status === status);
  if (urgency && urgency !== "all") rows = rows.filter((r) => r.urgency.toLowerCase() === String(urgency).toLowerCase());
  if (consent === "anonymous") rows = rows.filter((r) => !r.consent);
  if (consent === "consented") rows = rows.filter((r) => r.consent);

  rows.sort((a, b) => sort === "recent"
    ? new Date(b.submittedAt) - new Date(a.submittedAt)
    : b.urgencyLevel - a.urgencyLevel || new Date(b.submittedAt) - new Date(a.submittedAt));

  res.json({ cases: rows, role: account.role, roleLabel: PROFESSIONS[account.role] || account.role });
});

const PHQ9_ITEMS = [
  "Little interest or pleasure in doing things",
  "Feeling down, depressed, or hopeless",
  "Trouble falling/staying asleep, or sleeping too much",
  "Feeling tired or having little energy",
  "Poor appetite or overeating",
  "Feeling bad about yourself, or that you're a failure",
  "Trouble concentrating on things",
  "Moving/speaking slowly, or being restless or fidgety",
  "Thoughts that you'd be better off dead, or of hurting yourself"
];
const FREQ_LABELS = ["Not at all", "Several days", "More than half the days", "Nearly every day"];

function auditLog(referral, who, action, detail = "") {
  referral.audit.push({ at: Date.now(), who, action, detail });
  if (referral.audit.length > 200) referral.audit.shift();
}

app.get("/api/pro/cases/:code", requirePro, (req, res) => {
  const account = req.pro.account;
  const referral = referrals.get(String(req.params.code).toUpperCase());
  if (!referral || !canAccess(referral, account)) {
    // Same 404 for "missing" and "not yours" — an existing-but-inaccessible case
    // shouldn't be discoverable by probing reference codes.
    return res.status(404).json({ error: "Case not found, or not available to your specialty." });
  }

  auditLog(referral, account.email, "viewed");

  // Notes are private to their author unless the case has been shared/escalated.
  const notes = referral.notes
    .filter((n) => n.author === account.email || referral.shared)
    .map((n) => ({ ...n, mine: n.author === account.email }));

  const intake = referral.answers
    ? referral.answers.map((score, i) => ({ item: PHQ9_ITEMS[i], score, label: FREQ_LABELS[score] }))
    : null;

  res.json({
    ...caseRow(referral),
    assignedToMe: referral.assignedTo === account.email,
    shared: referral.shared,
    item9Endorsed: referral.item9Endorsed,
    screeningTotal: referral.screeningTotal,
    intake,
    note: referral.consent ? referral.note : null,
    // Contact is never included here — it requires an explicit reveal + re-auth.
    contactAvailable: referral.consent,
    messages: referral.messages,
    notes,
    audit: referral.audit.slice(-40)
  });
});

// The consent gate + re-auth gate, in one place. Contact details leave the
// server only through this route, and only for a consented case.
app.post("/api/pro/cases/:code/reveal", requirePro, (req, res) => {
  const account = req.pro.account;
  const referral = referrals.get(String(req.params.code).toUpperCase());
  if (!referral || !canAccess(referral, account)) {
    return res.status(404).json({ error: "Case not found, or not available to your specialty." });
  }
  if (!referral.consent) {
    auditLog(referral, account.email, "reveal-denied", "no consent on file");
    return res.status(403).json({ error: "This person has not consented to share contact details. Use the anonymous channel instead." });
  }
  if (Date.now() - req.pro.session.reauthAt > REAUTH_WINDOW_MS) {
    return res.status(403).json({ error: "Please confirm your password to view contact details.", needsReauth: true });
  }

  auditLog(referral, account.email, "revealed-contact", "consent on file");
  res.json({
    name: referral.name || "(not given)",
    email: referral.email || "(not given)",
    phone: referral.phone || "(not given)",
    age: referral.age || "(not given)",
    gender: referral.gender || "(not given)"
  });
});

const ACTIONS = new Set(["respond", "escalate", "resolve", "request-info", "assign", "note"]);

app.post("/api/pro/cases/:code/action", requirePro, (req, res) => {
  const account = req.pro.account;
  const referral = referrals.get(String(req.params.code).toUpperCase());
  if (!referral || !canAccess(referral, account)) {
    return res.status(404).json({ error: "Case not found, or not available to your specialty." });
  }

  const action = String(req.body?.action || "");
  if (!ACTIONS.has(action)) return res.status(400).json({ error: "Unknown action." });

  const text = String(req.body?.text || "")
    .replace(/\p{Cc}/gu, " ").replace(/\s+/g, " ").trim().slice(0, 800);

  switch (action) {
    case "respond":
    case "request-info": {
      if (!text) return res.status(400).json({ error: "Please write a message first." });
      // Messages go to the anonymous channel, keyed only by reference code — a
      // professional can reach the person without ever learning who they are.
      referral.messages.push({ from: "pro", author: account.name, role: account.role, text, at: Date.now() });
      if (referral.status === "new") referral.status = "in_progress";
      if (!referral.assignedTo) referral.assignedTo = account.email;
      auditLog(referral, account.email, action === "respond" ? "responded" : "requested-more-info");
      break;
    }
    case "escalate": {
      referral.escalated = true;
      referral.shared = true;   // escalation is what makes notes visible to others
      referral.status = "in_progress";
      auditLog(referral, account.email, "escalated", text || "no reason given");
      break;
    }
    case "resolve": {
      referral.status = "closed";
      auditLog(referral, account.email, "marked-resolved", text || "");
      break;
    }
    case "assign": {
      referral.assignedTo = account.email;
      if (referral.status === "new") referral.status = "in_progress";
      auditLog(referral, account.email, "assigned-to-self");
      break;
    }
    case "note": {
      if (!text) return res.status(400).json({ error: "Please write a note first." });
      referral.notes.push({ author: account.email, authorName: account.name, text, at: Date.now() });
      auditLog(referral, account.email, "added-note");
      break;
    }
  }

  res.json({ ok: true, status: referral.status, escalated: referral.escalated });
});

// ---- Demo cases ----
// Seeds the dashboard so the portal isn't empty on a fresh start. Entirely
// synthetic — no real people, no real contact details.
function seedDemoCases() {
  const mins = (n) => new Date(Date.now() - n * 60000).toISOString();
  const demo = [
    { code: "MC-7QK2A", createdAt: mins(12), screeningBand: "severe", screeningTotal: 21, crisis: true, item9Endorsed: true,
      answers: [3, 3, 2, 3, 1, 3, 2, 2, 2], professionKey: "psychiatrist", preferredProfessional: PROFESSIONS.psychiatrist,
      nickname: "Row", consent: true, name: "Rowan Adeyemi", gender: "Other", age: "19",
      email: "rowan.demo@example.com", phone: "+66812345678", note: "Been struggling since exams. Would rather talk in the evening." },
    { code: "MC-4XB9M", createdAt: mins(48), screeningBand: "moderate", screeningTotal: 12, crisis: false, item9Endorsed: false,
      answers: [2, 2, 1, 2, 1, 2, 1, 1, 0], professionKey: "psychologist", preferredProfessional: PROFESSIONS.psychologist,
      nickname: "quietfox", consent: false, name: null, gender: null, age: null, email: null, phone: null, note: null },
    { code: "MC-1TZ8C", createdAt: mins(190), screeningBand: "mild", screeningTotal: 7, crisis: false, item9Endorsed: false,
      answers: [1, 1, 1, 1, 0, 1, 1, 1, 0], professionKey: "campus", preferredProfessional: PROFESSIONS.campus,
      nickname: null, consent: false, name: null, gender: null, age: null, email: null, phone: null, note: null },
    { code: "MC-9PL3D", createdAt: mins(320), screeningBand: "moderately severe", screeningTotal: 17, crisis: true, item9Endorsed: false,
      answers: [3, 3, 2, 2, 2, 2, 2, 1, 0], professionKey: "", preferredProfessional: "No preference",
      nickname: "M", consent: true, name: "Mira Sandoval", gender: "Female", age: "22",
      email: "mira.demo@example.com", phone: "+66823456789", note: "Not sleeping much. Open to a phone call." },
    { code: "MC-6HN5R", createdAt: mins(1450), screeningBand: "minimal", screeningTotal: 3, crisis: false, item9Endorsed: false,
      answers: [1, 0, 1, 1, 0, 0, 0, 0, 0], professionKey: "counselor", preferredProfessional: PROFESSIONS.counselor,
      nickname: "sam", consent: false, name: null, gender: null, age: null, email: null, phone: null, note: null }
  ];
  for (const d of demo) {
    referrals.set(d.code, {
      ...d, status: "new", assignedTo: null, shared: false, escalated: false,
      notes: [], messages: [],
      audit: [{ at: new Date(d.createdAt).getTime(), who: "intake", action: "submitted", detail: d.consent ? "with consent" : "anonymous" }]
    });
  }
}
seedDemoCases();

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

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
  console.log(`MindCheck running at http://localhost:${PORT}`);
  console.log(`Professional portal at http://localhost:${PORT}/pro/`);
});
