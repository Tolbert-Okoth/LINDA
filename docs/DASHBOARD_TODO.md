# Dashboard — Build To-Do List & Implementation Status

`dashboard/index.html` is an internal, you-facing program dashboard. It reads from auto-generated repo artifacts (`dashboard/data.json`) via `npm run dashboard:refresh` (`node scripts/generate_dashboard_data.js`).

---

## Phase 0 — Scope & Governance (Confirmed)
- [x] **Confirm scope**: This is an internal program dashboard stored in `/dashboard` (completely decoupled from `/src`), never bundled into the caregiver-facing client build.
- [x] **CHW Referral View governance**: Maintained as an explicit mockup with high-visibility governance warning banner (`Rule 5: Client-Side Only / Zero Remote Telemetry`). No real caregiver data is stored, transmitted, or connected without separate opt-in scoping.

## Phase 1 — Wire Overview and Build Health tabs to real repo state
- [x] **Automated refresh script**: Built `scripts/generate_dashboard_data.js` (runnable via `npm run dashboard:refresh` / `node scripts/generate_dashboard_data.js`).
- [x] **Live test metric ingestion**: Automatically extracts test suites, passing counts, and combinatorial/property fuzz run totals ($2,244$ permutations $+ 1,000$ fuzz runs).
- [x] **Mutation log ingestion**: Automatically parses `docs/MUTATION_TESTING_LOG.md` table to populate the live mutation sensitivity table.
- [x] **Phase tracker parsing**: Automatically parses `- [x]` vs `- [ ]` checkbox states from `01_TODO.md` and `docs/POST_BUILD_TODO.md` into real-time phase progress bars.
- [x] **Live timestamp**: "Last Refreshed" timestamp rendered in the sidebar footer.

## Phase 2 — Wire Clinical & Pilot Review tab
- [x] **Structured Clinical Review Tracking**: Parses `docs/CLINICAL_REVIEW_SHEET.md` to track reviewed terms ($0/38$) with honest empty-state guidance when pending.
- [x] **Structured Usability Session Tracking**: Parses `docs/USABILITY_NOTES.md` session logs (target: 8 sessions) with honest empty-state guidance when pending.

## Phase 3 — Polish & Architecture
- [x] **Modular design**: Dedicated stylesheet `dashboard/dashboard.css` and logic `dashboard/dashboard.js` with sleek dark glassmorphism layout and WCAG-compliant status badges.
- [x] **Zero backend / local only**: 100% static client loading local `data.json`.
