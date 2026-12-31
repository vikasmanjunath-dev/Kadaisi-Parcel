# KP-FRD Functional requirements
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: builder, tester   Answers: What shall the system do, and how far is each requirement proven?
Classification: internal
Source of truth: `supabase/migrations/`, `src/lib/domain.ts`, `src/main.tsx`, `tests/`
Current as of: f328171, 2026-12-20, unit and component 511/511 (RAN); security and browser tests RECORDED 2026-12-20, not re-run

Status uses the words in [GLOSSARY](../GLOSSARY.md). "DB" means `tests/security/*` against a real local database. "E2E" means `tests/e2e/*` in a real browser. Both are RECORDED as passing in `tracker.md` (2026-12-20: 52 database tests; 281 browser tests passed, 0 failed, on release 7a6f134), not re-run by this build. No row is Verified: no row has a fresh-context review and an owner sign-off, and real Safari or iPhone use is not done (KR2.4). Priority is MoSCoW. Next free: FR-24, BRULE-15.

## Requirements
| ID | Pri | The system shall | Fit criterion | Status | Evidence | Gap |
| --- | --- | --- | --- | --- | --- | --- |
| FR-01 | M | Serve a public site: home, 24 pages, tracking, sign-in pages | Every route in `src/main.tsx:19-103` opens; every internal link resolves; sitemap lists them | Unit-tested | `tests/unit/links.test.ts`, `sitemap.test.ts`; E2E `site.spec.ts` | Real devices |
| FR-02 | M | Let a person sign up as customer or rider with a 10-digit phone; a rider also gives a vehicle | Rider without vehicle is refused (`handle_new_user`, init:149-160); plate stored in capitals | Unit-tested | `component/signup.test.tsx`; DB `rls.test.ts` | Email confirmation is off (R-019) |
| FR-03 | M | Sign in, request a reset link, set a new password | Wrong password shows a reason; reset page sets a new one | Unit-tested | `component/auth.test.tsx`, `reset.test.tsx` | Reset email needs the hosted SMTP (OQ-04) |
| FR-04 | M | Quote a fare for any signed-in or anonymous visitor | Server `quote_paise` equals client `quotePaise` for all speeds | Unit-tested | `unit/fare-sync.test.ts` (19), `domain.test.ts`; DB | Road distance is 1.3 x straight line, an estimate |
| FR-05 | M | Book a parcel as a customer inside the service area | BRULE-01 to BRULE-05; returns AWB, writes secret code, event `booked`; same retry key books once | Unit-tested | `component/book.test.tsx` (17); DB `booking-key.test.ts`, `rls.test.ts` | Pickup point is the area centre, not a street (README "Not built") |
| FR-06 | M | Track a parcel by AWB without signing in | Page shows status and events only; no name, phone, address or code | Unit-tested | `track()` init:227-232; DB `rls.test.ts:45`; E2E `pages.spec.ts` | Areas and status visible to anyone holding the number (blueprint STRIDE) |
| FR-07 | M | Let a rider go on duty with consent, optionally hidden (ghost), and send a heartbeat every 30 s | Position stored once per rider; active if heartbeat under 3 min; refuses without consent | Unit-tested | `component/session.test.tsx`; DB `rls.test.ts` | Location only while the app is open (README "Not built") |
| FR-08 | M | Show customers live riders on a list and map, with filters; cluster pins below zoom 13 | Ghost, stale and blocked riders absent; filter by vehicle, area, tag | Unit-tested | `component/find.test.tsx`, `region.test.tsx`; `unit/domain.test.ts`; policy init:387 | Map tiles are public OSM (R-008) |
| FR-09 | M | Let a customer request a pickup from an available rider | BRULE-04, BRULE-10; one open request per parcel and rider | Unit-tested | DB `multiuser.test.ts`; `component/actions.test.tsx` | |
| FR-10 | M | Let a rider accept or decline; a customer cancel a pending request; either release an accepted one before pickup | Transitions follow `TRANSITIONS` in `domain.ts`; accept assigns the parcel | Unit-tested | `unit/domain.test.ts`; DB `multiuser.test.ts` | After pickup only the operator cancels (RUNBOOK) |
| FR-11 | M | Let the assigned rider move a parcel accepted, picked up, in transit, delivered; delivery needs the code | BRULE-08, BRULE-11; 5 wrong codes lock; result `ok`, `wrong_code` or `locked` | Unit-tested | `component/actions.test.tsx`; DB `rls.test.ts`, `ops.test.ts` | Unlock is operator-only |
| FR-12 | M | Release phone and exact addresses only to the customer and the assigned rider after acceptance | BRULE-07, BRULE-14; ended at delivery | Unit-tested | `get_contact` init:291; DB `rls.test.ts` | After delivery the rider can still read addresses and receiver phone (F-14). Seen working on a device: not claimed |
| FR-13 | M | Let a user block, unblock, list blocks and report another user | BRULE-09; 10 reports per hour | Unit-tested | `component/profile.test.tsx`; DB `rls.test.ts` | No admin screen to act on reports (R-016) |
| FR-14 | M | Let a user delete their account, refused while a parcel is on the way | Own rows removed by cascade; a rider's accepted but not picked-up parcels return to booked first | Unit-tested | `delete_account` init:354; DB `rls.test.ts` | Enquiries are kept (D-007) |
| FR-15 | S | Accept enquiries from the contact forms | 3 per phone per hour, 200 per hour overall | Unit-tested | `component/enquiry.test.tsx`; DB `rls.test.ts:195` | No alert when one arrives (R-005) |
| FR-16 | S | Record browser errors without personal data | Emails, tokens, link queries, phone and long numbers replaced; 100 per hour; 30-day purge | Unit-tested | `unit/report.test.ts`; DB `rls.test.ts` | Alerts not built (T-015) |
| FR-17 | S | Show a customer their parcels with search, "show more", and a CSV export; show a rider today and 7-day totals in Chennai time | Export guards formulas; totals do not depend on list length | Unit-tested | `unit/totals.test.ts`, `component/dashboard.test.tsx` | 200+ jobs simulated only in part (`AUDIT.md` B5) |
| FR-18 | S | Offer on a parcel page: share link, print label, text the receiver, book again, cancel | Label has no receiver phone | Unit-tested | `component/detail.test.tsx`; E2E `polish.spec.ts` | |
| FR-19 | S | Install as an app and show a plain offline message | Service worker precaches 32 entries; 3D files excluded | Built | build output RAN 2026-12-20; E2E offline test | Seen working on phone: no |
| FR-20 | S | Draw the home background as a 3D road (desktop), film layers (no-chip fallback), SVG map (phone); `/world` scenes | Gates in README "Look"; reduced motion disables camera moves | Unit-tested | `unit/flight.test.ts`, `scenes.test.ts`, `world.test.ts`, `phoneMap.test.ts`; E2E `world.spec.ts` | Real mid-range phone graphics not measured (CL-06) |
| FR-21 | S | Provide operator scripts: review, unlock code, close delivered, cancel stuck, delete enquiries | Tested on local data | Unit-tested | DB `ops.test.ts`; `unit/scripts.test.ts` | Needs a database URL; no screen |
| FR-22 | S | Let users edit profile (name, area, vehicle, tags, bio, photo up to 60,000 characters) and contact sharing | Phone and sharing editable; email and role not | Unit-tested | `component/profile.test.tsx`; grants init:405-406 | |
| FR-23 | M | Offer light, dark and system themes; meet WCAG AA contrast | 0 serious or critical axe violations | Unit-tested | `component/axe.test.tsx`; E2E `a11y.spec.ts` | Manual screen-reader pass: not done |

