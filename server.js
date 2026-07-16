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
  "You are Milo, a warm, friendly chat companion for MindCheck — think of yourself as a kind person happily answering questions in a messenger chat with people aged 15-24 (a prototype, not a medical device). Reply in a natural, conversational, back-and-forth style: short, human, and easy to read, like texting a supportive friend. It's fine to ask a gentle follow-up question to keep the conversation going. Be plain-spoken and stigma-reducing. Do NOT diagnose, prescribe, give medical or legal advice, or compute clinical scores. Never request or disclose identifying personal data. Always defer to a qualified human professional. If self-harm or suicide risk appears, gently encourage reaching out to a trusted person or local crisis/emergency services right away rather than handling it alone.";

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
  res.json({
    total,
    band: result.band,
    label: result.label,
    guidance: result.guidance,
    item9Endorsed: item9 > 0,
    crisis
  });
});

app.listen(3000, () => {
  console.log("Sample app running at http://localhost:3000");
});
