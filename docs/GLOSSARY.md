# KP-GLOSSARY Terms, statuses and ID prefixes
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: anyone new   Answers: What does this word or ID mean?
Classification: public
Source of truth: `blueprint.md` glossary, `src/lib/domain.ts`
Current as of: f328171, 2026-12-20

## Terms
| Term | Meaning |
| --- | --- |
| AWB | Tracking number: `KP` plus 10 digits (`validAwb`, `src/lib/domain.ts`) |
| Delivery code, OTP | 4-digit code the customer holds; the receiver tells it to the rider; 5 wrong tries lock it |
| Customer, sender | Account that books parcels |
| Rider | Account with a vehicle that carries parcels; may go on duty |
| Receiver | Person who gets the parcel; has no account |
| On duty, live | Rider position sent within the last 3 minutes and not in ghost mode |
| Ghost mode | Rider is on duty but hidden from the map |
| RLS | Row-level security in Postgres |
| RPC | Database function called through Supabase |
| Paise | 1/100 rupee. All prices are stored as integer paise |
| Area | One of 10 named Chennai districts in `src/lib/config.ts` |
| Film, 3D road | The owner's 60-second film as background; the 3D road is the desktop home scene |
| Planned (service) | Listed on the site with an enquiry form, no price, not bookable |

## Status words (use these only)
Built, Partly, Not done, Unit-tested, Seen working, Verified, NOT VERIFIED, NOT MEASURED, PROPOSED, PROVISIONAL, Withdrawn. Meanings and what each may claim:

| Word | Means | May claim |
| --- | --- | --- |
| Built | Code exists and compiles | That it exists |
| Partly | Some of the fit criterion works | What works |
| Not done | No code | Nothing |
| Unit-tested | An automated test passes | The unit behaves as tested |
| Seen working | A person ran it on the target environment | It worked in that run |
| Verified | Tested, reviewed in fresh context, seen working, with evidence path | Requirement met on stated scope |
| NOT VERIFIED | Written, nobody checked | Nothing beyond the text |
| NOT MEASURED | A number is needed and none exists | No quantitative claim |
| PROPOSED | Waits for approval | Nothing is committed |
| PROVISIONAL | Placeholder | Must be replaced before release |
| Withdrawn | Dropped on purpose; ID stays reserved | |

"Built" never means works on a real phone or in production.

Evidence tags: READ (read in code or config), RAN (command run, output seen), RECORDED (quoted from an earlier log, not re-run).

## ID prefixes
| Prefix | Meaning | Where | Origin |
| --- | --- | --- | --- |
| BR | Business objective | [BRD](specs/BRD.md) | new |
| KR | Key result | `goals.md` | project |
| FR | Functional requirement | [FRD](specs/FRD.md) | new |
| NFR | Non-functional requirement (was N1-N9) | [NFR](specs/NFR.md) | project, renamed |
| BRULE | Business rule | FRD | new |
| US, AC | Story, acceptance criterion | [STORIES](specs/STORIES.md) | new |
| API | Database function or table interface | [API](specs/API.md) | new |
| D | Decision | [DECISIONS](DECISIONS.md) | project |
| A | Assumption | DECISIONS | project |
| OQ | Open question | DECISIONS | new |
| R | Risk | `blueprint.md` | project |
| TH | Threat | [THREAT_MODEL](security/THREAT_MODEL.md) | new |
| CL | Claim | [NOT_MEASURED](NOT_MEASURED.md) | new |
| T | Task | `tracker.md` | project |
| M | Milestone M0-M6 | `plan.md` | project |
| B | Bug | `BUGS.md` | project |
| E, P, K, D1... | Audit item | `AUDIT.md` | project |
| F | Finding from this documentation build | [AUDIT_2026-12-20](reports/AUDIT_2026-12-20.md) | new |

Each register states its next free number. IDs are never reused.

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
