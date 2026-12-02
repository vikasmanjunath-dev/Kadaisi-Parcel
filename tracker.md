# Tracker
Status: ⬜ todo · 🟦 doing · ✅ done · 🟥 blocked · ⏸ parked. Progress: M0-M2 100%; M3 2 of 5 done, rest blocked; M4 0%.

| ID | M | Task | Pri | Est h | Status | Deps | Acceptance | Trace |
|---|---|---|---|---|---|---|---|---|
| T-001..T-008 | M1 | hardening, secure code | P1 | - | ✅ | | LOG.md | N1 N5 |
| T-010..T-012 | M1 | WebP, router 7, engines | P2 | - | ✅ | | LOG.md | KR2.1 KR2.4 |
| T-017 | M2 | B-007 focus under pinned film | P1 | 1 | ✅ | | e2e B-007 | N6 |
| T-018 | M2 | B-008, phone button overlap | P2 | 1 | ✅ | | e2e B-008 | KR2.1 |
| T-019 | M2 | B-006 header regression test | P3 | 0.5 | ✅ | | e2e B-006 | N6 |
| T-014 | M3 | operator runbook: unlock code, reassign, read reports and enquiries | P0 | 4 | ✅ | | RUNBOOK.md steps run on local data | R-016 R-005 |
| T-015 | M3 | error and uptime monitoring | P1 | 6 | 🟥 | service choice | test error visible | R-018 |
| T-016 | M3 | enquiry retention period | P2 | - | ⏸ | owner 2026-12-01: keep enquiries | no automatic deletion | R-014 |
| T-009 | M3 | per-source enquiry limit | P2 | 3 | 🟥 | hosting | test | R-003 |
| T-020 | M3 | double submit books once | P2 | 1 | ✅ | | e2e R-015 (button locks while booking) | R-015 |
| T-022 | M3 | server-side retry key for bookings | P3 | 3 | ⏸ | trial evidence | repeated request books once | R-015 |
| T-013 | M4 | legal, domain, hosting, support contacts | P0 | - | 🟥 | owner | values provided | KR1.1-1.3 |
| T-021 | M4 | update dev-only dependencies | P3 | 2 | 🟥 | download approval | `npm audit` 0 | R-013 |

| T-023 | M2 | desktop home: full-page capture intact, no empty scroll, header aligned, controls clear of panels | P1 | 3 | ✅ | | e2e desktop home | KR2.1 |
| T-024 | M2 | desktop: whole film on home, branded sign-in and tracking, top bar in the app | P1 | 8 | ✅ | | e2e whole frame; screenshots at 6 sizes | KR2.1 |
| T-025 | M2 | home: content centred as a SaaS layout; header centred | P1 | 5 | ✅ | | e2e desktop home; screenshots light and dark | KR2.1 |
| T-026 | M2 | desktop home: 3D road with a film screen at each gate (owner's demo, D-010) | P1 | 13 | ✅ | | e2e 3D road; unit flight; screenshots | KR2.1 |
| T-027 | M2 | home world with acted scenes, realistic people, directed camera (D-011) | P1 | 13 | ✅ | | e2e 3D road; screenshots | KR2.1 |
| T-028 | M2 | thirteen meaningful scenes, lit vehicles and cigar, sunglasses sequence, alignment check (PLAN-3D.md) | P1 | 8 | ✅ | | e2e overlaps 0; screenshots of all scenes | KR2.1 |
| T-029 | M2 | style from owner's references: black acetate glasses, tan cigar, flick shot, darker dawn (STYLE-REFERENCES.md) | P1 | 5 | ✅ | | screenshots; unit; e2e | KR2.1 |
| T-030 | M2 | trucks only; live truck reflection in the glasses; 3D rain with ripples; highway boards; fixed light pool and prebuild; captions | P1 | 13 | ✅ | | screenshots of all 15 scenes; frame times; unit | KR2.1 |

## Questions for the owner (default)
1. Lawyer's answer on goods carriage and the film? (do not launch until answered)
2. Hosting? (Vercel + Supabase after a pricing check; you create accounts)
3. Support phone and email? (stay hidden)
4. Monitoring service? (pick with hosting)

## Next 5
owner answers 1-4; then T-015, T-009, T-021, T-013.

## Changelog
- 2026-11-30 git started; hardening. 2026-12-01 v0.2.0; planning files restructured.
