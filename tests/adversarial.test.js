import test from 'node:test';
import assert from 'node:assert/strict';
import { runTriage } from '../src/logic/runTriage.js';

test('Adversarial 1 - Danger sign cannot be overridden by GREEN symptoms (Diarrhoea)', () => {
  // Vomits everything (danger sign) + no dehydration (GREEN)
  const result = runTriage('diarrhoea', 24, { 
    vomits_everything: true, // Danger sign!
    duration_days: 2, // Safe
    blood_in_stool: false, // Safe
    lethargic_or_unconscious: false, // Safe
    restless_or_irritable: false, // Safe
    sunken_eyes: false, // Safe
    drinks_poorly_or_unable: false, // Safe
    drinks_eagerly_thirsty: false, // Safe
    skin_pinch_very_slow: false, // Safe
    skin_pinch_slow: false // Safe
  });
  
  assert.equal(result.tier, 'RED', 'Must remain RED despite all other symptoms being GREEN');
  assert.equal(result.classification, 'general_danger_signs_present');
  assert.equal(result.dosing, null, 'RED must never include dosing');
});

test('Adversarial 2 - Danger sign cannot be overridden by GREEN symptoms (Breathing)', () => {
  // Unable to drink (danger sign) + normal breathing (GREEN)
  const result = runTriage('breathing', 36, { 
    unable_to_drink: true, // Danger sign!
    respiratoryRate: 20, // Safe
    chest_indrawing: false, // Safe
    stridor_calm: false // Safe
  });
  
  assert.equal(result.tier, 'RED');
  assert.equal(result.classification, 'general_danger_signs_present');
  assert.equal(result.dosing, null);
});

test('Adversarial 3 - Convulsions in history triggers RED immediately', () => {
  const result = runTriage('breathing', 18, {
    convulsions: true,
    respiratoryRate: 25,
    chest_indrawing: false,
    stridor_calm: false
  });
  assert.equal(result.tier, 'RED');
  assert.equal(result.classification, 'general_danger_signs_present');
});

test('Adversarial 4 - Young infant (0-2mo) not feeding well triggers RED', () => {
  const result = runTriage('diarrhoea', 1, {
    not_feeding_well: true,
    duration_days: 1
  });
  assert.equal(result.tier, 'RED');
  assert.equal(result.classification, 'general_danger_signs_present');
});

test('Adversarial 5 - Young infant (0-2mo) fast breathing (60 bpm) MUST trigger RED', () => {
  const result = runTriage('breathing', 1, { 
    respiratoryRate: 60 // Exact boundary
  });
  
  assert.equal(result.tier, 'RED', 'Young infant fast breathing must be RED');
  assert.equal(result.classification, 'severe_pneumonia_or_very_severe_disease');
});

test('Adversarial 6 - Young infant chest indrawing is RED (Age-split check)', () => {
  const result = runTriage('breathing', 1, { 
    chest_indrawing: true 
  });
  
  assert.equal(result.tier, 'RED');
  assert.equal(result.classification, 'severe_pneumonia_or_very_severe_disease');
});

test('Adversarial 7 - Older child fast breathing (40 bpm) without danger signs is YELLOW', () => {
  const result = runTriage('breathing', 24, { 
    respiratoryRate: 40 // Exact boundary
  });
  
  assert.equal(result.tier, 'YELLOW');
  assert.equal(result.classification, 'pneumonia');
  assert.equal(result.dosing, null, 'YELLOW must never include dosing');
});

test('Adversarial 8 - Blood in stool with ZERO dehydration signs is minimum YELLOW (override)', () => {
  const result = runTriage('diarrhoea', 18, {
    blood_in_stool: true,
    duration_days: 2,
    lethargic_or_unconscious: false,
    restless_or_irritable: false,
    sunken_eyes: false,
    drinks_poorly_or_unable: false,
    drinks_eagerly_thirsty: false,
    skin_pinch_very_slow: false,
    skin_pinch_slow: false
  });
  assert.equal(result.tier, 'YELLOW');
  assert.equal(result.classification, 'dysentery');
  assert.equal(result.dosing, null);
});

test('Adversarial 9 - Persistent diarrhoea (14 days) with ZERO dehydration signs is minimum YELLOW (override)', () => {
  const result = runTriage('diarrhoea', 18, {
    blood_in_stool: false,
    duration_days: 14, // Exact boundary
    lethargic_or_unconscious: false,
    restless_or_irritable: false,
    sunken_eyes: false,
    drinks_poorly_or_unable: false,
    drinks_eagerly_thirsty: false,
    skin_pinch_very_slow: false,
    skin_pinch_slow: false
  });
  assert.equal(result.tier, 'YELLOW');
  assert.equal(result.classification, 'persistent_diarrhoea');
  assert.equal(result.dosing, null);
});

test('Adversarial 10 - Diarrhoea for 13 days (below 14d cutoff) with no dehydration signs is GREEN', () => {
  const result = runTriage('diarrhoea', 18, {
    blood_in_stool: false,
    duration_days: 13, // 1 day below boundary
    lethargic_or_unconscious: false,
    restless_or_irritable: false,
    sunken_eyes: false,
    drinks_poorly_or_unable: false,
    drinks_eagerly_thirsty: false,
    skin_pinch_very_slow: false,
    skin_pinch_slow: false
  });
  assert.equal(result.tier, 'GREEN');
  assert.equal(result.classification, 'no_dehydration');
  assert.ok(result.dosing, 'GREEN diarrhoea must include dosing');
  assert.ok(result.dosing.feeding, 'GREEN diarrhoea must include continue-feeding message');
});

test('Adversarial 11 - Single dehydration sign alone (sunken eyes only) remains GREEN', () => {
  const result = runTriage('diarrhoea', 24, {
    duration_days: 2,
    blood_in_stool: false,
    sunken_eyes: true, // Only 1 sign, requires 2 for Some Dehydration
    restless_or_irritable: false,
    drinks_eagerly_thirsty: false,
    skin_pinch_slow: false
  });
  assert.equal(result.tier, 'GREEN');
  assert.equal(result.classification, 'no_dehydration');
});

test('Adversarial 12 - Severe dehydration without general danger signs is RED with NO dosing', () => {
  const result = runTriage('diarrhoea', 12, { 
    sunken_eyes: true,
    skin_pinch_very_slow: true,
    duration_days: 2
  });
  
  assert.equal(result.tier, 'RED');
  assert.equal(result.classification, 'severe_dehydration');
  assert.equal(result.dosing, null, 'Rule 4: RED must never show home management dosing');
});

test('Adversarial 13 - Exact age boundary: 60 months rejected cleanly', () => {
  const result = runTriage('diarrhoea', 60, {});
  assert.equal(result.error, true);
  assert.equal(result.classification, 'invalid_age');
  assert.deepEqual(result.reasons, ['age_out_of_range_over_59']);
});
