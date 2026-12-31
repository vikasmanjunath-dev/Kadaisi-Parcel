# KP-REL Release process and checklist
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: builder, operator   Answers: What are the exact steps to cut a release, and what is the fallback?
Classification: internal
Source of truth: `plan.md` (release line), [RUNBOOK](operations/RUNBOOK.md), `README.md` "Deploy"
Current as of: f328171, 2026-12-20

Practice seen in `tracker.md`: the builder prepares, the owner says "Yes, release", then database, push, deploy, live check.

## Checklist
| Step | Command or action | Expected | Done |
| --- | --- | --- | --- |
| 1 | `npm run check` | lint, types, unit and component pass | |
| 2 | local database up, `npm test` | database tests pass | |
| 3 | `npm run build && npm run budget` | JS under 250 KB gzip, CSS under 40 KB | |
| 4 | `npm run test:e2e` | no failures | |
| 5 | Update [STATE](STATE.md), [CHANGELOG](../CHANGELOG.md), `tracker.md` | counts match the runs above | |
| 6 | Owner says "Yes, release" | recorded in `tracker.md` | |
| 7 | `npx supabase db push` (dry run first) | "up to date" after | |
| 8 | Push `main` | CI green; Vercel deploy ready | |
| 9 | Open `/version.txt` | matches the release commit | |
| 10 | Live check: home, `/track/<AWB>`, `/login`, one public page at 320 and 1280 px; back button keeps place | each works | |
| 11 | Record in `tracker.md` and [CHANGELOG](../CHANGELOG.md) | one line with commit and result | |

## Demo script (trial)
Sign up one customer and one rider; rider consents and goes on duty; customer books and requests; rider accepts, picks up, delivers with the code; receiver opens the tracking page. Expected: each status shows in both views and contacts disappear after delivery. [UNKNOWN: demo accounts for hosted environment -> owner; `seed.sql` is local only].

## Fallback
Site: promote the previous Vercel deployment. Database: write a reversing migration or follow the undo SQL in the root `RUNBOOK.md`. Do not edit an applied migration.

## Known limits
Tags: no release tag exists since v0.1.0; the live build is identified by `/version.txt` only (R-022). Steps 2 and 4 are not enforced by CI (F-06).

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
