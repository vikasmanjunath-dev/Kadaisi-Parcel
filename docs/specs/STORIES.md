# KP-STORIES User stories and acceptance criteria
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: builder, tester, owner   Answers: What does each user need, and when is the story done?
Classification: internal
Source of truth: [FRD](FRD.md), `tests/component`, `tests/e2e`
Current as of: f328171, 2026-12-20

Next free: US-14, AC-25. Status follows the FRD row it points to; this file does not repeat status.

## EPIC-01 Sending a parcel
| ID | Story | Acceptance (Given, When, Then) | FR |
| --- | --- | --- | --- |
| US-01 | As a sender I see a fare before I book | AC-01 Given two areas and a weight, when I choose a speed, then the price in rupees shows and matches what the booking charges | FR-04 |
| US-02 | As a sender I book a parcel | AC-02 Given I am signed in as a customer and the addresses are in Chennai, when I submit, then I land on the parcel page with a tracking number. AC-03 Given the weight is 0 or over 30, then the form refuses with a reason. AC-04 Given I send the same form twice, then one parcel exists | FR-05 |
| US-03 | As a sender I ask a nearby rider | AC-05 Given a rider is on duty and not hidden, when I request pickup, then the rider sees it. AC-06 Given the rider declined in the last 24 hours, then I am told to try later | FR-08, FR-09 |
| US-04 | As a sender I see where my parcel is | AC-07 Given my tracking number, when I open the tracking page, then I see status and times and no personal details | FR-06 |
| US-05 | As a sender I keep my number private | AC-08 Given no rider has accepted, then no phone or address of mine is readable by any rider. AC-09 Given the parcel is delivered, then the rider can no longer read my phone or email. AC-24 (PROPOSED, fails today, F-14) Given the parcel is delivered, then the rider can no longer read the addresses or the receiver's phone | FR-12 |

## EPIC-02 Carrying a parcel
| ID | Story | Acceptance | FR |
| --- | --- | --- | --- |
| US-06 | As a rider I go on duty with consent and can hide | AC-10 Given I have not consented, when I go on duty, then it is refused. AC-11 Given ghost mode, then customers do not see me | FR-07 |
| US-07 | As a rider I accept or decline | AC-12 Given a pending request, when I accept, then the parcel is mine and contacts open. AC-13 When I decline, then the sender cannot ask me again for 24 hours | FR-10 |
| US-08 | As a rider I close a delivery with the receiver's code | AC-14 Given the right code, when I mark delivered, then status is delivered. AC-15 Given 5 wrong codes, then it locks and I am told to ask support | FR-11 |
| US-09 | As a rider I see what I earned in fares today and this week | AC-16 Given deliveries, then counts and fares are totalled in Chennai time | FR-17 |

## EPIC-03 Safety and account
| ID | Story | Acceptance | FR |
| --- | --- | --- | --- |
| US-10 | As a user I block or report someone | AC-17 Given a block, then I no longer see them. AC-18 Given 10 reports in an hour, then the next is refused | FR-13 |
| US-11 | As a user I delete my account | AC-19 Given a parcel is on the way, then deletion is refused with the reason. AC-20 Otherwise my own rows are removed | FR-14 |

## EPIC-04 Visitors and operator
| ID | Story | Acceptance | FR |
| --- | --- | --- | --- |
| US-12 | As a visitor I read about services and send an enquiry | AC-21 Given a Planned service, then there is an enquiry form and no price. AC-22 Given a fourth enquiry from one phone in an hour, then it is refused | FR-01, FR-15 |
| US-13 | As the operator I unlock a code or cancel a stuck job | AC-23 Given a tracking number and a database URL, when I run the script, then only that parcel changes | FR-21 |

## Known limits
Acceptance criteria were written from code and tests, not agreed with the owner. They are PROPOSED until the owner approves the set. Mapping of each AC to a test is in [TRACEABILITY](TRACEABILITY.md).

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
