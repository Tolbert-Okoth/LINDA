import { classifyAge } from './classifyAge.js';
import { checkGeneralDangerSigns } from './checkGeneralDangerSigns.js';
import { classifyDiarrhoea } from './classifyDiarrhoea.js';
import { classifyBreathing } from './classifyBreathing.js';
import { getOrsZincDosing } from './getOrsZincDosing.js';

/**
 * Top-level triage orchestrator. 
 * Composes age classification -> danger signs -> module-specific logic -> dosing.
 * 
 * @param {'diarrhoea' | 'breathing'} module 
 * @param {number} ageInMonths 
 * @param {object} answers 
 * @returns {object} Final triage result containing tier (GREEN, YELLOW, RED), classification, reasons, and optional dosing.
 */
export function runTriage(module, ageInMonths, answers = {}) {
  // 1. Age Classification
  const ageResult = classifyAge(ageInMonths);
  if (!ageResult.valid) {
    return {
      tier: null,
      classification: 'invalid_age',
      reasons: [ageResult.reason],
      error: true
    };
  }
  const ageBand = ageResult.ageBand;

  // 2. General Danger Signs (checked first, short-circuits to RED)
  const dangerSignsResult = checkGeneralDangerSigns(ageBand, answers);
  if (dangerSignsResult.hasDangerSigns) {
    return {
      tier: 'RED',
      classification: 'general_danger_signs_present',
      reasons: dangerSignsResult.presentSigns,
      ageBand,
      dosing: null
    };
  }

  // 3. Module-Specific Logic
  let result;
  if (module === 'diarrhoea') {
    result = classifyDiarrhoea(ageBand, answers);
  } else if (module === 'breathing') {
    const respiratoryRate = typeof answers.respiratoryRate === 'number' ? answers.respiratoryRate : null;
    result = classifyBreathing(ageBand, respiratoryRate, answers);
  } else {
    return {
      tier: null,
      classification: 'invalid_module',
      reasons: ['module_must_be_diarrhoea_or_breathing'],
      error: true
    };
  }

  // 4. Dosing Lookup (only if GREEN-tier diarrhoea)
  if (module === 'diarrhoea' && result.tier === 'GREEN') {
    const weightKg = answers.weightKg || null;
    result.dosing = getOrsZincDosing(ageInMonths, weightKg);
  } else {
    // Explicitly enforce Rule 4: No home management for anything above GREEN
    result.dosing = null; 
  }

  result.ageBand = ageBand;
  return result;
}
