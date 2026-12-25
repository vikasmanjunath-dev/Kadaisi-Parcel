# V1 backlog, 2026-12-25
Branch `v1/backlog` (not released). Status: ⬜ to check, ✅ passes, 🔧 fixed, 🟥 needs owner or device.

## SEO and sharing
| ID | Task | Status | Evidence |
|---|---|---|---|
| V-01 | own description and title on /login /signup /reset (no duplicate of home) | 🔧 | per-page description; e2e pages |
| V-02 | noindex or canonical on /login /signup /reset | 🔧 | noindex; e2e pages |
| V-03 | sitemap holds every indexable internal link (22 links outside it) | ✅ | sitemap lists live pages only; the 22 others are planned-service and query links |
| V-04 | robots.txt agrees with page robots meta | ✅ | robots.txt read against page meta |
| V-05 | unknown path: noindex and not-found title | ⬜ |  |
| V-06 | og and twitter image resolve with 1200x630 | ✅ | /og.jpg 200, 1200x630 |
| V-07 | JSON-LD parses and matches visible facts | ✅ | JSON.parse on 55 routes |
| V-08 | titles under 62 characters | ✅ | live audit |
| V-09 | one h1, no heading jumps on every route | ✅ | live audit, 55 routes |
| V-10 | internal links return a real page (75 links) | ✅ | live audit + unit links |

## Accessibility
| ID | Task | Status | Evidence |
|---|---|---|---|
| V-11 | skip link on /track /login /signup /reset | 🔧 | skip link on sign-in shell; e2e pages |
| V-12 | axe 2.2 AA phone and desktop, all routes | ✅ | 0 violations, 55 routes, 1280 and 320 |
| V-13 | keyboard: every control on home reachable, focus visible | ⬜ |  |
| V-14 | keyboard: search palette opens, traps focus, Esc returns | ⬜ |  |
| V-15 | keyboard: mobile menu traps and restores focus | ✅ | live: focus returns to the menu button on Esc |
| V-16 | reduced motion: no running animation on any route | ⬜ |  |
| V-17 | forced colours: buttons and fields keep edges | 🔧 | edges added; e2e pages |
| V-18 | zoom 200% (640 px) no lost content | ✅ | live: 640 px, 6 routes |
| V-19 | 320 px: no sideways scroll, no clipped text | ✅ | live audit |
| V-20 | tap targets 44 px (status step dots 40 px) | ✅ | status dots 40 px drawn, whole card is the target |
| V-21 | images have alt, decorative empty | ✅ | live audit |
| V-22 | form errors announced and linked to field | ✅ | live contact: aria-invalid with described error |
| V-23 | light theme contrast on inner pages | ⬜ |  |

## Errors and states
| ID | Task | Status | Evidence |
|---|---|---|---|
| V-24 | /track load timeout seen once: reproduce | ⬜ |  |
| V-25 | /track/bad-number shows a plain error | ✅ | live: "Not found" + Back home |
| V-26 | track offline shows retry | ✅ | live: "could not reach the server" + Try again |
| V-27 | login wrong password message | ⬜ |  |
| V-28 | signup weak password message | ⬜ |  |
| V-29 | book form with empty fields names each field | ⬜ |  |
| V-30 | contact form empty and bad email | ⬜ |  |
| V-31 | reset page without token explains itself | ✅ | e2e: reset page with no active link |
| V-32 | failed lazy chunk after deploy reloads once | ✅ | live: "page could not load" + Reload |
| V-33 | blocked map tiles: page still usable | ⬜ |  |
| V-34 | blocked film file: page keeps its cards | ✅ | e2e: background file fails to load |
| V-35 | blocked 3D models: poster, no console flood | ✅ | live: heading stays, 0 errors |
| V-36 | JavaScript off: readable message and links | ✅ | e2e: without JavaScript test |
| V-37 | client errors reported once, no ids in them | ✅ | e2e: reported once, no query string |

## Performance
| ID | Task | Status | Evidence |
|---|---|---|---|
| V-38 | first JS under 250 KB, CSS under 40 KB | ✅ | 109.6 KB JS, 13.8 KB CSS |
| V-39 | Lighthouse desktop home >=95 | ⬜ |  |
| V-40 | Lighthouse mobile home >=90 | ⬜ |  |
| V-41 | Lighthouse mobile /services >=90, LCP <=2.5 s | ⬜ |  |
| V-42 | CLS 0 on inner pages | ⬜ |  |
| V-43 | poster image has width and height (51 routes) | ✅ | poster is absolute-filled, cannot shift |
| V-44 | no layout shift when the road becomes ready | ⬜ |  |
| V-45 | phone home downloads under 1 MB | ⬜ |  |
| V-46 | inner pages fetch no film or 3D file | ✅ | e2e: inner pages download no film |
| V-47 | hashed assets cached one year | ✅ | live: max-age 31536000 immutable |
| V-48 | service worker precache holds no 3D chunk | ✅ | live sw.js: 32 files, no 3D |
| V-49 | idle CPU: nothing repaints on inner pages | ⬜ |  |

## Security
| ID | Task | Status | Evidence |
|---|---|---|---|
| V-50 | npm audit: 0 high or critical shipped | ✅ | 0 shipped vulnerabilities |
| V-51 | CSP has no unsafe script source | ✅ | live script-src 'self' |
| V-52 | all 7 security headers on live | ✅ | 7 on live |
| V-53 | no secret or service key in built files | ✅ | only hit is supabase-js key-prefix check |
| V-54 | RLS tests pass on a real database | ⬜ |  |
| V-55 | anonymous can run only 4 functions | ⬜ |  |
| V-56 | track answer holds no name, phone or street | ⬜ |  |
| V-57 | source maps not published | ✅ | 0 .map files in dist |
| V-58 | external links carry noopener | ✅ | live audit |
| V-59 | error text never echoes server internals | 🔧 | friendly() hides database wording; unit test |

## Code and docs
| ID | Task | Status | Evidence |
|---|---|---|---|
| V-60 | lint and type check clean | ✅ | eslint and tsc clean |
| V-61 | unit and component tests pass | ✅ | 520 pass; 52 database tests skipped, Docker off |
| V-62 | no console.log or TODO in src | ✅ | git grep: none |
| V-63 | unused files and exports | 🔧 | removed unused ServiceCards |
| V-64 | unused dependencies | ✅ | every dependency imported |
| V-65 | README run, test, deploy steps match scripts | ✅ | every npm run in README, RUNBOOK exists |
| V-66 | tracker status header recounted | 🔧 | recounted: M4 3/5 |
| V-67 | stale worktrees of this session listed for removal | ✅ | _fixes/main, v2 clean; v2-a has 14 uncommitted (superseded draft); removal waits for the owner |
| V-68 | test for each fix made in this list | ✅ | unit (errors), e2e pages (skip link, forced colours) |

## Owner or device (cannot be done here)
| ID | Task | Status | Evidence |
|---|---|---|---|
| V-69 | legal answer on goods carriage (T-013) | 🟥 |  |
| V-70 | own domain and support contacts | 🟥 |  |
| V-71 | custom mail sender, then email confirmation on (T-035) | 🟥 |  |
| V-72 | uptime monitoring service (T-015) | 🟥 |  |
| V-73 | per-visitor lookup limit needs a hosting choice (T-009) | 🟥 |  |
| V-74 | real Android phone feel check (T-041) | 🟥 |  |
| V-75 | real iPhone checklist (KR2.4) | 🟥 |  |
| V-76 | desktop Safari paused-jump film check | 🟥 |  |
