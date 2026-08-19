import test from 'node:test';
import assert from 'node:assert/strict';
import { getOrsZincDosing } from '../src/logic/getOrsZincDosing.js';

test('getOrsZincDosing - < 6 months', () => {
  const dosing = getOrsZincDosing(5);
  
  assert.equal(dosing.zinc.dose_mg_per_day, 10);
  assert.equal(dosing.zinc.duration_days, 14, 'Zinc duration must default to safe upper bound of 14 days');
  
  assert.equal(dosing.ors.guidance, 'continue_breastfeeding_primary');
  assert.equal(dosing.ors.consult_required, true, 'Under 6mo ORS requires consultation warning');

  assert.equal(dosing.feeding.instruction, 'continue_feeding_always', 'Feeding continuation must be mandatory');
});

test('getOrsZincDosing - 6 to 23 months', () => {
  const dosing = getOrsZincDosing(12, null); // missing weight shouldn't block
  
  assert.equal(dosing.zinc.dose_mg_per_day, 20);
  assert.equal(dosing.zinc.duration_days, 14);
  
  assert.equal(dosing.ors.min_ml_per_stool, 50);
  assert.equal(dosing.ors.max_ml_per_stool, 100);

  assert.equal(dosing.feeding.instruction, 'continue_feeding_always');
});

test('getOrsZincDosing - 24 to 59 months', () => {
  const dosing = getOrsZincDosing(36);
  
  assert.equal(dosing.zinc.dose_mg_per_day, 20);
  assert.equal(dosing.zinc.duration_days, 14);
  
  assert.equal(dosing.ors.min_ml_per_stool, 100);
  assert.equal(dosing.ors.max_ml_per_stool, 200);

  assert.equal(dosing.feeding.instruction, 'continue_feeding_always');
});
