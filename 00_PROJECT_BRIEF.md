# Project Brief — LINDA (working name)

> "Linda" = Swahili for "protect." Rename freely — this file is the source of truth for scope, not the name.

## One-line description
A caregiver-facing, offline-first mobile/web tool that walks a parent in Kenya through WHO IMCI danger-sign
checks for a child under 5 with diarrhoea and/or fast/difficult breathing, and outputs one of three actions:
**manage at home**, **seek care today**, or **seek emergency care now** — with correct ORS/zinc dosing when
home management applies.

## Why this and not something else (do not re-litigate this — build it)
Evidence chain, already researched, do not repeat the research phase:
- Kenya under-5 mortality: 41/1,000 (KDHS 2022). Diarrhoea and pneumonia are top-3 killers alongside
  neonatal complications.
- Care-seeking for diarrhoea is the worst of the three: only 58% of caregivers sought advice/treatment,
  and only 20% of children with diarrhoea received the full correct home regimen (ORS + zinc + continued
  feeding). Fever care-seeking: 70%. ARI care-seeking: 82%.
- Existing digital investment (Living Goods/Medic Mobile CHT, mPneumonia, Smart Triage, Kenya's iCCM
  digitalization, Kibra mHealth CDSS) is uniformly CHW-facing or clinician-facing. Nothing found targets
  the caregiver directly, at home, before the decision to seek care is made.
- WHO IMCI danger-sign criteria are public domain, age-banded, and validated (fast breathing thresholds,
  chest indrawing, dehydration signs) — this is a rules-engine problem, not an ML problem, for v1.

## Target user
Primary: a parent/caregiver of a child aged 0–59 months in Kenya, smartphone-owning (94% of households
own a mobile phone per KDHS 2022), variable literacy, Swahili and/or English, possibly low/no connectivity.
Not the CHW. Not the clinician. Design for a scared parent at 11pm, not a trained health worker.

## MVP scope (v1) — build ONLY this
1. Two condition modules: **Diarrhoea/dehydration** and **Cough/difficult breathing (possible pneumonia)**.
2. Age-banded logic: 0–2 months, 2–12 months, 12–59 months (thresholds differ — see 02_DATA_SOURCES.md).
3. Three-tier output per IMCI convention: GREEN (home care, with instructions), YELLOW (seek care today),
   RED (seek emergency care now / danger sign present).
4. RED always wins — if any general danger sign is present, short-circuit straight to RED regardless of
   what else was answered. Never let a home-care recommendation override a danger sign.
5. ORS/zinc dosing table shown only on GREEN outcome for diarrhoea, by weight/age band, sourced from WHO/
   UNICEF, not invented.
6. Offline-first: all logic runs client-side, no dependency on a backend for the triage decision itself.
7. Bilingual: English + Swahili strings from the start (not bolted on later) — build the string table as
   key/value from day one, do not hardcode English text inline in logic.
8. No account, no login, no PII storage required to use core triage. Local-only, ephemeral by default.

## Explicitly OUT of scope for v1 — do not build these overnight
- Malaria (needs RDT confirmation, not triage-solvable — do not build a malaria module).
- Any audio/camera-based breath counting (SautiYaAfya-style ML). Flag as a v2 idea, do not implement.
- Any CHW dashboard, referral-tracking backend, or multi-user accounts.
- Any drug dosing beyond ORS/zinc (i.e., do NOT build antibiotic dosing logic — pneumonia always routes to
  a facility, never to home antibiotic administration).
- Any diagnostic claim ("your child has pneumonia"). This is a triage/routing tool, not a diagnostic tool.
  Language must always be classification-of-urgency, never diagnosis.

## Definition of done for tonight's session
A working local build (web app is the default choice unless AGENTS.md says otherwise) that a caregiver can
open, answer the diarrhoea OR cough flow for a given child age, and receive a correctly-color-coded,
correctly-worded recommendation — with unit tests proving the age-banded thresholds and the RED-overrides-
everything rule are enforced. See 01_TODO.md for the ordered task list and 04_DEFINITION_OF_DONE.md for
exit criteria.
