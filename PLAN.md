# PLAN

## Architecture

- Frontend: static HTML/CSS/JS served from `/public`. Renders the PHQ-9
  questionnaire, the computed result + referral guidance, and the companion chat.
  Holds **no secrets**; talks to the backend over `fetch` only.
- Backend/proxy: Node.js + Express (`server.js`). Serves the static frontend,
  will compute the PHQ-9 score deterministically, and proxies chat to the LLM.
  The `GEMINI_API_KEY` lives here (server-side, from `.env`) and never reaches the
  browser.
- Runtime LLM API: Gemini via `@google/generative-ai`, called **only** from the
  backend. When no key is set, the backend returns a clearly labeled offline
  fallback so the UI still works.
- Optional MediaPipe/rPPG module: none in v1 (noted as a future wellbeing
  check-in; not built yet).

## Data Flow

1. User input: user answers the 9 PHQ-9 items in the browser (no login, no PII).
2. Frontend validation: frontend checks all items are answered before submitting.
3. Backend/API call: backend computes total + severity band in code; the
   companion chat is proxied to Gemini (or the offline fallback).
4. Response rendering: frontend shows the band, band-appropriate guidance/referral,
   and the crisis pathway when item 9 is endorsed or risk is high.
5. Logging/testing: scenario tests in `TESTS.md` map to acceptance criteria; no
   real personal data is stored.

## Files

- `public/index.html` — UI shell (questionnaire + result + companion chat).
- `public/styles.css` — calm, youth-friendly, accessible styling.
- `public/app.js` — frontend logic; calls backend, renders responses.
- `server.js` — Express server: static hosting, `/score` (later), `/chat` proxy.
- `.env` / `.env.example` — server-side config (`GEMINI_API_KEY`, `GEMINI_MODEL`).
- `SPEC.md`, `PLAN.md`, `TASKS.md`, `TESTS.md`, `README.md`, `CHANGELOG.md`.

## Risks

- API key leakage: mitigated — key stays server-side in `.env`; frontend uses the
  `/chat` proxy and never receives the key.
- Hallucination: companion never scores or diagnoses; scoring is deterministic in
  code; prompt forbids medical/legal advice and defers to professionals.
- Privacy: no account, no PII collected to screen; no advertising; no third-party
  sharing; stored data (if any) restricted to verified professionals.
- Scope creep: PHQ-9 depression screening only; ages 15–24; no other conditions,
  diagnosis, or treatment.
- Demo instability: offline fallback keeps the app runnable without a key.

## Build Order

1. Static UI skeleton (MindCheck shell, runnable via Express + offline fallback). ✓ done
2. PHQ-9 questionnaire form + deterministic scoring endpoint (`/score`), whose
   score identifies whether the user needs support and routes them to the Safe
   Space chat. ✓ done
3. Band-based guidance + referral, including the self-harm/suicide pathway. ✓ done
4. Companion chat via Gemini proxy with safety-constrained system prompt
   (Messenger-style "Safe Space", multi-turn, check-in aware). ✓ done
5. Scenario tests (TESTS.md), README limitations, CHANGELOG, demo polish. ← current
