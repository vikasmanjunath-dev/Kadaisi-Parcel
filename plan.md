# Plan
| M | Scope | Exit criteria (testable) | P50/P90 h | State |
|---|---|---|---|---|
| M0 | site, app, film | suite green | - | done |
| M1 | hardening | headers, error pages, budget, scores | - | done |
| M2 | v0.2 design and phone | six-scene home, phone map (D-014), B-005..B-008 | - | done; T-041 waits for the owner's phone check |
| M3 | operable | T-014 admin/runbook, T-015 monitoring, T-016 retention, T-009 limit | 16/28 | T-014 done; T-015 and T-009 blocked on the owner's choices |
| M4 | lawful and deployable | KR1.2, KR1.3, T-013 (domain, legal, support), CI green remotely | owner + 8/16 | deployed 2026-12-03 on vercel.app; rest blocked on owner |
| M5 | trial then launch | KR2.4, 10-parcel trial with 3 riders | 24/48 | needs M4 |
| M6 | after launch | KR3.1, KR3.2 | - | - |
```mermaid
flowchart LR
  Legal[T-013 legal answer] --> Host[hosting, domain] --> Dev[real devices] --> Trial[rider trial] --> Launch
  Ops[M3 operable] --> Trial
```
Critical path: legal -> hosting -> devices -> trial. Parallel: M3. Buffer: 20% on P90.
Release: site tests, then deploy `git archive HEAD` to Vercel on the owner's yes; check live desktop and phone sizes; rollback: promote the previous Vercel deployment [A]. Drift: no tag since v0.1.0. Ready: acceptance written. Done: tests pass and seen working. Re-plan if a milestone slips >20%.
Budget: spend nothing until the owner sets N9. Comms: owner only.
Next (2026-12-17): the product features T-049, T-052..T-064 are live (three migrations applied 2026-12-16). Nothing buildable is left without the owner or a real phone except B-025. Owner: T-013, T-035, T-015, T-061, a look at the phone map. M5 trial needs M4.
Current approach (T-014): start with a written runbook (SQL for unlock, reassign, view reports); a screen only if the trial needs it.

## Loop, from 2026-12-23
Next five: (1) full browser suite on work/design-audit; (2) apply 20261223000000 locally, re-run database tests (B-029); (3) finding 12, readable pages without JavaScript; (4) finding 13, 3D road in Firefox and WebKit; (5) security, error, performance and accessibility sweep.
Risks: CI database job is unproven until pushed; migration and fixes are not on production.
