# CHANGELOG

## v0.3-companion (in progress)

- Linked the check-in to the chat: the PHQ-9 band + score are passed into `/chat`
  so Milo picks up where the screening left off, shown with a "Milo can see your
  check-in" badge. Item-9 / high-score results nudge Milo toward the crisis
  pathway.
- Rebuilt the companion as a **Messenger-style "Safe Space" chat**: a scrollable
  bubble thread (you right, Milo left), quick-reply chips that send instantly, an
  animated typing indicator, and an auto-growing composer (Enter sends,
  Shift+Enter for a new line).
- Added **multi-turn memory** — the conversation is sent back with each message
  and the server uses Gemini `startChat` so Milo remembers earlier turns
  (history capped and sanitized server-side).
- Renamed the section to **"Safe Space"** with a friendly Milo tagline.
- Updated `README.md` and this changelog.

## v0.2-screening (in progress)

- Built the PHQ-9 as a "gentle garden journey": one question per card, a meadow
  that grows on progress (not on answers), standard item wording + 0–3 scale kept
  intact.
- Added deterministic server-side scoring (`/score`) with severity bands and
  guidance; input is validated and not stored.
- Added the safety pathway: a calm crisis/referral card whenever PHQ-9 item 9 is
  endorsed or the score is high. Crisis/referral resources are placeholders.
- Updated `README.md`, `TASKS.md`, and this changelog.

## v0.1-skeleton

- Wrote the initial `SPEC.md` (MindCheck youth mood screening).
- Filled in `PLAN.md` (architecture, data flow, risks, build order) and broke
  work into small milestones in `TASKS.md`.
- Built the first runnable web skeleton on the Express sample-app base:
  rebranded UI + MindCheck safety persona, with the API key kept server-side.
- Redesigned the frontend: soft-pastel, rounded, game-inspired look with the
  "Milo" mascot (self-contained inline SVG), mood chips, and accessible,
  responsive layout.
- Added `README.md`.

### Not yet implemented

- PHQ-9 questionnaire + deterministic scoring.
- Band-based guidance, referral, and self-harm/suicide crisis pathway.
- Live Gemini companion with the safety-constrained system prompt.
- Scenario tests in `TESTS.md`.
