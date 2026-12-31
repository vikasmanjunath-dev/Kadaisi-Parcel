# KP-ROADMAP Milestones and gates
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: owner, investor   Answers: What ships when, behind which gate?
Classification: internal
Source of truth: `plan.md`, `tracker.md`
Current as of: f328171, 2026-12-20

```mermaid
flowchart LR
  Legal[OQ-01 legal answer] --> Host[domain, support, SMTP] --> Dev[real devices KR2.4] --> Trial[trial: 3 riders, 10 parcels] --> Launch
  Ops[M3 operable: monitoring, limits] --> Trial
```
Reading: legal is the critical path; operability work can run in parallel.

| M | Scope | Exit criteria | State (from `plan.md`, stamp 2026-12-17) |
| --- | --- | --- | --- |
| M0 | Site, app, film | suite green | done |
| M1 | Hardening | headers, error pages, budget, scores | done |
| M2 | v0.2 design and phone | six-scene home, phone map (D-014) | done; T-041 waits for the owner's phone check |
| M3 | Operable | runbook (T-014 done), monitoring (T-015), enquiry limit (T-009) | T-015 and T-009 blocked on owner choices |
| M4 | Lawful and deployable | KR1.2, KR1.3, T-013, remote CI green | deployed 2026-12-03 on vercel.app; rest blocked on owner |
| M5 | Trial then launch | KR2.4, 10-parcel trial with 3 riders | needs M4 |
| M6 | After launch | KR3.1, KR3.2 | not started |

Re-plan if a milestone slips more than 20%. Budget: nothing spent until the owner sets NFR-09. Dates for M3 to M6: [UNKNOWN: target dates -> owner].

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue from `plan.md` |
