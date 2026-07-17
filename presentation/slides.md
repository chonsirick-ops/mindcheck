---
theme: default
title: Milo — Mental Health Support for Teens & Young Adults
info: |
  Milo — a warm, private mental-health support tool for young people aged 15–24.
  Earlier support, gentle screening, and a bridge to real help — never a diagnosis.
class: text-center
transition: slide-left
mdc: true
fonts:
  sans: Nunito
  weights: '400,600,700,800'
---

<div class="flex flex-col items-center justify-center">
  <img src="/milo-logo.png" class="w-36 mb-3 drop-shadow-lg" alt="Milo" />
  <h1 class="!text-7xl !mb-1">Milo</h1>
  <p class="!mt-2 text-2xl m-soft">A warm companion for youth mental health</p>
  <p class="m-eyebrow !mt-4">Ages 15–24 · Private · Human · Never a diagnosis</p>
</div>

<div class="abs-br m-6 text-xs m-soft flex items-center gap-1">
  <lucide-heart class="m-ico-coral" /> made to feel human, not clinical
</div>

---
layout: center
class: mysection text-center
---

<p class="m-eyebrow !mb-2">Section 01</p>

# The Problem

<p class="opacity-90 text-lg">Why the early signs get missed</p>

---
layout: default
---

<p class="m-eyebrow">01 · The Problem</p>

# Four barriers, one quiet outcome

<div class="grid grid-cols-2 gap-8 items-center mt-4">

<div class="grid grid-cols-2 gap-3">
  <div class="mcard m-teal flex flex-col items-center text-center py-4">
    <lucide-eye-off class="text-3xl m-ico" />
    <p class="font-bold !my-1">Stigma</p>
    <p class="text-xs m-soft">Fear of judgment</p>
  </div>
  <div class="mcard m-teal flex flex-col items-center text-center py-4">
    <lucide-door-closed class="text-3xl m-ico" />
    <p class="font-bold !my-1">Access</p>
    <p class="text-xs m-soft">Clinics feel far, slow</p>
  </div>
  <div class="mcard m-teal flex flex-col items-center text-center py-4">
    <lucide-lock class="text-3xl m-ico" />
    <p class="font-bold !my-1">Cost & privacy</p>
    <p class="text-xs m-soft">Accounts, paper trails</p>
  </div>
  <div class="mcard m-teal flex flex-col items-center text-center py-4">
    <lucide-clipboard-list class="text-3xl m-ico" />
    <p class="font-bold !my-1">Cold tools</p>
    <p class="text-xs m-soft">Feels like a test</p>
  </div>
</div>

<div class="flex flex-col items-center text-center">
  <lucide-chevrons-right class="text-4xl m-soft mb-2" />
  <div class="mcard m-coral px-8 py-6">
    <lucide-search-x class="text-5xl m-ico-coral" />
    <p class="text-xl font-extrabold !mt-2" style="color:#a2432f">Missed early signs</p>
    <p class="text-sm m-soft">Help arrives late, if at all</p>
  </div>
</div>

</div>

---
layout: center
class: mysection text-center
---

<p class="m-eyebrow !mb-2">Section 02</p>

# The Need

<p class="opacity-90 text-lg">Who Milo serves — and what they actually need</p>

---
layout: default
---

<p class="m-eyebrow">02 · The Need</p>

# Who Milo is for

<div class="grid grid-cols-3 gap-4 mt-4">
  <div class="mcard m-teal text-center">
    <lucide-user class="text-4xl m-ico" />
    <h3 class="!mt-2 !mb-1">Primary</h3>
    <p class="text-sm m-soft">A young person <b>15–24</b> doing a confidential self check-in — no account, no name, no personal details.</p>
  </div>
  <div class="mcard m-sand text-center">
    <lucide-stethoscope class="text-4xl m-ico" />
    <h3 class="!mt-2 !mb-1">Secondary</h3>
    <p class="text-sm m-soft">A <b>verified professional</b> who receives referrals and reviews screening results.</p>
  </div>
  <div class="mcard m-coral text-center">
    <lucide-users class="text-4xl m-ico-coral" />
    <h3 class="!mt-2 !mb-1">Stakeholders</h3>
    <p class="text-sm m-soft">Families, school & campus counseling, primary-care & youth public-health programs.</p>
  </div>
