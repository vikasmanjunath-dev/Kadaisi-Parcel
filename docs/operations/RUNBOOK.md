# KP-RUN Operations runbook
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: operator   Answers: How do I deploy, check, roll back and handle a stuck case?
Classification: internal
Source of truth: `RUNBOOK.md` (root, operator SQL), `README.md` "Deploy", `.github/workflows/ci.yml`
Current as of: f328171, 2026-12-20

The root `RUNBOOK.md` owns the operator SQL, release notes for earlier migrations, and the backup drill. This file adds the routine around it. Use the database URL in `DB` and never commit it. Commands were not run on 2026-12-20 unless marked RAN.

## Daily
```bash
psql "$DB" -f scripts/ops/review.sql
```
Shows stuck parcels, reports and enquiries. No output means nothing matched. Check the error-log purge job weekly with the `cron.job_run_details` query in the root RUNBOOK.

## Deploy
1. Apply database changes first: `npx supabase db push` with the project linked. Never run `seed.sql` on the hosted project.
2. Confirm CI is green on the commit and run the local security and browser suites ([TEST_STRATEGY](../specs/TEST_STRATEGY.md)).
3. Push to `main`; Vercel builds and serves it. CI also runs.
4. Check `https://kadaisi-parcel.vercel.app/version.txt` matches the commit; open home, a public page, `/track/<AWB>` and `/login` at desktop and phone width.
Either order of site and migration is safe for the migrations of 2026-12-10 and 2026-12-15 (root RUNBOOK). Check this per migration before relying on it.

## Roll back
| What | How |
| --- | --- |
| Site | Promote the previous Vercel deployment [A: not drilled] |
| Migration | Forward-only. Write a new migration that reverses it. Specific undo SQL for `20261215000000` and the error log is in the root RUNBOOK |
| Data | Restore from a dump (root RUNBOOK "Backup and restore"); hosted point-in-time recovery: UNKNOWN (OQ-06) |

## Stuck cases
| Case | Script |
| --- | --- |
| Delivery code locked | `psql "$DB" -v awb=KP0000000000 -f scripts/ops/unlock-code.sql` |
| Delivered but not closed | `... -f scripts/ops/close-delivered.sql` |
| Rider cannot finish | `... -f scripts/ops/cancel-stuck.sql` |
| Person asks to delete enquiries | `psql "$DB" -v phone=9000000000 -f scripts/ops/delete-enquiries.sql` |
Changes are permanent: confirm with the people named in each file first.

## Rotate secrets
Anon key: rotate in the Supabase dashboard, update `VITE_SUPABASE_ANON_KEY` in Vercel, redeploy. Database password: rotate in the dashboard, update `DB` for operators. [UNKNOWN: exact dashboard steps and who holds access -> owner]. Never rotate by committing a key.

## Alerts
None exist (R-018, OQ-05). Today the signal is the daily review script and `client_errors`. See [OBSERVABILITY](OBSERVABILITY.md).

## Known limits
No staging environment. Rollback of the site was not drilled. One person operates.

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
