# KP-INC Incident response, backup and restore
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: operator, owner   Answers: Who does what when something breaks, and can we restore?
Classification: internal
Source of truth: root `RUNBOOK.md` "Backup and restore", `SECURITY.md`
Current as of: f328171, 2026-12-20

## Roles
Incident lead and operator: project owner [UNKNOWN: a named backup person -> owner]. Security reports arrive through GitHub private vulnerability reporting (`SECURITY.md`).

## Severity
| Level | Meaning | First action |
| --- | --- | --- |
| S1 | Personal data exposed, or booking down for all | Stop the cause (promote previous deploy or disable the function), then assess |
| S2 | A parcel stuck, delivery code locked, one function failing | Operator script ([RUNBOOK](RUNBOOK.md)) |
| S3 | Visual or copy fault | Normal fix |

## Steps for S1
1. Contain: promote the previous Vercel deployment, or revoke the affected grant by migration.
2. Preserve: note time and commit from `/version.txt`; do not delete rows.
3. Assess: which tables and which users. Use `shipment_events` and Supabase logs.
4. Notify: affected users and any authority the law requires [UNKNOWN: breach-notice duty and deadline -> lawyer, OQ-01].
5. Fix, test, record in `LOG.md` and `BUGS.md`; add a regression test.

## Backup and restore
Dump: `npx --no-install supabase db dump --linked -f schema.sql`, then with `--data-only` for data. Dumps hold personal data: keep off the repo and shared drives, delete after the drill. Drill result: 2026-12-19, local stack, `pg_dump -Fc` then `pg_restore`; shipments, profiles, shipment_events and auth.users counts equal and `track()` answered "delivered" (root `RUNBOOK.md`, RECORDED). Hosted backups and point-in-time recovery: UNKNOWN (OQ-06). Next drill: [UNKNOWN: date -> owner]; proposed monthly while in trial.

## Drill log
| Date | Scope | Result | Evidence |
| --- | --- | --- | --- |
| 2026-12-19 | local restore of a dump | counts equal, `track()` works | root `RUNBOOK.md` |

## Known limits
No incident has been handled by this process. RPO 24 h and RTO 4 h (NFR-07) are not proven for the hosted database.

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
