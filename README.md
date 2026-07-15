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

- 🌸 **Adorable, calming design** — soft pastels, rounded cards, and a cute cloud
  mascot ("Milo"), built entirely from self-contained inline SVG. Accessible,
  responsive, and `prefers-reduced-motion` aware.
- 🔒 **Private by default** — no login or personal data needed to screen; no
  advertising; no third-party data sharing.
- 🤝 **Supportive companion chat** — a cautious buddy that listens and points to
  real help. It never diagnoses or prescribes. Uses the Gemini API when a key is
  set, and a clearly **labeled offline fallback** when it isn't.

### Current status (skeleton)

This is the **first runnable skeleton**. Working today:

- Fully designed landing page, "how it works" cards, and companion chat UI.
- Companion chat wired through the backend proxy (offline fallback until a key is
  set).

Not built yet (see `TASKS.md`):

- PHQ-9 questionnaire form + deterministic server-side scoring (Milestone 2).
- Band-based guidance, referral, and the self-harm/suicide crisis pathway
  (Milestone 3).
- Live Gemini companion with the safety-constrained system prompt (Milestone 4).

The "Start my check-in" button currently scrolls to the companion, since the
questionnaire itself is a placeholder — we don't fake a screening that isn't real.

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
2. Read the gentle "not a diagnosis" note and privacy reassurances.
3. Tap a mood chip (e.g. "😔 I feel low") or type a message, then **Send to Milo**.
4. See the companion's supportive reply (offline fallback if no key is set).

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
