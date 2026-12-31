# KP-ARC Architecture
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: builder, reviewer   Answers: How is the system built, and which decisions must not be undone?
Classification: internal
Source of truth: `src/main.tsx`, `src/lib/api.ts`, `supabase/migrations/`, `public/_headers`
Current as of: f328171, 2026-12-20

## 1 Purpose and scope
A static single-page app talks straight to Supabase. There is no application server. Rules live in Postgres functions. Scope: website, customer and rider app, 3D background. Out: payments, admin screen, native apps.

## 2 Context
```mermaid
flowchart LR
  V[Visitor, customer, rider browser] -->|HTTPS static files| H[Vercel static host]
  V -->|REST, RPC, Realtime| S[(Supabase: Auth, Postgres with RLS)]
  V -->|map tiles| O[OpenStreetMap tiles]
  Op[Operator] -->|psql scripts| S
  H -. /version.txt, service worker .-> V
```
The browser is untrusted. Reading: the host serves files only; every business rule runs in the database; the operator reaches the database with SQL scripts, not a screen.

## 3 Components
| Component | Path | Job |
| --- | --- | --- |
| Router and shell | `src/main.tsx` | Routes, error boundary, lazy pages, theme, error reporting |
| Public pages | `src/pages/site/` | 24 pages from `src/content/` |
| App screens | `src/pages/AppShell.tsx` and siblings | Dashboard, find, map, profile, book, parcel page |
| Data access | `src/lib/api.ts` | Typed reads under RLS; `rpc()` for writes |
| Rules (pure) | `src/lib/domain.ts` | Fares, statuses, transitions, validators; mirrors the database |
| Config | `src/lib/config.ts` | Areas, bounds, support contacts |
| Home background | `src/world/` (road, worker, cast), `FilmBackground.tsx`, `src/lib/film3d.ts`, `PhoneTheme.tsx` | 3D road, film layers, phone SVG map |
| Database | `supabase/migrations/` | 13 tables, functions, policies |
| Operator scripts | `scripts/ops/*.sql` | Review, unlock, close, cancel, delete enquiries |

```mermaid
flowchart TD
  main[main.tsx router] --> site[site pages]
  main --> app[AppShell]
  main --> track[Track]
  main --> world[World lazy]
  app --> api[lib/api.ts]
  track --> pub[lib/publicApi.ts plain request]
  api --> db[(Supabase)]
  pub --> db
  site --> bg[FilmBackground]
  bg --> road[world/road + worker]
  bg --> phone[PhoneTheme SVG]
  app --> domain[lib/domain.ts rules]
```

## 4 One booking end to end
```mermaid
sequenceDiagram
  participant C as Customer
  participant D as Postgres
  participant R as Rider
  C->>D: create_shipment(..., request_key)
  D-->>C: shipment id (or error: area, weight, limit)
  C->>D: request_pickup(shipment, rider)
  D-->>R: realtime pickup_requests row
  R->>D: respond_request(request, true)
  D-->>C: realtime, contacts now readable
  R->>D: advance_shipment(picked_up), then in_transit
  R->>D: advance_shipment(delivered, code)
  alt wrong code
    D-->>R: wrong_code (attempt counted)
  else 5 wrong tries
    D-->>R: locked (operator unlocks)
  else right code
    D-->>C: delivered, connection ends
  end
```
Reading: only the database changes state. The rider cannot deliver without the customer's code; a stuck parcel needs the operator ([RUNBOOK](../operations/RUNBOOK.md)).

## 5 Data and state
Table list and lifecycle: [DATA_MODEL](DATA_MODEL.md). Interfaces: [API](API.md). Shipment state machine:
```mermaid
stateDiagram-v2
  [*] --> booked
  booked --> accepted: rider accepts
  accepted --> picked_up
  picked_up --> in_transit
  in_transit --> delivered: right code
  accepted --> booked: customer or rider releases the request
  booked --> cancelled: customer cancels the parcel
  accepted --> cancelled: customer cancels the parcel
```
Reading: releasing a rider puts the parcel back to `booked` so another rider can be asked; cancelling the parcel ends it. After `picked_up` only the operator can cancel (`scripts/ops/cancel-stuck.sql`).

## 6 Technology choices and alternatives rejected
| Choice | Why | Rejected |
| --- | --- | --- |
| React, Vite, TypeScript SPA | static hosting, 109.1 KB first-load JS | server rendering: no server needed yet |
| Supabase Postgres, RLS, RPC | auth, realtime and rules in one place | own API server: more to run |
| Layered film plus WebGL, then 3D road | keeps the owner's film (D-010) | plain video |
| SVG map on phones | smoothness (D-014) | 3D road on phones; pre-rendered video |
| Leaflet with OSM tiles | no key | paid maps: spend, owner call (R-008) |
| Vercel plus Supabase | D-006 | Cloudflare Pages, Netlify |

## 7 Cross-cutting
Security: [DATA_PRIVACY_SECURITY](DATA_PRIVACY_SECURITY.md), CSP in `public/_headers`. Configuration: [ENV_SWITCHES](../operations/ENV_SWITCHES.md). Errors: RPCs raise readable messages mapped by `src/lib/errors.ts`; browser errors reach `client_errors` through `log_client_error` (best effort). Logging: none server-side beyond Supabase's own.

## 8 Deployment
```mermaid
flowchart LR
  Dev[git push main] --> CI[GitHub Actions: audit, lint, types, unit, build, budget]
  Dev --> Vercel[Vercel builds and serves dist/]
  Mig[npx supabase db push by owner] --> DB[(Hosted Supabase)]
```
Reading: CI and Vercel both run on push; migrations are applied by hand, before the site that needs them. `/version.txt` identifies the live build (R-022).

## 9 Decisions that must not be undone
1. Clients never write tables directly (only own profile and contacts): privileges at the end of `20261129000000_init.sql`.
2. Every function is `security definer` with `search_path = public`.
3. The delivery code is checked on the server with an attempt counter.
4. Applied migrations are never edited; add a new file.
5. Fares exist in `domain.ts` and `quote_paise`; `tests/unit/fare-sync.test.ts` keeps them equal.
6. Area bounds exist in `VITE_AREA_BOUNDS` and `app_config`; `limits-sync.test.ts` guards the limits it covers.

## 10 Known limits
No admin screen, no queue, no push. Realtime covers `shipments`, `pickup_requests`, `presence` only. Distance between areas is estimated, not routed. CI does not run security or browser tests.

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue; diagrams drawn from `src/main.tsx` and the migrations |
