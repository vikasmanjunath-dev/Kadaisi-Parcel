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

## Blocked on the owner (2026-12-23)
1. Push work/design-audit, and may the two migrations (20261223000000, 20261223000100) go to production? Check production migration history first: the local history stopped at 20261210000100 while later files were applied.
2. T-013: written legal answer on goods carriage and tobacco imagery?
3. T-035: which SMTP sender and domain?
4. T-015: which uptime and alert service?
5. OQ-06: what is the hosting plan's backup setting?
6. KR2.4: run the iPhone and Android checklist; check the 3D road in desktop Firefox and Safari.

## Queue, 2026-12-23 evening (waiting for the V2 Planning session to release the test database)
Uncommitted, unverified in a browser: header breakpoint (B-031), noscript, --shadow-knob, cluster aria-label, Playwright ~1.65.1.
1. Full browser suite, three engines. 2. Look at the toggle knob (off and on, light and dark) and the no-JavaScript page. 3. Lighthouse mobile and desktop on home, services, track. 4. axe, 9 routes, both themes. 5. Header sweep 320 to 1440 px again. 6. Commit; update tracker.md, LOG.md, STATE. 7. Ask the owner before pushing: the pushed branch still has B-031.
8. Later: check the UX fixes in _fixes/main still apply on this branch; pre-render for no-JavaScript; text sizes onto the type scale; 3D road in headed Firefox and Safari; CI actions v4 to v7.

## V1 hardening pass, 2026-12-25 (branch v1/backlog)
Scope: 76 checks in docs/qa/v1-backlog.md. Order: faults found > unchecked rows > full suite > commit. Exit: every row passes, is fixed with a test, or is marked owner/device. Release only on the owner's yes; rollback: promote the previous deployment.
