# Blueprint
Scope: public site, customer and rider web app (PWA), film background, 3D world. No admin screen, payments or native apps.

## Architecture
```mermaid
flowchart LR
  U[Visitor, customer, rider] -->|HTTPS| S[Static host: React SPA, service worker, film files]
  U -->|REST, RPC, Realtime| DB[(Supabase: Auth, Postgres RLS)]
  U -->|map tiles| T[OpenStreetMap]
  subgraph SPA
    Site[site pages] --- Film[FilmBackground + film3d WebGL]
    App[/app/] --- API[lib/api.ts]
    World[/world: three.js, lazy/]
  end
```
Trust boundary: the browser is untrusted. Postgres enforces every rule; clients read under RLS and write only through RPCs (and their own profile).

| Choice | Why | Rejected |
|---|---|---|
| React, Vite, TS SPA | static hosting, small bundle | server rendering: no server needed yet |
| Supabase Postgres + RLS | auth, realtime, rules in one place | custom API server: more to run |
| Layered video + WebGL | keeps the owner's film | 3D remake as background: not the film |
| Leaflet + OSM | no key | paid maps: spend, owner call |

## Data
```mermaid
erDiagram
  profiles ||--|| private_contacts : has
  profiles ||--o| presence : "rider position"
  profiles ||--o{ shipments : "books or carries"
  shipments ||--|| shipment_contacts : has
  shipments ||--|| shipment_secrets : code
  shipments ||--o{ shipment_events : log
  shipments ||--o{ pickup_requests : receives
  profiles ||--o{ blocks : makes
  profiles ||--o{ reports : files
```
Also `app_config` (service area), `enquiries`. Migrations: `supabase/migrations/`, append-only. Retention: latest position only; account deletion removes the user's rows; enquiries are kept (D-007).

## Interfaces
- Anonymous RPCs: quote_paise, track, submit_enquiry. Signed-in: create/cancel_shipment, request_pickup, respond/cancel_request, advance_shipment, set_presence, go_off_duty, give_consent, get_contact, block/unblock/my_blocks, report_user, delete_account.
- Errors: RPCs raise readable messages; `advance_shipment` returns `ok|wrong_code|locked`. Realtime: presence, shipments, pickup_requests.
- Idempotency: duplicate requests refused in the database; the booking button locks while sending (tested); a retried network request could still book twice (R-015).

## Key flows
```mermaid
sequenceDiagram
  Customer->>DB: create_shipment
  Customer->>DB: request_pickup
  DB-->>Rider: realtime
  Rider->>DB: respond_request(accept)
  Rider->>DB: advance_shipment(picked_up ...)
  Rider->>DB: advance_shipment(delivered, code)
  DB-->>Customer: status
```
Failure A: wrong code 5 times -> locked; parcel stays undelivered; fix with RUNBOOK.md (R-016).
Failure B: rider goes silent -> position expires after 3 min; customer can release until pickup; after pickup the operator cancels with RUNBOOK.md.

## NFRs
| ID | Requirement | Check | Now |
|---|---|---|---|
| N1 | initial JS <=250 KB gzip | budget | 109.6 KB, CSS 13.8 KB [F 2026-12-25] |
| N2 | median frame <=16.7 ms on dev Mac | e2e perf, manual | 8.3 ms [F] |
| N3 | 0 serious/critical axe | e2e | met [F] |
| N4 | RLS on every table; anonymous runs only 4 RPCs (quote_paise, track, submit_enquiry, log_client_error) | tests, query | met [F]; corrected 2026-12-20, see docs/specs/NFR.md |
| N5 | CSP and security headers | e2e | met locally [F] |
| N6 | keyboard focus never obscured | e2e B-007 | met [F] |
| N7 | availability 99.5% monthly; RPO 24 h, RTO 4 h | hosting plan | **unverified** [A] |
| N8 | API p95 <800 ms from Chennai | after deploy | **unmeasured** |
| N9 | hosting cost <= owner's monthly ceiling | owner sets | open |

## Security and privacy (STRIDE)
| Threat | Control | Gap |
|---|---|---|
| Spoofing | Supabase Auth; email confirmation OFF since 2026-12-03 (built-in sender reaches team only; R-019) | no phone verification of riders (R-017) |
| Tampering | writes via definer RPCs with pinned search_path | - |
| Repudiation | shipment_events | no admin audit trail |
| Information disclosure | RLS; contacts only after acceptance | tracking shows areas and status to anyone with the number |
| Denial of service | per-user booking and request limits | enquiry global cap (R-003) |
| Elevation | no service key in client; checked 2026-12-01 | - |
Secrets: `.env.local` only (ignored). PII: name, phone, email, vehicle number, addresses, rider position.

