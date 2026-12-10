# Plan
| M | Scope | Exit criteria (testable) | P50/P90 h | State |
|---|---|---|---|---|
| M0 | site, app, film | suite green | - | done |
| M1 | hardening | headers, error pages, budget, scores | - | done |
| M2 | v0.2 design and phone | six-scene home, portrait film, B-005..B-008 | - | done |
| M3 | operable | T-014 admin/runbook, T-015 monitoring, T-016 retention, T-009 limit | 16/28 | next |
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
Next (buildable without the owner, 2026-12-10): T-049, T-052..T-054 front end only; T-055, T-056 need two migrations (`supabase db push` on the owner's yes, before or with the deploy); T-057 after. M3 then waits only on T-009 (needs a per-source key from the edge) and T-015 uptime check.
Current approach (T-014): start with a written runbook (SQL for unlock, reassign, view reports); a screen only if the trial needs it.
