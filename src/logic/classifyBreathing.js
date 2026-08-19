// Section: 02_DATA_SOURCES.md §Breathing
import imciThresholds from '../data/imci_thresholds.json' with { type: 'json' };

/**
 * Classifies breathing and cough symptoms based on WHO IMCI guidelines.
 * 
 * @param {'young_infant' | 'infant' | 'child'} ageBand 
 * @param {number} respiratoryRate - Breaths per minute counted over a full 60 seconds.
 * @param {object} answers
 * @param {boolean} [answers.chest_indrawing]
 * @param {boolean} [answers.stridor_calm]
 * @returns {{ tier: 'GREEN' | 'YELLOW' | 'RED', classification: string, reasons: string[] }}
 */
export function classifyBreathing(ageBand, respiratoryRate, answers = {}) {
  const reasons = [];
  const cutoffs = imciThresholds.breathing.fast_breathing_cutoffs;
  const cutoffBpm = cutoffs[ageBand]?.threshold_bpm;

  const hasChestIndrawing = answers.chest_indrawing === true;
  const hasStridorCalm = answers.stridor_calm === true;
  const isFastBreathing = typeof respiratoryRate === 'number' && typeof cutoffBpm === 'number' && respiratoryRate >= cutoffBpm;

  if (hasChestIndrawing) {
    reasons.push('chest_indrawing_present');
  }
  if (hasStridorCalm) {
    reasons.push('stridor_in_calm_child');
  }
  if (isFastBreathing) {
    reasons.push(`fast_breathing_${respiratoryRate}_bpm_threshold_${cutoffBpm}`);
  }

  // 1. RED Tier Conditions:
  // - In young infant (0-2mo): any chest indrawing, stridor, or fast breathing (>=60 bpm per young infant danger sign protocol) -> RED
  if (ageBand === 'young_infant') {
    if (hasChestIndrawing || hasStridorCalm || isFastBreathing) {
      return {
        tier: 'RED',
        classification: 'severe_pneumonia_or_very_severe_disease',
        reasons
      };
    }
  } else {
    // In older children (2-59mo): chest indrawing or stridor in calm child -> RED
    if (hasChestIndrawing || hasStridorCalm) {
      return {
        tier: 'RED',
        classification: 'severe_pneumonia_or_very_severe_disease',
        reasons
      };
    }
  }

  // 2. YELLOW Tier Condition:
  // Fast breathing without chest indrawing or stridor in older children (2-59mo)
  if (isFastBreathing) {
    return {
      tier: 'YELLOW',
      classification: 'pneumonia',
      reasons
    };
  }

  // 3. GREEN Tier Condition:
  // No fast breathing, no chest indrawing, no stridor
  return {
    tier: 'GREEN',
    classification: 'no_pneumonia_cough_or_cold',
    reasons: ['normal_breathing_rate_no_danger_signs']
  };
}
