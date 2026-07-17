/*
 * PHQ-9 narrative screener — CONTENT & SCORING CONFIG (separate from the UI).
 *
 * story.js renders whatever is described here; it contains no scene text or
 * score numbers of its own. Editing wording or mappings here must never change
 * the clinical instrument:
 *   - Every item keeps its exact standard PHQ-9 wording (`phq9`), shown plainly
 *     in every scene so the real question is never obscured.
 *   - Every scene has exactly 4 choices mapping to the standard 0–3 frequency
 *     scale ("Not at all → Nearly every day"), over the last 2 weeks.
 *   - Item 9 (self-harm ideation) is PLAIN — no narrative — and any non-zero
 *     answer triggers the crisis interrupt handled by the UI.
 */

// Standard PHQ-9 frequency anchors — the meaning behind each 0–3 score.
export const FREQ = [
  "Not at all",
  "Several days",
  "More than half the days",
  "Nearly every day"
];

// The single, always-visible clinical frame for every item.
export const FRAME = "Over the last 2 weeks, how often have you been bothered by this?";

// The character wrapper for the linear "a week in the life" narrative.
export const INTRO = {
  title: "A week with Sam",
  lead:
    "For the next few minutes, follow a week in the life of Sam. Each day is one " +
    "question from the PHQ-9 depression screener, wrapped in a small scene. " +
    "The real question is always shown plainly under each scene — the story is " +
    "just there to make it feel a little more human.",
  note: "Answer for yourself, thinking about your own last 2 weeks — not Sam's.",
  // Visual-novel styling for the title card (see `visual` on each scene below).
  visual: { mood: "neutral", motif: "🌙", sky: ["#e9e0ff", "#dcefff"], accent: "#a58cff" }
};

/*
 * VISUAL-NOVEL METADATA (`visual`) — presentation only, still content, not UI.
 * The renderer reads these to dress each scene like a visual-novel game:
 *   - mood:   Sam's facial expression (neutral | flat | down | tired |
 *             worried | distracted | restless | calm). Drives the sprite only.
 *   - motif:  a large ambient emoji floating in the background of the scene.
 *   - sky:    two colors for the background gradient (top → bottom).
 *   - accent: the scene's highlight color (nameplate, choice hovers).
 * Item 9 is deliberately given a plain, unembellished look: NO motif, a calm
 * neutral palette, and no narrative — so the hardest question is never dressed up.
 */

