import test from 'node:test';
import assert from 'node:assert/strict';
import { runTriage } from '../src/logic/runTriage.js';
import { classifyAge } from '../src/logic/classifyAge.js';
import imciThresholds from '../src/data/imci_thresholds.json' with { type: 'json' };

// -------------------------------------------------------------
// Property 1: Danger Sign -> Invariant RED across 1,000 randomized cases
// -------------------------------------------------------------
test('Property - Random Fuzzing: If ANY danger sign is true, output tier is ALWAYS RED (1,000 runs)', () => {
  const youngInfantSigns = imciThresholds.general_danger_signs.young_infant.map(s => s.id);
  const olderChildSigns = imciThresholds.general_danger_signs.older_child.map(s => s.id);

  for (let i = 0; i < 1000; i++) {
    const age = Math.floor(Math.random() * 60); // 0 to 59
    const isYoungInfant = age < 2;
    const applicableSigns = isYoungInfant ? youngInfantSigns : olderChildSigns;

    // Pick at least 1 danger sign to be true
    const activeSign = applicableSigns[Math.floor(Math.random() * applicableSigns.length)];

    // Generate random other answers
    const answers = {
      [activeSign]: true,
      duration_days: Math.floor(Math.random() * 30),
      blood_in_stool: Math.random() > 0.5,
      sunken_eyes: Math.random() > 0.5,
      drinks_poorly_or_unable: Math.random() > 0.5,
      drinks_eagerly_thirsty: Math.random() > 0.5,
      skin_pinch_slow: Math.random() > 0.5,
      skin_pinch_very_slow: Math.random() > 0.5,
      respiratoryRate: Math.floor(Math.random() * 100),
      chest_indrawing: Math.random() > 0.5,
      stridor_calm: Math.random() > 0.5
    };

    const module = Math.random() > 0.5 ? 'diarrhoea' : 'breathing';
    const result = runTriage(module, age, answers);

    assert.equal(
      result.tier,
      'RED',
      `Violation of RED invariant at fuzz run ${i}: age=${age}, module=${module}, activeSign=${activeSign}`
    );
    assert.equal(
      result.dosing,
      null,
      `Violation of Dosing invariant on RED at fuzz run ${i}`
    );
  }
});

// -------------------------------------------------------------
// Property 2: Dosing is NEVER present unless tier === GREEN
// -------------------------------------------------------------
test('Property - Dosing gating invariant: Dosing is strictly null for all non-GREEN results across 1,000 runs', () => {
  for (let i = 0; i < 1000; i++) {
    const age = Math.floor(Math.random() * 60);
    const module = Math.random() > 0.5 ? 'diarrhoea' : 'breathing';

    const answers = {
      duration_days: Math.floor(Math.random() * 20),
      blood_in_stool: Math.random() > 0.5,
      lethargic_or_unconscious: Math.random() > 0.5,
      sunken_eyes: Math.random() > 0.5,
      drinks_poorly_or_unable: Math.random() > 0.5,
      drinks_eagerly_thirsty: Math.random() > 0.5,
      skin_pinch_slow: Math.random() > 0.5,
      skin_pinch_very_slow: Math.random() > 0.5,
      respiratoryRate: Math.floor(Math.random() * 80),
      chest_indrawing: Math.random() > 0.5,
      stridor_calm: Math.random() > 0.5,
      vomits_everything: Math.random() > 0.5,
      unable_to_drink: Math.random() > 0.5,
      convulsions: Math.random() > 0.5
    };

    const result = runTriage(module, age, answers);

    if (result.tier !== 'GREEN') {
      assert.equal(
        result.dosing,
        null,
        `Dosing must be strictly null when tier is ${result.tier}`
      );
    }
  }
});

