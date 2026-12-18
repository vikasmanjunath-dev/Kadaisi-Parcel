# Tracker
Status: ⬜ todo · 🟦 doing · ✅ done · 🟥 blocked · ⏸ parked. Progress (done/rows, parked excluded; recounted 2026-12-17): M1 2/2; M2 30/31; M3 4/6; M4 2/5; M5 12/12.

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
| T-013 | M4 | legal, domain, support contacts (hosting done 2026-12-03) | P0 | - | 🟥 | owner | values provided | KR1.1-1.3 |
| T-021 | M4 | update dev-only dependencies | P3 | 2 | ✅ | | `npm audit` 0 | done 2026-12-09 (owner: everything approved): vitest 5.1.2, lighthouse 13.7.0, audit fix; 37 → 4 moderate (build-time workbox, glob, minimatch via vite-plugin-pwa; the fix is a forced downgrade, left); shipped 0; 185/186 unit pass in a copy (the 186th needs git, passes in the repo), tsc, lint, build pass |

| T-023 | M2 | desktop home: full-page capture intact, no empty scroll, header aligned, controls clear of panels | P1 | 3 | ✅ | | e2e desktop home | KR2.1 |
| T-024 | M2 | desktop: whole film on home, branded sign-in and tracking, top bar in the app | P1 | 8 | ✅ | | e2e whole frame; screenshots at 6 sizes | KR2.1 |
| T-025 | M2 | home: content centred as a SaaS layout; header centred | P1 | 5 | ✅ | | e2e desktop home; screenshots light and dark | KR2.1 |
| T-026 | M2 | desktop home: 3D road with a film screen at each gate (owner's demo, D-010) | P1 | 13 | ✅ | | e2e 3D road; unit flight; screenshots | KR2.1 |
| T-027 | M2 | home world with acted scenes, realistic people, directed camera (D-011) | P1 | 13 | ✅ | | e2e 3D road; screenshots | KR2.1 |
| T-028 | M2 | thirteen meaningful scenes, lit vehicles and cigar, sunglasses sequence, alignment check (PLAN-3D.md) | P1 | 8 | ✅ | | e2e overlaps 0; screenshots of all scenes | KR2.1 |
| T-029 | M2 | style from owner's references: black acetate glasses, tan cigar, flick shot, darker dawn (STYLE-REFERENCES.md) | P1 | 5 | ✅ | | screenshots; unit; e2e | KR2.1 |
| T-030 | M2 | trucks only; live truck reflection in the glasses; 3D rain with ripples; highway boards; fixed light pool and prebuild; captions | P1 | 13 | ✅ | | screenshots of all 15 scenes; frame times; unit | KR2.1 |

| T-031 | M2 | home: fill bare shots (signal sky, dust in seven lit scenes); never show a half-built road while loading | P1 | 4 | ✅ | | e2e 'never shown half-built' fails without the fix; screenshots; overlaps 0 | KR2.1 |
| T-032 | M2 | phone: 3D road drawn in a worker, scenes built ahead, 20-30 fps tiers | P1 | 13 | ✅ | | e2e phone road at 390/768/1180 px | KR2.1 |
| T-033 | M2 | content pages as SaaS, how-it-works, sitemap, guides, speed pass (Lighthouse 100, first JS 104.7 KB) | P1 | 20 | ✅ | | e2e pages (7), unit sitemap, budget | KR2.1 KR2.3 |
| T-034 | M2 | first scene ready sooner: shrink what loads before ready (porter GLBs, night sky, road textures) | P2 | 6 | ⏸ | | bytes before data-ready < 8 MB; look unchanged in screenshots Parked 2026-12-17: phones no longer load the road (T-050); desktop figure not re-measured, owner call. | R-020; measured 2026-12-06: 19 MB, porters' models and motions 7.3 MB (needed by scene 0), sky 1.8 MB (1024x512 hdr), road textures 2.5 MB: at most 2 MB saved without a visible change, so a real cut needs the porters to arrive after the first frame (owner call); 2026-12-09 owner yes, live (4a4a0ce): porters after the set; emulated phone 8.9 MB before the road shows on live (6.8 MB local), still over 8 |
| T-035 | M4 | switch email confirmation on after custom SMTP | P1 | 2 | 🟥 | owner: sender, domain | sign-up needs the emailed link | R-019 |
| T-036 | M4 | deploy latest main to Vercel (pushed is not deployed [A]) | P1 | 1 | ✅ | | 2026-12-06 deployed from c092f0e (git archive); home, /how-it-works, /sitemap.xml 200; new CSS rule live | KR1.1 |
| T-037 | M2 | home: a second card in each scene's bare stretch of road (booking steps, fares, vehicles, tracking, safety, who it is for), facts from site content only | P1 | 4 | ✅ | | e2e site/a11y/visual/responsive; screenshots desktop and phone | KR2.1 |
| T-038 | M2 | phone: `?bench` times each part of the 3D on the phone itself | P1 | 2 | ✅ | | live table seen on emulated phone, 2026-12-07 | KR2.1 |
| T-039 | M2 | phone lag: cut the costliest part the `?bench` table names, with no visible change | P1 | 6 | ⏸ | owner: screenshot of /?bench from the Android phone | same table, lower ms; screenshots unchanged Parked 2026-12-17: phones no longer run the road (T-050); the bench stays for tablets. | KR2.1 |
| T-040 | M2 | re-measure Lighthouse (desktop, mobile) on the live site since the phone road; record in TEST_REPORT.md | P1 | 2 | ✅ | | `npx lighthouse https://kadaisi-parcel.vercel.app` scores written; KR2.1 met or a task per miss | KR2.1 | mobile met 2026-12-07; desktop measured 2026-12-09, miss → T-044 |
| T-041 | M2 | phone: frames paced to the screen (worker rAF), chip probed without stalling | P1 | 2 | 🟦 | | e2e phone road passes; live read-out steady; owner says jitter gone (deployed ed03711, 2026-12-07; owner check open) | KR2.1 |
| T-042 | M3 | the live site names its commit: write `/version.txt` at deploy (R-022) | P2 | 1 | ✅ | | `curl https://kadaisi-parcel.vercel.app/version.txt` equals the deployed hash | live /version.txt = deployed hash (ef45e7d) after an archive deploy; checkout builds also stamp (eaba0a5) |
| T-043 | M2 | content stays visible when the animation file fails to load (B-016) | P1 | 2 | ✅ | | `npx playwright test pages.spec.ts -g "animation file"` passes in 3 engines (f926d26; live 2026-12-09) | KR2.1 |
| T-044 | M2 | desktop home: take the road build off the main thread (worker as on phones, or slices) in `src/world/**`, `HomeRoad.tsx` | P1 | 8 | ✅ | | `npx lighthouse <live> --preset=desktop` perf >=95, blocking <200 ms; road screenshots unchanged | live 2026-12-09 (4a4a0ce): home desktop perf 100, a11y 100, bp 100, blocking 0-20 ms; mobile perf 99 |
| T-045 | M2 | phone: road never becomes ready while the view keeps moving (queued build jobs run only on a still frame) in `src/world/road.ts` (3D session) | P2 | 3 | ✅ | | 390x844 touch, `scrollBy(0,1)` each second: `data-ready` within 10 s (now 90 s+); unscrolled stays 2-3 s | live 2026-12-09 (ef45e7d): phone scrolling from the first frame, road ready 3.4 s (was never in 60 s) |
| T-046 | M2 | site search (header button, Ctrl/⌘ K, `/`) and smoothly opening FAQ rows, from the reference libraries (Vengeance UI search, Animate UI accordion): `SearchPalette.tsx`, `SiteLayout.tsx`, `index.css` | P2 | 4 | ✅ | | `npx vitest run tests/unit/search.test.ts`; `npx playwright test pages.spec.ts -g "search opens"` (3 engines, includes axe with the palette open) | live 0268369: adyar -> /areas/adyar, tracking number -> Track; axe 0 serious; KR2.2, KR2.3 (bundle unchanged: palette lazy) |
| T-047 | M2 | copy button on tracking numbers (Track page, shipment detail) with a toast | P2 | 2 | ✅ | T-046 | e2e: click copies the number, button label changes, axe clean | KR2.2 |
| T-048 | M2 | tracking progress bar that fills per status step (CSS, reduced-motion safe) | P3 | 3 | ✅ | | e2e: bar width matches the status step; axe clean | KR2.2 |
| T-049 | M2 | card hover/press polish on Tiles, Cards, Steps (CSS only, hover devices only) | P3 | 2 | ✅ live | | visual snapshots unchanged on touch projects; no layout shift | KR2.1 |
| T-052 | M5 | sender shares the tracking link (share sheet, else clipboard) on shipment and Track pages | P2 | 1 | ✅ live | | e2e account: copied text ends `/track/<awb>` | KR3.1 |
| T-053 | M5 | 'Book again' fills the form from a delivered or cancelled parcel; nothing is sent until confirmed | P2 | 2 | ✅ live | | e2e account: pickup and drop prefilled | KR3.1 |
| T-054 | M5 | printable parcel label (tracking number, receiver, drop address); only the label prints | P2 | 2 | ✅ live | | e2e account: print media shows label with awb, button hidden | KR3.1 |
| T-055 | M3 | browser errors stored in our own database: `client_errors`, `log_client_error` (100/h, no ids or query strings, 30 days), review.sql, privacy text (ADR D-012) | P1 | 4 | ✅ live | | security test + e2e report once | R-018 |
| T-056 | M5 | a retried booking books once: `request_key` per form, unique per sender; client falls back if the database is not migrated | P2 | 3 | ✅ live | | security test: same key, same parcel | R-015 |
| T-057 | M5 | rider sees today's and this week's delivered count and fare total on the dashboard (from their own shipments; no payout claims) | P3 | 3 | ✅ live | | unit test of the sums; e2e account: card shows 1 parcel | KR3.2 |
| T-058 | M5 | sender texts the receiver the delivery code and tracking link from their own phone (`sms:` link, copy button) | P2 | 2 | ✅ live | | e2e account: link carries code and `/track/<awb>` | KR3.1 |
| T-059 | M5 | 'Use my last pickup' on the booking form (from the last parcel; nothing new stored) | P3 | 1 | ✅ live | | e2e account: pickup address filled | KR3.1 |
| T-060 | M5 | find a parcel on the dashboard; sender downloads their parcel list (CSV, built on the device) | P3 | 2 | ✅ live | | unit test of the file; e2e account: download name | KR3.1 |
| T-061 | M4 | CI has never run on GitHub (0 runs, workflow active, Actions enabled); find out why before relying on it for checks or an uptime job | P1 | 1 | 🟥 | owner: open the repo's Actions tab | one green run | M4 exit |
| T-062 | M5 | cancel parcel and release job ask before acting | P1 | 1 | ✅ live | | e2e account: keep leaves it booked, confirm cancels | KR3.1 |
| T-063 | M5 | rider copies pickup and drop address in one tap; tracking page reminds a receiver about the code while the parcel is moving | P3 | 1 | ✅ live | | e2e account: copy button visible | KR3.1 |
| T-064 | M5 | production audit of the recent build: error-report privacy and 30-day purge, parcel list and file past 200 parcels, rider week totals, 320 px SMS button, early "Book again", label print, keyboard focus | P1 | 4 | ✅ live | | AUDIT.md | KR2.2 |
| T-066 | M5 | second-pass audit of the recent build: dashboard read rule, parcels past 200, offline and retry, large text, tab underline, error-log flood protection | P1 | 6 | ✅ live | T-064 | AUDIT.md; e2e account, database tests | KR2.2 |
| T-050 | M2 | phones (touch, under 600 px) get PhoneTheme, a CSS/SVG night map, not the 3D road (D-014) | P0 | 8 | ✅ live | | cfd45eb; 0.4 MB vs 8.9 MB, 60 fps at 6x CPU; e2e site, world | KR2.1 |
| T-051 | M2 | phone map v2: India-wide, Chennai zoom, 5-step status, ETA, sample code, Chennai-only line | P0 | 8 | ✅ live | T-050 | fa2d4ac; e2e site, visual, a11y | KR2.1 KR2.2 |
| T-065 | M2 | phone background at rest 15% to 1% CPU, code card order, failed download keeps the page (B-021..B-023), walking animations 16-bit | P1 | 4 | ✅ live | T-051 | e2e site: rest restyles under 30 per 3 s, blocked file | KR2.1 |
| T-067 | M2 | audit of the phone map: cities and route on land, road km, no overprinted labels, late sections (B-024) | P1 | 6 | ✅ live | T-065 | tests/unit/phoneMap.test.ts 9 checks; e2e site | KR2.2 |
| T-068 | M2 | India names step aside while the zoom into Chennai overlaps both maps | P2 | 1 | ✅ live | T-067 | 65e239d; e2e phone home; live check 390 and 320 px | KR2.2 |
| T-069 | M2 | phone gate also for a phone held sideways (touch, under 500 px tall): the map, not the 3D road; route panel starts below the film button and stops at the card | P1 | 2 | ✅ built, not live | T-068 | e2e site: 3 sizes + tablet keeps road (fails without the CSS); site, responsive, world, a11y, visual 84 passed, 1 skipped | KR2.1 |

## Questions for the owner (default)
1. Lawyer's answer on goods carriage and the film? (do not launch until answered)
2. Hosting? (Vercel + Supabase after a pricing check; you create accounts)
3. Support phone and email? (stay hidden)
4. Monitoring service? (pick with hosting)
5. GitHub Actions shows no runs at all: is it disabled for your account? (open the Actions tab; default: leave CI local)
6. 'Open in maps' for riders sends the address to a map company on tap; add it? (default: no, copy button only)

## Next 5
1 owner: look at the live phone map on the real phone (T-051, T-067, T-068); /?bench only matters for tablets now (T-041). 2 owner: domain, legal, support, sender, monitoring, Actions tab (T-013, T-035, T-015, T-061). 3 B-025 (app session): back navigation lands at the top of the page (`SiteLayout.tsx`, scroll only on push). 4 T-009 per-source enquiry limit needs the edge key (hosting). 5 owner call: desktop road download size, default leave (T-034 parked).

## Changelog
- 2026-11-30 git started; hardening. 2026-12-01 v0.2.0; planning files restructured.
- 2026-12-03 live on Vercel + Supabase (Tokyo); email confirmation off at owner's request (R-019).
- 2026-12-06 reconciled: phone road (T-032), pages and speed (T-033), fills and no half-built road (T-031) done; first JS 104.7 KB; 172 unit tests, lint, typecheck, audit 0 clean; stale hosting, region, desktop-only and KR lines fixed; T-034..T-036 added.
- 2026-12-07 second home cards live (T-037); phone read-out only with ?perf; ?bench shipped (T-038); T-039 waits on the owner's phone; T-040 added (KR2.1 unmeasured since the phone road); R-021 added.
- 2026-12-08 live now sends COOP, so main's newer commits were deployed by another session [F header; exact hash A]; KR2.1 mobile met; T-040 desktop open; T-042, R-022 added; T-034 target flagged unreachable as written.
- 2026-12-08 T-042 built (5d304fe, git archive stamps the hash), waiting for a deploy; 186 unit tests pass; browser run 204/2 failed while the Mac slept, 2 tests still to re-verify.
- 2026-12-09 four unverified tests pass awake; T-040 done (desktop perf 65, KR2.1 missed); T-043 done, T-044 added. Mac sleeping on battery stalls long runs: keep it powered for full runs.
- 2026-12-09 deployed 03ad726; live /version.txt matches, /services stays visible with the animation file blocked (Chromium, WebKit); T-042 done. Rollback: promote the previous Vercel deployment.
- 2026-12-09 T-044 built: desktop road in the worker (Chrome family), local blocking 816 → 0 ms; waiting for deploy and live score. Local db start fails in this folder: supabase/.temp pins postgrest v17.1, not on this Mac.
- 2026-12-09 full suite on fe457bd: all pass (2 re-run alone, shared-database cross-talk); five inner pages meet KR2.1.
- 2026-12-09 live 4a4a0ce (T-044 + T-034, owner yes in the 3D session); other pages and home meet KR2.1; home SEO 92 is Lighthouse's robots.txt audit, which fetches fine by hand [A: tool quirk]; T-045 found.
- 2026-12-09 KR2.1 met on desktop and mobile (home, five inner pages); KR2.3 106.0 KB gzip of 250.
- 2026-12-09 T-021 done: dev tools updated in a scratch copy first (shared node_modules untouched; run `npm ci` in the repo when no test run is active).
- 2026-12-09 live ef45e7d (T-045 + dev tools + version stamp): home ready on phone 3.4-7.7 s, desktop Chromium 8.0 s, WebKit 5.2 s, Firefox 7.4 s (this Mac's network), 0 overlaps, 0 errors; T-042, T-045, T-021 done.
- 2026-12-09 B-017 (owner screenshot): cards covered by fixed captions fixed; test at 2 window sizes fails without the fix; 134 site, page, a11y, visual tests pass.
- 2026-12-09 B-017 live (501ab8f): live probe at 1000x570, 1280x720, 1440x810 scrolled end to end: 0 captions over cards (before: 2 at 1000x570).
- 2026-12-09 live audit at 1000x570 (12 card positions), 390x844, 360x640, 820x1180: no text-on-text; cards taller than the visible 510 px (areas, handover beats, FAQ card) have their top under the header when centred, reachable by scrolling [A: acceptable]; tablet probe hit is the film-controls strip, not text.
- 2026-12-09 live crawl (501ab8f): 63 URLs x desktop+phone, 126 loads: 0 console/page errors, 0 failed requests, 0 serious/critical axe, 0 horizontal overflow, 0 broken images, one h1 each, titles+descriptions present; 23 further internal links all <400; /app* gate to /login; unknown paths show noindex Page-not-found but answer HTTP 200 (SPA) [R: low]; CSP, HSTS, nosniff, DENY frame, referrer and permissions headers present; /world linked in footer but not in sitemap [A: fine].
- 2026-12-09 reference libraries (Vengeance UI, Animate UI, Uiverse, ForgeUI; UI Lora not found) reviewed: copied ideas not code (they target Next.js/shadcn; we keep the 250 KB budget); T-046 live 0268369 (search + smooth FAQ; contrast flaw found live, fixed, test now checks it); T-047..T-049 queued. Full suite on fe65104: 218 passed, 1 skipped; one webkit 3D test flaked once under load [R: low].
- 2026-12-09 T-047 built (copy button; account e2e on 3 engines + mobile, 86 browser tests, 190 unit, JS 106.0 KB); B-018: live search button too narrow at 320 px, fixed locally, needs a deploy. Run the responsive suite before every header change.
- 2026-12-09 live b8d994f = origin/main (version.txt matches): T-047 and B-018 live. Android emulator (Chrome 133, Mac GPU) ran the road in the worker, page thread ~90% idle while touch-scrolling, no Android-only fault; it cannot show a phone chip's cost, so T-039 still waits on the owner's /?bench table.
- 2026-12-09 T-048 built (Timeline progress bar; account, a11y, responsive, visual suites pass on all engines); waiting for a deploy yes.
- 2026-12-09 live cfd45eb (owner yes): phone-only PhoneTheme from the 3D session; 390/320 px no road files, 0.04 MB at load; desktop road ready; webkit 3D pointer test flakes in full runs (2 of 2), passes alone 3 of 3 [R: low, order/load].
- 2026-12-09 T-050 live cfd45eb (owner yes): phones (touch, <600 px) get PhoneTheme, a CSS night map with a parcel travelling the route (0.4 MB vs 8.9 MB, 60 fps at 6x slower CPU, no 3D); tablets and computers keep the road. T-039/T-041 now apply to computers and tablets only; owner to judge phone feel.
- 2026-12-10 T-051 phone theme v2 (live as fa2d4ac): ~200 cities/district HQs, Chennai city zoom (10 service areas marked, the rest labelled drawing only), 5-step status, ETA, sample delivery code. 0.51 MB, 60 fps at 6x slower CPU. Suite 141/147 + 1 skipped; the 5 failures (desktop road, webkit link errors) are flaky or already fail on 6b443fb. Owner said yes; live as fa2d4ac.
- 2026-12-10 live fa2d4ac (owner yes): phone map v2 with Chennai-only line; live 390 px 3 of 3 loads, 320 px checked, no errors. NOT verified: account, flow, signed-in a11y, enquiries, screenshots past sign-up, rls/ops: local Supabase down (Colima VM I/O errors; Data volume 98% full, 10 GB free). B-019, B-020 open.
- 2026-12-10 live 9f1d0b0 (owner: push and deploy): B-019 (320 px header, title ends 116, button starts 133) and B-020 (webkit 768, 32 footer links walked, 0 errors) fixed live. Open: local Supabase down (Colima I/O errors), DB-backed tests unverified since 13a6469.
- 2026-12-10 T-049, T-052..T-056 built: full suite 221 passed, 3 failed on one stale test locator (the print label repeats the tracking number), fixed and rerun 50/50; 193 unit and database tests; JS 106.6 KB. Local test database migrated; production needs `npx supabase db push` (two migrations) on the owner's yes.
- 2026-12-10 T-057..T-060, T-062, T-063 built: full suite 224 passed, 3 public-page tests failed on timeouts under load and passed 12/12 alone; account flow 9/9 on 3 engines; 195 unit and database tests; JS 106.6 KB. Not deployed (batch 1 and 2).
- 2026-12-10 self red-team of the new code, fixed before release: error reports also drop emails, sign-in tokens and link parameters; an edited booking gets a new retry key; the parcel list file guards spreadsheet formulas; unit+db 197, e2e 50/50 (account, flow, pages)
- 2026-12-15 T-064 audit of the build since 10 December: 12 problems found and fixed, each tested except the search-box one (AUDIT.md); 203 unit and database tests pass; released 2026-12-16
- 2026-12-15 T-065 live (4eb2471): phone background idle load 15% -> 1% (B-021), code card order (B-022), walking animations stored as 16-bit (motions.glb 1.33 -> 0.62 MB compressed; largest difference 0.000015). site+world+a11y+visual+responsive: 69 passed, 1 skipped, 1 failed under load (passed 2/2 alone).
- 2026-12-15 T-066 second-pass audit (AUDIT.md E1-E28; released 2026-12-16): dashboard query 2.2 s to 1 ms at 100k parcels (D-013), older parcels reachable, plain offline message, parcel page retry, large-text and tab-bar fixes; 205 unit and database tests pass
- 2026-12-16 T-067 audit of the phone map, live (4eb2471): cities and the drawn route stay on land, no overprinted labels (all 10 service areas and 7 stops always named), road km (about 2,311 Bengaluru to Ahmedabad), late-mounting sections, failed background download (B-023, B-024). 60 fps at 6x CPU (worst frame 17 ms), 0.60 MB, 0% CPU at rest; e2e 155 passed + 2 reruns, unit 212.
- 2026-12-17 T-068 phone map: India names step aside during the zoom into Chennai (no overprinting mid-transition); live 65e239d (owner: "deploy the phone map changes"); live 390 and 320 px: note, zoom fade, 0 errors.
- 2026-12-17 plan sync: T-049, T-052..T-064 marked live (release 2026-12-16: three migrations applied, main pushed, version matches; live bundle holds "Use my last pickup", "Book again", request_key); rows added for T-050, T-051, T-065, T-067, T-068; T-034 and T-039 parked (phones no longer load the road); initial JS 108.6 KB [F, vite build + budget]; D-014 and A-001 fixed in blueprint.
- 2026-12-17 T-068 live check on real Android Chrome (emulator, Android 36): hero, price card, areas card and Chennai zoom render cleanly over the map; no overlap. Live load on emulated 390 px, slow 4G, 4x CPU, 3 runs: FCP = LCP 1.4-1.9 s, CLS 0.000-0.001, blocking time 63-189 ms, 0.46 MB [F]. Owner's own phone still to check (T-041).
- 2026-12-18 T-069 audit gap found: a phone on its side (844x390) failed the 600 px gate and got the 3D road. Fixed in FilmBackground; film button covered the Chennai-only note, route panel hid under the card (fixed in CSS, down to 568x320). Map weight [F]: 1,260 elements, heap 4.8 MB flat after 40 scrolls, listeners flat. Local main, not live.
- 2026-12-18 T-066 follow-ups live (c588472, owner "Yes, release"): back button keeps scroll, 44 px touch targets (E29, E30), tracking lookup from first script (E23), /track canonical + own description (peer request; seo e2e now covers /track). Full browser suite on c588472: 281 passed, 1 skipped, 0 failed (18.7 m); 373 unit and component pass. Open: E23 live median about 2.5 s vs 2 s target (needs real phone, X1), CI never ran (X3).
