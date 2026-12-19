# Operator runbook
There is no admin screen. Run these with the database connection string in `DB` (never commit it). Changes are permanent: confirm with the people named in each file first. `KP0000000000` stands for the tracking number.

Daily review (stuck parcels, reports, enquiries):
```bash
psql "$DB" -f scripts/ops/review.sql
```
Unlock a delivery code:
```bash
psql "$DB" -v awb=KP0000000000 -f scripts/ops/unlock-code.sql
```
Mark a parcel delivered that could not be closed:
```bash
psql "$DB" -v awb=KP0000000000 -f scripts/ops/close-delivered.sql
```
Cancel a job the rider cannot finish:
```bash
psql "$DB" -v awb=KP0000000000 -f scripts/ops/cancel-stuck.sql
```
No output after a command means nothing matched. Tested on local data by `tests/security/ops.test.ts`.
Remove someone's enquiries when they ask (the privacy page promises this):
```bash
psql "$DB" -v phone=9000000000 -f scripts/ops/delete-enquiries.sql
```

## Releasing the database changes of 2026-12-10 and 2026-12-15 (booking retry key, error reports, parcel read rule)
Apply the migrations first, then publish the site (`npx supabase db push`, with the project linked). Either order is safe: a new site on the old database still books and its error reports are dropped, and the old site keeps working on the new database.

The read rule (20261215000000) shows each person the same parcels as before, through indexes: at 100,000 parcels the dashboard query went from 2.2 s to 1 ms. To undo it:
```bash
psql "$DB" -c "begin; drop policy read on shipments; create policy read on shipments for select to authenticated using (customer_id = auth.uid() or rider_id = auth.uid() or can_see_shipment(id)); drop function my_pending_shipments(); commit;"
```

Old error reports are deleted by a daily job inside the database. Check it now and then:
```bash
psql "$DB" -c "select j.jobname, j.schedule, d.status, d.start_time from cron.job j left join cron.job_run_details d using (jobid) order by d.start_time desc nulls last limit 3"
```
To switch error reporting off again (the site carries on without it):
```bash
psql "$DB" -c "select cron.unschedule('client-errors-retention'); drop function log_client_error(text, text, text); drop table client_errors;"
```
The booking key needs no rollback: a booking sent without it behaves as before.

## Backup and restore
The dump holds names, phones and addresses: keep it off the repo and off shared drives, and delete it when the drill is over. Run the dump from a machine with Docker running (the Supabase command uses the database's own `pg_dump`).
Dump the live database (schema, then data of `public`):
```bash
npx --no-install supabase db dump --linked -f schema.sql
```
```bash
npx --no-install supabase db dump --linked --data-only -f data.sql
```
Restore drill, to prove a copy comes back whole: on the local stack, `pg_dump -Fc --no-owner --no-acl -n public -n auth` inside the database container, `pg_restore --no-owner --no-acl` into an empty database, then compare row counts. Done on 2026-12-19: shipments, profiles, shipment_events and auth.users counts equal, and `track()` answered "delivered" on the restored copy. The only restore message was "schema public already exists", which is harmless.
What a backup cannot tell you from here: whether the hosting plan keeps its own daily copies or point-in-time recovery. Look in the project's dashboard under Database, Backups, and write the answer here (owner, T-070).
