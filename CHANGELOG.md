# CHANGELOG

## v0.5.1 — demo freeze (2026-07-17)

Tagged `v0.5.1`. A known-good snapshot for the workshop demo: check-in → result →
Safe Space chat → referral → professional portal all verified end to end at this
commit. Still a prototype, not a medical device, and the portal is not a secure
clinical system.

- **Fixed: an empty referral could be submitted.** With nothing filled in and no
  check-in done, `/referral` still minted a reference code and created a case —
  a professional received a code with no band, no answers, no note and no
  contact, i.e. nothing to act on. A referral now requires a completed check-in.
  Enforced server-side (`400 needsCheckin`); the form disables the submit button
  and shows a "finish your check-in first" gate with a link to the check-in, so
  it's clear before filling the form in rather than after.
- **Fixed: the consent gate never visually gated anything.** `.ref-details`
  carried `display: flex`, which beats the `hidden` attribute, so
  `refDetails.hidden = !refConsent.checked` in `app.js` had no effect and the
  name/email/phone fields showed even with consent unticked. Non-consented data
  was always discarded server-side, so this was a UI bug rather than a leak — but
  it made the "anonymous first" promise look broken. Added the missing
  `.ref-details[hidden]` rule (same trap as `.crisis-overlay`).
- Added portal/referral scenario tests P15–P18 to `TESTS.md`.

## v0.5-portal (in progress)

- Added the **professional portal** at `/pro/`, reachable only from a quiet
  footer link so the youth-facing app never surfaces it.
  - **Login** with scrypt-hashed passwords, timing-safe compare, a generic error
    (so the form can't be used to enumerate professionals), and a per-account
    attempt throttle. Plus mock institutional SSO, a "forgot password"
    placeholder, a verified-professionals notice, and a first-login terms gate.
  - **Dashboard** listing only reference code, urgency, band, requested
    professional, nickname, age range, gender, elapsed time, and consent status.
    Filters for urgency / status / consent; sort by most urgent or most recent.
  - **Case detail** with the PHQ-9 intake responses, an anonymous message channel
    keyed only to the reference code, Respond / Escalate / Mark resolved /
    Request more info / private notes, and a visible audit trail.
  - **Row-level access**: a case is visible only to its requested specialty, the
    open pool ("no preference"), or whoever it's assigned/escalated to. Anything
    else returns the same 404 as a nonexistent case, so reference codes can't be
    probed.
  - **Consent gate**: contact details are never in the case payload. They come
    only from `/reveal`, only for a consented case, and only within 5 minutes of
    a password re-auth — every reveal is audited.
  - **Notes privacy**: notes stay private to their author until escalation shares
    the case.
  - **Sessions**: HttpOnly + SameSite=Strict cookie, 20-minute idle timeout, with
    a countdown chip so it isn't a surprise.
- Intake changes to feed the portal:
  - Added an optional **nickname** ("what should we call you?"), shared even while
    anonymous so a professional has something friendlier than a code. Labelled
    nickname-only; the full legal name stays consent-gated.
  - A referral now carries the **PHQ-9 answers** so the professional can see what
    was reported. `/score` still adds up and discards — answers are stored only if
    the person asks for a referral. Intake and result copy were corrected to say
    so, since they previously claimed only the band was shared.
- `PORT` is now configurable (defaults to 3000).
- ⚠️ The portal is prototype auth, not a secure clinical system: hardcoded demo
  accounts, in-memory state wiped on restart, no tamper-evident audit log, no real
  license verification, no real SSO, no TLS. It shows the *shape* of consent-gated
  access control and is not HIPAA/PDPA compliant.

## v0.4-referral (in progress)

- Reworked the screener into a **storytelling check-in**: the 9 PHQ-9 items are
  presented as "a week in the life" of a character, one scene at a time. Item 9
  stays **plain** (no narrative wrapper) and any non-zero answer raises the crisis
  interrupt immediately. Standard item meaning, the 0–3 scale, and the 2-week
  frame are unchanged — the story is a wrapper, not an edit.
- Split the screener **content** out into `public/phq9-story.config.js` (scenes,
  scale, frame, intro, crisis copy) so wording can be edited without touching UI
  logic. `app.js` is now a native ES module that imports it.
- Added a **consent-gated professional referral** (`/referral`). Anonymous by
  default — a professional sees only a reference code, screening band, and the
  preferred-professional routing hint. Name, contact, age, gender, and note are
  captured and revealed **only** on explicit consent. The response shows the
  professional's view so the gate is demonstrable. Contact validation is
  server-authoritative (email format; phone must be `+` country code then 7–15
  digits), mirrored in the browser for instant feedback.
- Added the **wall of kind words** ticker (`/comments`), with MindCheck's own
  daily-rotating messages always prepended so the wall is never empty. Comments
  are sanitized, capped at 140 chars, and escaped on the client.
- Added `needsSupport` to `/score` (`total >= 5 || crisis`) and used it to route
  users toward the Safe Space chat.
- Tightened Milo's persona with hard **scope guardrails**: ages 15–24 only; no
  other psychiatric/neurological conditions; no diagnosis, treatment, or
  medication advice; not a clinical/legal/safety decision; no real personal data.
  Out-of-scope requests are redirected to a qualified professional.
- Added a side-nav, a crisis overlay modal, and the Milo logo art.
- Added a Slidev deck in `presentation/` (separate npm project) and exported decks
  in `deck/`. Slidev build output is gitignored.
- Added `CLAUDE.md`; filled in the manual scenario tests (T01–T12) in `TESTS.md`;
  marked milestones 1–4 done in `PLAN.md`.
- Rewrote `README.md` — it still described the retired "garden journey" screener.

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
