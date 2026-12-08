import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyBreathing } from '../src/logic/classifyBreathing.js';

test('classifyBreathing - Young Infant (0–2 months) cutoffs and rules', () => {
  // Threshold is 60 bpm. Fast breathing in young infant is RED per IMCI guidelines
  assert.equal(classifyBreathing('young_infant', 59, {}).tier, 'GREEN');
  assert.equal(classifyBreathing('young_infant', 60, {}).tier, 'RED');
  assert.equal(classifyBreathing('young_infant', 61, {}).tier, 'RED');

  // Any chest indrawing in young infant -> RED
  const resIndrawing = classifyBreathing('young_infant', 45, { chest_indrawing: true });
  assert.equal(resIndrawing.tier, 'RED');
  assert.equal(resIndrawing.classification, 'severe_pneumonia_or_very_severe_disease');
});

test('classifyBreathing - Infant (2–12 months) cutoffs and rules', () => {
  // Threshold is 50 bpm
  // 49 bpm -> GREEN
  const res49 = classifyBreathing('infant', 49, {});
  assert.equal(res49.tier, 'GREEN');
  assert.equal(res49.classification, 'no_pneumonia_cough_or_cold');

  // 50 bpm -> YELLOW (pneumonia)
  const res50 = classifyBreathing('infant', 50, {});
  assert.equal(res50.tier, 'YELLOW');
  assert.equal(res50.classification, 'pneumonia');

  // 51 bpm -> YELLOW (pneumonia)
  const res51 = classifyBreathing('infant', 51, {});
  assert.equal(res51.tier, 'YELLOW');

  // Chest indrawing -> RED
  const resIndrawing = classifyBreathing('infant', 40, { chest_indrawing: true });
  assert.equal(resIndrawing.tier, 'RED');

  // Stridor in calm child -> RED
  const resStridor = classifyBreathing('infant', 40, { stridor_calm: true });
  assert.equal(resStridor.tier, 'RED');
});

test('classifyBreathing - Child (12–59 months) cutoffs and rules', () => {
  // Threshold is 40 bpm
  // 39 bpm -> GREEN
  const res39 = classifyBreathing('child', 39, {});
  assert.equal(res39.tier, 'GREEN');

  // 40 bpm -> YELLOW (pneumonia)
  const res40 = classifyBreathing('child', 40, {});
  assert.equal(res40.tier, 'YELLOW');
  assert.equal(res40.classification, 'pneumonia');

  // 41 bpm -> YELLOW
  const res41 = classifyBreathing('child', 41, {});
  assert.equal(res41.tier, 'YELLOW');

  // Chest indrawing -> RED
  const resIndrawing = classifyBreathing('child', 30, { chest_indrawing: true });
  assert.equal(resIndrawing.tier, 'RED');

  // Stridor in calm child -> RED
  const resStridor = classifyBreathing('child', 30, { stridor_calm: true });
  assert.equal(resStridor.tier, 'RED');
});

test('classifyBreathing - Chest indrawing 2–59 months stays RED (DECISIONS §8)', () => {
  // Deliberate deviation from WHO 2014: no clinician exam or pulse oximetry in a caregiver tool,
  // so chest indrawing is escalated rather than treated as non-severe pneumonia.
  for (const band of ['infant', 'child']) {
    for (const rate of [20, 39, 40, 41, 49, 50, 51]) {
      const res = classifyBreathing(band, rate, { chest_indrawing: true });
      assert.equal(res.tier, 'RED', `${band} at ${rate} bpm with chest indrawing must be RED`);
    }
  }
});
