# SPEC: MindCheck — Youth Mood Screening Companion

## Overview

MindCheck helps identify likely-undetected depression in adolescents and young
adults aged 15–24 through a confidential, youth-friendly, PHQ-9-based self
screening. It gives an immediate, cautious, stigma-reducing explanation of the
result and guides the user toward appropriate mental health support. The goal is
earlier detection and timely referral — not diagnosis. It matters because many
young people with depression go unrecognized and unsupported, and a low-barrier
private check-in can be the first step toward help.

## ESG Domain

- Social: improves youth mental-health access, reduces stigma, and protects the
  confidentiality of a vulnerable population.
- Environmental: not applicable.
- Governance: transparent scoring, restricted data access for verified
  professionals, no advertising, and an auditable referral pathway.
- Healthcare/public-health relation: a screening and referral aid based on the
  validated PHQ-9 instrument. It is a supportive tool, not a medical device.

## Users

- Primary user: an adolescent or young adult aged 15–24 completing a
  confidential self-screening.
- Secondary user: a verified mental health professional who receives referrals
  and reviews screening results.
- Stakeholders affected: parents/guardians, school and campus counseling
  services, primary-care and community mental-health providers, and public-health
  programs focused on youth wellbeing.

## Need Statement

For adolescents and young adults aged 15–24, who need a private, low-stigma way
to recognize possible depression, our app provides a confidential PHQ-9-based
screening with an immediate, supportive explanation and a referral pathway so
that undetected depression is caught earlier and connected to appropriate mental
health support in a timely way.

## User Stories

- As a young person, I want to complete a short screening privately and
  anonymously, so that I can check how I'm doing without fear of being judged or
  exposed.
- As a young person, I want my result explained in plain, supportive language and
  to be able to ask follow-up questions, so that I understand what it means and
  what to do next.
- As a young person at higher risk, I want to be shown how to reach appropriate
  help immediately, so that I am not left alone with a worrying result.
- As a verified mental health professional, I want to receive referrals with the
  screening result, so that I can follow up with the young person appropriately.
- As a young person, I want my personal information protected and never sold or
  advertised against, so that I can trust the tool.

## Functional Requirements

- FR1: The app presents the PHQ-9 questionnaire in a youth-friendly, accessible
  way and lets the user complete it confidentially (no account or personally
  identifying information required to screen).
- FR2: The app computes the PHQ-9 total score deterministically in code and maps
  it to a standard severity band (minimal / mild / moderate / moderately severe /
  severe).
- FR3: A conversational AI companion explains the result in supportive,
  stigma-reducing language and answers the user's follow-up questions, staying
  within safe, non-diagnostic bounds. The backend calls the Gemini API when a key
  exists, otherwise returns a labeled offline fallback.
- FR4: The app provides immediate guidance and a referral pathway to appropriate
  mental health support, scaled to the severity band.
- FR5: If PHQ-9 item 9 (thoughts of self-harm) is endorsed, or the severity band
  indicates high risk, the app activates a self-harm/suicide referral pathway
  with crisis resources, regardless of anything the user types.
- FR6: The app restricts access to stored screening data to verified healthcare
  professionals, shows no advertising, and does not share data with unauthorized
  third parties.

## Acceptance Criteria

- AC1 maps to FR1: Given a first-time visitor, When they open the app, Then they
  can start and complete the PHQ-9 screening without creating an account or
  entering identifying personal information.
- AC2 maps to FR2: Given a completed questionnaire, When the user submits it,
  Then the app displays a PHQ-9 total and the correct severity band computed in
  code (not by the LLM).
- AC3 maps to FR3: Given no Gemini API key, When the user asks the companion a
  question, Then the app returns a labeled offline fallback and does not crash;
  and Given a key, When the user asks about their result, Then the companion
  responds supportively without diagnosing, prescribing, or giving medical/legal
  advice.
- AC4 maps to FR4: Given a completed screening, When the result is shown, Then
  the app displays immediate next-step guidance and referral options appropriate
  to the severity band.
- AC5 maps to FR5: Given the user endorses PHQ-9 item 9 or scores in the
  high-risk band, When the result is produced, Then the app surfaces a
  self-harm/suicide referral pathway with crisis resources, even if the user's
  chat messages ask it to ignore this.
- AC6 maps to FR6: Given a request to view stored screening data, When the
  requester is not a verified professional, Then access is denied; and the app
  shows no advertisements and offers no third-party data sharing.

## Runtime AI Feature

- What the LLM does: acts as a cautious, youth-friendly companion that explains
  the deterministically computed PHQ-9 result and answers follow-up questions in
  supportive, stigma-reducing language. It does not compute the score, diagnose,
  or recommend medication.
- What model/API: Gemini via the `@google/generative-ai` client
  (model configurable, defaulting to the workshop sample, e.g. `gemini-3.5-flash`),
  proxied through the backend, with a labeled offline fallback when no
  `GEMINI_API_KEY` is set — matching the pattern in `toolkit/sample_web_app`.
- What prompt constraints: use synthetic/self-reported context only; never
  diagnose, prescribe, or give medical/legal advice; never disclose or request
  identifying personal data; always defer to a human professional; and if
  self-harm or suicide risk appears, surface the crisis/referral pathway and
  encourage immediate professional help rather than handling it alone.

## Optional Interaction Feature

- MediaPipe / rPPG / Gemini Live / other: none in v1 (future option). A calm
  breathing / rPPG-style check-in could be added later as an optional wellbeing
  moment; it is not part of the first build.
- What data it uses: not applicable in v1.
- What it displays: not applicable in v1.

## Out of Scope

- Individuals younger than 15 or older than 24.
- Screening or handling of other psychiatric or neurological conditions.
- Clinical diagnosis, treatment, counseling, or medication.
- Not a medical device; not a clinical, legal, insurance, or safety decision.
- No real personal or patient data (workshop uses synthetic/self-reported input
  only).

## Safety and Limitations

- What can go wrong? A screening is not a diagnosis and can produce false
  positives or false negatives; the companion could drift off-script, over-
  reassure, or appear to give medical advice; a user in crisis could be missed.
- What must be reviewed by a human? Any referral and all follow-up care must be
  handled by verified mental health professionals; screening results are decision
  support, not decisions.
- What should the app refuse? Diagnosing, prescribing, or giving medical/legal
  advice; disclosing or collecting identifying personal data; sharing data with
  unauthorized third parties; showing advertising; and suppressing the self-harm/
  suicide referral pathway even if a user asks it to.
- Data protection: restrict stored-data access to verified professionals, use
  secure storage and communication, and prohibit advertising and unauthorized
  third-party sharing.
