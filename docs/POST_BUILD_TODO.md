# LINDA — Post-Build Phase: To-Do List

The engineering build is green (43/43 tests, all safety invariants verified). Nothing below requires
touching the triage logic. This phase is about verifying it's safe and useful with real people, then
deciding how it reaches them. Work roughly top to bottom — later items depend on earlier ones landing.

---

## Phase A — Human Verification (do this before any real caregiver touches it)

- [ ] **Swahili clinical terminology review.** Find a Kenyan health professional (nurse, clinical officer,
      or CHW supervisor) who works in pediatric/MCH care and can review every string in `sw.json` for
      accuracy — especially "chest indrawing," "stridor," "lethargic," "dehydration," and the dosing
      strings. This is the single highest-priority item in this whole list; a mistranslated danger sign
      is a safety bug, not a polish issue. Don't skip to launch without this even if everything else
      is ready.
      - Where to find someone: a local clinical officer training college, a CHW coordinator at a nearby
        health centre, or a pediatric nurse — doesn't need to be formal/paid, a 30–45 minute read-through
        is enough for a first pass.
      - Deliverable: a marked-up copy of `sw.json` with corrections, or a short list of line-item fixes
        using `docs/CLINICAL_REVIEW_SHEET.md`.
- [ ] **Medical accuracy spot-check by a clinician.** Separately from translation, have someone with
      clinical training (doesn't need to be a pediatrician — a clinical officer or nurse familiar with
      IMCI/iCCM is enough, since Kenya's CHWs are already trained on this exact framework) sanity-check
      the classification logic against `02_DATA_SOURCES.md` and a few live runs of the app. You want a
      "yes, this matches what I was trained to look for" from someone who didn't write the code.
- [ ] **Caregiver usability testing — small, informal, real.** 5–8 people is enough for a first pass, not
      a big study. Recruit parents/caregivers of under-5s (ask around FOHOW contacts, church, neighbours —
      doesn't need to be formal recruitment). Watch them use it without helping unless they're stuck.
      Things to watch for, not just ask about:
      - Do they understand what to do on the breath-count screen without being told?
      - Do they read the RED/YELLOW/GREEN result and know their next action without re-reading it twice?
      - Does the disclaimer screen get read, or immediately dismissed unread? (If the latter, that's fine
        for a first-use flow, but note it.)
      - Any point where they hesitate, look confused, or ask "wait, what does this mean?"
      - Log findings in `docs/USABILITY_NOTES.md` — don't act on every note immediately, just
        collect them first.
- [ ] **Legal/liability review.** Before this is used by anyone outside a small pilot, have a conversation
      (even informal, doesn't need to be a lawyer on retainer yet) about: what disclaimer language is
      sufficient for a tool giving health-related guidance in Kenya, whether any local regulatory body
      (Ministry of Health, Kenya Medical Practitioners and Dentists Council, or similar) has requirements
      for digital health tools, and whether "this is not a substitute for professional medical advice"
      needs to be more prominent or repeated at the result screen, not just the onboarding disclaimer.

## Phase B — Offline/PWA Packaging (only after Phase A verification is underway, not before)

- [x] Add `manifest.json` (app name, icons, theme colour, `display: standalone`) so it can be "installed"
      to a home screen from the browser without an app-store listing.
- [x] Add a Service Worker for true offline caching — cache the app shell, i18n files, and
      `imci_thresholds.json` on first load so it works with zero connectivity after that. This is
      important given the target user may have spotty data access.
- [x] Test the offline behavior explicitly: load once with data, then switch to airplane mode and confirm
      full functionality (not just that it doesn't crash — that a complete triage flow works end to end).
- [x] Re-run the accessibility and mobile-viewport checks after PWA changes, since service worker bugs
      can silently break asset loading on some Android browser/OS combinations.

## Phase C — Small Pilot (before any wider release)

- [ ] Pick a narrow, real distribution channel for a first pilot — e.g. share the link with a CHW group,
      a maternal health WhatsApp group, or a single health centre's catchment area. Don't go broad first.
- [ ] Decide, in advance, what you're watching for during the pilot: Are people actually using it when a
      child is sick, or only trying it once out of curiosity? Are GREEN outcomes leading to correct home
      care, based on informal follow-up? Any reports of confusion or a result that didn't match what a
      health worker later found?
- [ ] Set an explicit pilot duration (e.g. 2–4 weeks) and a checkpoint to review before deciding to expand,
      iterate, or pause.

## Phase D — Iteration backlog (from SESSION_SUMMARY.md "ideas for later" — do not build yet)
Revisit this list only after Phase A–C give you real signal on what's actually needed:
- Multi-child profiles / symptom history log
- Audio/ML-based breath counting (SautiYaAfya-style) as an alternative to manual tap-counting
- Additional IMCI modules beyond diarrhoea/breathing (fever, ear problems, malnutrition screening)
- Push/SMS-based reminder for zinc course completion (14-day adherence is a known real-world drop-off
  point per the KDHS/adherence literature you already sourced)
- Formal partnership conversation with an existing CHW program (Living Goods, Medic Mobile/CHT, or Kenya
  MOH's iCCM digitalization effort) — not to compete with them, but because a caregiver-facing tool could
  plug into their referral pathway rather than existing in isolation

---

## What NOT to do in this phase
- Don't add new triage modules or touch `imci_thresholds.json` while Phase A review is in progress — wait
  for the clinical/translation feedback so you're not fixing the same file twice.
- Don't skip straight to Phase C because Phase A "seems fine" — a translation or clinical error caught by
  a professional now is free; caught after real caregivers are using it, it isn't.
- Don't scale distribution (social media push, broad WhatsApp forwarding, app store listing) before at
  least one full pilot cycle completes. This is a health tool — slow, verified growth is the right shape
  here, not viral growth.
