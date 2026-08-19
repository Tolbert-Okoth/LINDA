import test from 'node:test';
import assert from 'node:assert/strict';
import { runTriage } from '../src/logic/runTriage.js';

test('E2E - Diarrhoea GREEN (No dehydration)', () => {
  const result = runTriage('diarrhoea', 24, { 
    duration_days: 2,
    blood_in_stool: false,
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
  assert.ok(result.dosing);
});

test('E2E - Diarrhoea YELLOW (Some dehydration)', () => {
  const result = runTriage('diarrhoea', 24, { 
    duration_days: 2,
    blood_in_stool: false,
    lethargic_or_unconscious: false,
    restless_or_irritable: true, // 1
    sunken_eyes: true, // 2 -> meets some dehydration
    drinks_poorly_or_unable: false,
    drinks_eagerly_thirsty: false,
    skin_pinch_very_slow: false,
    skin_pinch_slow: false
  });
  
  assert.equal(result.tier, 'YELLOW');
  assert.equal(result.classification, 'some_dehydration');
});

test('E2E - Diarrhoea RED (Severe dehydration)', () => {
  const result = runTriage('diarrhoea', 24, { 
    duration_days: 2,
    blood_in_stool: false,
    lethargic_or_unconscious: false, // Don't trigger general danger sign
    restless_or_irritable: false,
    sunken_eyes: true, // 1
    drinks_poorly_or_unable: false,
    drinks_eagerly_thirsty: false,
    skin_pinch_very_slow: true, // 2 -> meets severe
    skin_pinch_slow: false
  });
  
  assert.equal(result.tier, 'RED');
  assert.equal(result.classification, 'severe_dehydration');
});

test('E2E - Breathing GREEN (Normal)', () => {
  const result = runTriage('breathing', 36, { 
    respiratoryRate: 20, // Normal for 36mo (cutoff 40)
    chest_indrawing: false,
    stridor_calm: false
  });
  
  assert.equal(result.tier, 'GREEN');
  assert.equal(result.classification, 'no_pneumonia_cough_or_cold');
});

test('E2E - Breathing YELLOW (Pneumonia)', () => {
  const result = runTriage('breathing', 36, { 
    respiratoryRate: 45, // Fast for 36mo (cutoff 40)
    chest_indrawing: false,
    stridor_calm: false
  });
  
  assert.equal(result.tier, 'YELLOW');
  assert.equal(result.classification, 'pneumonia');
});

test('E2E - Breathing RED (Severe Pneumonia)', () => {
  const result = runTriage('breathing', 36, { 
    respiratoryRate: 45,
    chest_indrawing: true, // Danger sign -> Severe
    stridor_calm: false
  });
  
  assert.equal(result.tier, 'RED');
  assert.equal(result.classification, 'severe_pneumonia_or_very_severe_disease');
});
