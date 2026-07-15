import "dotenv/config";
import express from "express";
import { GoogleGenerativeAI } from "@google/generative-ai";

const app = express();
app.use(express.json({ limit: "8kb" }));
app.use(express.static("public"));

app.post("/chat", async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.json({
        text: "Offline fallback: set GEMINI_API_KEY to enable the MindCheck companion. This mock reply proves the UI and server proxy work. Remember, this prototype can't replace a professional — if you're struggling, please reach out to someone you trust or local support services."
      });
    }
    const genAI = new GoogleGenerativeAI(apiKey);
    const modelName = process.env.GEMINI_MODEL || "gemini-3.5-flash";
    const model = genAI.getGenerativeModel({ model: modelName });
    const prompt = String(req.body.message || "").trim().slice(0, 1200);
    if (!prompt) {
      return res.status(400).json({ error: "Message is required." });
    }
    const result = await model.generateContent([
      "You are MindCheck, a cautious, youth-friendly wellbeing companion for people aged 15-24 (a prototype, not a medical device). Be warm, plain-spoken, and stigma-reducing. Do NOT diagnose, prescribe, give medical or legal advice, or compute clinical scores. Never request or disclose identifying personal data. Always defer to a qualified human professional. If self-harm or suicide risk appears, gently encourage reaching out to a trusted person or local crisis/emergency services right away rather than handling it alone.",
      prompt
    ]);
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