## Delivery, observability, tests
- Environments: local and production, no staging. CI on GitHub: `check` and `database` jobs, green on main 0ad8d8e [F]. Database tests need local Docker.
- Rollout: static redeploy; database forward-only migrations; rollback = previous build [A].
- Observability: none (R-018). Tests: unit, RLS on a real database, component, e2e in 3 engines, axe, visual, perf.
- Layout: `src/` app, `supabase/`, `scripts/film3d/`, `tests/`.

## Decisions
- D-001 headers in `vercel.json` and `public/_headers`; preview reads vercel.json.
- D-002 CSP allows `*.supabase.co`; a custom database domain must be added.
- D-003 product decisions: README. D-004 wide film about 21 MB. D-005 weak-graphics mode.
- D-008 (2026-12-01, from the owner's screenshot; reversible) home shows the film whole, uncropped and not relit; the light theme styles the site only.
- D-009 (owner, 2026-12-01) home content is centred, not at the side; the cards therefore cover the middle of the picture.
- D-010 (owner, 2026-12-01, after their demo video) home background becomes a 3D night road that the camera flies down, with a screen at each gate playing the film; replaces the pinned whole-frame film on desktop home.
- D-011 (owner, 2026-12-01) no film clips in the 3D world: the story is acted by realistic 3D people. Free assets downloaded with the owner's approval; look is game-quality, not live action.
- D-007 enquiries are not deleted automatically (owner, 2026-12-01). Revisit at the legal review.
- D-006 (decided, live 2026-12-03: Vercel + Supabase, Tokyo region, not Mumbai [F]) hosting. Scores 1-5 are judgement [A]; weights: reuses config .3, cost .3, latency to India .2, effort .2.
- D-012 (2026-12-10, reversible) browser errors go to our own `client_errors` table, not a service (options: own table = no cost, no new processor, no SDK, read by review.sql; hosted error service = alerts and stack traces but a third party, consent text and ~30 KB; nothing = R-018 stays). Revisit when alerts are needed (T-015). 2026-12-15: reports are purged by a daily `pg_cron` job, so the 30 days hold on quiet weeks too (T-064).
- D-013 (2026-12-15, reversible) parcels are read through indexes: the `shipments` read rule lists the reader's own, assigned and pending-request parcels instead of calling `can_see_shipment` on every row (2.2 s to 1 ms at 100k parcels; same people see the same rows, covered by `tests/security/rls.test.ts`). Undo: RUNBOOK.md.
- D-014 (owner, 2026-12-09: "strictly smooth, flawless, effortless"; reversible by the phone gate in FilmBackground) phone background. Options and weighted score (weights: smoothness .4, bytes .3, brand .2, effort .1; scores 1-5 are judgement [A]): A keep tuning the 3D road on phones 2.5; B pre-rendered phone video 3.3; C CSS/SVG map moved by compositor-only transforms 4.4. Chosen C: `PhoneTheme` lazy chunk 14 KB gz, 0.6 MB page, 60 fps at 6x CPU with worst frame 17 ms, 1% CPU at rest [F, 2026-12-16]. Map is a drawing: coasts, about 200 cities, highways on real coordinates (unit test: cities and route on land); kilometres from road legs, about; every scene says "ILLUSTRATION · WE DELIVER IN CHENNAI ONLY". Revisit: owner dislikes the look, or a phone benchmark shows the road at 60 fps.

| Option | Config | Cost | Latency | Effort | Total |
|---|---|---|---|---|---|
| Vercel + Supabase (Mumbai region) | 5 | 3 | 4 | 5 | **4.2** |
| Cloudflare Pages + Supabase | 4 | 5 | 4 | 3 | 4.1 |
| Netlify + Supabase | 4 | 3 | 3 | 4 | 3.5 |
Close call: verify current pricing, commercial-use terms and bandwidth for a 22 MB film before choosing. Reversible: static files move easily.

## Risks (P x I, 1-5; owner = project owner unless noted)
| ID | Risk | PxI | Mitigation / trigger |
|---|---|---|---|
| R-001 | tobacco imagery in commercial promotion | 3x5 | legal advice before launch |
| R-002 | AI-content labelling rules | 3x3 | check before publishing |
| R-003 | one abuser fills 200/h enquiry cap | 3x2 | edge limit at deploy |
| R-005 | enquiries unread, no alert | 4x3 | email/webhook |
| R-006 | real Safari/iPhone untested | 3x4 | KR2.4 |
| R-008 | public OSM tiles are for light use | 3x3 | paid tiles at launch |
| R-009 | 22 MB film on slow links | 3x2 | CDN, ranges |
| R-010 | media bloats git history | 4x2 | LFS before a remote |
| R-011 | Tamil Nadu goods-carriage order (MARKET.md), status unknown | 4x5 | lawyer; gate on KR1.1 |
| R-013 | dev-only dependency advisories (moderate; Lighthouse tooling) | 2x1 | update with approval; app deps 0 |
| R-014 | enquiries kept with no expiry; privacy policy and law may require a limit | 4x3 | accepted by owner (D-007); confirm in the legal review |
| R-015 | double submit can book twice | 2x3 | `request_key` per booking form (T-056) |
| R-016 | no admin screen; operator scripts only | 3x3 | RUNBOOK.md; screen if the trial needs it |
| R-017 | rider identity and permits unchecked | 4x5 | onboarding checks |
| R-018 | no error or uptime monitoring | 4x3 | browser errors in `client_errors` (D-012, T-055); uptime check still to choose |
| R-019 | email confirmation off: fake sign-ups, no verified contact | 3x3 | custom SMTP, then switch on (T-035) |
| R-020 | about 19 MB fetched before the road's first scene [F, 2026-12-06]: slow links wait on the poster | 3x3 | T-034 trim; the poster and a loading label hold meanwhile (phones moot since D-014) |
| R-021 | two agent sessions share one working tree: an uncommitted edit was overwritten and a test server killed [F, 2026-12-06/07] | 4x3 | split file areas; commit by path at once; own ports and build folders; no kill-by-name | agent | a lost edit or refused connection |
| R-022 | live build cannot be identified: several sessions deploy by CLI | 3x3 | version file at deploy (T-042) | agent | log and live disagree |
| R-023 | the phone map (Bengaluru to Ahmedabad) is read as the service area or a promise | 2x3 | every scene says ILLUSTRATION · WE DELIVER IN CHENNAI ONLY; city view marks the 10 areas and labels the rest drawing only; sample code and tracking number labelled SAMPLE (T-051, T-067) | agent | owner or customer reads it as coverage |
| R-024 | tracking numbers can be guessed: 10 random digits (1e10 values), answered to anyone without a sign-in, no per-visitor limit; with 10,000 live parcels one guess hits about 1 in 1,000,000, so a script at 1,000 guesses a second finds one about every 17 minutes [A, 2026-12-20] | 2x2 | what a hit shows is limited to status, service, the two areas and step times (no name, phone, street or price; tested in rls.test.ts and multiuser.test.ts; the privacy page says so); numbers come from a non-cryptographic random(); delivery codes do not (cryptographic) | agent | parcels per day above 1,000, or the tracking answer gains any personal field: then add a rate limit at the edge and take numbers from gen_random_bytes |

## Assumptions (how to falsify)
- A-001 desktop first, phone ready (owner, 2026-12-06; superseded 2026-12-09 by D-014: phones get the SVG map, the 3D road stays on computers and tablets; phone tests in site.spec). A-002 hosting as D-006 (owner). A-003 no custom domain yet: sitemap.xml and canonical use kadaisi-parcel.vercel.app.
- A-004 nothing spent or deployed without the owner. A-005 English UI with the film's Tamil lines (user test).
- A-006 senders value fixed price and private numbers (5 sender interviews before launch).
- A-007 riders can legally carry goods (R-011). A-008 riders will keep a web app open for location (trial with 3 riders).

## Pre-mortem: dead in 6 months because
no lawful riders (R-011, R-017); riders drop off when the browser sleeps (A-008); a stuck parcel with nobody able to act (R-016).
**Cheapest test of the riskiest assumption:** legal answer, then a one-week trial: 3 permitted riders, 10 real parcels.

## Glossary
AWB tracking number (KP + 10 digits). RLS row-level security. RPC database function. Code: 4-digit delivery code.
