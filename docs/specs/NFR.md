# KP-NFR Non-functional requirements
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: builder, tester, operator   Answers: What targets must hold, and which are measured?
Classification: internal
Source of truth: `blueprint.md` N1 to N9, `goals.md`, `scripts/budget.mjs`
Current as of: f328171, 2026-12-20

NFR-nn replaces N-n of `blueprint.md` (same number). Next free: NFR-10. The "Now" column is the only place a measured value is written; the date and method sit beside it.

| ID | Target | How verified | Now | State |
| --- | --- | --- | --- | --- |
| NFR-01 | First-load JS at most 250 KB gzip, CSS at most 40 KB | `npm run budget`, also in CI | JS 109.1 KB, CSS 13.5 KB, RAN 2026-12-20, local build | Unit-tested by CI gate; measured |
| NFR-02 | Median frame at most 16.7 ms on the developer Mac | E2E `perf.spec.ts` | 16.7 ms median and p95 on Apple M5, `TEST_REPORT.md` RECORDED. `blueprint.md` N2 says 8.3 ms: older figure, superseded | Measured on one machine only; NOT MEASURED on a real phone |
| NFR-03 | 0 serious or critical axe violations on public and main app pages | `component/axe.test.tsx`, E2E `a11y.spec.ts` | axe in the 511 unit and component tests passes RAN 2026-12-20 | Unit-tested |
| NFR-04 | Row-level security on every table; anonymous clients run only the listed functions | DB `rls.test.ts`; grants | RLS enabled on all 13 tables READ. Anonymous functions are 4, not 3 (F-03) | Built; DB test RECORDED |
| NFR-05 | CSP and security headers on every response | `unit/headers.test.ts`; E2E `hardening.spec.ts` | `public/_headers` and `vercel.json` agree (test) RAN 2026-12-20 | Unit-tested; live headers not re-checked today |
| NFR-06 | Keyboard focus never hidden under fixed bars | E2E B-007, `responsive.spec.ts` | pass RECORDED 2026-12-17 | Seen in browser engines only |
| NFR-07 | Availability 99.5% monthly; recovery point 24 h; recovery time 4 h | hosting plan and a restore drill | Restore drill 2026-12-19 passed on local data (`RUNBOOK.md`). Hosting backups and uptime: NOT MEASURED (OQ-05, OQ-06) | NOT VERIFIED |
| NFR-08 | API p95 under 800 ms from Chennai | measurement after deploy | NOT MEASURED on the hosted database. Local only, RECORDED 2026-12-19 (`tracker.md`): 100 bookings in waves of 25 to 50, p50 495 ms, p95 1.1 s on a busy Mac; 500 tracking lookups p95 83 ms; parcel list 2.2 s to 1 ms at 100,000 parcels (D-013) | NOT MEASURED |
| NFR-09 | Hosting cost within the owner's monthly ceiling | owner sets ceiling | ceiling [UNKNOWN: amount -> owner] | open |
| NFR-10 | Lighthouse desktop 95 or more, mobile 90 or more, on 17 public pages | Lighthouse | Live 2026-12-07 mobile perf 93, a11y 100; live 2026-12-09 desktop 100/100/100 (`goals.md`, RECORDED). Local 2026-12 mobile 96 to 98 (`TEST_REPORT.md`) | Measured on those dates; stale after later releases |
| NFR-11 | Layout works at 320, 360, 390, 768, 1024, 1280, 1920 px, all controls at least 44 px | E2E `responsive.spec.ts` | pass RECORDED 2026-12-18 (`tracker.md` T-066 E30) | Seen in browser engines only |
| NFR-12 | Booking handled once when a request is sent twice | DB `booking-key.test.ts` | pass RECORDED | Built |

NFR-10 to NFR-12 were found in `goals.md`, `LOG.md` and the tests; they were not numbered before.

## Known limits
No load test exists. Concurrency limits of the database plan are [UNKNOWN: plan limits -> owner]. Targets NFR-07 and NFR-08 have no measurement.

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | Renumbered N1-N9 to NFR-01..09, added NFR-10..12 |
