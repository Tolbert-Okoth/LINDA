# LINDA — Under-5 Child Health Triage Engine & Caregiver Advisor

[![Test Suite](https://img.shields.io/badge/Tests-59%2F59%20Passing-brightgreen)](tests/)
[![Mutation Catch Rate](https://img.shields.io/badge/Mutation%20Catch%20Rate-100%25-success)](docs/MUTATION_TESTING_LOG.md)
[![Safety Protocol](https://img.shields.io/badge/Protocol-WHO--IMCI-blue)](02_DATA_SOURCES.md)
[![Architecture](https://img.shields.io/badge/Architecture-100%25%20Offline%20Client--Side-orange)](AGENTS.md)
[![PWA](https://img.shields.io/badge/PWA-Installable-purple)](src/ui/manifest.json)

**LINDA** is an offline-first, safety-critical pediatric triage engine and caregiver mobile web application based on the **WHO Integrated Management of Childhood Illness (IMCI)** guidelines, the framework Kenya's Ministry of Health uses to train community health workers. ORS and zinc dosing is cross-checked against a Kenya protocol aligned to the Kenya National Formulary for Primary Care.

It classifies clinical urgency into three distinct, non-overridable tiers:
- **RED (DHARURA SASA / EMERGENCY CARE NOW)**: Immediate hospital transport referral.
- **YELLOW (TAFUTA MATIBABU LEO / SEEK CARE TODAY)**: Primary health facility / clinic visit today.
- **GREEN (HUDUMA YA NYUMBANI / MANAGE AT HOME)**: Safe home management with calculated Zinc and ORS fluid replacement dosing.

---

## User Interfaces

### 1. Caregiver Client App (`/src/ui/index.html`)
An ultra-modern, warm glassmorphic mobile web app featuring:
- **Phone 1 (Spotlight Dashboard)**: Interactive child age stepper ($0–59\text{m}$), live IMCI KPI cards, and radial readiness dial gauge.
- **Phone 2 (3D Breath Counter Orb)**: 60-second breathing timer with tap-to-count interaction and automated fast-breathing cutoff evaluation.
- **Phone 3 (Advisor Triage Chat)**: Conversational clinical stream evaluating General Danger Signs, Diarrhoea dehydration signs, and Respiratory symptoms with strict bilingual English & Swahili copy.

### 2. Program & Clinical QA Dashboard (`/dashboard/index.html`)
An operations dashboard for clinicians and program coordinators:
- Live in-browser triage engine runner (`runTriage.js`).
- Complete 38-term searchable Swahili clinical review table (`CLINICAL_REVIEW_SHEET.md`).
- Real-time test telemetry and 10-point mutation sensitivity logs.
- Spatial catchment visualization and governance audit viewer.

---

## Medical Safety Invariants (`AGENTS.md`)

1. **Zero Invented Medical Numbers**: All age bands, respiratory cutoffs ($60/50/40\text{ bpm}$), and Zinc ($10/20\text{mg}$) / ORS fluid volumes load exclusively from [`src/data/imci_thresholds.json`](src/data/imci_thresholds.json) derived from [`02_DATA_SOURCES.md`](02_DATA_SOURCES.md).
2. **RED Tier Cannot Be Overridden**: Once a general danger sign or severe condition is detected, downstream inputs cannot downgrade the result.
3. **Triage, Not Diagnosis**: All copy communicates urgency timelines rather than diagnostic disease labels.
4. **No Home Dosing for Non-GREEN**: Treatment instructions and dosing tables are strictly `null` for all RED and YELLOW outcomes.
5. **Zero Data Exfiltration & 100% Offline**: Zero remote telemetry, zero analytics tracking, and zero API network dependencies.

---

## Known Deviation from WHO IMCI (2014 revision)

WHO's 2014 pneumonia revision treats **chest indrawing in children aged 2–59 months**, with no general danger sign, as non-severe pneumonia managed with oral amoxicillin. LINDA deliberately keeps it **RED**: caregivers can't do a clinician's exam or measure oxygen saturation, and evidence from Malawi shows the 2014 rule without pulse oximetry misses high-risk children. This follows the repo's rule to round toward urgency, is guarded by a test, and is documented with sources in [`docs/DECISIONS.md`](docs/DECISIONS.md) §8 and [`02_DATA_SOURCES.md`](02_DATA_SOURCES.md) §Breathing. It will be revisited only with clinician sign-off for a Kenya deployment.

---

## Testing & Verification Suite

The repository contains an exhaustive test suite of **59 tests across 13 suites**:

```bash
# Run all tests
node --test tests/*.test.js
```

### Test Coverage Highlights:
- **Combinatorial Decision Tree Enumeration**: 2,244 deterministic input permutations across age bands, dehydration signals, and respiratory counts.
- **Property-Based Fuzzing**: 1,000 random input runs asserting RED non-overridability and dosing isolation.
- **Boundary & Adversarial Tests**: Exact age limits ($0, 2, 12, 59, 60\text{ months}$) and respiratory cutoffs ($39/40/41\text{ bpm}$, $49/50/51\text{ bpm}$, $59/60/61\text{ bpm}$).
- **100% Mutation Sensitivity**: 10 of 10 deliberate logic mutations killed by the test suite.
- **Bidirectional i18n Symmetry**: Strict 1:1 key parity and placeholder validation between `en.json` and `sw.json`.
- **Static Code Audit**: Automated regex scanner ensuring 0 numeric literals in `/src/logic/*.js`.

---

## Quick Start (Local Development)

### Prerequisites
- Node.js (v18+ recommended)

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd child-safety
```

### 2. Start the local zero-dependency static server
```bash
node scripts/serve.js
```

### 3. Open in Browser
- **Caregiver App**: [http://localhost:3000/src/ui/index.html](http://localhost:3000/src/ui/index.html)
- **Program Dashboard**: [http://localhost:3000/dashboard/index.html](http://localhost:3000/dashboard/index.html)

---

## Repository Structure

```
├── 00_PROJECT_BRIEF.md         # Project vision, objectives, and scope limits
├── 01_TODO.md                  # Development phases and audit logs
├── 02_DATA_SOURCES.md          # WHO-IMCI clinical evidence base & citations
├── AGENTS.md                   # Repository governance and safety rules
├── dashboard/                  # Program & Clinical QA Dashboard
│   ├── index.html
│   ├── dashboard.css
│   ├── dashboard.js
│   └── data.json
├── docs/                       # Verification reports, review sheets & audit logs
│   ├── CLINICAL_REVIEW_SHEET.md
│   ├── DECISIONS.md
│   ├── MUTATION_TESTING_LOG.md
│   ├── POST_BUILD_TODO.md
│   ├── PRODUCTION_READINESS_AUDIT.md
│   ├── SESSION_SUMMARY.md
│   └── USABILITY_NOTES.md
├── scripts/                    # Build, data generation & local static server
│   ├── generate_dashboard_data.js
│   └── serve.js
├── src/
│   ├── data/
│   │   └── imci_thresholds.json # Single source of truth for medical constants
│   ├── i18n/                   # English and Swahili translations
│   │   ├── en.json
│   │   ├── sw.json
│   │   └── i18n.js
│   ├── logic/                  # Pure functional clinical decision engine
│   │   ├── checkGeneralDangerSigns.js
│   │   ├── classifyAge.js
│   │   ├── classifyBreathing.js
│   │   ├── classifyDiarrhoea.js
│   │   ├── getOrsZincDosing.js
│   │   └── runTriage.js
│   └── ui/                     # Caregiver PWA client
│       ├── assets/
│       ├── app.css
│       ├── app.js
│       ├── index.html
│       ├── manifest.json
│       └── sw.js
└── tests/                      # Unit, E2E, combinatorial & property tests
```

---

## License & Clinical Disclaimer

This software is designed as a safety-first pediatric triage aid based on WHO-IMCI guidelines. It is not a substitute for professional clinical judgment. Always seek immediate emergency medical care if a child shows severe danger signs.
