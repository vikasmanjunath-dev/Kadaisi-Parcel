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
