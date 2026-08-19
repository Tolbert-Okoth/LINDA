import test from 'node:test';
import assert from 'node:assert/strict';
import { checkGeneralDangerSigns } from '../src/logic/checkGeneralDangerSigns.js';
import imciThresholds from '../src/data/imci_thresholds.json' with { type: 'json' };

test('checkGeneralDangerSigns - young infant signs', () => {
  // Empty or all false -> false
  assert.equal(checkGeneralDangerSigns('young_infant', {}).hasDangerSigns, false);
  assert.equal(checkGeneralDangerSigns('young_infant', { not_feeding_well: false }).hasDangerSigns, false);

  // Each individual sign in the young infant list must trigger hasDangerSigns: true
  const youngInfantSigns = imciThresholds.general_danger_signs.young_infant;
  for (const sign of youngInfantSigns) {
    const result = checkGeneralDangerSigns('young_infant', { [sign.id]: true });
    assert.equal(result.hasDangerSigns, true, `Expected ${sign.id} to trigger danger sign for young_infant`);
    assert.deepEqual(result.presentSigns, [sign.id]);
  }
});

test('checkGeneralDangerSigns - older child signs (infant and child)', () => {
  // Empty or all false -> false
  assert.equal(checkGeneralDangerSigns('infant', {}).hasDangerSigns, false);
  assert.equal(checkGeneralDangerSigns('child', {}).hasDangerSigns, false);

  const olderSigns = imciThresholds.general_danger_signs.older_child;
  for (const ageBand of ['infant', 'child']) {
    for (const sign of olderSigns) {
      const result = checkGeneralDangerSigns(ageBand, { [sign.id]: true });
      assert.equal(result.hasDangerSigns, true, `Expected ${sign.id} to trigger danger sign for ${ageBand}`);
      assert.deepEqual(result.presentSigns, [sign.id]);
    }
  }
});

test('checkGeneralDangerSigns - multiple signs present', () => {
  const result = checkGeneralDangerSigns('child', {
    unable_to_drink: true,
    vomits_everything: true,
    convulsions: false
  });
  assert.equal(result.hasDangerSigns, true);
  assert.deepEqual(result.presentSigns, ['unable_to_drink', 'vomits_everything']);
});
