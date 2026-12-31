# KP-STATE What is true today
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: everyone who quotes a count, version or date   Answers: What is true today?
Classification: internal
Source of truth: `package.json`, `package-lock.json`, `supabase/migrations/`, command output below
Current as of: f328171, 2026-12-20, unit and component 511/511, lint and typecheck pass

Other documents link here for any count, version or date. Never copy a number from this file into another file.

## Build and checks (RAN 2026-12-20, local; source files unchanged since the release)
| Check | Command | Result | Note |
| --- | --- | --- | --- |
| Lint | `npm run lint` | pass | no output after the header |
| Types | `npx tsc --noEmit` | pass | no output |
| Unit and component | `npx vitest run tests/unit tests/component` | 513 passed (2026-12-23, work/design-audit) | Vitest 5.1.2 |
| Build | `npm run build` | pass | service worker precaches 32 entries, 1055.88 KiB |
| Size budget | `npm run budget` | JS 109.1 KB gzip (limit 250), CSS 13.4 KB gzip (limit 40), largest lazy chunk 208.0 KB (`road.worker`) | |
| Security tests (real database) | `npm test` with `db:start` | 52 passed (2026-12-23); with unit and component 565 | local database has the two 2026-12-23 migrations; production does not |
| Browser tests | `npm run test:e2e` | 281 passed, 1 skipped (2026-12-23, three engines) | |
| Lighthouse | n/a | NOT RUN today | last recorded: `goals.md` KR2.1 (2026-12-09, live) |

## Versions
| Item | Value | Source |
| --- | --- | --- |
| App version | 0.2.0 (no git tag; last tag v0.1.0 per `plan.md`) | `package.json:4` |
| Node | engines `>=22`, `.nvmrc` 22, local 24.15.0 | `package.json`, `.nvmrc` |
| React / Vite / TypeScript | 18.3.1 / 6.4.6 / 5.7 | `npm ls`, `package.json` |
| three / leaflet / supabase-js | ^0.187.0 / ^1.9.4 / ^2.119.2 | `package.json` |
| Vitest | lockfile 5.1.2, installed 3.2.7 | `package-lock.json:9894`, `node_modules/vitest/package.json` (F-01) |
| Playwright | ^1.65.1 | `package.json` |
| Database | Postgres via Supabase, 7 migrations, latest `20261220000000_area_limits.sql` | `supabase/migrations/` |

## Size of the system (READ 2026-12-20)
| Count | Value | Source |
| --- | --- | --- |
| Tables in `public` | 13 | [DATA_MODEL](specs/DATA_MODEL.md) |
| Database functions callable by clients | 4 anonymous (`quote_paise`, `track`, `submit_enquiry`, `log_client_error`), 19 signed-in (incl. helpers) | grants in migrations |
| Routes | `/`, 24 public pages, `/track`, `/track/:awb`, 4 auth, `/design`, `/world`, `/app/*` | `src/main.tsx:19-103` |
| Services | 3 live fares (standard, express, same_day); others Planned | `src/lib/domain.ts`, `src/content/services.ts` |
| Service areas | 10 named areas in Chennai box 12.85-13.23 N, 80.10-80.32 E | `src/lib/config.ts` |

## Environments
| Environment | Where | Evidence |
| --- | --- | --- |
| Local | Vite on :5173, Supabase on :54321 via Docker | `README.md` |
| Production | `https://kadaisi-parcel.vercel.app` (Vercel) and hosted Supabase, region Tokyo (D-006) | `goals.md` KR1.1, `blueprint.md` D-006. Live build id: `/version.txt` |
| Custom domain | none | A-003 |

Production runs release 7a6f134 (2026-12-20), with migration `20261220000000` applied (`tracker.md`, RECORDED). The two commits after it, up to f328171, change `tracker.md` only. Deploys: push to `main` deploys to production. CI runs audit, lint, typecheck, unit, build and budget on every push (`.github/workflows/ci.yml`); it has run green on main (T-061, `tracker.md` 2026-12-18). It does not run security or browser tests.

## Open blockers (owner)
See [SHIP_READINESS](SHIP_READINESS.md). Top three: lawful carriage and rider checks (R-011, R-017), support contacts and domain (T-013), uptime and alert monitoring (T-015).

## Last sync
2026-12-20, full build of this suite at f328171. `python3 tools/docs_check.py`: 31 documents, 0 errors, 0 warnings (RAN; negative test with a planted broken link, unknown ID, missing path and placeholder caught 4 errors). Next sync trigger: any commit that changes a count above.

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue from a full build |