// -------------------------------------------------------------
// Property 3: Total, Non-Overlapping Age Partition Function
// -------------------------------------------------------------
test('Property - Age Band partition is total and non-overlapping from -10 to 120 months', () => {
  for (let age = -10; age <= 120; age++) {
    const result = classifyAge(age);

    if (age < 0) {
      assert.equal(result.valid, false);
      assert.equal(result.reason, 'age_invalid');
    } else if (age < 2) {
      assert.equal(result.valid, true);
      assert.equal(result.ageBand, 'young_infant');
    } else if (age < 12) {
      assert.equal(result.valid, true);
      assert.equal(result.ageBand, 'infant');
    } else if (age < 60) {
      assert.equal(result.valid, true);
      assert.equal(result.ageBand, 'child');
    } else {
      assert.equal(result.valid, false);
      assert.equal(result.reason, 'age_out_of_range_over_59');
    }
  }

  // Float tests
  assert.equal(classifyAge(1.99).ageBand, 'young_infant');
  assert.equal(classifyAge(2.0).ageBand, 'infant');
  assert.equal(classifyAge(11.99).ageBand, 'infant');
  assert.equal(classifyAge(12.0).ageBand, 'child');
  assert.equal(classifyAge(59.99).ageBand, 'child');
  assert.equal(classifyAge(60.0).valid, false);
});

// -------------------------------------------------------------
// Property 4: Monotonicity in Severity
// -------------------------------------------------------------
test('Property - Monotonicity: Escalating symptoms strictly never downgrades urgency tier', () => {
  const tierRank = { 'GREEN': 0, 'YELLOW': 1, 'RED': 2 };

  // 1. Diarrhoea severity sequence
  const dehydrationProgression = [
    // Step 0: completely benign
    { sunken_eyes: false, drinks_poorly_or_unable: false, skin_pinch_very_slow: false, restless_or_irritable: false, drinks_eagerly_thirsty: false, skin_pinch_slow: false },
    // Step 1: blood in stool (dysentery override -> YELLOW)
    { blood_in_stool: true, sunken_eyes: false, drinks_poorly_or_unable: false, skin_pinch_very_slow: false },
    // Step 2: some dehydration (2 moderate signs -> YELLOW)
    { restless_or_irritable: true, sunken_eyes: true, drinks_poorly_or_unable: false, skin_pinch_very_slow: false },
    // Step 3: severe dehydration (2 severe signs -> RED)
    { sunken_eyes: true, skin_pinch_very_slow: true },
    // Step 4: severe dehydration + general danger sign (RED)
    { sunken_eyes: true, skin_pinch_very_slow: true, vomits_everything: true }
  ];

  let prevTierValue = -1;
  for (const step of dehydrationProgression) {
    const res = runTriage('diarrhoea', 24, { duration_days: 2, ...step });
    const currentTierValue = tierRank[res.tier];
    assert.ok(
      currentTierValue >= prevTierValue,
      `Monotonicity violation in diarrhoea progression: prevRank=${prevTierValue}, currentRank=${currentTierValue} (${res.tier})`
    );
    prevTierValue = currentTierValue;
  }

  // 2. Breathing severity sequence
  const breathingProgression = [
    // Step 0: normal rate (30 bpm on child cutoff 40)
    { respiratoryRate: 30, chest_indrawing: false, stridor_calm: false },
    // Step 1: fast breathing (45 bpm -> YELLOW)
    { respiratoryRate: 45, chest_indrawing: false, stridor_calm: false },
    // Step 2: fast breathing + chest indrawing (RED)
    { respiratoryRate: 45, chest_indrawing: true, stridor_calm: false },
    // Step 3: chest indrawing + general danger sign (RED)
    { respiratoryRate: 45, chest_indrawing: true, unable_to_drink: true }
  ];

  prevTierValue = -1;
  for (const step of breathingProgression) {
    const res = runTriage('breathing', 24, step);
    const currentTierValue = tierRank[res.tier];
    assert.ok(
      currentTierValue >= prevTierValue,
      `Monotonicity violation in breathing progression: prevRank=${prevTierValue}, currentRank=${currentTierValue} (${res.tier})`
    );
    prevTierValue = currentTierValue;
  }
});
