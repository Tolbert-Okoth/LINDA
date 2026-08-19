import test from 'node:test';
import assert from 'node:assert/strict';
import { runTriage } from '../src/logic/runTriage.js';

test('runTriage - Invalid age', () => {
  const result = runTriage('diarrhoea', 65, {});
  assert.equal(result.error, true);
  assert.equal(result.classification, 'invalid_age');
});

test('runTriage - General danger signs short-circuit to RED', () => {
  // Even with no diarrhoea symptoms, vomiting everything -> RED
  const result = runTriage('diarrhoea', 24, { vomits_everything: true });
  assert.equal(result.tier, 'RED');
  assert.equal(result.classification, 'general_danger_signs_present');
  assert.deepEqual(result.reasons, ['vomits_everything']);
});

test('runTriage - Diarrhoea GREEN includes dosing', () => {
  const result = runTriage('diarrhoea', 12, { duration_days: 2 });
  assert.equal(result.tier, 'GREEN');
  assert.equal(result.classification, 'no_dehydration');
  
  // Rule 4: GREEN must have dosing
  assert.ok(result.dosing, 'Dosing must be present for GREEN diarrhoea');
  assert.equal(result.dosing.zinc.dose_mg_per_day, 20);
});

test('runTriage - Diarrhoea YELLOW/RED must NOT include dosing (Rule 4)', () => {
  // YELLOW (blood in stool)
  const resultYellow = runTriage('diarrhoea', 12, { blood_in_stool: true });
  assert.equal(resultYellow.tier, 'YELLOW');
  assert.equal(resultYellow.dosing, null, 'Dosing must be null for YELLOW');

  // RED (severe dehydration)
  const resultRed = runTriage('diarrhoea', 12, { 
    sunken_eyes: true, 
    skin_pinch_very_slow: true 
  });
  assert.equal(resultRed.tier, 'RED');
  assert.equal(resultRed.dosing, null, 'Dosing must be null for RED');
});

test('runTriage - Breathing module', () => {
  const resultGreen = runTriage('breathing', 12, { respiratoryRate: 30 });
  assert.equal(resultGreen.tier, 'GREEN');
  
  const resultYellow = runTriage('breathing', 12, { respiratoryRate: 45 });
  assert.equal(resultYellow.tier, 'YELLOW');

  const resultRed = runTriage('breathing', 12, { chest_indrawing: true });
  assert.equal(resultRed.tier, 'RED');
});
