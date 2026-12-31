# KP-CLAIMS Claims register: what may be said
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: owner, marketing, lawyer   Answers: Which quality claims may we make today, and what evidence unlocks the rest?
Classification: internal
Source of truth: [STATE](STATE.md), [NFR](specs/NFR.md), `TEST_REPORT.md`, `goals.md`
Current as of: f328171, 2026-12-20

A claim needs the number, the workload, the limits and the date in one sentence ([GLOSSARY](GLOSSARY.md)). States: MAY SAY, MUST NOT SAY YET, RETIRED. Next free: CL-14.

| ID | Claim | State | Allowed wording | What unlocks it |
| --- | --- | --- | --- | --- |
| CL-01 | "Fast to load" | MAY SAY | "First-load JavaScript is 109.1 KB gzip (limit 250), local production build, 2026-12-20." | n/a |
| CL-02 | "Scores 95+ on Lighthouse" | MAY SAY, limited | "Desktop 100/100/100 on live home, 2026-12-09; mobile performance 93, accessibility 100 on live, 2026-12-07." Releases since then are not measured | Re-run on live, record in LOG |
| CL-03 | "Your number stays private until a rider accepts" | MAY SAY, limited | "Row-level security hides contacts before acceptance; 30 `rls` and 10 `multiuser` database tests passed on 2026-12-20 (`tracker.md`)." Not re-run by this documentation build | Run `npm test` and record |
| CL-13 | "Contact details disappear once the parcel is delivered" (`src/content/site.ts:33`, `:138`) | MUST NOT SAY YET | "The other person's phone and email stop being available at delivery." The rider can still read addresses and receiver phone | Policy fixed and tested, or the text narrowed (F-14) |
| CL-04 | "Secure" | MUST NOT SAY YET | none. Say what is enforced (CSP, RLS, code lock) | Independent security review; R-017 and R-019 closed |
| CL-05 | "Accessible" or "WCAG compliant" | MUST NOT SAY YET | "No serious or critical axe violations on tested pages." | Manual screen-reader and keyboard audit |
| CL-06 | "Smooth 60 fps on phones" | MUST NOT SAY YET | "16.7 ms median and p95 frame time on an Apple M5, also with the processor slowed 4x." Phones draw an SVG map (D-014) | Frame times on real mid-range phones |
| CL-07 | "99.5% uptime" | MUST NOT SAY YET | none | Uptime monitor (OQ-05) and 30 days of data |
| CL-08 | "Fast API" | MUST NOT SAY YET | "Parcel list query 2.2 s to 1 ms at 100,000 test parcels, local." | p95 from Chennai on live (NFR-08) |
| CL-09 | "Lawful", "compliant", "insured", "verified riders" | MUST NOT SAY YET | none | Lawyer's written answer (OQ-01); rider checks (OQ-07). The "Verified vehicle and driver details" line was reworded on 2026-12-23 (F-12) |
| CL-10 | "Delivered in 2 hours / 6 hours / next day" | MUST NOT SAY YET as a promise | "Rush: target within 2 hours" only as a label in the app today | Delivery time data from the trial (KR3.1). The Terms page already calls delivery times "targets, not guarantees" (`src/content/site.ts:119`) |
| CL-11 | "Backups work" | MAY SAY, limited | "A restore of the local database copy matched row counts on 2026-12-19." Hosted backups: unknown | OQ-06 answer |
| CL-12 | "Works on iPhone and Safari" | MUST NOT SAY YET | "Tested in WebKit through Playwright and once in the iOS Simulator's Safari, 2026-12-18." | Real device pass (KR2.4) |

Retired: none.

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
