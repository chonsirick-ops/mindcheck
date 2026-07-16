# MindCheck — Youth Mood Screening Companion

A gentle, private mood check-in for adolescents and young adults aged **15–24**.
MindCheck aims to help surface likely-undetected depression through a
confidential, youth-friendly, PHQ-9-based screening, and to point users toward
appropriate mental health support — earlier detection and timely referral, **not
diagnosis**.

> ⚠️ This is a **workshop prototype, not a medical device**. It cannot diagnose or
> replace a professional. If you might be in danger, contact someone you trust or
> local emergency services right away.

## Problem

Many young people with depression go unrecognized and unsupported. A low-barrier,
private, low-stigma check-in can be a first step toward getting help.

## Users

- **Primary:** a young person (15–24) doing a confidential self-screening — no
  account, no name, no personal details required to screen.
- **Secondary:** a verified mental health professional who receives referrals.
- **Stakeholders:** parents/guardians, school & campus counseling, community and
  primary-care providers, youth public-health programs.

## Features

- 🌱 **PHQ-9 "gentle garden journey"** — the 9-item PHQ-9 screening presented one
  question at a time, with a little meadow that grows a plant per completed step.
  It's engaging but **not gamified**: the garden grows on *progress*, never on
  *what* you answer, and there are no points, streaks, or "winning" answers.
- 🌸 **Adorable, calming design** — soft pastels, rounded cards, and a cute cloud
  mascot ("Milo"), built entirely from self-contained inline SVG. Accessible,
  responsive, and `prefers-reduced-motion` aware.
- 🔒 **Private by default** — no login or personal data needed to screen; scores
  are computed on the server and not stored; no advertising; no third-party
  sharing.
- 💛 **Safety-first results** — a band + guidance appear after the check-in, and a
  calm-but-serious crisis/referral card is shown whenever PHQ-9 item 9 (thoughts
  of self-harm) is endorsed **or** the score is high.
- 🤝 **"Safe Space" companion chat** — a Messenger-style chat with Milo: a
  scrollable bubble thread, quick-reply chips, a typing indicator, and
  **multi-turn memory** so Milo holds a real back-and-forth. It never diagnoses or
  prescribes. Uses the Gemini API when a key is set, and a clearly **labeled
  offline fallback** when it isn't.
- 🔗 **Check-in aware chat** — when you finish the screening, your band + score are
  passed into the chat (with a "Milo can see your check-in" badge) so the
  conversation picks up where the check-in left off. On an elevated-concern result,
  Milo is nudged toward the crisis/referral pathway.

### Clinical integrity

The PHQ-9 item wording, the fixed 0–3 answer scale ("Not at all → Nearly every
day"), and the "over the last 2 weeks" frame are kept exactly as standardized —
the game-inspired *feel* wraps the instrument without changing it. Scoring is
**deterministic and server-side** (`/score`), never done by the browser or the
LLM.

### Current status

Working today:

- Landing page, "how it works" cards, and the full PHQ-9 garden journey.
- Server-side scoring with severity bands, band guidance, and the self-harm /
  high-score crisis pathway.
- "Safe Space" Messenger-style companion chat wired through the backend proxy,
  with multi-turn memory (offline fallback until a key is set).
- The computed band + score passed into the companion's chat context so Milo
  picks up where the check-in left off.

Not built yet (see `TASKS.md`):

- Real regional crisis/referral resources (currently **placeholders**).
- Scenario tests in `TESTS.md`.

## How to Run

```bash
npm install
npm start
```

Then open <http://localhost:3000>. It runs fine **without** an API key (companion
uses the offline fallback).

## Environment Variables

Copy `.env.example` to `.env` and set:

```bash
GEMINI_API_KEY=your_key_here      # optional; enables the live companion
GEMINI_MODEL=gemini-3.5-flash     # optional; overrides the default model
```

> 🔐 The API key is used **only on the server** (`server.js`). It is never sent to
> the browser — the frontend talks to the `/chat` proxy route.

## Demo Flow

1. Open the app — no login, no personal info requested.
2. Press **Start my check-in** and answer the 9 PHQ-9 questions one at a time,
   watching the little garden grow.
3. See your severity band + gentle guidance (scored on the server). If item 9 is
   endorsed or the score is high, a calm crisis/referral card appears.
4. Optionally tap **Chat with Milo** (or a quick-reply chip) to open the "Safe
   Space" chat and send a message — Milo replies supportively and remembers the
   conversation. If you came from a check-in, Milo can see your band + score
   (offline fallback if no key set).

## Safety and Limitations

- A screening is **not** a diagnosis; it can produce false positives/negatives.
- The companion must never diagnose, prescribe, or give medical/legal advice, and
  must always defer to a qualified human professional.
- Referral and follow-up care must be handled by verified professionals; screening
  results are decision **support**, not decisions.
- No real personal or patient data — the workshop uses synthetic / self-reported
  input only.
- Referral/crisis resources shown in later milestones are **placeholders**; real
  resources are region-specific and must be filled in before any real use.

## Files

- `SPEC.md` — what we're building and why (with acceptance criteria).
- `PLAN.md` — architecture, data flow, risks, build order.
- `TASKS.md` — small, checkable implementation steps by milestone.
- `TESTS.md` — scenario tests mapped to acceptance criteria.
- `CHANGELOG.md` — version history.
- `CONSTITUTION.md` — team principles and definition of done.
- `server.js` — Express server: static hosting + `/chat` proxy (holds the key).
- `public/` — `index.html`, `styles.css`, `app.js` (the frontend; no secrets).