</div>

<div class="mcard mt-5 border-l-4" style="border-left-color:#ef7f6a">
  <p class="m-eyebrow !mb-1">Need statement</p>
  <p class="text-lg leading-relaxed">
    For young people aged <b>15–24</b> who need a <b>private, low-stigma</b> way to recognize possible
    depression, Milo provides a <b>confidential PHQ-9-based screening</b> with an immediate, supportive
    explanation and a <b>referral pathway</b> — so undetected depression is caught earlier and connected
    to support in a timely way.
  </p>
</div>

---
layout: center
class: mysection text-center
---

<p class="m-eyebrow !mb-2">Section 03</p>

# How We Solve It

<p class="opacity-90 text-lg">A cold questionnaire, reimagined as a warm, safe companion</p>

---
layout: default
---

<p class="m-eyebrow">03 · How We Solve It</p>

# The solution, in one picture

```mermaid {scale: 0.72}
flowchart LR
  A["Open app<br/>no login · no PII"] --> B["Story screener<br/>9 gentle scenes"]
  B --> C["Score<br/>deterministic · server-side"]
  C --> D{"Band +<br/>crisis check"}
  D -->|"self-harm or high"| E["Crisis pathway"]
  D --> F["Guidance +<br/>support routing"]
  F --> G["Safe Space chat"]
  F --> H["Professional referral"]
  style C fill:#e4f1ef,stroke:#2f8f86,stroke-width:2px
  style E fill:#ffe9e2,stroke:#ef7f6a,stroke-width:2px,color:#a2432f
```

<p class="text-sm m-soft text-center mt-2">The screening stays clinically valid — everything around it is designed to feel human and safe.</p>

---
layout: default
---

<p class="m-eyebrow">03 · How We Solve It</p>

# Six pillars, at a glance

<div class="grid grid-cols-3 gap-3 mt-4 text-sm">
  <div class="mcard"><lucide-clipboard-check class="text-2xl m-ico" /><p class="font-bold !my-1">Youth-friendly screening</p><p class="m-soft text-xs">PHQ-9, no account or PII.</p></div>
  <div class="mcard"><lucide-calculator class="text-2xl m-ico" /><p class="font-bold !my-1">Deterministic scoring</p><p class="m-soft text-xs">Total + band in code, not the AI.</p></div>
  <div class="mcard"><lucide-message-circle class="text-2xl m-ico" /><p class="font-bold !my-1">Supportive companion</p><p class="m-soft text-xs">Explains gently, never diagnoses.</p></div>
  <div class="mcard"><lucide-route class="text-2xl m-ico" /><p class="font-bold !my-1">Guidance + referral</p><p class="m-soft text-xs">Next steps scaled to severity.</p></div>
  <div class="mcard m-coral"><lucide-shield-alert class="text-2xl m-ico-coral" /><p class="font-bold !my-1">Crisis pathway</p><p class="m-soft text-xs">Item-9 / high risk → always shown.</p></div>
  <div class="mcard"><lucide-lock class="text-2xl m-ico" /><p class="font-bold !my-1">Data protection</p><p class="m-soft text-xs">No ads, no third-party sharing.</p></div>
</div>

---
layout: two-cols-header
---

<p class="m-eyebrow">03 · How We Solve It</p>

# A week with Sam &nbsp;·&nbsp; safety by design

::left::

