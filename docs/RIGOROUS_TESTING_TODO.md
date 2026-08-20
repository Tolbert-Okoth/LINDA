# LINDA — Rigorous Testing To-Do List & Status

Scope: Software-quality rigor on top of the base build (57/57 tests passing).

---

## 1. Exhaustive combinatorial testing of the decision trees
- [x] **Enumerate every input combination for `classifyDiarrhoea`**: Programmatically enumerated all $2^9 = 512$ symptom permutations across all 3 age bands ($1,536$ evaluations total) against hand-derived IMCI reference logic (`tests/combinatorial.test.js`).
- [x] **Enumerate every input combination for `classifyBreathing`**: Programmatically enumerated all 60 combinations of age bands × breath rate buckets × chest indrawing × stridor (`tests/combinatorial.test.js`).
- [x] **Cross-module danger-sign enumeration**: Programmatically asserted that every single danger sign (young infant and older child lists tested individually) alone triggers RED in both Diarrhoea and Breathing modules (`tests/combinatorial.test.js`).
- [x] **Two-signal interaction tests**: Deliberately paired 100% benign baselines with single RED triggers (general and module-specific) and verified RED dominance (`tests/combinatorial.test.js`).

## 2. Property-based / invariant testing
- [x] **Property: Danger Sign $\rightarrow$ Invariant RED**: 1,000 randomized fuzzing iterations asserting that if any danger sign is active, tier is strictly RED and dosing is null (`tests/property_based.test.js`).
- [x] **Property: Dosing is strictly null for all non-GREEN results**: 1,000 randomized fuzzing iterations asserting that dosing is never returned for YELLOW or RED (`tests/property_based.test.js`).
- [x] **Property: Total, non-overlapping age band partition**: Verified across integer and float ranges from -10 to 120 months (`tests/property_based.test.js`).
- [x] **Property: Monotonicity in severity**: Verified that escalating symptom severity strictly never downgrades the triage urgency tier (`tests/property_based.test.js`).

## 3. Mutation testing
- [x] Tested 10 safety-critical mutations across thresholds, age splits, overrides, dosing gating, and translation tokens.
- [x] 100% detection rate (0 surviving mutations). Documented in `docs/MUTATION_TESTING_LOG.md`.

## 4. i18n and content-layer testing
- [x] **Automated bidirectional key symmetry check**: Automated test asserts zero missing keys between `en.json` and `sw.json` (`tests/i18n_content_integrity.test.js`).
- [x] **Automated token placeholder interpolation check**: Validates matching `{dose}`, `{duration}`, `{min}`, `{max}` tokens across languages and non-empty resolution (`tests/i18n_content_integrity.test.js`).
- [x] **Exact copy snapshot test**: Asserts full text of RED, YELLOW, and GREEN screens across English and Swahili (`tests/i18n_content_integrity.test.js`).

## 5. Accessibility & UX resilience
- [x] Form inputs with explicit `<label>` and `.sr-only` accessibility labels.
- [x] Tap targets $\ge 44\text{px}$ across all interactive elements.
- [x] Visible `:focus-visible` styling for keyboard navigability.
- [x] Dual icon + text + high-contrast color indicators (no color-alone feedback).
- [x] 60-second breath timer refactored to use `Date.now()` timestamp math, eliminating background tab throttling and screen-lock stall bugs.

## 6. Regression & Code Audit Automation
- [x] **Zero hardcoded numbers audit**: Automated test (`tests/code_audit.test.js`) verifies zero medical numeric literals exist in `/src/logic/*.js`.
- [x] Full test suite wired to `npm test` (`node --test tests/*.test.js`).
