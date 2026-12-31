# KP-QUEUE Task queue
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: builder, owner   Answers: What are the next ten tasks, and how do we know each is done?
Classification: internal
Source of truth: `tracker.md` (task IDs), [SHIP_READINESS](SHIP_READINESS.md), [audit report](reports/AUDIT_2026-12-20.md)
Current as of: f328171, 2026-12-20

New tasks without a tracker ID are marked NEW; the builder assigns the next free T-number in `tracker.md`.

| # | Task | Who | Done when |
| --- | --- | --- | --- |
| 1 | Run `npm ci`, re-run unit tests, record the Vitest version (F-01) | builder | STATE shows 5.1.2 and a pass count **DONE 2026-12-23: Vitest 5.1.2, 564 pass** |
| 2 | Add database tests to CI with a Supabase service (F-06) NEW | builder | CI run green with `tests/security` **WRITTEN 2026-12-23: `database` job in ci.yml; unproven until pushed** |
| 3 | `react-leaflet` Hippocratic licence (F-07) | builder | replaced with own wrapper **DONE 2026-12-23**, release pending |
| 4 | Legal answer on goods carriage and tobacco imagery (T-013, OQ-01, OQ-02) | owner | written answer filed, R-011 and R-001 updated |
| 5 | Choose SMTP sender and domain; switch email confirmation on (T-035) | owner | sign-up needs the emailed link |
| 6 | Choose uptime and alert service (T-015) | owner | test alert received |
| 7 | Read the hosting plan's backup and recovery setting (OQ-06) | owner | value written in INCIDENTS and NFR-07 |
| 8 | Run the real iPhone and Android checklist (KR2.4, T-041) | owner | results in `TEST_REPORT.md` |
| 9 | Make tracker.md use B-028 for the impossible-tracking-number bug, and make tracking number generation use `gen_random_bytes` (F-08) NEW | builder | one B-id per bug; new migration with a test **DONE locally 2026-12-23 (B-029, B-028 ID); production pending** |
| 10 | Decide F-14 (restrict `shipment_contacts` after delivery, or narrow the site text) and add a database test NEW | owner, builder | `rls.test.ts` shows the rider cannot read the addresses after delivery, or CL-13 wording is changed **DONE locally 2026-12-23 (B-030); production pending** |

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
