# Design and Technical Decisions Log

This document logs architectural and technical choices, and edge-case resolutions per `03_AGENTS_RULES.md`.

---

## 1. Stack Selection
- **Decision**: Plain modern web app (HTML5, CSS3, ES Modules) + Node.js native test runner (`node --test`).
- **Rationale**: Offline-first by default, zero external runtime dependencies, instant loading on low-end Android mobile browsers without app store friction, and native test capability built into Node.js.

## 2. Age-Differentiated Breathing Logic
- **Decision**: Young infants (0–2 months) with any chest indrawing are classified directly as RED (Severe Pneumonia / Very Severe Disease) per IMCI guidelines. Older children (2–59 months) with fast breathing without general danger signs or severe indrawing/stridor classify as YELLOW.
- **Rationale**: IMCI emphasizes that young infants decompensate rapidly; chest indrawing in young infants is a danger sign.

## 3. Thresholds as Single Source of Truth
- **Decision**: `/src/data/imci_thresholds.json` is the sole repository for all numerical cutoffs, danger signs, and dosing amounts.
- **Rationale**: Eliminates hardcoded magic numbers across logic files and allows straightforward auditability.

## 4. Dosing Fallbacks & Safety
- **Decision**: `getOrsZincDosing` accepts optional `weightKg`. If weight is missing/null, falls back strictly to age-band default. Zinc duration default is fixed at 14 days (safe upper bound of WHO 10–14 day range).
- **Rationale**: Per `02_DATA_SOURCES.md`, caregivers often do not know child's weight at home; 14-day default prevents premature cessation.

## 5. Offline & Privacy Guardrails
- **Decision**: 100% client-side execution. Zero analytics, zero telemetry, zero remote tracking.

## 6. Adversarial Testing Bug Log
- **Bug/Finding**: During adversarial testing, the test variable `not_able_to_drink` was used instead of the dictionary-defined `unable_to_drink`. This caused a dangerous false negative where a RED danger sign was ignored.
- **Decision/Fix**: The JSON structure keys are the absolute ground truth. The test was fixed to match the dictionary key `unable_to_drink`. Verified that any unknown symptom keys are safely ignored and do not falsely downgrade a result.

## 7. Swahili Terminology & IMCI Return Precautions
- **Decision**: Updated Swahili GREEN-tier title from `"DIBITI NYUMBANI"` to `"HUDUMA YA NYUMBANI"` (Home Care). Added explicit, structured "Return Immediately If" danger sign precaution list to all GREEN-tier result screens per standard IMCI protocol.
- **Rationale**: "Dibiti" was an invalid translation for home management. Surfacing explicit return danger signs prevents parents from assuming a GREEN result permanently rules out downstream clinical deterioration.
