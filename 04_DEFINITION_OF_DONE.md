# Definition of Done — Tonight's Session

Use this as the checklist to self-evaluate before writing SESSION_SUMMARY.md. This is not the same as
"every TODO item checked" — partial-but-honest progress with clean stopping points beats a rushed false
completion.

## Minimum viable "done" (must-have — do not consider the session complete without these)
- [ ] Diarrhoea classification logic implemented and passing all boundary-value unit tests.
- [ ] Breathing classification logic implemented and passing all boundary-value unit tests.
- [ ] General danger signs check implemented, proven un-overridable by test (Rule 2 in AGENTS.md).
- [ ] At least a bare-bones UI exists that lets a person go: pick module → answer questions → see a
      correctly color-coded result. Doesn't need to be pretty. Needs to be correct.
- [ ] ORS/zinc dosing only ever appears on GREEN diarrhoea results, verified by test, not just by
      eyeballing the code.
- [ ] No hardcoded medical number anywhere outside `/src/data/imci_thresholds.json` (or equivalent) —
      grep for bare numbers in logic files as a final check and justify or fix any stray ones found.
- [ ] SESSION_SUMMARY.md exists, is honest, and gives a clear "start here" for the next session.

## Strong "done" (should-have — aim for this if the must-haves land with time to spare)
- [ ] Both languages (en/sw) have at least placeholder coverage for every user-facing string, gaps logged.
- [ ] Adversarial test pass completed (Rule 2/7) with at least 10 deliberately tricky input combinations
      tried and documented, not just the standard boundary tests.
- [ ] Basic responsive/mobile layout confirmed at a narrow viewport (simulate ~360px width).
- [ ] Disclaimer screen implemented per Phase 2.
- [ ] Accessibility basics: labeled inputs, keyboard nav, tap target sizing.

## Stretch (nice-to-have — only if must-have and should-have are both solid)
- [ ] Full copy pass on all three tiers' result screens (not placeholder text).
- [ ] e2e test suite covering all 6 minimum scenarios (RED/YELLOW/GREEN × diarrhoea/breathing).
- [ ] Performance check on a throttled-connection simulation.

## Explicit non-goals for tonight — do not chase these even if time allows
- Deploying anywhere public-facing. Local/buildable is the target, not a live URL.
- Any visual design polish beyond "clean and readable." Save aesthetic iteration for a session where
  Osus is actively reviewing and can give direction (this mirrors how the OSUS brand logo work has gone —
  visual iteration benefits from a human in the loop, don't freelance a full design system overnight).
- Writing v2 feature code (audio breath detection, malaria module, etc.) even as a stub — a stub invites
  someone to think it's further along than it is. Keep v2 ideas in SESSION_SUMMARY.md as text, not code.
