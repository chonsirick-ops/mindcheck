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

app.listen(3000, () => {
  console.log("Sample app running at http://localhost:3000");
});
