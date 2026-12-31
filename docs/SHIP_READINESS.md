# KP-SHIP Ship readiness
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: owner   Answers: What blocks a real launch, and who owes the next step?
Classification: internal
Source of truth: `tracker.md`, `blueprint.md` risks, [DECISIONS](DECISIONS.md), [audit report](reports/AUDIT_2026-12-20.md)
Current as of: f328171, 2026-12-20

P0 blocks launch. P1 blocks a public trial with real riders. P2 can follow.

| Pri | Blocker | Owner | Evidence it is closed | Link |
| --- | --- | --- | --- | --- |
| P0 | Lawful goods carriage in Tamil Nadu | owner, lawyer | written legal answer | OQ-01, R-011, T-013 |
| P0 | Tobacco imagery in promotion | owner, lawyer | written answer, or `SHOW_CIGAR` off | OQ-02, R-001 |
| P0 | Rider identity and permits | owner | checks written and run for each trial rider | OQ-07, R-017 |
| P0 | `react-leaflet` licence terms | builder | replaced 2026-12-23; release pending | F-07 |
| P0 | Support phone and email shown | owner | values on the Support page | OQ-03, KR1.3 |
| P1 | Rider keeps receiver phone and addresses after delivery, against the site text | owner, builder | migration plus test, or wording narrowed | F-14, TH-13, CL-13 |
| P1 | Custom SMTP and email confirmation on | owner | sign-up needs the emailed link | OQ-04, T-035, R-019 |
| P1 | Uptime and error alerts | owner | test alert received | OQ-05, T-015, R-018 |
| P1 | Hosted backup and recovery answer | owner | dashboard value recorded in INCIDENTS | OQ-06 |
| P1 | Security and browser tests on every push | builder | green CI run including database tests | F-06 |
| P1 | Real iPhone and Android pass | owner | checklist run on devices | KR2.4, R-006, T-041 |
| P1 | Legal review of privacy and terms pages, enquiry retention | owner, lawyer | review note | R-014, D-007 |
| P2 | Enquiry alerts | builder | alert on new enquiry | R-005 |
| P2 | Map tiles that allow the traffic | owner | paid or allowed tile terms | R-008 |
| P2 | Per-source enquiry limit | builder | edge limit test | T-009, R-003 |
| P2 | Reinstall dependencies to match the lockfile | builder | Vitest 5.1.2 installed | F-01 |

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
