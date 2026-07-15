# TASKS

Small, checkable steps. First runnable skeleton (Milestone 1) is done; the rest
are staged for later.

## Milestone 1 — Runnable static skeleton (done)

- [x] Rebrand `index.html` to MindCheck (title, hero, not-a-diagnosis notice).
- [x] Add calm, youth-friendly, accessible styling in `styles.css`.
- [x] Keep companion chat box wired to the `/chat` proxy (offline fallback ok).
- [x] Set the MindCheck safety persona in `server.js` (key stays server-side).
- [x] Confirm the app runs at http://localhost:3000 with no API key.

## Milestone 2 — PHQ-9 questionnaire + scoring (FR1, FR2)

- [ ] Render the 9 PHQ-9 items with 0–3 answer options in `index.html`.
- [ ] Require all items answered before submit (frontend validation).
- [ ] Add `/score` endpoint that sums answers in code and returns the band.
- [ ] Display total + severity band on the page (computed server-side, not LLM).

## Milestone 3 — Guidance, referral & safety pathway (FR4, FR5)

- [ ] Map each severity band to next-step guidance + referral options.
- [ ] Trigger the self-harm/suicide crisis pathway when item 9 > 0 or high band.
- [ ] Make the crisis pathway always show, independent of chat input.

## Milestone 4 — Companion chat via Gemini (FR3)

- [ ] Write the safety-constrained system prompt (no diagnosis, defer to pros).
- [ ] Pass the computed band (not raw answers/PII) as context to the companion.
- [ ] Keep the labeled offline fallback when `GEMINI_API_KEY` is unset.

## Milestone 5 — Privacy, tests & demo (FR6)

- [ ] Ensure no PII is collected to screen; no ads; no third-party sharing.
- [ ] Add 3+ scenario tests to `TESTS.md`, each mapped to an acceptance criterion.
- [ ] Write README known limitations and update CHANGELOG.
- [ ] Rehearse demo (state what works, what is mock, what is out of scope).
