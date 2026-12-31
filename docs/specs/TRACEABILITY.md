# KP-TRACE Traceability and evidence matrix
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: tester, reviewer, owner   Answers: For each objective, which requirement, code, test and evidence exists, and what is unproven?
Classification: internal
Source of truth: [FRD](FRD.md), [NFR](NFR.md), [STORIES](STORIES.md), `tests/`
Current as of: f328171, 2026-12-20, unit and component 511/511 (RAN); DB and E2E RECORDED 2026-12-20 (`tracker.md`)

Evidence column key: U = unit or component test, RAN 2026-12-20. D = `tests/security`, RECORDED. E = `tests/e2e`, RECORDED. No row has an owner sign-off or a fresh-context review, so none is Verified. DoD columns: built, unit-tested, db-tested, browser-tested, seen on a real device, owner signed.

## Objective to requirement
| BR | KR | FR / NFR |
| --- | --- | --- |
| BR-01 live and lawful | KR1.1 to KR1.3 | FR-01, FR-03, NFR-07, NFR-09 |
| BR-02 quality | KR2.1 to KR2.4 | NFR-01 to NFR-03, NFR-06, NFR-10, NFR-11, FR-23 |
| BR-03 proof of use | KR3.1, KR3.2 | FR-05, FR-07, FR-11 (nothing measures it yet) |
| BR-04 protect people | guardrail | FR-12, FR-13, FR-14, NFR-04 |

## Requirement to code and tests
| ID | Code | U | D | E | Built | Unit | DB | Browser | Device | Owner |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| FR-01 | `src/main.tsx` | links, sitemap | | site | yes | yes | n/a | yes | no | no |
| FR-02 | `handle_new_user`, `Auth.tsx` | signup | rls | account | yes | yes | yes | yes | no | no |
| FR-03 | `Auth.tsx` | auth, reset | | account | yes | yes | n/a | yes | no | no |
| FR-04 | `quote_paise`, `domain.ts` | fare-sync, domain | rls | | yes | yes | yes | n/a | no | no |
| FR-05 | `create_shipment`, `Book.tsx` | book | booking-key, rls | flow | yes | yes | yes | yes | no | no |
| FR-06 | `track`, `Track.tsx`, `publicApi.ts` | publicApi | rls | pages | yes | yes | yes | yes | no | no |
| FR-07 | `set_presence`, `session.tsx` | session | rls | flow | yes | yes | yes | yes | no | no |
| FR-08 | `Find.tsx`, `MapPage.tsx`, `liveRiders` | find, region | rls | flow | yes | yes | yes | yes | no | no |
| FR-09 to FR-11 | `request_pickup`, `respond_request`, `advance_shipment` | actions, domain | multiuser, rls | flow | yes | yes | yes | yes | no | no |
| FR-12 | `get_contact`, policies | detail | rls | flow | yes | yes | yes | yes | no | no |
| FR-13, FR-14 | `block_user`, `delete_account` | profile | rls | account | yes | yes | yes | yes | no | no |
| FR-15 | `submit_enquiry`, `EnquiryForm.tsx` | enquiry | rls | pages | yes | yes | yes | yes | no | no |
| FR-16 | `log_client_error`, `report.ts` | report | rls | hardening | yes | yes | yes | yes | no | no |
| FR-17, FR-18 | `Dashboard.tsx`, `ShipmentDetail.tsx` | dashboard, detail, totals | | polish | yes | yes | n/a | yes | no | no |
| FR-19 | `vite-plugin-pwa` | none direct | | site | yes | no | n/a | yes | no | no |
| FR-20 | `src/world/`, `FilmBackground.tsx` | flight, scenes, world, phoneMap | | world, perf | yes | yes | n/a | yes | no | no |
| FR-21 | `scripts/ops/` | scripts | ops | | yes | yes | yes | n/a | n/a | no |
| FR-22 | `Profile.tsx` | profile | rls | account | yes | yes | yes | yes | no | no |
| FR-23 | `ui.tsx`, theme | axe, theme | | a11y | yes | yes | n/a | yes | no | no |
| NFR-07 | none (hosting) | | | | n/a | n/a | n/a | n/a | no | no |
| NFR-08 | none | | | | n/a | n/a | n/a | n/a | no | no |

## Story to test
AC-01 to AC-04 `component/book.test.tsx`, `unit/fare-sync.test.ts`, D `booking-key.test.ts`. AC-05, AC-06, AC-12, AC-13 D `multiuser.test.ts`. AC-07 D `rls.test.ts`, E `pages.spec.ts`. AC-08, AC-09 D `rls.test.ts` (phone and email only). AC-24 no test, fails today (F-14). AC-10, AC-11 `component/session.test.tsx`. AC-14, AC-15 `component/actions.test.tsx`, D `rls.test.ts`. AC-16 `unit/totals.test.ts`. AC-17 to AC-20 `component/profile.test.tsx`, D `rls.test.ts`. AC-21, AC-22 `component/enquiry.test.tsx`, D `rls.test.ts`. AC-23 D `ops.test.ts`. These test names were matched by title and file name, not by reading every assertion: NOT VERIFIED at assertion level.

## Orphans
- Requirements without any automated test: NFR-07, NFR-08, NFR-09 (hosting and owner inputs).
- Tests without a requirement: `unit/version.test.ts`, `unit/seo.test.ts`, `unit/content.test.ts`, `unit/highway.test.ts` map to FR-01 and FR-20 by subject only. Proposed: add FR for SEO basics [UNKNOWN: wanted? -> owner].
- Code without a requirement: `/design` page (internal showcase).

## Risks (from `blueprint.md`, full text there)
Top by score: R-011 4x5, R-017 4x5, R-001 3x5, R-006 3x4, R-018 4x3, R-005 4x3, R-014 4x3. Each has an owner in `blueprint.md`; mitigations tracked in [SHIP_READINESS](../SHIP_READINESS.md).

## Known limits
Mapping is by file and name. A reviewer should read assertions before any row is called Verified.

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
