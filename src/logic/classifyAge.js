// Section: 02_DATA_SOURCES.md §GeneralDangerSigns & §Breathing (Age Bands)
import imciThresholds from '../data/imci_thresholds.json' with { type: 'json' };

/**
 * Classifies a child's age in months into IMCI age bands.
 * @param {number} ageInMonths - Child's age in months.
 * @returns {{ valid: boolean, ageBand?: 'young_infant' | 'infant' | 'child', reason?: string }}
 */
export function classifyAge(ageInMonths) {
  if (typeof ageInMonths !== 'number' || isNaN(ageInMonths) || ageInMonths < 0) {
    return {
      valid: false,
      reason: 'age_invalid'
    };
  }

  const { young_infant, infant, child, max_allowed_months } = imciThresholds.age_bands;

  if (ageInMonths >= max_allowed_months) {
    return {
      valid: false,
      reason: 'age_out_of_range_over_59' // "see a clinician, this tool is for under-5s only"
    };
  }

  if (ageInMonths >= young_infant.min_months && ageInMonths < young_infant.max_months) {
    return {
      valid: true,
      ageBand: 'young_infant'
    };
  }

  if (ageInMonths >= infant.min_months && ageInMonths < infant.max_months) {
    return {
      valid: true,
      ageBand: 'infant'
    };
  }

  if (ageInMonths >= child.min_months && ageInMonths < child.max_months) {
    return {
      valid: true,
      ageBand: 'child'
    };
  }

  return {
    valid: false,
    reason: 'age_out_of_range'
  };
}
