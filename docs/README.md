# KP-README Documentation suite index
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: owner, builder, tester, reviewer, operator   Answers: What documents exist and who reads which?
Classification: internal
Source of truth: this folder and the root documents it maps
Current as of: f328171, 2026-12-20, unit and component 511/511

## Brief (Phase 0)
| Field | Value |
| --- | --- |
| Project | Kadaisi Parcel: same-day parcel delivery in Chennai, a public website with a 3D film background, and a customer and rider web app (PWA) |
| Stage / quality bar | pilot-ready build, live on a trial URL / **Production** depth (chosen by owner 2026-12-20) |
| Type | web app, API on Postgres functions, 3D graphics |
| Domain packs | A (web and backend), G (marketplace, partly), K (3D, real time), I (hosting). No health, finance or payment pack: no online payment |
| Readers | owner, builder, tester, security reviewer, operator, lawyer (R-011) |
| Stack | React 18, Vite 6, TypeScript 5.7, Tailwind 3, three.js, Leaflet, Supabase (Postgres, Auth, Realtime), Vercel |
| Data | personal data (names, phones, emails, addresses, rider position, vehicle number). No payments, no health data |
| Regulation | India DPDP Act 2023 [UNKNOWN: legal review status -> owner], goods-carriage rules (R-011) |
| Confidentiality | internal. No secrets in this folder |
| Locale | English, ISO dates, INR (paise in code), Chennai time (Asia/Kolkata) |
| Autonomy | decide-and-flag |

Assumptions A-nn live in [DECISIONS](DECISIONS.md).

## Convention mapping (project scheme kept)
The project already had `blueprint.md`, `goals.md`, `plan.md`, `tracker.md`, `BUGS.md`, `AUDIT.md`, `LOG.md`, `RUNBOOK.md`, `SECURITY.md`, `TEST_REPORT.md`. They stay where they are. Existing ID prefixes stay: D (decision), R (risk), T (task), B (bug), A (assumption), E (audit finding), KR (key result), N (non-functional, now NFR). New prefixes: BR, FR, BRULE, US, API, TH, CL, OQ, F. See [GLOSSARY](GLOSSARY.md).

## Suite
| Tier | Document | Answers |
| --- | --- | --- |
| 0 | [STATE](STATE.md) | What is true today |
| 0 | [GLOSSARY](GLOSSARY.md) | What terms, statuses and ID prefixes mean |
| 0 | [DECISIONS](DECISIONS.md) | Decisions, assumptions, open questions |
| 0 | [../CHANGELOG.md](../CHANGELOG.md) | What changed per release |
| 1 | [BRD](specs/BRD.md) | Why, for whom, objectives BR-nn, scope |
| 1 | [ROADMAP](ROADMAP.md) | What ships when, behind which gate |
| 2 | [FRD](specs/FRD.md) | What the system shall do, FR-nn, with status |
| 2 | [NFR](specs/NFR.md) | Targets and measurements |
| 2 | [STORIES](specs/STORIES.md) | User stories and acceptance criteria |
| 3 | [ARCHITECTURE](specs/ARCHITECTURE.md) | How it is built, with diagrams |
| 3 | [API](specs/API.md) | Database functions and tables clients may use |
| 3 | [DATA_MODEL](specs/DATA_MODEL.md) | Tables, relations, lifecycle |
| 3 | [UX](specs/UX.md) | Screens, states, accessibility |
| 3 | [ENV_SWITCHES](operations/ENV_SWITCHES.md) | Every setting and tunable number |
| 4 | [TEST_STRATEGY](specs/TEST_STRATEGY.md) | How it is tested and what is not |
| 4 | [TRACEABILITY](specs/TRACEABILITY.md) | Objective to requirement to code to test |
| 4 | [NOT_MEASURED](NOT_MEASURED.md) | Claims register |
| 4 | [REVIEW_CHECKLIST](REVIEW_CHECKLIST.md) | Sensitive-change review |
| 5 | [DATA_PRIVACY_SECURITY](specs/DATA_PRIVACY_SECURITY.md) | Data inventory, retention, controls |
| 5 | [THREAT_MODEL](security/THREAT_MODEL.md) | Threats TH-nn and mitigations |
| 5 | [RUNBOOK](operations/RUNBOOK.md) | Deploy, roll back, operate |
| 5 | [OBSERVABILITY](operations/OBSERVABILITY.md) | What is measured, SLO targets |
| 5 | [INCIDENTS](operations/INCIDENTS.md) | Roles, severity, backup and restore |
| 5 | [LICENCES](LICENCES.md) | Dependency and asset licences |
| 6 | [DELIVERY](specs/DELIVERY.md) | Way of working, Definition of Done |
| 6 | [SHIP_READINESS](SHIP_READINESS.md) | P0, P1, P2 blockers |
| 6 | [RELEASE](RELEASE.md) | Release steps and checklist |
| 6 | [ONBOARDING](ONBOARDING.md) | First day to first change |
| 6 | [TASK_QUEUE](TASK_QUEUE.md) | Next ten tasks |
| Reports | [reports/AUDIT_2026-12-20](reports/AUDIT_2026-12-20.md) | Drift found by this build |
| Reports | [reports/COMPLETION_2026-12-20](reports/COMPLETION_2026-12-20.md) | What the build delivered and what is unproven |

Folded in, by decision: story status and the evidence matrix are columns in [FRD](specs/FRD.md) and [TRACEABILITY](specs/TRACEABILITY.md), not separate files. Existing root documents:

| Root document | Role now |
| --- | --- |
| `README.md` | Owner of run, configure, deploy instructions |
| `blueprint.md` | Source of risks R-nn, decisions D-001 to D-014, STRIDE. Mirrored in DECISIONS, THREAT_MODEL |
| `goals.md` | Source of OKRs KR-nn. Mirrored in BRD |
| `plan.md`, `tracker.md` | Source of milestones M0-M6 and tasks T-nn |
| `BUGS.md`, `AUDIT.md`, `TEST_REPORT.md`, `LOG.md` | Source of bugs B-nn, audit E-nn, test history, append-only log |
| `RUNBOOK.md`, `SECURITY.md` | Operator SQL and vulnerability policy; extended by `operations/RUNBOOK.md` |
| `PLAN-3D.md`, `STYLE-REFERENCES.md`, `FILM_PRODUCTION_BRIEF.md`, `MARKET.md` | Creative and market notes, out of scope of the checker |

## Read first, by role
Owner: STATE, SHIP_READINESS, DECISIONS. Builder: ONBOARDING, ARCHITECTURE, API. Tester: TEST_STRATEGY, TRACEABILITY. Operator: RUNBOOK, INCIDENTS. Reviewer: DATA_PRIVACY_SECURITY, THREAT_MODEL, REVIEW_CHECKLIST. Lawyer: BRD, DATA_PRIVACY_SECURITY, LICENCES.

## Run the checks
```bash
python3 tools/docs_check.py
```
Checks links, header blocks, ID registers and the "Current as of" stamp. Last run: see [STATE](STATE.md) "Last sync".

## Known limits
Written from code and command output of 2026-12-20. Nothing in this suite has been seen working by a person unless a row says so. Browser, security and Lighthouse results are quoted from earlier logs, not re-run.

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
