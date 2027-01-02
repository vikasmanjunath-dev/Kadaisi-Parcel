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
| V-54 | RLS tests pass on a real database | ✅ | CI database job, run 51981497864 |
| V-55 | anonymous can run only 4 functions | ✅ | psql: 4 functions |
| V-56 | track answer holds no name, phone or street | ✅ | psql: function body |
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
| V-67 | stale worktrees of this session listed for removal | ✅ | listed to the owner; removal waits for a yes |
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

## Round 2 (2026-12-26): from reading the screens

### Session and account
| ID | Task | Status | Evidence |
|---|---|---|---|
| V-77 | signing out on duty removes the pin first | 🔧 | component: profile signing out |
| V-78 | a heartbeat in the air cannot restore the pin after duty ends | 🔧 | code: session.tsx over flag |
| V-79 | profile warns before leaving with unsaved changes | ✅ | beforeunload in Profile |
| V-80 | account deletion cannot be started twice | ✅ | component: profile |
| V-81 | expired session lands on log in | ✅ | AppShell: no session redirects to /login; component: appshell |
| V-82 | system theme change is followed | ✅ | main.tsx, SiteLayout listeners |
| V-83 | theme change in another tab is followed | ✅ | storage listener |
| V-84 | sign out while offline does not strand the user | 🔧 | local sign-out fallback; component: profile |

### Tracking
| ID | Task | Status | Evidence |
|---|---|---|---|
| V-85 | lookup gives up after 15 s | 🔧 | publicApi AbortSignal |
| V-86 | a delivered or cancelled parcel is not polled | 🔧 | component: track |
| V-87 | a failed refresh keeps the last status and says so | ✅ | component: track |
| V-88 | back and forward keep the box in step | ✅ | code: Track awb effect |
| V-89 | impossible number is answered without a lookup | ✅ | code: validAwb |
| V-90 | copy and share work without navigator.share | ✅ | clipboard fallback |
| V-91 | timeline reads done / not yet to screen readers | ✅ | sr-only in Timeline |
| V-92 | tracking link preview has one canonical | ✅ | code: Track effect |

### Booking
| ID | Task | Status | Evidence |
|---|---|---|---|
| V-93 | weight under 0.1 kg refused | 🔧 | Book min matches label |
| V-94 | same details sent twice book once | ✅ | request_key, e2e |
| V-95 | fare in app equals fare in database | ✅ | unit fare-sync |
| V-96 | retry without request key still matches raw error | 🔧 | unit rpc-error |
| V-97 | receiver phone accepts +91 and 0 prefixes | ✅ | normalizePhone |
| V-98 | pickup and drop same area is priced | ✅ | allowed by design: base fare |
| V-99 | very long address is bounded | 🔧 | Book maxLength 200/60 matches database; component test |
| V-100 | last pickup button handles a hidden address | ✅ | code: toast |

### Map and riders
| ID | Task | Status | Evidence |
|---|---|---|---|
| V-101 | pin names are escaped | ✅ | esc() in pinHtml |
| V-102 | photo must be a data image | ✅ | pinHtml check |
| V-103 | map says reconnecting with last time | ✅ | code: MapPage |
| V-104 | cluster buttons are named | ✅ | aria-label |
| V-105 | filters show how many are on | ✅ | aria-label |
| V-106 | location denied gives a message | ✅ | component: session |
| V-107 | tiles blocked: list view still works | ⬜ |  |
| V-108 | rider search has a live count | ✅ | role=status |

### Data and security
| ID | Task | Status | Evidence |
|---|---|---|---|
| V-109 | CSV cannot run formulas | ✅ | unit totals |
| V-110 | error reports carry no id or query | ✅ | e2e reported once |
| V-111 | at most 3 error reports a visit | ✅ | report.ts |
| V-112 | add-on errors are not reported | ✅ | unit report |
| V-113 | anonymous can run only the listed functions | ✅ | psql: track, quote_paise, submit_enquiry, log_client_error |
| V-114 | row level security tests pass | ✅ | CI database job |
| V-115 | track returns no name, phone, street | ✅ | psql: function body selects no contact data |
| V-116 | enquiry is rate limited in the database | ✅ | psql: hourly limit in function |
| V-117 | booking is rate limited in the database | ✅ | psql: hourly limit in function |
| V-118 | profile text lengths enforced by the database | ✅ | psql check constraints |
| V-119 | photo size enforced by the database | ✅ | 60,000 characters, data:image only |
| V-120 | delivery code locks after wrong tries | ✅ | CI database job: locks after 5 wrong tries |

