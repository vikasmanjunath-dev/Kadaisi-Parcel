# Blueprint
**Architecture:** React 18 + Vite + TS + Tailwind SPA (PWA) -> Supabase (Postgres RLS, SECURITY DEFINER RPCs, Auth, Realtime). Film: layered video + WebGL. `/world`: three.js, lazy. Details: README.md.
**Data/API:** `supabase/migrations/`. Clients read tables under RLS and write through RPCs. Anonymous may run only quote_paise, track, submit_enquiry.

## NFRs
| ID | Requirement | Check |
|---|---|---|
| N1 | initial JS <=250 KB gzip | `npm run budget` |
| N2 | frame time <=16.7 ms median on the dev Mac | e2e perf |
| N3 | 0 serious/critical axe violations | e2e a11y |
| N4 | RLS on every public table; definer functions pin search_path | tests/security; checked 2026-11-30 |
| N5 | CSP and security headers on every response | e2e hardening |

## Decisions
- D-001 headers live in `vercel.json` and `public/_headers`; preview reads vercel.json so tests run under them. Keep both in step.
- D-002 CSP allows `*.supabase.co`; a custom database domain must be added to connect-src.
- D-003 product decisions: README "Decisions made".

## Risks
| ID | Risk | Mitigation |
|---|---|---|
| R-001 | tobacco imagery in commercial promotion (India) | owner's call; legal advice; SHOW_CIGAR flag |
| R-002 | AI-content labelling rules; end-card disclosure removed on request | check rules before publishing |
| R-003 | 200 enquiries/hour global cap lets one abuser block the form | per-IP limit or CAPTCHA at the edge |
| R-004 | closed: code now from gen_random_bytes (migration 20261130000000) | run `supabase db push` at deploy |
| R-005 | enquiries have no alert; may go unread | email/webhook |
| R-006 | engines pass in Playwright; real Safari and iPhone not tried | manual check before launch |
| R-007 | closed: react-router 7, `npm audit --omit=dev` 0 | - |
| R-008 | public OSM tile server is for light use only | paid/own tiles before launch |

| R-009 | wide film 22 MB; slow links outside Chromium still get it | CDN with range requests |
| R-010 | film files add about 100 MB per rebuild to git history | keep media out of git or use LFS before a remote |

| R-011 | Tamil Nadu told apps (Feb 2026) not to carry goods on two-wheelers and passenger autos; status unknown | legal confirmation before launch; MARKET.md |
| R-012 | home panels cover part of a figure in the price and questions scenes | move film framing or panel, owner choice |

## Assumptions (defaults used; change any)
- A-001 responsive, desktop first (owner, 2026-12-01). 100-200 users. A-002 hosting Vercel + Supabase. A-003 no domain yet, so no sitemap/canonical.
- A-004 no spend, no deployment without the owner. A-005 English UI with film's Tamil lines.
