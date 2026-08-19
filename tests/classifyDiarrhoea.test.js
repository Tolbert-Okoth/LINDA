import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyDiarrhoea } from '../src/logic/classifyDiarrhoea.js';

test('classifyDiarrhoea - Severe dehydration (RED)', () => {
  // 2 severe signs: sunken_eyes + skin_pinch_very_slow
  const res1 = classifyDiarrhoea('child', {
    sunken_eyes: true,
    skin_pinch_very_slow: true
  });
  assert.equal(res1.tier, 'RED');
  assert.equal(res1.classification, 'severe_dehydration');

  // 2 severe signs: lethargic_or_unconscious + drinks_poorly_or_unable
  const res2 = classifyDiarrhoea('infant', {
    lethargic_or_unconscious: true,
    drinks_poorly_or_unable: true
  });
  assert.equal(res2.tier, 'RED');

  // All 4 severe signs
  const res3 = classifyDiarrhoea('child', {
    lethargic_or_unconscious: true,
    sunken_eyes: true,
    drinks_poorly_or_unable: true,
    skin_pinch_very_slow: true
  });
  assert.equal(res3.tier, 'RED');
});

test('classifyDiarrhoea - Some dehydration (YELLOW)', () => {
  // 2 some signs: restless_or_irritable + drinks_eagerly_thirsty
  const res1 = classifyDiarrhoea('child', {
    restless_or_irritable: true,
    drinks_eagerly_thirsty: true
  });
  assert.equal(res1.tier, 'YELLOW');
  assert.equal(res1.classification, 'some_dehydration');

  // 2 some signs: sunken_eyes + skin_pinch_slow
  const res2 = classifyDiarrhoea('infant', {
    sunken_eyes: true,
    skin_pinch_slow: true
  });
  assert.equal(res2.tier, 'YELLOW');
  assert.equal(res2.classification, 'some_dehydration');
});

test('classifyDiarrhoea - No dehydration (GREEN)', () => {
  // 0 signs
  const res1 = classifyDiarrhoea('child', {
    duration_days: 3,
    blood_in_stool: false
  });
  assert.equal(res1.tier, 'GREEN');
  assert.equal(res1.classification, 'no_dehydration');

  // Only 1 some sign (e.g. thirsty only) -> not enough for some dehydration -> GREEN
  const res2 = classifyDiarrhoea('child', {
    duration_days: 2,
    drinks_eagerly_thirsty: true
  });
  assert.equal(res2.tier, 'GREEN');

  // Only 1 severe sign (e.g. sunken eyes only) -> not enough for severe -> GREEN
  const res3 = classifyDiarrhoea('child', {
    duration_days: 2,
    sunken_eyes: true
  });
  assert.equal(res3.tier, 'GREEN');
});

test('classifyDiarrhoea - Explicit Overrides: Persistent diarrhoea and Blood in stool', () => {
  // Boundary test: 13 days vs 14 days
  const res13Days = classifyDiarrhoea('child', {
    duration_days: 13
  });
  assert.equal(res13Days.tier, 'GREEN');

  const res14Days = classifyDiarrhoea('child', {
    duration_days: 14
  });
  assert.equal(res14Days.tier, 'YELLOW');
  assert.equal(res14Days.classification, 'persistent_diarrhoea');
  assert(res14Days.reasons.includes('persistent_diarrhoea_14_days_or_more'));

  // Blood in stool override (dysentery)
  const resBlood = classifyDiarrhoea('child', {
    duration_days: 2,
    blood_in_stool: true
  });
  assert.equal(resBlood.tier, 'YELLOW');
  assert.equal(resBlood.classification, 'dysentery');
  assert(resBlood.reasons.includes('blood_in_stool_dysentery'));

  // Severe dehydration WITH blood in stool -> RED (RED wins over YELLOW dysentery)
  const resSevereWithBlood = classifyDiarrhoea('child', {
    duration_days: 15,
    blood_in_stool: true,
    sunken_eyes: true,
    skin_pinch_very_slow: true
  });
  assert.equal(resSevereWithBlood.tier, 'RED');
  assert.equal(resSevereWithBlood.classification, 'severe_dehydration');
  assert(resSevereWithBlood.reasons.includes('blood_in_stool_dysentery'));
  assert(resSevereWithBlood.reasons.includes('persistent_diarrhoea_14_days_or_more'));
});
