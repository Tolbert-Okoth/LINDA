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

  // Zinc Dosing
  const zincUnder6 = dosing.zinc.under_6_months;
  const zinc6To59 = dosing.zinc["6_to_59_months"];
  const zincDose = ageInMonths < zincUnder6.max_months ? zincUnder6 : zinc6To59;

  // ORS Dosing
  const orsUnder6 = dosing.ors.under_6_months;
  const ors6To23 = dosing.ors["6_to_23_months"];
  const ors24To59 = dosing.ors["24_to_59_months"];

  let orsDose;
  if (ageInMonths < orsUnder6.max_months) {
    orsDose = orsUnder6;
  } else if (ageInMonths < ors6To23.max_months) {
    orsDose = ors6To23;
  } else {
    orsDose = ors24To59;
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
