# KP-UX Screens, states and accessibility
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: designer, builder, tester   Answers: Which screens exist, what states do they have, and what accessibility is promised?
Classification: public
Source of truth: `src/main.tsx`, `src/pages/`, `src/components/`, `src/content/`, `tailwind.config.js`
Current as of: f328171, 2026-12-20

## Screens
| Area | Routes | Notes |
| --- | --- | --- |
| Home | `/` | Six scenes, one idea and one main button each, then the end card. Background by device (below) |
| Public pages | 24: services, services/:slug, solutions, pricing, areas, areas/:slug, riders, partners, business, about, careers, guides, guides/:slug, support, contact, prohibited-items, privacy, terms, safety, how-it-works, sitemap, cancellation, cookies, standards | Text from `src/content/`, so wording changes never touch layout |
| Tracking | `/track`, `/track/:awb` | Brand bar and one centred card; no personal data |
| Sign-in | `/login`, `/signup`, `/forgot`, `/reset` | Same card layout |
| App | `/app` (dashboard), `/app/find`, `/app/map`, `/app/profile`, `/app/book`, `/app/shipment/:id` | Phones: bottom tabs. Desktop: top bar |
| Extras | `/design` (every component light and dark), `/world` (3D street, nine scenes) | Not in the sitemap flow |
| Not found | any other path | `NotFound` page, not a redirect (B-001) |

## Background by device (D-010, D-014)
```mermaid
flowchart TD
  start[Page loads] --> w{Window 1024 px or wider, landscape, graphics chip, no reduced motion or data saver?}
  w -- yes --> road[3D road, 13 scenes]
  w -- no --> ph{Phone?}
  ph -- yes --> svg[SVG map background]
  ph -- no --> film[Film frame or layered film]
  road -. kp-road in storage overrides .-> film
```
Reading: the 3D road is the exception, not the default. Flat film is the fallback without WebGL.

## States every screen handles
| State | Behaviour | Evidence |
| --- | --- | --- |
| Loading | Skeleton with "Loading" text for readers | `src/main.tsx:92` |
| Page file fails to download | Error boundary; content still shows when the animation file fails (B-002, B-016) | E2E `hardening.spec.ts`, `pages.spec.ts` |
| Offline | Plain offline message | `AUDIT.md` E-items; E2E |
| Database refuses | Form stays, reason shown (`friendly()`) | `component/book.test.tsx` |
| Empty list | Message and a next step | `component/dashboard.test.tsx` |
| Reduced motion or data saver | No camera moves, no 3D world | README "Look" |

## Copy and layout rules
Plain English, short sentences. Tamil appears only in the film's lines. Fares in rupees. Dates in Chennai time. The film's lettering and subtitles show on the home page and "Watch the film" only (B-014). Controls are at least 44 px (E30). Type and radius follow the scale in `tailwind.config.js`. One accent colour, the film's lamp gold; green, red, orange only for status.

## Accessibility
Target: 0 serious or critical axe violations (NFR-03); keyboard focus never hidden (NFR-06); AA contrast (accent text adjusted from the brief). Automated axe runs on every public page and main app screens. Manual screen-reader pass: not done. A claim of "accessible" is limited to the axe result ([NOT_MEASURED](../NOT_MEASURED.md) CL-05). Themes: System, Light, Dark, key `kp-theme`; the film is always shown as made.

## Localisation
English only (A-005). No right-to-left, no language switch. [UNKNOWN: Tamil UI wanted? -> owner].

## Known limits
Real Safari and iPhone: not tested (KR2.4, R-006). Layout was measured at 320 to 1920 px in browser engines.

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