// The 9 scenes. Order matters: it is PHQ-9 item order.
export const SCENES = [
  {
    item: 1,
    phq9: "Little interest or pleasure in doing things",
    day: "Monday — the guitar in the corner",
    visual: { mood: "flat", motif: "🎸", sky: ["#efe6ff", "#e7dcff"], accent: "#a58cff" },
    scene:
      "Sam's guitar leans in its usual corner. A month ago they'd have picked it " +
      "up without thinking. This week, walking past it, the pull just isn't there — " +
      "the things that used to spark joy feel a little flat.",
    choices: [
      { score: 0, text: "My usual spark's been there — I still reach for what I love." },
      { score: 1, text: "A few days felt flat, but mostly I still enjoyed things." },
      { score: 2, text: "More often than not, the joy just wasn't landing." },
      { score: 3, text: "Nearly every day, nothing really pulled me in." }
    ]
  },
  {
    item: 2,
    phq9: "Feeling down, depressed, or hopeless",
    day: "Tuesday — the grey bus window",
    visual: { mood: "down", motif: "🌧️", sky: ["#c9d3e6", "#aeb9d6"], accent: "#6f7fb0" },
    scene:
      "Rain streaks the window on the ride home. Sam notices a heaviness that isn't " +
      "really about the weather — a low, down feeling that's been sitting close.",
    choices: [
      { score: 0, text: "My mood's been steady — no real heaviness." },
      { score: 1, text: "A few days felt low, but they passed." },
      { score: 2, text: "The down feeling was there most days." },
      { score: 3, text: "Almost every day felt heavy or hopeless." }
    ]
  },
  {
    item: 3,
    phq9: "Trouble falling or staying asleep, or sleeping too much",
    day: "Wednesday — 2 a.m. ceiling",
    visual: { mood: "tired", motif: "🕑", sky: ["#3b3b63", "#565289"], accent: "#b9a8ff" },
    scene:
      "The clock glows 2 a.m. and Sam is still awake, staring up. On other nights " +
      "it's the opposite — sleeping far too much and still waking wrecked.",
    choices: [
      { score: 0, text: "Sleep's been fine, honestly." },
      { score: 1, text: "A couple of rough nights, nothing major." },
      { score: 2, text: "Most nights were off — too little or too much." },
      { score: 3, text: "Nearly every night my sleep was a mess." }
    ]
  },
  {
    item: 4,
    phq9: "Feeling tired or having little energy",
    day: "Thursday — running on empty",
    visual: { mood: "tired", motif: "🔋", sky: ["#dfe6e4", "#cdd8d4"], accent: "#7fae9a" },
    scene:
      "Even after coffee, Sam's arms feel heavy on the stairs. There's a tiredness " +
      "this week that sleep doesn't seem to fix — like the battery won't charge past half.",
    choices: [
      { score: 0, text: "My energy's been pretty normal." },
      { score: 1, text: "Tired on a few days, but okay overall." },
      { score: 2, text: "Low energy showed up more days than not." },
      { score: 3, text: "I felt drained nearly every day." }
    ]
  },
  {
    item: 5,
    phq9: "Poor appetite or overeating",
    day: "Friday — the half-eaten plate",
    visual: { mood: "flat", motif: "🍽️", sky: ["#f6e6d6", "#f0d9c4"], accent: "#d59a6f" },
    scene:
      "Dinner sits half-finished. Some days Sam just isn't hungry; other days they " +
      "graze long past full. Eating has felt a little out of step.",
    choices: [
      { score: 0, text: "My appetite's been about normal." },
      { score: 1, text: "Off for a few days, then back to normal." },
      { score: 2, text: "It was out of step most days." },
      { score: 3, text: "Nearly every day my eating felt off." }
    ]
  },
  {
    item: 6,
    phq9:
      "Feeling bad about yourself — or that you are a failure or have let yourself or your family down",
    day: "Saturday — the quiet verdict",
    visual: { mood: "worried", motif: "💭", sky: ["#e7dceb", "#d6c6dd"], accent: "#9c7fb0" },
    scene:
      "Looking back over the week, a harsh little voice keeps score: not enough, " +
      "letting people down. Sam's been carrying a heavier judgment of themselves than usual.",
    choices: [
      { score: 0, text: "I've felt okay about myself." },
      { score: 1, text: "That voice showed up a few days." },
      { score: 2, text: "It was there most days." },
      { score: 3, text: "Nearly every day I felt like I'd failed." }
    ]
  },
  {
    item: 7,
    phq9: "Trouble concentrating on things, such as reading or watching television",
    day: "Sunday — the same paragraph",
    visual: { mood: "distracted", motif: "📖", sky: ["#e6efe9", "#d7e6dd"], accent: "#6fae86" },
    scene:
      "Sam reads the same paragraph three times and still couldn't tell you what it " +
      "said. Even a favorite show slips past without landing. Focus has been slippery.",
    choices: [
      { score: 0, text: "My focus has been fine." },
      { score: 1, text: "Drifted off a few days." },
      { score: 2, text: "Concentrating was hard most days." },
      { score: 3, text: "Nearly every day I couldn't focus." }
    ]
  },
  {
    item: 8,
    phq9:
      "Moving or speaking so slowly that others could notice — or the opposite, being fidgety and restless",
    day: "Later Sunday — someone noticed",
    visual: { mood: "restless", motif: "🌀", sky: ["#ffe6ec", "#ffd6cf"], accent: "#e08a9a" },
    scene:
      "A friend gently asks if Sam's okay — they seem slowed down today. Other days " +
      "it's the reverse: restless, fidgety, unable to sit still. Enough that people noticed.",
    choices: [
      { score: 0, text: "No — I've felt like my usual pace." },
      { score: 1, text: "Maybe a couple of days." },
      { score: 2, text: "It happened most days." },
      { score: 3, text: "Nearly every day, and others noticed." }
    ]
  },
  {
    // Item 9 is intentionally PLAIN — no narrative, no scene. It is asked
    // directly, and any non-zero answer triggers the crisis interrupt.
    item: 9,
    plain: true,
    phq9:
      "Thoughts that you would be better off dead, or of hurting yourself in some way",
    plainNote:
      "This last one we ask plainly, with no story around it, because it matters most.",
    // Plain by design: calm neutral palette, no motif, gentle (not blank) face.
    visual: { mood: "calm", motif: "", sky: ["#eef1f6", "#e3e8f0"], accent: "#8a93ad" },
    // Plain frequency choices only — text mirrors the standard 0–3 anchors.
    choices: [
      { score: 0, text: "Not at all" },
      { score: 1, text: "Several days" },
      { score: 2, text: "More than half the days" },
      { score: 3, text: "Nearly every day" }
    ]
  }
];

// Crisis resources — shown immediately on any non-zero item-9 answer, and again
// on the results screen when the server flags an elevated-concern result.
// Region-specific lines are placeholders to be filled in before real use.
export const CRISIS = {
  title: "💛 Please pause here — support matters right now",
  intro:
    "You noted some thoughts of being better off dead or of hurting yourself. " +
    "That can be really heavy, and you don't have to carry it alone.",
  lines: [
    "Talk to someone you trust — a friend, family member, teacher, or counselor.",
    "Contact a local crisis line or mental-health service. (Add your region's line here.)",
    "If you might be in immediate danger, call your local emergency services now."
  ]
};
