# Data Sources — Single Source of Truth

Every number in the app's logic layer must trace back to a line in this file. If the IDE agent needs a
number not listed here, it must NOT invent one — log it in `/docs/i18n_gaps.md` or `/docs/DECISIONS.md`
as "needs human sourcing" and pick the safest available fallback (when in doubt, round toward urgency —
i.e., if unsure whether a borderline case is YELLOW or RED, implement it as RED).

Primary framework: **WHO Integrated Management of Childhood Illness (IMCI)**, the same framework Kenya's
MOH already trains CHWs on via iCCM. This is public-domain clinical guidance, not proprietary.

---

## §GeneralDangerSigns (applies to ALL modules, checked first, ANY one present → RED)
Source: WHO IMCI Chart Booklet, "Check for General Danger Signs" section (consistent across country
adaptations — Bangladesh, Malawi, Afghanistan versions all match).

For children age 2 months–59 months:
- Not able to drink or breastfeed
- Vomits everything
- Has had convulsions during this illness (history OR convulsing right now)
- Lethargic or unconscious

For young infants age 0–2 months (a stricter/expanded list — young infants decompensate faster):
- Not feeding well / breastfeeding poorly
- Convulsions
- Fast breathing OR difficult breathing (see §Breathing, young infant band)
- Severe chest indrawing
- Fever OR low body temperature (if a thermometer reading is available — optional input, do not require it)
- Movement only when stimulated, or no movement at all
- (Note: young infants get folded into RED more readily than older children — this is intentional per IMCI,
  do not "soften" the young-infant branch to match the older-child branch.)

Implementation rule: `checkGeneralDangerSigns()` runs before any condition-specific tree and short-circuits
to RED. No downstream answer can ever pull a case back out of RED once a danger sign is confirmed.

---

## §Diarrhoea (dehydration classification)
Source: WHO IMCI Chart Booklet, "Does the child have diarrhoea?" assessment table.

Ask/look for (in this order, matches the chart booklet flow):
1. For how long has the child had diarrhoea?
2. Is there blood in the stool? (→ if yes, flag dysentery — route to YELLOW minimum, RED if combined with
   any dehydration sign below)
3. General condition: lethargic/unconscious, OR restless/irritable, OR normal
4. Sunken eyes: yes/no
5. Offer fluid — is the child: drinks poorly/not able to drink, OR drinks eagerly/thirsty, OR drinks
   normally
6. Skin pinch: goes back very slowly (>2 sec), OR goes back slowly, OR goes back immediately

Classification (three tiers, standard IMCI mapping):
- **SEVERE DEHYDRATION → RED**: two or more of: lethargic/unconscious, sunken eyes, not able to drink or
  drinking poorly, skin pinch goes back very slowly.
- **SOME DEHYDRATION → YELLOW**: two or more of: restless/irritable, sunken eyes, drinks eagerly/thirsty,
  skin pinch goes back slowly.
- **NO DEHYDRATION → GREEN**: not enough signs to classify as some or severe dehydration.
- Diarrhoea ≥14 days → at minimum YELLOW regardless of dehydration tier (persistent diarrhoea needs
  facility follow-up).
- Blood in stool present → at minimum YELLOW regardless of dehydration tier (dysentery needs assessment).

---

## §Breathing (cough / difficult breathing → possible pneumonia)
Source: WHO IMCI age-specific fast-breathing cutoffs (cross-validated across Table 8.3 NCBI Bookshelf
reference, ScienceDirect IMCI overview, and multiple chart-booklet reproductions — all consistent).

Fast-breathing thresholds by age band (respiratory rate over a full 60-second count, not extrapolated
from a partial count):
- **Young infant, 0–2 months**: ≥60 breaths/minute = fast breathing
- **Infant, 2–12 months**: ≥50 breaths/minute = fast breathing
- **Child, 12–59 months**: ≥40 breaths/minute = fast breathing

Classification:
- **RED (severe pneumonia / very severe disease)**: any general danger sign present, OR chest indrawing
  present, OR stridor in a calm child. (Young infants: chest indrawing is treated as more serious than in
  older children per IMCI — any chest indrawing in a young infant → RED, not YELLOW.)
- **YELLOW (pneumonia)**: fast breathing present per the age-band threshold above, no chest indrawing, no
  stridor, no general danger sign.
