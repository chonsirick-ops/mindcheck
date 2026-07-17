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

- 📖 **PHQ-9 story check-in** — the 9-item PHQ-9 presented as "a week in the life"
  of a character, one scene at a time. It's engaging but **not gamified**: there
  are no points, streaks, or "winning" answers, and the narrative never changes
  what's being asked. Item 9 (thoughts of self-harm) is deliberately shown
  **plain**, with no story wrapper, and any non-zero answer triggers the crisis
  interrupt immediately.
- 🌸 **Adorable, calming design** — soft pastels, rounded cards, and a cute cloud
  mascot ("Milo"). Accessible, responsive, and `prefers-reduced-motion` aware.
- 🔒 **Private by default** — no login or personal data needed to screen; a
  check-in is scored on the server and discarded; no advertising; no third-party
  sharing. Your answers are only ever kept if *you* ask for a referral, and then
  only so the professional you asked for can see what you reported.
- 💛 **Safety-first results** — a band + guidance appear after the check-in, and a
  calm-but-serious crisis overlay is shown whenever PHQ-9 item 9 is endorsed
  **or** the score is high.
- 🤝 **"Safe Space" companion chat** — a Messenger-style chat with Milo: a
  scrollable bubble thread, quick-reply chips, a typing indicator, and
  **multi-turn memory**. It never diagnoses or prescribes, and hard scope
  guardrails redirect out-of-scope requests to a real professional. Uses the
  Gemini API when a key is set, and a clearly **labeled offline fallback** when it
  isn't.
- 🔗 **Check-in aware chat** — your band + score are passed into the chat (with a
  "Milo can see your check-in" badge) so the conversation picks up where the
  check-in left off. Scores of 5+ (or any crisis flag) route you toward the chat.
- 🧑‍⚕️ **Consent-gated professional referral** — ask to be connected to a real
  professional. The request is **anonymous by default**: a professional sees only
  a reference code, your screening band, and which kind of professional you'd
  prefer. Name, contact, age, gender, and note are captured and revealed **only**
  if you explicitly tick consent. The result panel shows you exactly what a
  professional would see, so the consent gate is visible rather than promised.
- 💬 **Wall of kind words** — a running ticker of short supportive messages.
  MindCheck's own rotating set of kind words is always shown, so the wall is never
  empty, with anyone else's added on top.
- 🩺 **Professional portal** (`/pro/`) — a separate, deliberately understated
  door for verified professionals: login, a case list filtered to their
  specialty, and a case detail view where contact details stay locked behind
  consent **and** a password re-auth. See below.

## Professional Portal

Reached only from a quiet footer link — the youth-facing app never advertises it.

