# CHANGELOG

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
