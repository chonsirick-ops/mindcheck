# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**MindCheck** — a workshop-prototype web app for youth (ages 15–24) depression screening,
built around the standardized **PHQ-9** instrument and a warm cloud mascot, **Milo**.
It is explicitly **not a medical device**: it screens and refers, it never diagnoses or
treats. The scope boundaries in `SPEC.md` (and mirrored in the LLM system prompt) are a
product requirement, not a suggestion — keep them intact when editing.

The repo contains **two independent npm projects**:
- root (`team-app/`) — the Express app.
- `presentation/` — a Slidev deck about the app (separate `package.json`, deps, build).

## Commands

**App** (run from repo root):
```bash
npm install
npm start                 # node server.js → http://localhost:3000
```
- Runs fine **without** an API key — the companion chat uses a labeled offline fallback.
- To enable the live companion, copy `.env.example` → `.env` and set `GEMINI_API_KEY`
  (optional `GEMINI_MODEL`, default `gemini-3.5-flash`).
- There is **no build step, linter, or automated test runner.** `TESTS.md` is a set of
  **manual** scenario tests (T01–T12) mapped to acceptance criteria — execute them by hand
  against the running app; there is no `npm test`.

**Presentation** (run from `presentation/`):
```bash
npm install
npm run dev                                          # live edit at :3030
npx slidev export slides.md --format pdf --output Milo.pdf
npx slidev export slides.md --format pptx            # then rename slides-export.pptx → Milo.pptx
```
- **Windows PPTX gotcha:** exporting with `--output Something.pptx` fails with `EISDIR`
  (Slidev/Windows bug — it creates a *directory* of that name). Export with the default
  name (`slides-export.pptx`) and `mv` it. Same applies to PDF if it recurs.
- Export needs Chromium: `node node_modules/playwright-chromium/install.js` if missing.
- Slidev PPTX is **one full-slide image per slide** (the theme is baked in, text is not
  natively editable in PowerPoint) — this is a Slidev limitation, not a bug.

## Architecture

### Backend — `server.js` (single file, ES modules)
Express serves `public/` statically and exposes the JSON routes below. Two design rules run
through all of them:

1. **Scoring is deterministic and server-side.** The PHQ-9 total, severity band, crisis
   flag, and `needsSupport` are computed in `/score` in plain code — **never** by the
   browser and **never** by the LLM. If you touch scoring, keep it here.
   - `crisis = item9 > 0 || total >= 15` (item 9 = self-harm thoughts).
   - `needsSupport = total >= 5 || crisis` — the frontend uses this to route the user to
     the Safe Space chat.
   - Bands come from the `BANDS` table (minimal / mild / moderate / moderately severe / severe).

2. **The LLM is a constrained proxy.** `/chat` calls Gemini via `@google/generative-ai`
   with `MILO_PERSONA` as `systemInstruction`. `MILO_PERSONA` encodes the persona **and**
   the hard scope guardrails (age 15–24 only; no other psychiatric/neurological conditions;
   no diagnosis/treatment/medication; not a clinical/legal/safety decision; no real personal
   data → redirect out-of-scope requests to a real professional). The API key lives only on
   the server; the browser never sees it. Multi-turn memory comes from `buildHistory()` +
   `model.startChat({ history })`. `describeCheckin()` injects the user's band/score into the
   system prompt so the chat picks up from the check-in.

Other routes:
- `/referral` — **consent-gated.** Anonymous by default: a professional sees only a
  reference code, screening band, and preferred-professional routing hint. Name/email/phone/
  note are captured and revealed **only** when `consent === true`. Contact validation is
  authoritative here (`EMAIL_RE`, `PHONE_RE` — phone must be `+` country code then 7–15
  digits); the browser mirrors the same regexes for instant feedback.
- `/comments` — the "wall of kind words" ticker. `DAILY_SEEDS` (rotated by day) are always
  prepended so the wall is never empty; user comments are stored in memory.

**Professional portal** — `/api/pro/*`, served to `public/pro/`. Prototype auth (scrypt +
in-memory sessions, HttpOnly cookie, 20-min idle timeout). Three invariants worth keeping:
1. **The server decides access, never the client.** `canAccess()` gates every case route by
   specialty / open pool / assignment. An inaccessible case returns the *same 404* as a
   missing one, so reference codes can't be probed.
2. **Contact details are never in the case payload.** They exist only in the `/reveal`
   response, which requires `consent === true` **and** a re-auth within `REAUTH_WINDOW_MS`.
   Don't "helpfully" add them to `caseRow()` or the detail route.
3. **Every view and reveal is audited** via `auditLog()`.

Notes are private to their author until `shared` (set by escalation). Demo accounts live in
`PRO_ACCOUNTS` with the password from `PRO_DEMO_PASSWORD` (default `demo1234`); `seedDemoCases()`
fills the dashboard with synthetic cases on boot.

**All server state is in-memory** (`referrals` Map, `supportComments` array, `sessions`,
`PRO_ACCOUNTS`) and is wiped on restart. Nothing is persisted to disk — intentional for the
prototype, and the reason the portal must never be described as a real clinical system.

### Frontend — `public/` (vanilla, no framework, no bundler)
- `index.html` — sections: hero → wall of kind words → how it works → **story check-in** →
  **Safe Space** chat → **professional referral**, plus a side-nav with a link per section
  and a crisis overlay modal.
- `app.js` — a **native ES module** (`<script type="module">`). It `import`s the screener
  content from `./phq9-story.config.js`. Holds the chat client, the story engine, referral
  submit + client-side contact validation, and the ticker.
- `phq9-story.config.js` — the screener **content/config**, deliberately separate from UI
  logic: `SCENES` (9 items presented as "a week in the life of a character"; **item 9 is
  `plain: true`** — no narrative wrapper — and triggers the crisis interrupt on any non-zero
  answer), plus `FREQ`, `FRAME`, `INTRO`, `CRISIS`. **Edit screener wording/scenes here, not
  in `app.js`.** The standardized PHQ-9 item meaning, the 0–3 "Not at all → Nearly every day"
  scale, and the 2-week frame must stay unchanged — the story is a wrapper over the
  instrument, it does not alter it.
- `styles.css` (base theme, side-nav, marquee ticker), `story.css` (scene + crisis-overlay
  styles). Note `.crisis-overlay[hidden] { display: none; }` is load-bearing — the overlay
  uses the `hidden` attribute and a `display:flex` rule would otherwise show it on page load.

### Data flow
`phq9-story.config.js` → story UI in `app.js` collects 9 answers (0–3) → `POST /score`
returns band + `crisis` + `needsSupport` → result card + (if crisis) overlay → band/score
handed into `/chat` context and optionally into `/referral`.

## Docs / project conventions
`SPEC.md` (FR/AC + explicit Out-of-Scope), `PLAN.md`, `TASKS.md`, `TESTS.md`, `CHANGELOG.md`,
`CONSTITUTION.md` form the workshop paper trail — when you change behavior, keep `CHANGELOG.md`
and the relevant spec/test docs in step.

**Privacy copy is load-bearing.** The intake banner, result copy, and README state exactly what
a professional can see. If you change what's stored or shared, update that copy in the same
change — the app must never overstate its privacy. (This is why the intake now says answers are
shared: a referral carries them.)

Branding: the **app** is "MindCheck" with Milo as the mascot; the **`presentation/` deck** is
branded "Milo" per a specific design brief (warm teal/coral/cream palette, Nunito, lucide line
icons, defined in `presentation/style.css`). This mismatch is intentional, not a bug to fix.
