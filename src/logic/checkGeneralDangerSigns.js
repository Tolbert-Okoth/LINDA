// Section: 02_DATA_SOURCES.md §GeneralDangerSigns
import imciThresholds from '../data/imci_thresholds.json' with { type: 'json' };

/**
 * Checks for General Danger Signs based on age band.
 * Runs FIRST in every flow; any present sign short-circuits immediately to RED.
 * 
 * @param {'young_infant' | 'infant' | 'child'} ageBand - The child's age band.
 * @param {Record<string, boolean | undefined>} answers - User responses for danger signs.
 * @returns {{ hasDangerSigns: boolean, presentSigns: string[] }}
 */
export function checkGeneralDangerSigns(ageBand, answers = {}) {
  if (!answers || typeof answers !== 'object') {
    return { hasDangerSigns: false, presentSigns: [] };
  }

  const signList = (ageBand === 'young_infant')
    ? imciThresholds.general_danger_signs.young_infant
    : imciThresholds.general_danger_signs.older_child;

  const presentSigns = [];

  for (const sign of signList) {
    if (answers[sign.id] === true) {
      presentSigns.push(sign.id);
    }
  }

  return {
    hasDangerSigns: presentSigns.length > 0,
    presentSigns
  };
}