- **Login** — email + password (scrypt-hashed, timing-safe compare, generic error
  so the form can't enumerate accounts, per-account throttle), a mock
  institutional SSO button, a "forgot password" placeholder, a
  verified-professionals notice, and a confidentiality statement. First login
  shows a one-time terms acknowledgment.
- **Dashboard** — reference code, urgency, band, requested professional type,
  nickname, age range, gender, time since submission, and an Anonymous vs
  Consented badge. Filter by urgency / status / consent; sort by most urgent or
  most recent.
- **Case detail** — intake PHQ-9 responses, an anonymous message channel keyed
  only to the reference code, Respond / Escalate / Mark resolved / Request more
  info, private notes, and a visible audit trail.
- **Row-level access** — a professional sees a case only when it matches their
  specialty, was left open to any specialty, or is assigned/escalated to them.
  Anything else 404s (the same response as a nonexistent case, so reference codes
  can't be probed).
- **Consent gate** — contact details never travel in the case payload. They are
  returned only by `POST /api/pro/cases/:code/reveal`, only for a consented case,
  and only within 5 minutes of a password re-auth. Every reveal is audited.
- **Notes privacy** — your notes are yours until the case is escalated or shared.
- **Session** — 20-minute idle timeout, HttpOnly + SameSite=Strict cookie.

### Demo accounts

Password for all: `demo1234` (override with `PRO_DEMO_PASSWORD`). Each sees a
different slice of cases — that's the row-level access control in action.

| Email | Role |
| --- | --- |
| `dr.chen@example.org` | Psychologist |
| `dr.rivera@example.org` | Psychiatrist (receives escalations) |
| `s.okafor@example.org` | Counselor |
| `dr.patel@example.org` | GP |
| *(SSO button)* | Campus counseling |

> ⚠️ **The portal is a prototype, not a secure clinical system.** Accounts are
> hardcoded, all state is in-memory and wiped on restart, the audit log isn't
> tamper-evident, there's no real license verification, no real SSO, and no TLS.
> It demonstrates the *shape* of consent-gated access control — it is not
> HIPAA/PDPA compliant. Never put real patient data in it.

### Clinical integrity

The PHQ-9 item wording, the fixed 0–3 answer scale ("Not at all → Nearly every
day"), and the "over the last 2 weeks" frame are kept exactly as standardized —
the story-inspired *feel* wraps the instrument without changing it. Scoring is
**deterministic and server-side** (`/score`), never done by the browser or the
LLM.

### Current status

Working today:

- Landing page, wall of kind words, "how it works", the full PHQ-9 story check-in,
  the Safe Space chat, and the professional referral form.
- Server-side scoring with severity bands, band guidance, `needsSupport` routing,
  and the item-9 / high-score crisis pathway.
- "Safe Space" Messenger-style companion chat through the backend proxy, with
  multi-turn memory and scope guardrails (offline fallback until a key is set).
- Consent-gated referral with server-authoritative contact validation.

Not built yet (see `TASKS.md`):

- Real regional crisis/referral resources (currently **placeholders**).
- Persistence — all server state is in memory and is wiped on restart.

## How to Run

```bash
npm install
npm start
```

Then open <http://localhost:3000> (professional portal at
<http://localhost:3000/pro/>). Set `PORT` to run somewhere else. It runs fine
**without** an API key (companion uses the offline fallback).

There is **no build step, linter, or test runner** for the app. `TESTS.md` holds
**manual** scenario tests (T01–T12) to run by hand against the app — there is no
`npm test`.

## Environment Variables

Copy `.env.example` to `.env` and set:

```bash
GEMINI_API_KEY=your_key_here      # optional; enables the live companion
GEMINI_MODEL=gemini-3.5-flash     # optional; overrides the default model
```

> 🔐 The API key is used **only on the server** (`server.js`). It is never sent to
> the browser — the frontend talks to the `/chat` proxy route.

## API

All routes are JSON. State is in-memory and cleared on restart.

| Route | Purpose |
| --- | --- |
| `POST /score` | Deterministic PHQ-9 scoring → total, band, guidance, `crisis`, `needsSupport`. |
| `POST /chat` | Gemini proxy for Milo; holds the key, injects persona + check-in context. |
| `POST /referral` | Consent-gated referral request → reference code + professional's view. |
| `GET`/`POST` `/comments` | The wall of kind words ticker. |
| `POST /api/pro/login` · `/sso` · `/logout` | Portal auth. |
| `GET /api/pro/me` · `POST /accept-terms` · `/reauth` | Session, terms gate, re-auth. |
| `GET /api/pro/cases` | Case list, filtered by row-level access. |
| `GET /api/pro/cases/:code` | Case detail. Logs a view. Never includes contact. |
| `POST /api/pro/cases/:code/reveal` | Contact details — consent + fresh re-auth only. |
| `POST /api/pro/cases/:code/action` | Respond / escalate / resolve / assign / note. |

## Demo Flow

1. Open the app — no login, no personal info requested.
2. Press **Start my check-in** and answer the 9 PHQ-9 scenes one at a time.
3. See your severity band + gentle guidance (scored on the server). If item 9 is
   endorsed or the score is high, the crisis overlay appears.
4. Tap **Chat with Milo** (or a quick-reply chip) to open the "Safe Space" chat —
   Milo replies supportively, remembers the conversation, and can see your band +
   score (offline fallback if no key set).
5. Optionally submit a **referral** — try it with consent off, then on, and watch
   the "what a professional sees" panel change.

## Safety and Limitations

- A screening is **not** a diagnosis; it can produce false positives/negatives.
- The companion must never diagnose, prescribe, or give medical/legal advice, and
  must always defer to a qualified human professional. It is scoped to general low
  mood for ages 15–24 only.
- Referral and follow-up care must be handled by verified professionals; screening
  results are decision **support**, not decisions.
- No real personal or patient data — the workshop uses synthetic / self-reported
  input only.
- Crisis/referral resources are **placeholders**; real resources are
  region-specific and must be filled in before any real use.

## Files

- `SPEC.md` — what we're building and why (with acceptance criteria).
- `PLAN.md` — architecture, data flow, risks, build order.
- `TASKS.md` — small, checkable implementation steps by milestone.
- `TESTS.md` — manual scenario tests mapped to acceptance criteria.
- `CHANGELOG.md` — version history.
- `CONSTITUTION.md` — team principles and definition of done.
- `CLAUDE.md` — guidance for Claude Code working in this repo.
- `server.js` — Express server: static hosting + `/score`, `/chat`, `/referral`,
  `/comments` (holds the key).
- `public/` — the frontend (no secrets, no bundler):
  - `index.html`, `app.js` (ES module), `styles.css`, `story.css`
  - `phq9-story.config.js` — the screener **content**: scenes, scale, frame.
    **Edit screener wording here, not in `app.js`.**
  - `pro/` — the professional portal (`index.html`, `pro.css`, `pro.js`), served
    at `/pro/`. Never decides access itself; the server is authoritative.
- `presentation/` — a **separate npm project**: a Slidev deck about the app.
- `deck/`, `logo/` — exported decks and mascot/logo source art.
