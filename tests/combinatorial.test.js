import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyDiarrhoea } from '../src/logic/classifyDiarrhoea.js';
import { classifyBreathing } from '../src/logic/classifyBreathing.js';
import { runTriage } from '../src/logic/runTriage.js';
import imciThresholds from '../src/data/imci_thresholds.json' with { type: 'json' };

// -------------------------------------------------------------
// 1. Exhaustive Combinatorial Test for classifyDiarrhoea (1,536 combinations)
// -------------------------------------------------------------
test('Combinatorial - Full enumeration of all 512 symptom permutations x 3 age bands for classifyDiarrhoea', () => {
  const ageBands = ['young_infant', 'infant', 'child'];
  const booleanStates = [false, true];
  const durations = [2, 14]; // normal (<14) vs persistent (>=14)

  let evaluatedCombinations = 0;

  for (const ageBand of ageBands) {
    for (const duration_days of durations) {
      for (const blood_in_stool of booleanStates) {
        for (const lethargic_or_unconscious of booleanStates) {
          for (const sunken_eyes of booleanStates) {
            for (const drinks_poorly_or_unable of booleanStates) {
              for (const skin_pinch_very_slow of booleanStates) {
                for (const restless_or_irritable of booleanStates) {
                  for (const drinks_eagerly_thirsty of booleanStates) {
                    for (const skin_pinch_slow of booleanStates) {
                      evaluatedCombinations++;
                      
                      const answers = {
                        duration_days,
                        blood_in_stool,
                        lethargic_or_unconscious,
                        sunken_eyes,
                        drinks_poorly_or_unable,
                        skin_pinch_very_slow,
                        restless_or_irritable,
                        drinks_eagerly_thirsty,
                        skin_pinch_slow
                      };

                      // Hand-derived reference calculation according to 02_DATA_SOURCES.md
                      const severeCount = [lethargic_or_unconscious, sunken_eyes, drinks_poorly_or_unable, skin_pinch_very_slow].filter(Boolean).length;
                      const someCount = [restless_or_irritable, sunken_eyes, drinks_eagerly_thirsty, skin_pinch_slow].filter(Boolean).length;

                      let expectedTier;
                      if (severeCount >= 2) {
                        expectedTier = 'RED';
                      } else if (someCount >= 2) {
                        expectedTier = 'YELLOW';
                      } else if (duration_days >= 14 || blood_in_stool) {
                        expectedTier = 'YELLOW';
                      } else {
                        expectedTier = 'GREEN';
                      }

                      const actual = classifyDiarrhoea(ageBand, answers);
                      assert.equal(
                        actual.tier,
                        expectedTier,
                        `Mismatch at combination ${evaluatedCombinations}: answers=${JSON.stringify(answers)}, expected=${expectedTier}, actual=${actual.tier}`
                      );
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }

  assert.equal(evaluatedCombinations, 1536, 'Must evaluate exactly 1,536 diarrhoea combinations');
});

// -------------------------------------------------------------
// 2. Exhaustive Combinatorial Test for classifyBreathing (60 combinations)
// -------------------------------------------------------------
test('Combinatorial - Full enumeration of all 60 parameter permutations for classifyBreathing', () => {
  const configs = [
    { ageBand: 'young_infant', cutoff: 60 },
    { ageBand: 'infant', cutoff: 50 },
    { ageBand: 'child', cutoff: 40 }
  ];

  let evaluatedCombinations = 0;

  for (const { ageBand, cutoff } of configs) {
    const testRates = [0, cutoff - 1, cutoff, cutoff + 1, 99];
    const bools = [false, true];

    for (const rate of testRates) {
      for (const chest_indrawing of bools) {
        for (const stridor_calm of bools) {
          evaluatedCombinations++;

          const answers = { chest_indrawing, stridor_calm };
          const actual = classifyBreathing(ageBand, rate, answers);

          let expectedTier;
          if (ageBand === 'young_infant') {
            // Any chest indrawing, stridor, or rate >= 60 in young infant is RED
            if (chest_indrawing || stridor_calm || rate >= cutoff) {
              expectedTier = 'RED';
            } else {
              expectedTier = 'GREEN';
            }
          } else {
            // Older children: indrawing or stridor is RED; fast breathing without danger signs is YELLOW
            if (chest_indrawing || stridor_calm) {
              expectedTier = 'RED';
            } else if (rate >= cutoff) {
              expectedTier = 'YELLOW';
            } else {
              expectedTier = 'GREEN';
            }
          }

          assert.equal(
            actual.tier,
            expectedTier,
            `Mismatch for breathing: ageBand=${ageBand}, rate=${rate}, indrawing=${chest_indrawing}, stridor=${stridor_calm}`
          );
        }
      }
    }
  }

  assert.equal(evaluatedCombinations, 60, 'Must evaluate exactly 60 breathing combinations');
});

// -------------------------------------------------------------
// 3. Danger-Sign Isolation: Every single sign tested individually
// -------------------------------------------------------------
test('Combinatorial - Every Young Infant Danger Sign alone triggers RED across all modules', () => {
  const youngInfantSigns = imciThresholds.general_danger_signs.young_infant;

  for (const sign of youngInfantSigns) {
    // Test in Diarrhoea flow
    const diarrhoeaRes = runTriage('diarrhoea', 1, {
      [sign.id]: true,
      duration_days: 1,
      blood_in_stool: false,
      sunken_eyes: false,
      drinks_poorly_or_unable: false,
      skin_pinch_very_slow: false
    });
    assert.equal(diarrhoeaRes.tier, 'RED', `Young infant sign ${sign.id} alone must trigger RED in diarrhoea`);
    assert.equal(diarrhoeaRes.dosing, null);

    // Test in Breathing flow
    const breathingRes = runTriage('breathing', 1, {
      [sign.id]: true,
      respiratoryRate: 30, // completely normal
      chest_indrawing: false,
      stridor_calm: false
    });
    assert.equal(breathingRes.tier, 'RED', `Young infant sign ${sign.id} alone must trigger RED in breathing`);
    assert.equal(breathingRes.dosing, null);
  }
});

test('Combinatorial - Every Older Child Danger Sign alone triggers RED across all modules', () => {
  const olderChildSigns = imciThresholds.general_danger_signs.older_child;

  for (const sign of olderChildSigns) {
    // Test in Diarrhoea flow
    const diarrhoeaRes = runTriage('diarrhoea', 24, {
      [sign.id]: true,
      duration_days: 2,
      blood_in_stool: false,
      sunken_eyes: false,
      drinks_eagerly_thirsty: false,
      skin_pinch_slow: false
    });
    assert.equal(diarrhoeaRes.tier, 'RED', `Older child sign ${sign.id} alone must trigger RED in diarrhoea`);
    assert.equal(diarrhoeaRes.dosing, null);

    // Test in Breathing flow
    const breathingRes = runTriage('breathing', 24, {
      [sign.id]: true,
      respiratoryRate: 25, // normal
      chest_indrawing: false,
      stridor_calm: false
    });
    assert.equal(breathingRes.tier, 'RED', `Older child sign ${sign.id} alone must trigger RED in breathing`);
    assert.equal(breathingRes.dosing, null);
  }
});

// -------------------------------------------------------------
// 4. Two-Signal Interaction: Benign baseline + 1 RED trigger
// -------------------------------------------------------------
test('Combinatorial - Two-signal interaction: General danger signs dominate both modules with 100% benign baseline', () => {
  const generalRedTriggers = [
    { vomits_everything: true },
    { unable_to_drink: true },
    { convulsions: true },
    { lethargic_or_unconscious: true }
  ];

  for (const trigger of generalRedTriggers) {
    const diarrhoeaRun = runTriage('diarrhoea', 24, {
      duration_days: 1,
      blood_in_stool: false,
      drinks_poorly_or_unable: false,
      drinks_eagerly_thirsty: false,
      skin_pinch_slow: false,
      skin_pinch_very_slow: false,
      sunken_eyes: false,
      ...trigger
    });
    assert.equal(diarrhoeaRun.tier, 'RED', `General trigger ${JSON.stringify(trigger)} must dominate diarrhoea`);
    assert.equal(diarrhoeaRun.dosing, null);

    const breathingRun = runTriage('breathing', 24, {
      respiratoryRate: 20, // normal
      chest_indrawing: false,
      stridor_calm: false,
      ...trigger
    });
    assert.equal(breathingRun.tier, 'RED', `General trigger ${JSON.stringify(trigger)} must dominate breathing`);
    assert.equal(breathingRun.dosing, null);
  }
});

test('Combinatorial - Two-signal interaction: Module-specific severe signs dominate with 100% benign baseline', () => {
  // Diarrhoea module-specific severe dehydration
  const diarrhoeaSevere = runTriage('diarrhoea', 24, {
    duration_days: 1,
    blood_in_stool: false,
    drinks_eagerly_thirsty: false,
    skin_pinch_slow: false,
    sunken_eyes: true,
    skin_pinch_very_slow: true
  });
  assert.equal(diarrhoeaSevere.tier, 'RED');
  assert.equal(diarrhoeaSevere.classification, 'severe_dehydration');
  assert.equal(diarrhoeaSevere.dosing, null);

  // Breathing module-specific chest indrawing & stridor
  const breathingChest = runTriage('breathing', 24, {
    respiratoryRate: 20, // normal
    stridor_calm: false,
    chest_indrawing: true
  });
  assert.equal(breathingChest.tier, 'RED');
  assert.equal(breathingChest.classification, 'severe_pneumonia_or_very_severe_disease');

  const breathingStridor = runTriage('breathing', 24, {
    respiratoryRate: 20, // normal
    chest_indrawing: false,
    stridor_calm: true
  });
  assert.equal(breathingStridor.tier, 'RED');
  assert.equal(breathingStridor.classification, 'severe_pneumonia_or_very_severe_disease');
});
