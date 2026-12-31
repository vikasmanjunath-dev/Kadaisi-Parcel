# KP-PRIV Data, privacy and security
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: security reviewer, lawyer, owner   Answers: Which personal data do we hold, where does it flow, how long is it kept, and who can read it?
Classification: confidential
Source of truth: `supabase/migrations/`, `src/pages/site/` (privacy and terms pages), `public/_headers`
Current as of: f328171, 2026-12-20

This is an engineering description, not legal advice. Compliance with the DPDP Act 2023 or any other law is NOT VERIFIED [UNKNOWN: legal review -> owner, OQ-01].

## Data inventory
| Data | Table and column | Who can read it | Kept | Why |
| --- | --- | --- | --- | --- |
| Name, area, vehicle type, tags, bio, photo | `profiles` | any signed-in user for riders; own row | until account deletion | rider cards |
| Email, phone, vehicle plate | `private_contacts` | owner of the row; the other party after acceptance, via `get_contact`, only fields they chose to share | until deletion | contact handover |
| Pickup and drop address, receiver name and phone | `shipment_contacts` | customer, assigned rider, and the rider keeps access after delivery (F-14) | with the parcel | delivery |
| Pickup and drop area and coordinates (area centres) | `shipments` | customer, assigned rider, riders with a pending request | with the parcel | pricing |
| Delivery code and tries | `shipment_secrets` | customer only | with the parcel | proof of delivery |
| Rider position and heartbeat | `presence` | the rider; customers while active and not hidden | latest only, removed on off duty or deletion | live map |
| Blocks, reports | `blocks`, `reports` | the person who made them | until deletion | safety |
| Enquiries: topic, name, phone, email, message | `enquiries` | operator only | no expiry (D-007, R-014) | contact forms |
| Browser errors: scrubbed message, path, version | `client_errors` | operator only | 30 days | fault finding |
| Passwords | Supabase Auth | nobody; hashed by the service | until deletion | sign-in |
| Map tile requests | OpenStreetMap servers | OSM | n/a | the browser sends the visitor's IP to the tile host |

Not collected: payment data, government IDs, health data, analytics, advertising cookies [UNKNOWN: any analytics script -> builder; CSP `script-src 'self'` allows none].

## Data flow and trust boundaries
```mermaid
flowchart LR
  B[Browser: untrusted] -->|TLS, JWT| F[Postgres functions and RLS: trust boundary]
  F --> T[(Tables)]
  B -->|tile requests| O[OpenStreetMap: third party]
  Op[Operator with DB URL] --> T
```
Reading: the only crossing into trusted code is a function call or an RLS-filtered read.

## Controls
| Control | Where | Evidence |
| --- | --- | --- |
| RLS on all 13 tables; clients read only, write through functions | init migration privileges | READ; DB `rls.test.ts` RECORDED |
| Contacts after acceptance only; ended at delivery | `get_contact`, `advance_shipment` | DB tests RECORDED |
| Delivery code from a cryptographic source, checked server-side, 5 tries | `20261130000000`, `advance_shipment` | READ |
| Location only with consent, hidden by ghost mode, stale after 3 minutes | `set_presence`, policy | READ |
| CSP default-src self, no inline script, frame-ancestors none, HSTS, nosniff | `public/_headers`, `vercel.json` | RAN: both files equal 2026-12-20; `headers.test.ts` |
| Error log scrubbed of emails, tokens, link queries, numbers | `log_client_error` | DB test RECORDED |
| CSV export neutralises formulas | `parcelsCsv` | `unit/domain.test.ts` |
| Secrets: only the anon key in the build; `.env.local` ignored; seed never loaded to hosted | `README.md`, `SECURITY.md` | READ |
| Dependency scan | CI `npm audit --omit=dev --audit-level=high`; Dependabot weekly | `ci.yml`, `.github/dependabot.yml` |

## Consent, access, correction and deletion
Consent: riders give location consent through `give_consent` before going on duty. Access and correction: a user edits profile and contact sharing in the app; email and role cannot be edited in the app [UNKNOWN: how a user changes email -> builder]. Deletion: `delete_account()` removes profile, contacts, presence, blocks, reports and own parcels by cascade, and is refused while a parcel is on the way. Enquiries: removed on request by `scripts/ops/delete-enquiries.sql` (the privacy page promises this). Data export other than the parcel CSV: not built.

## Residual risks and who accepted them
| Risk | Decision |
| --- | --- |
| Enquiries kept with no expiry (R-014) | accepted by owner 2026-12-01 (D-007), revisit at legal review |
| Anyone holding a tracking number sees status, areas and times (TH-04) | accepted by design, not yet recorded as an owner decision [UNKNOWN: owner acceptance -> owner] |
| Email confirmation off, so contacts are unverified (R-019) | owner choice 2026-12-03, until SMTP exists |
| Rider identity unchecked (R-017) | open |
| Assigned rider can read addresses and receiver phone after delivery, against the site's "contact details disappear" (F-14, TH-13) | open: owner decision [UNKNOWN: accept, or restrict the policy by migration -> owner] |
| Photos stored inline in profile rows | design choice in README |

## Privacy page against the database (READ 2026-12-20)
The privacy text (`src/content/site.ts:110-117`) matches the database on: fields collected, location only with consent and rounded (4 decimals, about 11 m; the page says about 10 m), the 3-minute pin expiry, tracking-number visibility, enquiries kept after account deletion, error reports scrubbed and deleted after 30 days, rider name detached from past deliveries, deletion waiting while a parcel is in transit. The only conflict is the "contact details disappear" wording elsewhere on the site (F-14, CL-13). The page says no IP address is stored with an error report; the hosting platforms may keep access logs [UNKNOWN: platform log retention -> owner].

## Known limits
No penetration test, no independent review. Hosted database settings (backups, region retention) are not visible from the repository. Supabase region is Tokyo (D-006): cross-border transfer implications are [UNKNOWN: legal view -> owner].

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