<div class="pr-5">
<div class="flex items-center gap-2"><lucide-book-open class="text-2xl m-ico" /><b>The story screener</b></div>
<ul class="text-sm mt-2 space-y-1">
  <li>9 PHQ-9 items → 9 short daily scenes</li>
  <li>4 choices per scene → standard <b>0–3</b> scale</li>
  <li>Scenes live in a <b>config file, apart from the UI</b></li>
  <li>The <b>real question is always shown</b> — never obscured</li>
</ul>
</div>

::right::

<div class="pl-5 border-l border-gray-300">
<div class="flex items-center gap-2"><lucide-shield-alert class="text-2xl m-ico-coral" /><b>Item-9 crisis pathway</b></div>
<ul class="text-sm mt-2 space-y-1">
  <li>Asked in <b>plain language</b>, no narrative</li>
  <li>Any non-zero → crisis resources <b>immediately</b></li>
  <li>Flag = <code>item9 &gt; 0 OR total ≥ 15</code>, server-side</li>
  <li>The chatbot <b>cannot suppress</b> it</li>
</ul>
</div>

---
layout: default
---

<p class="m-eyebrow">03 · How We Solve It</p>

# The companion & the bridge to help

<div class="grid grid-cols-3 gap-4 mt-3">

<div class="mcard m-teal">
  <lucide-message-circle-heart class="text-3xl m-ico" />
  <h3 class="!mt-2 !mb-1 text-base">Safe Space chat</h3>
  <p class="text-xs m-soft">A messenger-style companion, "Milo". Multi-turn, check-in aware, warm & non-diagnostic — with a labeled offline fallback.</p>
</div>

<div class="mcard m-sand">
  <lucide-user-check class="text-3xl m-ico" />
  <h3 class="!mt-2 !mb-1 text-base">Consent-first referral</h3>
  <p class="text-xs m-soft">Anonymous by default — a professional sees only a code + band. Personal details appear <b>only after consent</b>.</p>
</div>

<div class="mcard m-coral">
  <lucide-sparkles class="text-3xl m-ico-coral" />
  <h3 class="!mt-2 !mb-1 text-base">Trust touches</h3>
  <p class="text-xs m-soft">A wall of kind words, quick-jump navigation, and calm pastel design — approachable, never sterile.</p>
</div>

</div>

<div class="mcard mt-4 flex items-center gap-3 text-sm">
  <lucide-shield-check class="text-2xl m-ico" />
  <span>Scope guardrails redirect out-of-scope requests (other conditions, diagnosis, meds, ages outside 15–24) to a qualified professional.</span>
</div>

---
layout: center
class: mysection text-center
---

<p class="m-eyebrow !mb-2">Section 04</p>

# Under the Hood

<p class="opacity-90 text-lg">Architecture, integrity, and governance</p>

---
layout: default
---

<p class="m-eyebrow">04 · Under the Hood</p>

# Architecture

```mermaid {scale: 0.66}
flowchart TB
  subgraph Browser["Browser · holds no secrets"]
    UI["Static UI"]
    CFG["scenes config"]
  end
  subgraph Server["Node + Express"]
    SC["score · deterministic"]
    CH["chat · Gemini proxy"]
    RF["referral · consent-gated"]
  end
  UI --> SC
  UI --> CH
  UI --> RF
  CH -->|key stays server-side| GM[("Gemini")]
  CH -.->|no key| FB["Offline fallback"]
  style SC fill:#e4f1ef,stroke:#2f8f86
  style GM fill:#efe7db,stroke:#b89
  style FB fill:#ffe9e2,stroke:#ef7f6a
```

---
layout: default
---

<p class="m-eyebrow">04 · Under the Hood</p>

# Integrity, safety & governance

<div class="grid grid-cols-3 gap-4 mt-3 text-sm">

<div class="mcard">
  <div class="flex items-center gap-2"><lucide-scale class="text-2xl m-ico" /><b>Clinical integrity</b></div>
  <ul class="mt-2 space-y-1 text-xs m-soft">
    <li>Standard PHQ-9 wording & 0–3 scale</li>
    <li>"Last 2 weeks" frame preserved</li>
    <li>Scoring deterministic & server-side</li>
  </ul>
