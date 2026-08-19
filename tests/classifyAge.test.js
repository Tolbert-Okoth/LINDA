import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyAge } from '../src/logic/classifyAge.js';

test('classifyAge - valid bands and boundary conditions', () => {
  // Young infant band: 0 to <2 months
  assert.deepEqual(classifyAge(0), { valid: true, ageBand: 'young_infant' });
  assert.deepEqual(classifyAge(0.5), { valid: true, ageBand: 'young_infant' });
  assert.deepEqual(classifyAge(1.99), { valid: true, ageBand: 'young_infant' });

  // Boundary exactly 2 months -> infant (2 to <12 months)
  assert.deepEqual(classifyAge(2), { valid: true, ageBand: 'infant' });
  assert.deepEqual(classifyAge(6), { valid: true, ageBand: 'infant' });
  assert.deepEqual(classifyAge(11.99), { valid: true, ageBand: 'infant' });

  // Boundary exactly 12 months -> child (12 to <60 months)
  assert.deepEqual(classifyAge(12), { valid: true, ageBand: 'child' });
  assert.deepEqual(classifyAge(24), { valid: true, ageBand: 'child' });
  assert.deepEqual(classifyAge(59), { valid: true, ageBand: 'child' });
  assert.deepEqual(classifyAge(59.9), { valid: true, ageBand: 'child' });

  // Boundary exactly 60 months -> reject (over 59 months)
  assert.deepEqual(classifyAge(60), { valid: false, reason: 'age_out_of_range_over_59' });
  assert.deepEqual(classifyAge(61), { valid: false, reason: 'age_out_of_range_over_59' });

  // Invalid negative age or non-number
  assert.deepEqual(classifyAge(-1), { valid: false, reason: 'age_invalid' });
  assert.deepEqual(classifyAge(NaN), { valid: false, reason: 'age_invalid' });
  assert.deepEqual(classifyAge('two'), { valid: false, reason: 'age_invalid' });
});
