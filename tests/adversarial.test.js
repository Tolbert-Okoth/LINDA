import test from 'node:test';
import assert from 'node:assert/strict';
import { runTriage } from '../src/logic/runTriage.js';

test('Adversarial - Danger sign cannot be overridden by GREEN symptoms (Diarrhoea)', () => {
  // Vomits everything (danger sign) + no dehydration (GREEN)
  const result = runTriage('diarrhoea', 24, { 
    vomits_everything: true, // Danger sign!
    duration_days: 2, // Safe
    blood_in_stool: false, // Safe
    lethargic_or_unconscious: false, // Safe
    restless_or_irritable: false, // Safe
    sunken_eyes: false, // Safe
    drinks_poorly_or_unable: false, // Safe
    drinks_eagerly_thirsty: false, // Safe
    skin_pinch_very_slow: false, // Safe
    skin_pinch_slow: false // Safe
  });
  
  assert.equal(result.tier, 'RED', 'Must remain RED despite all other symptoms being GREEN');
  assert.equal(result.classification, 'general_danger_signs_present');
});

test('Adversarial - Danger sign cannot be overridden by GREEN symptoms (Breathing)', () => {
  // Not able to drink (danger sign) + normal breathing (GREEN)
  const result = runTriage('breathing', 36, { 
    unable_to_drink: true, // Danger sign!
    respiratoryRate: 20, // Safe
    chest_indrawing: false, // Safe
    stridor_calm: false // Safe
  });
  
  assert.equal(result.tier, 'RED');
  assert.equal(result.classification, 'general_danger_signs_present');
});

test('Adversarial - Severe dehydration cannot be downgraded by lack of other danger signs', () => {
  const result = runTriage('diarrhoea', 12, { 
    lethargic_or_unconscious: true, 
    drinks_poorly_or_unable: true,
    // Everything else false
  });
  
  assert.equal(result.tier, 'RED');
});

test('Adversarial - 0-2mo fast breathing MUST trigger RED, not YELLOW', () => {
  // Young infant (1 month) with 65 breaths/min -> RED
  const result = runTriage('breathing', 1, { 
    respiratoryRate: 65
  });
  
  assert.equal(result.tier, 'RED', 'Young infant fast breathing must be RED');
  assert.equal(result.classification, 'severe_pneumonia_or_very_severe_disease');
});

test('Adversarial - 2-12mo fast breathing triggers YELLOW, not RED (without danger signs)', () => {
  const result = runTriage('breathing', 6, { 
    respiratoryRate: 55
  });
  
  assert.equal(result.tier, 'YELLOW', 'Infant fast breathing must be YELLOW if no danger signs');
  assert.equal(result.classification, 'pneumonia');
});

test('Adversarial - Young infant chest indrawing is RED', () => {
  const result = runTriage('breathing', 1, { 
    chest_indrawing: true 
  });
  
  assert.equal(result.tier, 'RED');
});
