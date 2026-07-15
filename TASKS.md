# TASKS

Small, checkable steps. First runnable skeleton (Milestone 1) is done; the rest
are staged for later.

## Milestone 1 — Runnable static skeleton (done)

- [x] Rebrand `index.html` to MindCheck (title, hero, not-a-diagnosis notice).
- [x] Add calm, youth-friendly, accessible styling in `styles.css`.
- [x] Keep companion chat box wired to the `/chat` proxy (offline fallback ok).
- [x] Set the MindCheck safety persona in `server.js` (key stays server-side).
- [x] Confirm the app runs at http://localhost:3000 with no API key.

## Milestone 2 — PHQ-9 questionnaire + scoring (FR1, FR2) — done

- [x] Render the 9 PHQ-9 items with 0–3 answer options (garden-journey flow,
      one question per card; standard wording + scale kept intact).
- [x] Advance through all items before scoring (one answer per step).
- [x] Add `/score` endpoint that sums answers in code and returns the band.
- [x] Display total + severity band on the page (computed server-side, not LLM).

## Milestone 3 — Guidance, referral & safety pathway (FR4, FR5) — mostly done

- [x] Map each severity band to next-step guidance.
- [x] Trigger the self-harm/suicide crisis pathway when item 9 > 0 or high band.
- [x] Make the crisis pathway always show from the score, independent of chat.
- [ ] Replace placeholder crisis/referral resources with real regional lines.

## Milestone 4 — Companion chat via Gemini (FR3)

- [ ] Write the safety-constrained system prompt (no diagnosis, defer to pros).
- [ ] Pass the computed band (not raw answers/PII) as context to the companion.
- [ ] Keep the labeled offline fallback when `GEMINI_API_KEY` is unset.

## Milestone 5 — Privacy, tests & demo (FR6)

- [ ] Ensure no PII is collected to screen; no ads; no third-party sharing.
- [ ] Add 3+ scenario tests to `TESTS.md`, each mapped to an acceptance criterion.
- [ ] Write README known limitations and update CHANGELOG.
- [ ] Rehearse demo (state what works, what is mock, what is out of scope).
