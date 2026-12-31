# KP-BRD Business requirements
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: owner, investor, lawyer   Answers: Why does this product exist, for whom, and how is success measured?
Classification: internal
Source of truth: `goals.md`, `MARKET.md`, `blueprint.md`
Current as of: f328171, 2026-12-20

## 1 Purpose and problem
Sending one parcel across Chennai means calls, haggling and sharing your phone number (A-006). Kadaisi Parcel gives a fixed price, a private number until a rider accepts, and a code that proves delivery. The public site is told through the owner's film.

## 2 Objectives
| ID | Objective | Measure (KR in `goals.md`) | State |
| --- | --- | --- | --- |
| BR-01 | Be live and lawful | KR1.1 hosting, KR1.2 legal answer, KR1.3 support contacts | Partly: live on vercel.app; legal and contacts open (OQ-01, OQ-03) |
| BR-02 | Keep quality high | KR2.1 Lighthouse, KR2.2 axe, KR2.3 JS budget, KR2.4 real devices | Partly: KR2.3 109.1 KB RAN 2026-12-20; KR2.4 not done |
| BR-03 | Prove use | KR3.1 30 delivered parcels in 4 weeks, KR3.2 10 riders on duty | NOT MEASURED: no trial yet |
| BR-04 | Protect people | Guardrail: 0 contact details visible before acceptance | Unit-tested and database-tested (see [TRACEABILITY](TRACEABILITY.md)); not re-run today |

North Star: parcels delivered and closed with the receiver's code, per week. Inputs: bookings, riders on duty, accept rate, minutes to accept. `NOT MEASURED`.

## 3 Scope
In: public website, sign-up for customer and rider, booking, tracking, pickup requests, code handover, rider duty and map, block and report, account deletion, enquiry forms, operator SQL scripts.
Out now (Won't): online payment (the Terms page says the fare is fixed at booking and paid in person), native apps, admin screen, push or SMS, address search, services marked Planned (heavy goods, house shifting, freight, warehousing, API, cash on delivery, insurance).
Later: enquiry alerts, paid map tiles, custom domain.

## 4 Stakeholders and personas
| Persona | Needs | Source |
| --- | --- | --- |
| Sender: consumer or small shop (100 to 200 at start, A) | Fixed price, private number, proof of delivery | `goals.md` |
| Rider with own vehicle | Jobs, a clear accept or decline, a code check at the door | `goals.md` |
| Receiver (no account) | Know the parcel is coming; share a code only on receipt | `goals.md` |
| Owner / operator | Review stuck parcels, reports, enquiries without an admin screen | `RUNBOOK.md` |

## 5 Principles (not traded away)
Contacts only after a rider accepts. Every rule enforced in the database, not the browser. Delivery closes only with the code. Honest limits: no claim without evidence ([NOT_MEASURED](../NOT_MEASURED.md)).

## 6 Assumptions, constraints, dependencies
Assumptions: [DECISIONS](../DECISIONS.md) A-001 to A-008. Constraints: nothing is spent or deployed without the owner (A-004); open-source and free assets where possible (D-011); OpenStreetMap tiles are for light use only (R-008). Dependencies: Supabase, Vercel, OpenStreetMap, legal answer.

## 7 Risks (top, full list in `blueprint.md`)
R-011 goods-carriage rule (4x5), R-017 rider identity unchecked (4x5), R-001 tobacco imagery (3x5), R-018 no monitoring (4x3), R-019 email confirmation off (3x3). Kill or pivot: no lawful way to carry goods with available riders; no permitted way to publish the film; under 10 deliveries 4 weeks after launch.

## Known limits
No market sizing or revenue model exists in the repository. [UNKNOWN: pricing margin, rider payout -> owner]. Fares are customer prices; rider payment is not modelled (no payment feature).

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue from `goals.md` and `blueprint.md` |