### Resilience and speed
| ID | Task | Status | Evidence |
|---|---|---|---|
| V-121 | offline page load shows the cached shell | ⬜ |  |
| V-122 | new release is picked up without a blank page | ⬜ |  |
| V-123 | 3D and film are never precached | ✅ | vite workbox globIgnores |
| V-124 | toast stays long enough to read | ✅ | unit toastMs |
| V-125 | dashboard polling pauses in a hidden tab | ✅ | component: session |
| V-126 | live rider polling pauses in a hidden tab | 🔧 | map already did; dashboard count now does too; component: dashboard |
| V-127 | no memory growth over 20 page changes | ⬜ |  |
| V-128 | slow 3G: heading within 3 s on /services | ⬜ |  |

## Round 3 (2026-12-27): merge, release, sign-up path
| ID | Task | Status | Evidence |
|---|---|---|---|
| V-129 | bring in the other V1 session's live and unreleased commits | ✅ | merged; 631 unit and component tests passed |
| V-130 | fix that session's 2 failing tests | ✅ | test mistakes: letter case; a read counted as a save |
| V-131 | app icon number cleared on leaving the app | 🔧 | component: appshell |
| V-132 | sign-in returns to the page asked for, or to the priced booking | 🔧 | component: auth |
| V-133 | password can be shown | 🔧 | component: auth; 44 px button |
| V-134 | browser tests run on every push | 🔧 | CI `browser` job |
| V-135 | Firefox and Safari 3D road and video on a current build | 🟥 | CI Linux has no GPU; this Mac's test browsers are out of date |
| V-136 | release and check live | ⬜ | |


## Round 4 (2026-12-27): after release 9fa8b40
| ID | Task | Status | Evidence |
|---|---|---|---|
| V-137 | release the merged branch and check live | ✅ | live 9fa8b40; 31 pages at 360 and 1280 px: 0 axe violations, 0 console errors, 0 sideways scroll |
| V-138 | footer and 3D tests wait for what they need | 🔧 | CI timing failures on WebKit |
| V-139 | half-filled booking survives a tab switch; asks before a reload | ✅ | live 961c6c4; component: book |
| V-140 | password button announces its own label, not "pressed" | ✅ | live 961c6c4 |
| V-141 | a pasted link or message finds its tracking number | ✅ | live, the other V1 session's version |
| V-142 | dependency update pull requests (7 open, 3 major) | ⬜ | minor group first; vite 8 and TypeScript 7 need their own pass |
| V-143 | CI, Safari engine: home tracking box never shows "Delivered" (account delivery test) | ⬜ | fails on main dc948b6 too; check in real Safari; released anyway, owner's choice 2026-12-31 |
| V-144 | CI, Safari engine: 3D does not appear on the first mouse movement | ⬜ | fails on main dc948b6 too; a first-frame seek did not fix it; owner's choice to release. Blocked: reproducing needs Playwright WebKit 2388 (have 2311, which hangs); download needs the owner's yes |


## Safari check, 2026-12-31 (iOS 27.2 Simulator, iPhone 17e, live 961c6c4)
| ID | Finding | Status | Evidence |
|---|---|---|---|
| V-143 | home tracking box | ⬜ delivered case open | box opens /track and the lookup answers "Not found" for an unused number; a delivered parcel needs live data |
| V-145 | pages outside the site layout (tracking, sign-up, the road) open scrolled after a scrolled page | 🔧 | live: /signup 191 px, /world 4970 px; after: 0 on all; component: top-on-arrival; not released |
| V-146 | "Film" button: sound plays, picture black in the Simulator | ✅ no fault | owner checked on a real iPhone 2026-12-31: picture shows |
| V-147 | log-in, sign-up and password reset stay on "Please wait…" for good when the server never answers | 🔧 | browser with requests held: all four pages now say "We could not reach the server" after 20 s; unit: patient; not released |
| V-148 | a long one-word name in a heading widens the page; the phone zooms out and everything turns tiny | 🔧 | 320 px: page was 602 px wide, now 320; e2e account: long one-word name; not released |
| V-149 | closing the phone menu with Escape drops the keyboard to the top of the page | 🔧 | browser: focus returns to Menu; component: layout-nav; not released |
