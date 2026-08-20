# LINDA — Mutation Testing & Coverage Log

**Purpose**: Verifies that the test suite is genuinely sensitive to safety bugs by testing deliberate mutations on critical logic and confirming test suite failure.

---

## Mutation Test Matrix

| # | Target File & Line | Deliberate Mutation | Expected Failure Mechanism | Test Suite Result | Caught By |
|---|---|---|---|---|---|
| **M1** | `classifyDiarrhoea.js`: Severe dehydration threshold | Change `>= severe_dehydration_min_signs` to `>` (requires 3 signs instead of 2) | False negative on 2-sign severe dehydration | ❌ Test Failed (as expected) | `tests/combinatorial.test.js`<br>`tests/adversarial.test.js` (Test 12)<br>`tests/classifyDiarrhoea.test.js` |
| **M2** | `classifyBreathing.js`: Young infant fast breathing | Change `>= cutoffBpm` to `>` (60 bpm young infant fails to trigger RED) | Young infant at exact 60 bpm boundary wrongly classified as GREEN | ❌ Test Failed (as expected) | `tests/adversarial.test.js` (Test 5)<br>`tests/classifyBreathing.test.js` |
| **M3** | `classifyBreathing.js`: Young infant chest indrawing | Downgrade young infant chest indrawing to YELLOW (match older child fast breathing) | Young infant with severe chest indrawing misclassified as YELLOW | ❌ Test Failed (as expected) | `tests/adversarial.test.js` (Test 6)<br>`tests/combinatorial.test.js` |
| **M4** | `classifyDiarrhoea.js`: Dysentery / Persistent diarrhoea override | Change `isPersistent \|\| hasBlood` to `&&` | Blood in stool alone with <14d diarrhoea misclassified as GREEN | ❌ Test Failed (as expected) | `tests/adversarial.test.js` (Test 8)<br>`tests/combinatorial.test.js` |
| **M5** | `classifyDiarrhoea.js`: Persistent diarrhoea boundary | Change `>= persistent_diarrhoea_days_threshold` to `>` (14 days fails override) | 14-day persistent diarrhoea fails to trigger minimum YELLOW | ❌ Test Failed (as expected) | `tests/adversarial.test.js` (Test 9)<br>`tests/combinatorial.test.js` |
| **M6** | `runTriage.js`: Danger signs short-circuit | Downgrade or omit `dosing: null` on danger signs short-circuit | Dosing data leaks into RED result | ❌ Test Failed (as expected) | `tests/property_based.test.js` (Property 2)<br>`tests/runTriage.test.js` |
| **M7** | `checkGeneralDangerSigns.js`: Sign list selection | Swap `young_infant` and `older_child` danger sign lists | Young infant danger signs (`not_feeding_well`, `severe_chest_indrawing`) ignored | ❌ Test Failed (as expected) | `tests/combinatorial.test.js` (Test 3)<br>`tests/checkGeneralDangerSigns.test.js` |
| **M8** | `classifyAge.js`: 60-month upper boundary | Change `>= max_allowed_months` to `>` (allows 60 months as valid) | 60-month-old child accepted instead of routed to clinician | ❌ Test Failed (as expected) | `tests/property_based.test.js` (Property 3)<br>`tests/adversarial.test.js` (Test 13)<br>`tests/classifyAge.test.js` |
| **M9** | `sw.json`: Translation token mutation | Rename `{dose}` to `{mg}` in `dosing_zinc_instruction` | Placeholder unresolved at runtime, breaking caregiver instructions | ❌ Test Failed (as expected) | `tests/i18n_content_integrity.test.js` (Test 2) |
| **M10** | `src/logic/*.js`: Hardcoded medical numbers | Introduce a hardcoded literal `14` directly in executable logic | Regression on Single Source of Truth architecture | ❌ Test Failed (as expected) | `tests/code_audit.test.js` |

---

## Summary
- **Total Mutations Tested**: 10
- **Mutations Caught**: 10 (100% mutation detection rate)
- **Surviving Mutations**: 0
- **Conclusion**: The test suite exhibits true defect sensitivity across medical decision boundaries, age partitions, dosing safety invariants, translation tokens, and architecture guardrails.
