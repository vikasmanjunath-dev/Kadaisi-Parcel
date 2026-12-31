# KP-DELIV Delivery plan and engineering rules
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: builder, reviewer, coding agent   Answers: How is work picked up, checked and shipped?
Classification: internal
Source of truth: `CONTRIBUTING.md`, `.github/pull_request_template.md`, `plan.md`, `tracker.md`
Current as of: f328171, 2026-12-20

## Epics and order
Order follows [ROADMAP](../ROADMAP.md): legal and contacts (M4), operability (M3), real devices and trial (M5). Stories are in [STORIES](STORIES.md) EPIC-01 to EPIC-04.

## Definition of Ready
A task has an ID in `tracker.md`, a testable acceptance line, a priority (P0 to P3) and a link to a requirement, risk or bug.

## Definition of Done
1. `npm run check` is green (lint, types, unit and component).
2. For anything a visitor sees: `npm run build && npm run budget`, and the browser tests of the pages touched.
3. For anything in the database: a new migration, a test in `tests/security`, a rollback note in RUNBOOK.
4. A fixed bug has a test that failed before the fix (`BUGS.md`).
5. The documents of the [impact map](../README.md) are updated and `python3 tools/docs_check.py` passes.
6. Seen working on the target environment; for a release, the owner says yes.

## Working rules
- Nothing is spent, deployed or migrated on the hosted project without the owner's "Yes, release" (A-004).
- Commit by path; one session per set of files; own ports and build folders (R-021).
- Applied migrations are never edited. Existing documents keep their IDs.
- Decision records: add to [DECISIONS](../DECISIONS.md) with reversibility.

## Autonomy tiers for an agent
| Tier | Allowed |
| --- | --- |
| A, do and report | Docs, tests, lint fixes, local refactors under a green check |
| B, do and flag | Code changes behind tests; each noted in the completion report |
| C, ask first | Migrations, fares, limits, headers, auth settings, dependency or licence changes, deploys, anything touching personal data or the film's legal questions |

## Coding-agent brief
Read [ARCHITECTURE](ARCHITECTURE.md) section 9 and [REVIEW_CHECKLIST](../REVIEW_CHECKLIST.md) first. Rules live in the database; `domain.ts` mirrors them for the UI. Run `npm run check` before and after.

## Impact map (what to update when X changes)
| Change | Update |
| --- | --- |
| A count, version or date | [STATE](../STATE.md) only; others link |
| A fare or limit | `domain.ts`, migration, [ENV_SWITCHES](../operations/ENV_SWITCHES.md), [FRD](FRD.md) BRULE, site text |
| A table or function | migration, [API](API.md), [DATA_MODEL](DATA_MODEL.md), [DATA_PRIVACY_SECURITY](DATA_PRIVACY_SECURITY.md), [THREAT_MODEL](../security/THREAT_MODEL.md), tests |
| A screen or route | [UX](UX.md), [FRD](FRD.md), sitemap and links test |
| A test run | [STATE](../STATE.md), [TRACEABILITY](TRACEABILITY.md) |
| A release | [CHANGELOG](../../CHANGELOG.md), [STATE](../STATE.md), `tracker.md` |
| A claim | [NOT_MEASURED](../NOT_MEASURED.md) |
| A dependency or asset | [LICENCES](../LICENCES.md) |
| A decision | [DECISIONS](../DECISIONS.md) |

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
