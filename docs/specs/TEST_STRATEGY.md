# KP-TEST Test strategy
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: tester, builder   Answers: What is tested at which level, with which data, and what is not?
Classification: internal
Source of truth: `package.json` scripts, `.github/workflows/ci.yml`, `tests/`, `playwright.config.ts`
Current as of: f328171, 2026-12-20, unit and component 511/511 (RAN)

## Levels
| Level | Where | Tool | Needs database | Runs in CI | Size |
| --- | --- | --- | --- | --- | --- |
| Unit | `tests/unit` (25 files) | Vitest | no | yes | part of 511 (RAN 2026-12-20, with component, 54 files) |
| Component | `tests/component` (29 files), database replaced, plus axe | Vitest, Testing Library, jsdom | no | yes | same run |
| Security | `tests/security` (4 files, 52 cases) | Vitest against local Supabase | yes | no | NOT RUN today |
| End to end | `tests/e2e` (12 files, 90 tests, 3 engines), visual snapshots | Playwright | yes | no | NOT RUN today |
| Static | lint, `tsc --noEmit`, `npm audit --omit=dev --audit-level=high`, size budget | ESLint, TypeScript, npm, `budget.mjs` | no | yes (all four) | RAN lint, types, budget today |

Entry: `npm ci`, local database for security and e2e (`npm run db:start`). Exit for a release: lint, types, unit and component green; security and browser suites green; budget under limits; a live check at desktop and phone width after deploy (`plan.md`). No script enforces the last two.

## Commands
```bash
npm run check          # lint, typecheck, unit and component
npm test               # all Vitest incl. security (database running)
npm run test:e2e       # Playwright, own server on port 4173
npm run budget         # after npm run build
```

## Data and fixtures
Tests create accounts ending `@example.test` and delete them afterwards, and refuse to run against a non-local database (README "Tests"). Seed accounts are in `supabase/seed.sql` (local only). Visual baselines are macOS-specific (`tests/e2e/visual.spec.ts-snapshots`). Sync tests read the migrations and the site text so numbers cannot drift: `fare-sync`, `limits-sync`, `claims`, `facts`.

## Environments
Local only for tests. Hosted checks (Lighthouse, live back-navigation) are done by hand and logged in `LOG.md`.

## What is not tested, and why
| Gap | Why | Tracked as |
| --- | --- | --- |
| Real Safari and iPhone, mid-range Android | iOS Simulator Safari was checked 2026-12-18 (`tracker.md`); no physical device | KR2.4, R-006 |
| Load and concurrency on the hosted database | no load test written | NFR-08 |
| Security and e2e on every push | need a database in CI | F-06 |
| Manual screen reader pass | not done | CL-05 |
| Hosted Auth settings (email confirmation, redirects) | live in a dashboard | OQ-04 |
| Backup and point-in-time recovery on the hosted plan | unknown plan | OQ-06 |
| Sending real SMS or email | not built | none |

## Regression policy
Every fixed defect gets a test that failed before the fix (`BUGS.md` column "Regression test"). Known flakes: WebKit 3D picture test (B-026), Firefox focus (B-009).

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
