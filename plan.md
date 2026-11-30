# Plan
| M | Scope | Exit criteria | Est P50/P90 | State |
|---|---|---|---|---|
| M0 | site + app + film | suite green | - | done |
| M1 | hardening | headers, error/404 pages, budget, CI, scores recorded | 4h/8h | done (CI not yet run remotely) |
| M2 | quality gaps | KR2.1, R-003, R-004 closed | 8h/16h | R-004 closed; R-003 needs hosting |
| M3 | launch | KR1.1, KR1.2, KR2.4; needs owner inputs | 16h/40h | blocked |

Critical path: owner inputs (T-013) -> deploy -> real-device/browser check -> launch.
Next approach (T-009): rate limit at the hosting edge once hosting is chosen.
