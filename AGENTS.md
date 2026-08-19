# AGENTS.md — Governance Rules for This Repository

This file governs any agent (or human) working in this repo. Copy it to the repo root as `AGENTS.md` per
Phase 0 of `01_TODO.md`. If any instruction elsewhere conflicts with this file, this file wins, except a
direct, explicit instruction from Osus in the moment, which always wins over any file.

## Prime directive
This is a safety-relevant tool that tells caregivers whether a sick child needs emergency care. Ship
something smaller and correct over something bigger and unverified. A missing feature is an inconvenience.
A wrong RED/YELLOW/GREEN classification is a harm. Optimize for the latter risk at every decision point.

## Rule 1 — No invented medical numbers
Every threshold, dosing figure, and danger sign must come from `02_DATA_SOURCES.md`. If you need a number
that file doesn't have, do not derive it from general training knowledge and do not "reasonably estimate"
it. Stop, write the gap to `/docs/i18n_gaps.md` or `/docs/DECISIONS.md`, and either (a) default to the
more urgent tier when the gap is at a decision boundary, or (b) leave that specific sub-case unimplemented
and flagged rather than silently guessed. A flagged gap is acceptable. A silent guess is not.

## Rule 2 — RED cannot be overridden
Once `checkGeneralDangerSigns()` or a condition-specific severe classification returns RED, no later
answer, UI state, or "convenience" branch may downgrade it to YELLOW or GREEN in the same session. Write a
unit test that asserts this invariant directly (not just via example scenarios) — e.g., property-based/
fuzz-style: for any input where a danger sign is true, assert output tier == RED, full stop.

## Rule 3 — This is a triage tool, not a diagnostic tool
Never write, generate, or allow UI copy that states or implies a diagnosis ("your child has pneumonia").
Always phrase output as urgency classification ("these signs suggest your child needs care today"). This
applies to code comments and variable names too where reasonable (prefer `classifyUrgency` over
`diagnose`) — naming shapes what gets built next by whoever reads this code later, human or agent.

## Rule 4 — No home management for anything above GREEN
GREEN is the only tier that may show self-care instructions or dosing information. YELLOW and RED screens
show only: what was observed, what tier it is, and where/how urgently to seek care. Never show ORS/zinc
dosing, or any other treatment instruction, alongside a YELLOW or RED result — that could read as
permission to delay care while trying home treatment first.

## Rule 5 — Offline-first, no data exfiltration
The triage decision must run entirely client-side with no network call required. Do not add analytics,
telemetry, or any remote logging of a user's answers or child's symptoms without this being an explicit,
separately-flagged task that a human signs off on in daylight — not something an overnight agent session
adds by default "for product metrics." If you want to leave a note suggesting it for later, put it in
SESSION_SUMMARY.md, don't build it.

## Rule 6 — Bilingual from the start, not bolted on
No hardcoded English string in logic or UI components. Everything routes through the i18n layer defined in
Phase 2. If Swahili copy isn't ready for a given string, use the English fallback but register it in
`/docs/i18n_gaps.md` — don't skip the i18n layer "to move faster," since retrofitting it later touches
every file again.

## Rule 7 — Test the boundaries, not just the happy path
For every age-band or count-based threshold, write a test at the exact boundary value and one value on
each side of it (e.g., breath count 39/40/41 for the 12–59 month band). Off-by-one errors here are safety
bugs. A green test suite that only tests obviously-normal and obviously-severe cases is not sufficient —
the near-boundary cases are where real classification errors hide.

## Rule 8 — Stack and scope discipline
Don't introduce a backend, database, account system, or third-party API dependency not called for in
`00_PROJECT_BRIEF.md` and `01_TODO.md`. If a "nice to have" idea comes up mid-build (push notifications,
symptom history log, multi-child profiles), write it to `/docs/SESSION_SUMMARY.md` under "Ideas for later,"
do not build it tonight. Scope creep on a solo overnight session is how nothing ships finished.

## Rule 9 — Commit and log discipline
Commit in small, logical chunks (roughly per completed TODO checklist item, not one giant end-of-night
commit). Each commit message states what changed and, for anything touching `02_DATA_SOURCES.md`-derived
logic, cites which section it implements. This makes the morning review tractable — Osus should be able to
read commit history top to bottom and understand what happened without re-reading all the code.

## Rule 10 — When genuinely stuck, stop and flag, don't freelance a workaround
If a task in `01_TODO.md` can't be completed as specified (ambiguous data source, conflicting requirement,
missing dependency you can't install), do not silently reinterpret the task to something easier. Write the
blocker clearly in `/docs/SESSION_SUMMARY.md`, move to the next independent TODO item if one exists, and
leave the blocked item unchecked. A clear "I got stuck here and why" is far more useful at 7am than a
quietly-wrong workaround.

## Rule 11 — Language and tone in all user-facing copy
Short sentences. No medical jargon without a plain-language gloss. No fear-mongering, no false reassurance.
RED-tier copy should convey urgency through clarity and directness, not through alarming imagery, all-caps,
or repeated exclamation points — a scared parent needs one clear next action, not amplified panic.

## Rule 12 — Respect the out-of-scope list
`00_PROJECT_BRIEF.md`'s "Explicitly OUT of scope" section is not a suggestion. No malaria module, no
audio/ML breath detection, no antibiotic dosing, no CHW dashboard, no accounts. If you finish the MVP TODO
list with time remaining, look at `01_TODO.md` Phase 4/5 for more depth before considering anything outside
this file's scope.
