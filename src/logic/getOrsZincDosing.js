// Section: 02_DATA_SOURCES.md §ORS and Zinc Dosing
import imciThresholds from '../data/imci_thresholds.json' with { type: 'json' };

/**
 * Returns ORS and Zinc dosing instructions based on WHO guidelines.
 * Only applicable for GREEN-tier diarrhoea.
 * 
 * @param {number} ageInMonths - Child's exact age in months to determine the correct dosing band.
 * @param {number|null} [weightKg=null] - Optional weight in kg. Currently unused as per v1 spec, falls back to age.
 * @returns {object} Dosing instructions.
 */
export function getOrsZincDosing(ageInMonths, weightKg = null) {
  const dosing = imciThresholds.dosing;
  
  let zincDose;
  let orsDose;

  // Zinc Dosing
  if (ageInMonths < 6) {
    zincDose = dosing.zinc.under_6_months;
  } else {
    zincDose = dosing.zinc["6_to_59_months"];
  }

  // ORS Dosing
  if (ageInMonths < 6) {
    orsDose = dosing.ors.under_6_months;
  } else if (ageInMonths >= 6 && ageInMonths < 24) {
    orsDose = dosing.ors["6_to_23_months"];
  } else {
    orsDose = dosing.ors["24_to_59_months"];
  }

  return {
    zinc: {
      dose_mg_per_day: zincDose.dose_mg_per_day,
      duration_days: zincDose.duration_days, // Defaults to 14 from JSON
    },
    ors: {
      ...orsDose
    },
    feeding: {
      instruction: dosing.feeding.mandatory_instruction
    }
  };
}
