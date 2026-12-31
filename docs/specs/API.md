# KP-API Database interface
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: builder, tester, security reviewer   Answers: Which functions and tables may a client call, with what, and what can fail?
Classification: internal
Source of truth: `supabase/migrations/*.sql`, `src/lib/api.ts`
Current as of: f328171, 2026-12-20

Base: Supabase REST and RPC at `VITE_SUPABASE_URL`. Auth: Supabase Auth JWT; "anon" means no sign-in. Versioning: none; the database is forward-only and the old site keeps working on a new database (RUNBOOK). All functions are `security definer`. Errors are readable text raised by the function and mapped in `src/lib/errors.ts`. Idempotency: only `create_shipment` has a key. Next free: API-25.

## Functions
| ID | Function and arguments | Caller | Returns | Failures (message) | Limits |
| --- | --- | --- | --- | --- | --- |
| API-01 | `quote_paise(plat, plng, dlat, dlng, weight, service)` | anon, signed in | integer paise | out of area | none |
| API-02 | `track(code)` | anon, signed in | json: awb, status, areas, service, events; null if unknown | none | none (R-003 covers enquiries only) |
| API-03 | `submit_enquiry(topic, name, phone, email, message)` | anon, signed in | void | "Too many messages. Please try again later" | 3 per phone and 200 overall per hour |
| API-04 | `log_client_error(message, path, version)` | anon, signed in | void, silent drops | none | 100 per hour overall, 30-day purge |
| API-05 | `create_shipment(pickup_area, pickup_address, pickup_lat, pickup_lng, drop_area, drop_address, drop_lat, drop_lng, receiver_name, receiver_phone, weight_kg, service, request_key default null)` | customer | shipment uuid | "Only customers can book", "Outside the service area", "Booking limit reached. Try again later" | 20 per customer per hour |
| API-06 | `cancel_shipment(shipment)` | owning customer | void | "This shipment can no longer be cancelled" | allowed in booked or accepted |
| API-07 | `request_pickup(shipment, rider)` | customer | request uuid | "You cannot request yourself", "Shipment is not open for pickup", "Rider is not available", "Already requested", "This rider declined recently. Try again after 24 hours", "Request limit reached. Try again later" | 20 per hour |
| API-08 | `respond_request(request, accept)` | the rider | void; accepting assigns the parcel and cancels the other pending requests for it | "Request is no longer pending", "Shipment is no longer open" | |
| API-09 | `cancel_request(request)` | customer (pending) or either party (accepted) | void | "Nothing to cancel", "Use decline instead", "The parcel is already on its way" | releasing an accepted request returns the parcel to `booked` |
| API-10 | `advance_shipment(shipment, next_status, code default null)` | assigned rider | text `ok`, `wrong_code`, `locked` | "Not your job", "Illegal status change from X to Y" | 5 wrong codes lock |
| API-11 | `get_contact(other)` | party to an accepted request | json phone, email (each only if shared); null otherwise | none (null) | |
| API-12 | `give_consent()` | rider | void | | |
| API-13 | `set_presence(lat, lng, ghost default false)` | rider with consent | boolean: false when the position is outside the service area, and then the stored position is removed; coordinates are rounded to 4 decimals, about 11 m | "Only riders who gave consent can share location" | every 30 s from client |
| API-14 | `go_off_duty()` | rider | void | | |
| API-15 | `block_user(other)` (also cancels pending and accepted requests between the two, returning an accepted, not yet picked-up parcel to `booked`), API-16 `unblock_user(other)`, API-17 `my_blocks()` | signed in | void, void, rows id and name | | |
| API-18 | `report_user(other, reason, details default '')` | signed in | void | "You cannot report yourself", "Report limit reached" | 10 per hour; reasons spam, abuse, safety, fraud, other |
| API-19 | `delete_account()` | signed in | void | "Not signed in", "A parcel is still on the way. Delete your account after delivery" | a rider's accepted, not yet picked-up parcels return to `booked` first; the rest is removed by cascade |
| API-20 | `my_pending_shipments()` | signed in (read-rule helper) | uuid set | | D-013 |

Helpers `is_blocked`, `my_role`, `related_to_me`, `can_see_shipment` are granted to signed-in users because row-level policies call them with the caller's rights; clients have no reason to call them directly.

## Tables clients may read (all under RLS, signed in only except `app_config`)
| ID | Table | Who sees which rows |
| --- | --- | --- |
| API-21 | `app_config` | everyone (service box) |
| API-22 | `profiles`, `presence` | per policies in init:382-388: riders visible to customers if active, not ghost, not blocked; own row always |
| API-23 | `shipments`, `shipment_events`, `pickup_requests` | own, assigned, or pending-request parcels (`20261215000000`) |
| API-24 | `shipment_contacts`, `shipment_secrets`, `private_contacts`, `blocks`, `reports` | owner of the row only; contacts and secrets: customer and the assigned rider as the policies state, secrets customer only |

Writable directly: `profiles` columns full_name, area, vehicle_type, tags, bio, photo; `private_contacts` columns phone, share_phone, share_email. Nothing else.

## Realtime
Publication `supabase_realtime` carries `shipments`, `pickup_requests`, `presence`.

## Known limits
Signatures were read from migrations on 2026-12-20; not exercised today. Rate limits count rows in the last hour, not a sliding token bucket. `track()` has no rate limit and answers anyone who holds a number (see TH-04).

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
