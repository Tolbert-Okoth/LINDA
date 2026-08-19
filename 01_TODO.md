# TODO — Overnight Build Queue

Work top to bottom. Do not skip ahead to UI polish before the logic layer has tests passing. Check off
items as you go by editing this file directly (`- [x]`). If you stop mid-session, the next resume picks up
from the first unchecked item — leave the file in a state that makes resuming unambiguous.

Read `03_AGENTS_RULES.md` in full before writing any code. Read `02_DATA_SOURCES.md` before writing any
threshold, dosing number, or medical wording — never invent a number, always cite which source file/section
it came from in a code comment.

---

## Phase 0 — Setup
- [x] Initialize repo structure: `/src/logic`, `/src/ui`, `/src/i18n`, `/src/data`, `/tests`, `/docs`
- [x] Create `AGENTS.md` at repo root by copying `03_AGENTS_RULES.md` verbatim — this is the governance
      file for any future session (human or agent) working on this repo. Keep it in sync if rules change.
- [x] Choose stack and record the decision + one-line reason in `/docs/DECISIONS.md`:
      default assumption = plain web app (HTML/CSS/vanilla JS or lightweight framework), because it's
      installable-free, works on low-end Android browsers, and needs no app-store review cycle. Deviate
      only if a constraint in this repo (e.g. an existing package.json) says otherwise.
- [x] Set up a test runner (whatever is idiomatic for the chosen stack). No stack should ship without one.
- [x] Create `/src/data/imci_thresholds.json` (or equivalent typed module) as the SINGLE source of truth
      for every age cutoff, danger sign, and dosing number. Nothing elsewhere hardcodes a medical number —
      everything reads from this file. Populate it from `02_DATA_SOURCES.md` §Thresholds.

## Phase 1 — Core logic (build this before any UI)
- [x] Implement `classifyAge(ageInMonths)` → returns one of `young_infant` (0–2mo), `infant` (2–12mo),
      `child` (12–59mo). Unit test all three bands plus boundary values (exactly 2mo, exactly 12mo,
      exactly 59mo, and 60mo → should reject/route to "see a clinician, this tool is for under-5s only").
- [x] Implement `checkGeneralDangerSigns(answers)` → boolean. This runs FIRST in every flow, before the
      condition-specific logic. If true, short-circuits to RED immediately. Danger signs list is in
      `02_DATA_SOURCES.md` §GeneralDangerSigns — do not add or remove signs from that list.
- [x] Implement `classifyDiarrhoea(ageband, answers)` → `{tier: GREEN|YELLOW|RED, reasons: [...]}`
      per the dehydration decision tree in `02_DATA_SOURCES.md` §Diarrhoea. Unit test every leaf of the
      tree, not just the happy path.
- [x] Implement `classifyBreathing(ageband, respiratoryRate, answers)` → `{tier, reasons}` using the
      age-specific fast-breathing cutoffs in `02_DATA_SOURCES.md` §Breathing. Unit test the exact boundary
      breath counts (e.g. 49 vs 50 for the 2–12mo band) since off-by-one here is a real safety bug, not a
      cosmetic one.
- [x] Implement `getOrsZincDosing(ageband, weightKg | null)` → dosing instructions, GREEN-tier diarrhoea
      only. If weight is unknown, fall back to age-band default dosing (never block on a missing weight —
      caregivers often won't know it).
- [x] Write a top-level `runTriage(module, ageInMonths, answers)` that composes the above in the correct
      order: age classify → general danger signs → module-specific logic → dosing lookup if applicable.
      This is the ONE function the UI calls. UI must never call the sub-functions directly or reimplement
      any branching.
- [x] Full test suite for Phase 1 must pass before starting Phase 2. Do not proceed with a red test suite.

## Phase 2 — Content & i18n
- [x] Build `/src/i18n/en.json` and `/src/i18n/sw.json` with every user-facing string as a key. No English
      string may appear inline in UI code — everything must resolve through the i18n lookup, even if the
      Swahili value is a placeholder TODO for now (flag untranslated strings in `/docs/i18n_gaps.md`).
- [x] Write the actual copy for each tier's output screen: what GREEN says (home care steps + dosing),
      what YELLOW says (seek care today — where, what to bring), what RED says (seek emergency care NOW —
      make it feel urgent without inducing panic-paralysis; short sentences, one primary action).
      Never use the word "diagnose" or phrase anything as "your child has X." Always phrase as
      "these signs suggest your child needs [urgency level] care."
- [x] Add a one-time, dismissible disclaimer shown before first use: this tool does not replace a health
      worker, and if in doubt, always seek care. Store dismissal locally, don't nag on every session but
      don't hide safety information behind a wall either — keep it one screen, not a EULA wall.

## Phase 3 — UI flow
- [x] Landing screen: pick condition (diarrhoea / cough-breathing), enter child's age in months.
- [x] Diarrhoea flow: sequential yes/no + simple inputs (mirrors `02_DATA_SOURCES.md` §Diarrhoea question
      order). One question per screen on mobile widths — do not cram multi-question forms on a small
      screen for a stressed user.
- [x] Breathing flow: same pattern, includes a manual breath-count input (numeric, with a simple built-in
      60-second timer/counter UI since caregivers won't reliably self-time — this is a UI affordance, NOT
      an audio ML feature, keep it a manual tap-counter with a visible countdown).
- [x] Result screen: color-coded (RED/YELLOW/GREEN with WCAG-sufficient contrast, not color-alone —
      pair color with an icon and a text label since some users may have color vision deficiency),
      shows the recommendation, reasons, and dosing table if applicable.
- [x] "Start over" and "change answer" affordances — don't force a full restart for one misclick.
- [x] Basic responsive layout, mobile-first (assume a mid/low-end Android phone, narrow viewport, possibly
      spotty connectivity — no dependency on a CDN at runtime beyond first load).
- [x] Accessibility criteria: labeled inputs, keyboard-navigable, tap targets >=44px, color paired with icon+text label (not color alone).

## Phase 4 — Testing & QA
- [x] End-to-end test: at least one full path per tier (RED/YELLOW/GREEN) per module (diarrhoea, breathing)
      = minimum 6 e2e scenarios, run through the actual UI not just the logic layer.
- [x] Adversarial test set: try to find an input combination where a genuine danger sign gets classified
      below RED. This is the single most important test category — spend real effort here, log any bug
      found and fixed in `/docs/DECISIONS.md`.
- [x] Manual accessibility pass: keyboard navigable, screen-reader labels on inputs, tap targets ≥44px.
- [x] Performance sanity check: initial load and time-to-first-question on a throttled connection profile.

## Phase 5 — Wrap-up for human review in the morning
- [ ] Write `/docs/SESSION_SUMMARY.md`: what was built, what's tested, what's stubbed/incomplete, any
      judgment calls made where `02_DATA_SOURCES.md` was ambiguous, and a clear "start here" pointer for
      the next session.
- [ ] Update this TODO file's checkboxes to reflect true state — do not mark something done that isn't
      fully working; partial progress goes in SESSION_SUMMARY.md, not a false checkmark here.
- [ ] List explicitly, in SESSION_SUMMARY.md, any place where you had to guess a medical number because
      `02_DATA_SOURCES.md` didn't cover it — these MUST be human-verified before this tool touches a real
      user, and the build should not silently ship a guessed number as if it were sourced.
