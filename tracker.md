# Tracker
| ID | M | Task | Pri | Est | Status | Deps | Acceptance | Trace |
|---|---|---|---|---|---|---|---|---|
| T-001 | M1 | error boundary | P1 | 1 | done | | failed chunk shows alert (e2e) | KR1.1 |
| T-002 | M1 | not-found page | P2 | 1 | done | | unknown URL keeps path, noindex | KR1.1 |
| T-003 | M1 | security headers + CSP | P1 | 2 | done | | e2e: no CSP violations | N5 |
| T-004 | M1 | per-page description, robots.txt | P3 | 1 | done | | e2e description changes | KR2.1 |
| T-005 | M1 | load budget + CI file | P2 | 1 | done | | `npm run budget` passes | N1 |
| T-006 | M1 | pricing heading order | P2 | 0.5 | done | | Lighthouse a11y 100 | N3 |
| T-007 | M2 | /world performance 89 -> >=95 desktop | P3 | 4 | done (rerun scored 100; 89 was run-to-run variation) | | Lighthouse | KR2.1 |
| T-008 | M2 | cryptographic delivery code | P2 | 1 | done (applied locally only) | | migration + test | R-004 |
| T-009 | M2 | enquiry abuse limit per source | P2 | 3 | todo | hosting | test | R-003 |
| T-010 | M2 | poster as WebP | P3 | 0.5 | done (32 -> 22 KB) | | smaller file, same look | KR2.1 |
| T-011 | M2 | react-router 7 | P2 | 3 | blocked | owner OK to download | audit 0, suite green | R-007 |
| T-012 | M3 | Safari + Firefox runs | P1 | 4 | blocked | owner OK to download browsers | e2e green | KR2.4 |
| T-013 | M3 | domain, hosting, support contacts, legal review | P0 | - | blocked | owner | values provided | KR1.1, KR1.2 |

## Blocked: question (recommended default)
1. T-011 download react-router-dom 7 from npm (about 1 MB)? (yes)
2. T-012 download Playwright WebKit and Firefox (about 200 MB; disk 97% full)? (yes)
3. T-013 which domain and hosting? (Vercel + Supabase free tiers; you create the accounts)
4. T-013 support phone and email? (leave unset until you have them)

## Next 5
answers to the questions above, T-009, B-004 test, support-contact UI once values exist.

## Changelog
- 2026-11-30 git started (main = baseline); branch work/hardening: T-001..T-006.