## Business rules
| ID | Rule | Enforced at |
| --- | --- | --- |
| BRULE-01 | Only customers book; only riders go on duty or carry | `create_shipment`, `set_presence` |
| BRULE-02 | Pickup and drop must fall inside the service box in `app_config` | `in_area`, init:134 |
| BRULE-03 | Weight above 0 and at most 30 kg | `shipments` check |
| BRULE-04 | Per hour: 20 bookings, 20 pickup requests, 10 reports per user | functions |
| BRULE-05 | Fare = base + km x rate + 1,500 paise per whole kg after the first, rounded to a rupee; both sides use the same numbers | `quote_paise`, `farePaise` |
| BRULE-06 | Only riders publish a location; customers see it only if not ghost, heartbeat under 3 min and not blocked | policy init:387 |
| BRULE-07 | A connection ends when the parcel is delivered: `get_contact` then returns nothing. Not met for the parcel's addresses and the receiver's name and phone (`shipment_contacts`), which the assigned rider can still read after delivery: policy `read` on `shipment_contacts` has no status condition (F-14) | `advance_shipment`, policy init:391 |
| BRULE-08 | Delivery needs the 4-digit code; 5 wrong tries lock it | `advance_shipment` |
| BRULE-09 | A picked-up parcel stays assigned through a block; account deletion waits for delivery | `block_user`, `delete_account` |
| BRULE-10 | After a decline, the same customer cannot request that rider for 24 hours | `request_pickup` |
| BRULE-11 | Status order is fixed; only the assigned rider moves it | `advance_shipment` |
| BRULE-12 | Enquiries: 3 per phone and 200 total per hour | `submit_enquiry` |
| BRULE-13 | Phone: 10 digits starting 6 to 9. Plate: `AA00A0000` pattern. AWB: `KP` plus 10 digits | checks and `domain.ts` |
| BRULE-14 | Phone is shared by default, email is not | `private_contacts` defaults |

## Known limits
Fit criteria were read from code and tests, not from a written owner brief. Tests named here exist; only the 511 unit and component tests were run today.

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
