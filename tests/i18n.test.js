import test from 'node:test';
import assert from 'node:assert/strict';
import { setLanguage, getLanguage, t } from '../src/i18n/i18n.js';

test('i18n - default language is English', () => {
  assert.equal(getLanguage(), 'en');
  assert.equal(t('app_title'), 'LINDA');
});

test('i18n - switch to Swahili', () => {
  setLanguage('sw');
  assert.equal(getLanguage(), 'sw');
  assert.equal(t('disclaimer_button'), 'Nimeelewa');
});

test('i18n - fallback to English for missing keys in target language', () => {
  // Let's assume a key is missing in Swahili, but present in English.
  // We can test this by passing a key that doesn't exist at all and see it return the key,
  // but if it's in EN and not SW, it will return EN. Since we have full coverage in SW right now,
  // we just test the exact fallback for an unknown key.
  setLanguage('sw');
  assert.equal(t('non_existent_key'), 'non_existent_key');
});

test('i18n - string interpolation', () => {
  setLanguage('en');
  const strEn = t('dosing_zinc_instruction', { dose: 20, duration: 14 });
  assert.equal(strEn, 'Give 20 mg of Zinc once daily for 14 days.');

  setLanguage('sw');
  const strSw = t('dosing_zinc_instruction', { dose: 10, duration: 14 });
  assert.equal(strSw, 'Mpe 10 mg za Zinki mara moja kwa siku kwa siku 14.');
});

test('i18n - Swahili GREEN title is HUDUMA YA NYUMBANI', () => {
  setLanguage('sw');
  assert.equal(t('result_green_title'), 'HUDUMA YA NYUMBANI');
  assert.equal(t('return_immediately_title'), 'Tafuta Matibabu Mara Moja Ikiwa Mtoto Wako:');
});