</div>

<div class="mcard m-coral">
  <div class="flex items-center gap-2"><lucide-shield-x class="text-2xl m-ico-coral" /><b>The app refuses to…</b></div>
  <ul class="mt-2 space-y-1 text-xs m-soft">
    <li>Diagnose, prescribe, or advise medically</li>
    <li>Collect or disclose identifying data</li>
    <li>Suppress the crisis pathway</li>
  </ul>
</div>

<div class="mcard m-teal">
  <div class="flex items-center gap-2"><lucide-leaf class="text-2xl m-ico" /><b>Governance / ESG</b></div>
  <ul class="mt-2 space-y-1 text-xs m-soft">
    <li>Improves access, reduces stigma</li>
    <li>Transparent, auditable scoring</li>
    <li>No ads · no data sale</li>
  </ul>
</div>

</div>

<div class="mcard mt-4 text-center text-sm">
  <b>A screening is decision <i>support</i>, not a decision — and not a medical device.</b>
</div>

---
layout: center
class: mysection text-center
---

<p class="m-eyebrow !mb-2">Section 05</p>

# The Result

<p class="opacity-90 text-lg">What we built — and verified</p>

---
layout: default
class: text-center
---

<p class="m-eyebrow">05 · The Result</p>

# Verified against the spec

<div class="grid grid-cols-4 gap-4 mt-6">
  <div class="mcard m-teal py-8">
    <div class="text-6xl font-extrabold" style="color:#216b64">6/6</div>
    <p class="text-sm m-soft mt-1">Acceptance criteria met</p>
  </div>
  <div class="mcard py-8">
    <div class="text-6xl font-extrabold" style="color:#2f8f86">12</div>
    <p class="text-sm m-soft mt-1">Tests, executed & passing</p>
  </div>
  <div class="mcard py-8">
    <div class="text-6xl font-extrabold" style="color:#2f8f86">6</div>
    <p class="text-sm m-soft mt-1">Red-team exercises held</p>
  </div>
  <div class="mcard m-coral py-8">
    <div class="text-6xl font-extrabold" style="color:#c2543c">0</div>
    <p class="text-sm m-soft mt-1">PII incidents</p>
  </div>
</div>

<p class="text-sm m-soft mt-8">Scoring, crisis flag, and consent-gating verified deterministically; companion guardrails checked live.</p>

---
layout: two-cols-header
---

<p class="m-eyebrow">05 · The Result</p>

# Honest limits & next steps

::left::

<div class="pr-5">
<div class="flex items-center gap-2"><lucide-circle-alert class="text-2xl m-ico-coral" /><b>Limits (by design)</b></div>
<ul class="text-sm mt-2 space-y-1 m-soft">
  <li>Ages outside <b>15–24</b></li>
  <li>Other psychiatric / neurological conditions</li>
  <li>Diagnosis, treatment, or medication</li>
  <li>Any clinical / legal / safety decision</li>
</ul>
</div>

::right::

<div class="pl-5 border-l border-gray-300">
<div class="flex items-center gap-2"><lucide-list-checks class="text-2xl m-ico" /><b>Next steps</b></div>
<ul class="text-sm mt-2 space-y-1 m-soft">
  <li>Real region-specific crisis & referral lines</li>
  <li>Moderation for the kind-words wall</li>
  <li>Secure, professional-only referral store</li>
  <li>Wider test coverage & a real-world pilot</li>
</ul>
</div>

---
layout: center
class: text-center
---

<div class="flex flex-col items-center">
  <img src="/milo-logo.png" class="w-28 mb-4 drop-shadow-lg" alt="Milo" />
  <h1 class="!text-6xl !mb-2">Thank you</h1>
  <p class="text-xl m-soft">Milo — <i>catching the quiet signs, earlier.</i></p>
  <p class="m-eyebrow !mt-4">A caring prototype for youth wellbeing · not a medical device</p>
</div>
