# KP-DATA Data model
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: builder, reviewer, operator   Answers: Which tables exist, how do they relate, and how long is each kept?
Classification: internal
Source of truth: `supabase/migrations/` (7 files)
Current as of: f328171, 2026-12-20

```mermaid
erDiagram
  profiles ||--|| private_contacts : has
  profiles ||--o| presence : "rider position"
  profiles ||--o{ shipments : "books or carries"
  shipments ||--|| shipment_contacts : has
  shipments ||--|| shipment_secrets : code
  shipments ||--o{ shipment_events : log
  shipments ||--o{ pickup_requests : receives
  profiles ||--o{ blocks : makes
  profiles ||--o{ reports : files
```
Not shown: `app_config`, `enquiries`, `client_errors` (no relations). Reading: everything about a person hangs off `profiles`, which cascades from `auth.users`.

| Table | Key columns and checks | Lifecycle |
| --- | --- | --- |
| `app_config` | one row; service box min and max lat and lng | changed by migration or SQL; must match `VITE_AREA_BOUNDS` |
| `profiles` | role customer or rider; name 2 to 60; area at most 40; vehicle bike, auto, van, truck; up to 8 tags; bio at most 240; photo a `data:image/` string up to 60,000 characters; `consented_at` | deleted with the account |
| `private_contacts` | email; phone `^[6-9][0-9]{9}$`; vehicle plate unique; `share_phone` default true; `share_email` default false | deleted with the account |
| `presence` | one latest position per rider, `ghost`, `heartbeat_at` | overwritten each heartbeat; removed on off duty and with the account; no history |
| `shipments` | AWB unique; customer; rider; areas 1 to 40 chars without control characters (since `20261220000000`); lat and lng; weight above 0 up to 30; service; `price_paise`; status; `request_key` unique per customer when set | kept; deleted with the customer account; rider link set to null if rider is deleted |
| `shipment_contacts` | addresses 5 to 200 chars, receiver name 2 to 60, receiver phone | with the parcel |
| `shipment_secrets` | 4-digit `otp`, `attempts` | with the parcel |
| `shipment_events` | status and time, append-only by function | with the parcel |
| `pickup_requests` | pending, accepted, declined, cancelled, completed; unique open request per parcel and rider | with the parcel |
| `blocks`, `reports` | blocker and blocked; reporter, reason, details at most 500 | with either account |
| `enquiries` | topic, name, phone, email, message | kept with no expiry (D-007, R-014); removed on request by `scripts/ops/delete-enquiries.sql` |
| `client_errors` | message at most 300 chars after scrubbing, path at most 120, version at most 40 | 30 days, daily `pg_cron` job `client-errors-retention` at 03:17 |

Migrations: `20261129000000_init`, `20261129000100_enquiries`, `20261130000000_secure_delivery_code`, `20261210000000_booking_key`, `20261210000100_client_errors`, `20261215000000_read_rule_speed`, `20261220000000_area_limits`. Never edit an applied file. Seed: `supabase/seed.sql` (local accounts, never loaded into the hosted project).

## Known limits
Photos stored in rows make `profiles` reads larger. Indexes were read, not profiled today. `20261220000000` was applied to production on 2026-12-20 (`tracker.md`).

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