- **GREEN (no pneumonia — cough or cold)**: no fast breathing, no chest indrawing, no stridor, no danger
  sign. Home care advice (soothe throat/cough, continue feeding, watch for worsening) only — see
  05_SAFETY_GUARDRAILS.md for exact wording constraints (never suggest antibiotics; pneumonia-tier results
  never resolve to a home antibiotic recommendation).

**Deliberate deviation: chest indrawing in children 2–59 months (see `docs/DECISIONS.md` §8).**
The 2014 WHO revision reclassified chest indrawing without general danger signs as non-severe
"pneumonia", managed as an outpatient with oral amoxicillin, instead of "severe pneumonia"
(WHO, *Revised WHO classification and treatment of childhood pneumonia at health facilities*, 2014:
https://www.who.int/publications-detail-redirect/9789241507813). LINDA keeps it RED on purpose: it is a
caregiver tool with no clinician exam and no pulse oximetry, and a Malawi study found that applying the
2014 rule without pulse oximetry misses high-risk children (https://pmc.ncbi.nlm.nih.gov/articles/PMC10651692).
In line with this file's rule to round toward urgency, RED stands until a clinician reviewing the Kenya
rollout signs off on a change.

Breath-count UX requirement: the child must be calm/not crying when counted, and counted for a full minute.
Build this constraint into the UI copy for the breath-counter screen (see 01_TODO.md Phase 3).

---

## §ORS and Zinc Dosing (GREEN-tier diarrhoea only — never shown for YELLOW/RED)
Source: WHO/UNICEF joint statement (2004, reaffirmed in subsequent guidance), consistently reported across
World Vision intervention guidance, NEJM zinc-dose trial background, and a Kenya-specific ORS/zinc
distribution protocol (DawaLyte ORS + JuniorZinc, aligned to Kenya National Formulary for Primary Care).

**Zinc** (dispersible tablets, once daily):
- Age < 6 months: 10 mg/day for 10–14 days
- Age ≥ 6 months (up to 59 months): 20 mg/day for 10–14 days
- Standard duration to display: 14 days (upper bound of WHO's 10–14 day range — safer default, ensures
  caregivers don't stop early; do not round down to 10 as the default).

**ORS** (WHO low-osmolarity formula, per sachet mixed per label instructions — do not specify mixing ratios
in-app beyond "follow the sachet instructions," since sachet concentration varies by brand/market):
- Age 6–23 months: 50–100 mL of ORS after each loose stool
- Age 24–59 months: 100–200 mL of ORS after each loose stool
- Age < 6 months: continue breastfeeding as primary fluid; if ORS is used, follow the same low-end dosing
  as the 6–23 month band under a health worker's guidance — flag this age band with slightly more
  cautious copy since WHO guidance for under-6-months leans on breastfeeding first (do not present ORS as
  a simple standalone home fix for this youngest band; this band is also disproportionately caught by
  young-infant danger signs anyway, so GREEN outcomes here should be rare).

**Continued feeding**: always advise continued breastfeeding/feeding regardless of age band — this is a
WHO core message alongside ORS+zinc, not optional.

---

## §KDHS 2022 context data (for in-app "why this matters" framing only — NOT used in triage logic)
Source: Kenya Demographic and Health Survey 2022, KNBS/ICF Summary Report.
- Under-5 mortality: 41 per 1,000 live births nationally (no urban/rural gap in the topline rate).
- Diarrhoea care-seeking: only 58% of caregivers sought advice/treatment for a child with diarrhoea in the
  prior 2 weeks; only 20% received the full recommended combo (ORS + zinc + continued feeding).
- ARI/fever care-seeking: 82% / 70% respectively — better than diarrhoea, still incomplete.
- These numbers can be used in onboarding/about copy to explain why the tool exists, but must never be
  cited to a user as if predicting their specific child's risk — keep it population-level framing only.

---

## §Explicitly not sourced yet — do not guess
- Any weight-based (rather than age-based) ORS/zinc dosing refinement — not populated here, use age-band
  only for v1.
- Malaria RDT guidance — out of scope, do not source or implement (see 00_PROJECT_BRIEF.md).
- Local/regional Swahili dialect variation in medical terminology — use standard Kenyan Swahili, flag
  translation review as a human task in SESSION_SUMMARY.md, do not have the agent invent medical Swahili
  terminology it isn't confident in without flagging it.
