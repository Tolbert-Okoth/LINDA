// Section: 02_DATA_SOURCES.md §Diarrhoea
import imciThresholds from '../data/imci_thresholds.json' with { type: 'json' };

/**
 * Classifies diarrhoea and dehydration severity based on WHO IMCI guidelines.
 * 
 * @param {'young_infant' | 'infant' | 'child'} ageBand 
 * @param {object} answers
 * @param {number} [answers.duration_days]
 * @param {boolean} [answers.blood_in_stool]
 * @param {boolean} [answers.lethargic_or_unconscious]
 * @param {boolean} [answers.restless_or_irritable]
 * @param {boolean} [answers.sunken_eyes]
 * @param {boolean} [answers.drinks_poorly_or_unable]
 * @param {boolean} [answers.drinks_eagerly_thirsty]
 * @param {boolean} [answers.skin_pinch_very_slow]
 * @param {boolean} [answers.skin_pinch_slow]
 * @returns {{ tier: 'GREEN' | 'YELLOW' | 'RED', classification: string, reasons: string[] }}
 */
export function classifyDiarrhoea(ageBand, answers = {}) {
  const { diarrhoea } = imciThresholds;
  const reasons = [];

  // Count Severe Dehydration signs
  let severeSignCount = 0;
  for (const sign of diarrhoea.severe_dehydration_signs) {
    if (answers[sign] === true) {
      severeSignCount++;
      reasons.push(`severe_sign_${sign}`);
    }
  }

  // Count Some Dehydration signs
  let someSignCount = 0;
  for (const sign of diarrhoea.some_dehydration_signs) {
    if (answers[sign] === true) {
      someSignCount++;
      reasons.push(`some_sign_${sign}`);
    }
  }

  const isSevereDehydration = severeSignCount >= diarrhoea.severe_dehydration_min_signs;
  const isSomeDehydration = someSignCount >= diarrhoea.some_dehydration_min_signs;

  const durationDays = typeof answers.duration_days === 'number' ? answers.duration_days : 0;
  const isPersistent = durationDays >= diarrhoea.persistent_diarrhoea_days_threshold;
  const hasBlood = answers.blood_in_stool === true;

  if (isPersistent) {
    reasons.push('persistent_diarrhoea_14_days_or_more');
  }
  if (hasBlood) {
    reasons.push('blood_in_stool_dysentery');
  }

  // 1. Severe Dehydration -> RED
  if (isSevereDehydration) {
    return {
      tier: 'RED',
      classification: 'severe_dehydration',
      reasons
    };
  }

  // 2. Some Dehydration -> YELLOW
  if (isSomeDehydration) {
    return {
      tier: 'YELLOW',
      classification: 'some_dehydration',
      reasons
    };
  }

  // 3. Overrides: Persistent diarrhoea or Blood in stool -> at minimum YELLOW
  if (isPersistent || hasBlood) {
    return {
      tier: 'YELLOW',
      classification: isPersistent && hasBlood ? 'persistent_diarrhoea_and_dysentery' : (isPersistent ? 'persistent_diarrhoea' : 'dysentery'),
      reasons
    };
  }

  // 4. No Dehydration -> GREEN
  return {
    tier: 'GREEN',
    classification: 'no_dehydration',
    reasons: reasons.length > 0 ? reasons : ['no_dehydration_signs']
  };
}
