/*
 * Build the MindCheck (team-app) slide deck as BOTH:
 *   - MindCheck.pptx  — a fully EDITABLE PowerPoint (real text boxes, not images)
 *   - MindCheck.pdf   — a matching PDF for handout / projector
 * One shared SLIDES array drives both renderers so they stay consistent.
 *
 * Deps:  npm install pptxgenjs pdfkit
 */
const fs = require("fs");
const path = require("path");
const PptxGenJS = require("pptxgenjs");
const PDFDocument = require("pdfkit");

const OUT_DIR = process.argv[2] || __dirname;

/* ---- Brand palette (hex, no leading #) ---- */
const C = {
  purple: "6C4CE0",
  purpleDeep: "4B2FB0",
  lav: "A58CFF",
  lavLight: "EDE7FF",
  mint: "7FD1CC",
  ink: "2E2A47",
  inkSoft: "6B6690",
  white: "FFFFFF",
  panel: "F5F1FF",
};
const hx = (c) => "#" + c; // pdfkit wants the leading #

/* ---- Projector-friendly type sizes (points; identical in both outputs) ---- */
const SZ = {
  deckTitle: 60, deckSub: 26, deckTag: 18,
  kicker: 15, title: 33, bullet: 22, footer: 12,
};

/* ---- Slide content ---- */
const SLIDES = [
  {
    type: "title",
    kicker: "TEAM-APP  ·  WORKSHOP PROTOTYPE",
    title: "MindCheck",
    subtitle: "A gentle, private mood check-in for young people",
    tagline:
      "PHQ-9 depression screening  ·  a warm AI companion  ·  a safe path to real help — for ages 15–24",
  },
  {
    kicker: "WHY IT MATTERS",
    title: "Why MindCheck?",
    bullets: [
      "Many young people with depression go unrecognized and unsupported.",
      "Stigma and fear of being judged keep them from reaching out.",
      "A low-barrier, private check-in can be the first step toward help.",
      "The goal is earlier detection and timely referral — not diagnosis.",
    ],
  },
  {
    kicker: "OVERVIEW",
    title: "What MindCheck is",
    bullets: [
      "A confidential, youth-friendly self-screening built on the validated PHQ-9.",
      "An immediate, supportive, plain-language explanation of the result.",
      "A warm AI companion, “Milo,” to talk things through afterwards.",
      "A safe, consent-based pathway to reach a real professional.",
      "A supportive tool — NOT a medical device, and never a diagnosis.",
    ],
  },
  {
    kicker: "AUDIENCE & FLOW",
    title: "Who it's for & the journey",
    bullets: [
      "For ages 15–24 — no account and no personal info needed to screen.",
      "Step 1: A kind word for today — an AI-curated postcard.",
      "Step 2: The check-in — PHQ-9 told as “a week with Sam.”",
      "Step 3: An instant, supportive result with next-step guidance.",
      "Step 4: Safe Space chat, then an optional professional referral.",
    ],
  },
  {
    kicker: "FEATURE 1",
    title: "The check-in: “A week with Sam”",
    bullets: [
      "Each PHQ-9 item is wrapped in a short, human daily scene.",
      "The exact clinical question is always shown plainly — never obscured.",
      "Four choices per item map to the standard 0–3 frequency scale.",
      "Scoring is deterministic and server-side — never done by the AI.",
      "Bands: minimal · mild · moderate · moderately severe · severe.",
    ],
  },
  {
    kicker: "FEATURE 2",
    title: "Safe Space: chat with Milo",
    bullets: [
      "A warm, stigma-reducing AI companion for ages 15–24.",
      "Explains the result in plain language and answers follow-up questions.",
      "Hard guardrails: no diagnosis, no medication, no personal data.",
      "Powered by Gemini through the backend — with an offline fallback.",
      "Always defers to a qualified human professional.",
    ],
  },
  {
    kicker: "FEATURE 3",
    title: "Anonymous-first professional referral",
    bullets: [
      "Requests start fully anonymous — only a reference code + check-in band.",
      "Name, gender, age and contact are shared ONLY with explicit consent.",
      "Searchable country code, validated phone, age limited to 15–24.",
      "The user stays in control of exactly what a professional can see.",
    ],
  },
  {
    kicker: "TRUST",
    title: "Safety & privacy by design",
    bullets: [
      "Crisis interrupt: any self-harm answer surfaces support resources at once.",
      "Item 9, or a high total, always activates the crisis pathway.",
      "No advertising · data never sold · access limited to verified professionals.",
      "A clear disclaimer: a screening snapshot of 2 weeks, not a verdict.",
    ],
  },
  {
    kicker: "UNDER THE HOOD",
    title: "How it works",
    bullets: [
      "Frontend: vanilla HTML / CSS / JS — no framework, no bundler.",
      "Backend: Node + Express serving four JSON routes.",
      "Deterministic PHQ-9 scoring lives in code on the server.",
      "The AI is a constrained proxy: persona + hard scope guardrails.",
      "All demo data is in-memory — nothing is written to disk.",
    ],
  },
  {
    type: "title",
    kicker: "THANK YOU",
    title: "MindCheck",
    subtitle: "A caring prototype — not a medical device.",
    tagline:
      "If you might be in danger, please reach out to someone you trust or your local emergency services.",
  },
];

