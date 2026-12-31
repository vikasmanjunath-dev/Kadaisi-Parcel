# KP-DECISIONS Decisions, assumptions and open questions
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: owner, builder, reviewer   Answers: Which choice was made, by whom, why, and what is still open?
Classification: internal
Source of truth: `blueprint.md` (D-001 to D-014, A-001 to A-008), `tracker.md`, `README.md` "Decisions made"
Current as of: f328171, 2026-12-20

IDs are kept from the project. Full reasoning stays in `blueprint.md`; this file is the index and the owner queue. Next free: D-015, A-009, OQ-08.

## Decided
| ID | Date | By | Decision | Reversible | Source |
| --- | --- | --- | --- | --- | --- |
| D-001 | before 2026-12-01 | builder | Security headers in `vercel.json` and `public/_headers` | yes | `blueprint.md` |
| D-002 | before 2026-12-01 | builder | CSP allows `*.supabase.co`; a custom database domain must be added | yes | `public/_headers` |
| D-003 | before 2026-12-01 | owner | Product decisions live in `README.md` "Decisions made" | yes | `README.md` |
| D-004 | before 2026-12-01 | owner | Wide film about 21 MB | yes | `blueprint.md` |
| D-005 | before 2026-12-01 | builder | Weak-graphics mode (coarse mesh, no blur) | yes | `README.md` |
| D-006 | 2026-12-03 | owner | Host on Vercel plus Supabase, region Tokyo, not Mumbai | yes (static files move easily) | `blueprint.md` |
| D-007 | 2026-12-01 | owner | Enquiries are not deleted automatically. Revisit at legal review (R-014) | yes | `blueprint.md` |
| D-008 | 2026-12-01 | owner | Home shows the film whole and unlit by the theme | yes | `blueprint.md` |
| D-009 | 2026-12-01 | owner | Home content centred | yes | `blueprint.md` |
| D-010 | 2026-12-01 | owner | Desktop home background is a 3D night road with a film screen at each gate | yes | `blueprint.md` |
| D-011 | 2026-12-01 | owner | No film clips in the 3D world; story acted by 3D people; free assets approved | yes | `blueprint.md` |
| D-012 | 2026-12-10 | builder | Browser errors go to own table `client_errors`, 30-day retention by daily `pg_cron` job | yes (RUNBOOK) | `blueprint.md`, migration `20261210000100` |
| D-013 | 2026-12-15 | builder | Parcels read through indexes via `my_pending_shipments()`; same visibility, 2.2 s to 1 ms at 100k parcels | yes (RUNBOOK) | `blueprint.md`, migration `20261215000000` |
| D-014 | 2026-12-09 | owner | Phones get a pre-drawn SVG map background; the 3D road stays on computers and tablets | yes (phone gate in `FilmBackground`) | `blueprint.md` |

Product decisions carried in `README.md` that matter to specs: only riders publish a location (BRULE-06); a connection ends at delivery (BRULE-07); a picked-up parcel stays assigned through a block (BRULE-09); writes go through database functions (ARCHITECTURE section 9); photos are stored inside the profile row (DATA_MODEL).

## Assumptions
| ID | Assumption | How to falsify | Source |
| --- | --- | --- | --- |
| A-001 | Desktop first, phone ready (partly superseded by D-014) | owner phone check (T-041) | `blueprint.md` |
| A-002 | Hosting as D-006 | owner | `blueprint.md` |
| A-003 | No custom domain yet: sitemap and canonical use the vercel.app host | domain bought | `blueprint.md` |
| A-004 | Nothing is spent or deployed without the owner | owner | `blueprint.md` |
| A-005 | English UI with the film's Tamil lines | user test | `blueprint.md` |
| A-006 | Senders value fixed price and private numbers | 5 sender interviews | `blueprint.md` |
| A-007 | Riders can legally carry goods | legal answer (R-011) | `blueprint.md` |
| A-008 | Riders keep a web app open for location | trial with 3 riders | `blueprint.md` |

## Open questions (owner queue)
| ID | Question | Owner | Blocks | Cost of waiting |
| --- | --- | --- | --- | --- |
| OQ-01 | Is carrying goods by these riders lawful under Tamil Nadu goods-carriage rules? (R-011, T-013) | owner and lawyer | launch | cannot trade lawfully |
| OQ-02 | Are tobacco images in the film allowed in commercial promotion? (R-001) | owner and lawyer | publishing the film | legal exposure |
| OQ-03 | Which support phone and email show on the Support page? (T-013, KR1.3) | owner | launch | contact page is blank |
| OQ-04 | Which custom domain, and which SMTP sender to turn email confirmation on? (T-013, T-035, R-019) | owner | launch | fake sign-ups possible |
| OQ-05 | Which uptime and alert service, if any? (T-015, R-018) | owner | NFR-07 evidence | outages unseen |
| OQ-06 | Does the hosting plan keep daily copies or point-in-time recovery? (T-070) | owner | NFR-07 (RPO 24 h) | restore promise unproven |
| OQ-07 | Who checks rider identity and permits? (R-017) | owner | trial with real riders | safety and legal risk |

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue; indexed D-001 to D-014 from `blueprint.md` |
