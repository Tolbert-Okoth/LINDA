import test from 'node:test';
import assert from 'node:assert/strict';
import en from '../src/i18n/en.json' with { type: 'json' };
import sw from '../src/i18n/sw.json' with { type: 'json' };
import { setLanguage, t } from '../src/i18n/i18n.js';

// -------------------------------------------------------------
// 1. Key Symmetry Test
// -------------------------------------------------------------
test('i18n Integrity - Strict bidirectional key symmetry between en.json and sw.json', () => {
  const enKeys = Object.keys(en).sort();
  const swKeys = Object.keys(sw).sort();

  const missingInSw = enKeys.filter(k => !(k in sw));
  const missingInEn = swKeys.filter(k => !(k in en));

  assert.deepEqual(
    missingInSw,
    [],
    `Keys present in en.json but missing in sw.json: ${missingInSw.join(', ')}`
  );

  assert.deepEqual(
    missingInEn,
    [],
    `Keys present in sw.json but missing in en.json: ${missingInEn.join(', ')}`
  );

  assert.equal(enKeys.length, swKeys.length);
});

// -------------------------------------------------------------
// 2. Token / Placeholder Interpolation Consistency
// -------------------------------------------------------------
test('i18n Integrity - All {placeholder} tokens match across languages and interpolate cleanly', () => {
  const tokenRegex = /\{([a-zA-Z0-9_]+)\}/g;

  for (const key of Object.keys(en)) {
    const enStr = en[key];
    const swStr = sw[key];

    const enTokens = (enStr.match(tokenRegex) || []).sort();
    const swTokens = (swStr.match(tokenRegex) || []).sort();

    assert.deepEqual(
      enTokens,
      swTokens,
      `Placeholder token mismatch in key "${key}": EN has [${enTokens}] but SW has [${swTokens}]`
    );

    // If string has tokens, test that t() replaces them cleanly
    if (enTokens.length > 0) {
      const replacements = {
        dose: 20,
        duration: 14,
        min: 100,
        max: 200
      };

      setLanguage('en');
      const renderedEn = t(key, replacements);
      assert.ok(!/\{[a-zA-Z0-9_]+\}/.test(renderedEn), `Unresolved tokens in EN for key "${key}": ${renderedEn}`);

      setLanguage('sw');
      const renderedSw = t(key, replacements);
      assert.ok(!/\{[a-zA-Z0-9_]+\}/.test(renderedSw), `Unresolved tokens in SW for key "${key}": ${renderedSw}`);
    }
  }
});

// -------------------------------------------------------------
// 3. Snapshot Consistency of Result Tier Copy
// -------------------------------------------------------------
test('i18n Integrity - Exact copy snapshot verification for all 3 urgency tiers in EN and SW', () => {
  // RED
  setLanguage('en');
  assert.equal(t('result_red_title'), 'SEEK EMERGENCY CARE NOW');
  assert.equal(t('result_red_desc'), 'These signs suggest your child needs emergency care right away.');
  assert.equal(t('result_red_action'), 'Go to the nearest hospital or health centre immediately.');

  setLanguage('sw');
  assert.equal(t('result_red_title'), 'TAFUTA MATIBABU YA DHARURA SASA');
  assert.equal(t('result_red_desc'), 'Dalili hizi zinaonyesha mtoto wako anahitaji matibabu ya dharura mara moja.');
  assert.equal(t('result_red_action'), 'Nenda kwenye hospitali au kituo cha afya kilicho karibu mara moja.');

  // YELLOW
  setLanguage('en');
  assert.equal(t('result_yellow_title'), 'SEEK CARE TODAY');
  assert.equal(t('result_yellow_desc'), 'These signs suggest your child needs care from a health worker today.');
  assert.equal(t('result_yellow_action'), 'Go to a health facility today. Bring the child\'s health record.');

  setLanguage('sw');
  assert.equal(t('result_yellow_title'), 'TAFUTA MATIBABU LEO');
  assert.equal(t('result_yellow_desc'), 'Dalili hizi zinaonyesha mtoto wako anahitaji matibabu kutoka kwa mhudumu wa afya leo.');
  assert.equal(t('result_yellow_action'), 'Nenda kwenye kituo cha afya leo. Beba kadi ya kliniki ya mtoto.');

  // GREEN
  setLanguage('en');
  assert.equal(t('result_green_title'), 'MANAGE AT HOME');
  assert.equal(t('result_green_desc'), 'These signs suggest your child can be managed at home right now. Watch closely for any worsening signs.');
  assert.equal(t('result_green_action'), 'Follow the home care steps below.');

  setLanguage('sw');
  assert.equal(t('result_green_title'), 'HUDUMA YA NYUMBANI');
  assert.equal(t('result_green_desc'), 'Dalili hizi zinaonyesha mtoto wako anaweza kuhudumiwa nyumbani kwa sasa. Fuatilia kwa karibu dalili zozote za kuzidiwa.');
  assert.equal(t('result_green_action'), 'Fuata hatua za huduma ya nyumbani hapa chini.');
});