/* ======================================================================
   PPTX  (editable)
   ====================================================================== */
function buildPptx(file) {
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in
  pptx.defineSlideMaster({ title: "MC", background: { color: C.white } });
  const W = 13.333;
  const total = SLIDES.length;

  SLIDES.forEach((s, i) => {
    const slide = pptx.addSlide();
    if (s.type === "title") {
      slide.background = { color: i === 0 ? C.purpleDeep : C.ink };
      slide.addShape(pptx.ShapeType.rect, { x: 0, y: 3.02, w: 2.6, h: 0.12, fill: { color: C.mint } });
      slide.addText(s.kicker, { x: 0.9, y: 1.7, w: 11.5, h: 0.5, fontFace: "Arial", fontSize: SZ.kicker, bold: true, color: C.mint, charSpacing: 3 });
      slide.addText(s.title, { x: 0.85, y: 2.15, w: 11.6, h: 1.3, fontFace: "Arial", fontSize: SZ.deckTitle, bold: true, color: C.white });
      slide.addText(s.subtitle, { x: 0.9, y: 3.35, w: 11.4, h: 0.9, fontFace: "Arial", fontSize: SZ.deckSub, color: C.lavLight });
      slide.addText(s.tagline, { x: 0.9, y: 4.35, w: 11.2, h: 1.2, fontFace: "Arial", fontSize: SZ.deckTag, color: "C9BEF2", italic: true });
      return;
    }
    // Content slide
    slide.background = { color: C.white };
    slide.addShape(pptx.ShapeType.rect, { x: 0, y: 0, w: 0.28, h: 7.5, fill: { color: C.purple } });
    slide.addText(s.kicker, { x: 0.9, y: 0.55, w: 11.5, h: 0.4, fontFace: "Arial", fontSize: SZ.kicker, bold: true, color: C.purple, charSpacing: 2 });
    slide.addText(s.title, { x: 0.88, y: 0.95, w: 11.7, h: 0.95, fontFace: "Arial", fontSize: SZ.title, bold: true, color: C.ink });
    slide.addShape(pptx.ShapeType.rect, { x: 0.92, y: 1.92, w: 2.1, h: 0.07, fill: { color: C.mint } });

    slide.addText(
      s.bullets.map((b) => ({
        text: b,
        options: { bullet: { code: "2022", indent: 22 }, fontSize: SZ.bullet, color: C.ink, paraSpaceAfter: 16, paraSpaceBefore: 2 },
      })),
      { x: 0.95, y: 2.3, w: 11.5, h: 4.6, valign: "top", fontFace: "Arial", lineSpacingMultiple: 1.05 }
    );

    // Footer
    slide.addText("MindCheck  ·  team-app", { x: 0.9, y: 7.02, w: 6, h: 0.35, fontFace: "Arial", fontSize: SZ.footer, color: C.inkSoft });
    slide.addText(`${i + 1} / ${total}`, { x: W - 2.4, y: 7.02, w: 1.5, h: 0.35, align: "right", fontFace: "Arial", fontSize: SZ.footer, color: C.inkSoft });
  });

  return pptx.writeFile({ fileName: file });
}

/* ======================================================================
   PDF  (matching look)
   ====================================================================== */
function buildPdf(file) {
  return new Promise((resolve, reject) => {
    const PAGE = [960, 540]; // 13.333 x 7.5 in @ 72pt
    const doc = new PDFDocument({ size: PAGE, margin: 0 });
    const stream = fs.createWriteStream(file);
    doc.pipe(stream);
    stream.on("finish", resolve);
    stream.on("error", reject);

    const total = SLIDES.length;
    SLIDES.forEach((s, i) => {
      if (i > 0) doc.addPage({ size: PAGE, margin: 0 });

      if (s.type === "title") {
        doc.rect(0, 0, 960, 540).fill(hx(i === 0 ? C.purpleDeep : C.ink));
        doc.rect(0, 218, 190, 9).fill(hx(C.mint));
        doc.fillColor(hx(C.mint)).font("Helvetica-Bold").fontSize(SZ.kicker)
          .text(s.kicker, 66, 120, { characterSpacing: 3 });
        doc.fillColor(hx(C.white)).font("Helvetica-Bold").fontSize(SZ.deckTitle)
          .text(s.title, 62, 150);
        doc.fillColor(hx(C.lavLight)).font("Helvetica").fontSize(SZ.deckSub)
          .text(s.subtitle, 66, 245, { width: 820 });
        doc.fillColor("#C9BEF2").font("Helvetica-Oblique").fontSize(SZ.deckTag)
          .text(s.tagline, 66, 315, { width: 800 });
        return;
      }

      // Content slide
      doc.rect(0, 0, 960, 540).fill(hx(C.white));
      doc.rect(0, 0, 20, 540).fill(hx(C.purple));
      doc.fillColor(hx(C.purple)).font("Helvetica-Bold").fontSize(SZ.kicker)
        .text(s.kicker, 66, 42, { characterSpacing: 2 });
      doc.fillColor(hx(C.ink)).font("Helvetica-Bold").fontSize(SZ.title)
        .text(s.title, 64, 66, { width: 830 });
      doc.rect(66, 138, 150, 6).fill(hx(C.mint));

      let y = 172;
      const textX = 96, dotX = 74, width = 812;
      s.bullets.forEach((b) => {
        doc.font("Helvetica").fontSize(SZ.bullet);
        const h = doc.heightOfString(b, { width });
        doc.circle(dotX, y + SZ.bullet * 0.42, 4.5).fill(hx(C.purple));
        doc.fillColor(hx(C.ink)).font("Helvetica").fontSize(SZ.bullet)
          .text(b, textX, y, { width });
        y += h + 16;
      });

      // Footer
      doc.fillColor(hx(C.inkSoft)).font("Helvetica").fontSize(SZ.footer)
        .text("MindCheck  ·  team-app", 66, 505);
      doc.fillColor(hx(C.inkSoft)).font("Helvetica").fontSize(SZ.footer)
        .text(`${i + 1} / ${total}`, 960 - 140, 505, { width: 80, align: "right" });
    });

    doc.end();
  });
}

(async () => {
  const pptxPath = path.join(OUT_DIR, "MindCheck.pptx");
  const pdfPath = path.join(OUT_DIR, "MindCheck.pdf");
  await buildPptx(pptxPath);
  await buildPdf(pdfPath);
  console.log("Wrote:", pptxPath);
  console.log("Wrote:", pdfPath);
})().catch((e) => { console.error(e); process.exit(1); });
