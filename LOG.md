# Log (append-only)
## 2026-11-30 cycle 1 (branch work/hardening)
- done: T-001..T-008, T-010 | tests: 153 vitest, 45 playwright pass; budget 128 KB; Lighthouse desktop recorded in TEST_REPORT.md
- doing: nothing
- blocked: T-011, T-012, T-013 (questions in tracker.md); T-009 waits on hosting
- bugs open: none (B-004 lacks a regression test)
- next: owner answers; CI has never run remotely (no remote)
## 2026-11-30 cycle 2
- done: T-011, T-012 | tests: 153 vitest, 105 playwright (Chromium, Firefox, WebKit) pass; audit 0; budget 134 KB
- doing: nothing
- blocked: T-013 (domain, hosting, support contacts, legal review); T-009 waits on hosting
- bugs open: none
- next: manual check in the Safari app; owner inputs
## 2026-11-30 cycle 3
- done: forward travel through each shot (restarts at the cut); text tilt removed; weather off by default; vignette; back-to-top
- tests: 153 vitest, 99 playwright (3 engines) pass; budget 134 KB; frame time and Lighthouse not re-measured
- note: owner chose "keep my film, push deeper" over real footage
- 2026-11-30 travel deepened 22% -> 45% per shot; 153 vitest, 99 playwright pass
- 2026-11-30 zoom reduced to 8% per shot (owner: too much); suite pass
## 2026-12-01 cycle 4
- done: 1920x804 film rebuild; original audio; captions held on screen; smoke cut-out fix; gold accent; Track/Check price box; message box; header logo; slow-link film; remake brief; audit-brief.md
- tests: 153 vitest, 108 playwright pass; Lighthouse 100s; 8.3 ms median frame
- blocked: T-013; real Safari and devices; legal review
- next: owner review
- 2026-12-01 light theme with header toggle; 153 vitest, 111 playwright pass; light scroll 8.3 ms median
- 2026-12-01 light theme: veil removed, film relit in shader, headings on white cards; 111 playwright pass
- 2026-12-01 light cards softened to frosted warm paper; worst-case text contrast 5.2:1 or better (computed); 111 playwright pass; 8.3 ms median
- 2026-12-01 light cards softer still; worst-case contrast 4.5:1 or better (computed)
## 2026-12-01 cycle 5 (v0.2 prompt)
- done: film 22 MB; six-scene home; portrait uncropped; System/Light/Dark; Apple scale; weak-graphics mode; coming soon; B-004 test; MARKET.md
- tests: 153 vitest, 117 playwright pass; Lighthouse desktop 100, mobile perf 94-98
- open: R-011 legal; R-012 panel overlap; phone floating buttons can overlap content while scrolling
- next: owner decisions
- 2026-12-01 R-012 fixed: price scene reframed, questions scene framed beside panel; film buttons clear of panels on short screens; suite pass
## 2026-12-01 cycle 6 status
- done: B-007, B-008, B-006 test, R-015 test, RUNBOOK.md + scripts + tests, planning files restructured
- doing: nothing
- blocked: T-009, T-013, T-015, T-016, T-021 (questions in tracker.md)
- bugs open: B-009 (flaky tests)
- next: owner answers; 156 vitest / 138 playwright pass
- 2026-12-01 B-010 desktop home fix (T-023); 157 vitest, 141 playwright pass before a one-attribute change, then site+hardening+a11y rerun
- 2026-12-01 desktop: whole film on home, centred cards, branded sign-in and tracking, app top bar, caption repair (B-011, B-012; T-024, T-025)
- 2026-12-01 ending shows whole (B-013), no film lettering behind other pages (B-014); Lighthouse 100; final full browser run broken by Mac sleep, rerun owed
- 2026-12-01 23:03 full browser rerun 143/144 (B-009 flake, 4/4 alone). Owner chose a 3D road with film screens (D-010)
- 2026-12-01 desktop home 3D road with film screens (D-010, T-026); B-009 focus fixed; 149/150 before that fix, 162 vitest
- 2026-12-02 acted 3D world replaces film screens (D-011, T-027); 150/150 browser
- 2026-12-02 boss: shaved head, full beard with strands, glasses, scarf, smoke, close-up with soft focus; all characters 2048 px; 3D home always dark
- 2026-12-02 thirteen acted scenes with meaning (PLAN-3D.md, T-028): lit cars and cigar, sunglasses and lens shots, coin, tea stall, mirror, sunset; overlap check
- 2026-12-02 sunglasses sequence: reflections push-in, side-arc touch, hand-held glasses with rack focus (fourteen scenes)
- 2026-12-02 owner references: black acetate glasses, thick tan cigar, glasses flick hero shot (15 scenes), haze cones removed, dawn darker
- 2026-12-02 depot set and detailed lorry (cab, grille, planked body, painted tailboard, double rear wheels, plate); lamps, shutters, sign
- 2026-12-02 coin (star-faced coin, sparks, rising camera) and sunset (dusk gradient sky, low sun); sunrise darkened; sun glow only in its own scene
- 2026-12-02 handover (gold-sealed parcel, warm light, teal sash) and end (closer cast, star coin over the name, the last parcel)
- 2026-12-02 tea stall (canopy, sign, bulb, steaming kettle, glasses) and mirror chrome rim; teal edge light lowered everywhere
- 2026-12-02 boss: thrown tea glass with drops; men: opens on the five-to-five clock and a man's back, arcs to the boss; glare eased
- 2026-12-02 lorry scene: dead-centre head-on approach, flared roof lamps, wheel spray, camera ends alongside
- 2026-12-02 trucks only; lenses reflect lorries live; rain with ripples; district/state boards and shop signs; light pool + prebuild (5 s stall gone, 60 fps); film captions (T-030)

## 2026-12-02 People polish
Trousers no longer take the shirt colour (texture mask, flipped to match image orientation), people differ in height, contact shadows and self-shadowing added, mother sash curved. Checked: typecheck, lint, 163 unit tests, 3D road e2e in Firefox and WebKit (6 pass). Full 152-test suite not rerun since.

## 2026-12-02 Speed pass (home 3D + site)
Mac GPU, 1512x830@2x, scroll through all scenes: median frame 33.3 ms -> 16.7 ms (30 -> 60 fps); frames over 40 ms 44 -> 16-55 (machine was loaded: load avg 10-17, so hitch counts are noisy). Done: shadows redrawn every other frame at 1536px, light pool reuses vectors (no per-frame garbage), scene offsets cached instead of measured each frame, drawing pauses in a hidden tab, quality governor (every 40 frames slower than 50 fps -> 15% fewer pixels, floor 0.8, shown as data-ratio), other pages and sign-in prefetched when idle, pages fade in, controls ease, loading shows skeletons. Initial JS unchanged (128.8 KB gzip, limit 250). Checks: typecheck, lint, 163 unit tests; full e2e 150 pass, 2 fail (3D walk on Chromium software GL as before; one visual run hit the shared test database while another session was testing, passed alone). Firefox/WebKit 3D walk now fails at card centring because of the in-progress card at film 43.4 (other session). Not measured: real Safari, older GPUs, battery, Lighthouse.

## 2026-12-02 Site content pass
Added How it works (/how-it-works: steps, what you see at each status, handover code, who sees what) and Sitemap (/sitemap, built from the footer so it cannot drift); the Support page searches every FAQ answer; share and search metadata (Open Graph, Twitter card, Organization data) in index.html; footer links to both pages; new e2e file tests/e2e/pages.spec.ts (3 tests) and both pages in the axe run. All copy states only what the product does (no figures, reviews or promises added). Nothing deployed.
Also: Pricing shows a fare worked out line by line (same function as booking) and pricing questions; Services compares the three speeds; three new guides (tracking, receiving, choosing a speed). Signed-in a11y test failed once in the full a11y run and passed alone (shared test database with another session).
Also: 404 page lists useful pages; Track explains the number format; Support carries FAQ data for search engines; policy pages and guides print cleanly; Contact says what to include; Partners shows what every partner agrees to. Not run: Lighthouse (needs a fresh build that would replace the dist the other session previews).
Lighthouse (separate build, desktop preset): home 92 performance (one 345 ms start-up task in the main bundle; the rest scored 100) and 100 accessibility, best practices and SEO; pricing and support 100 in all four. Also: guide for late or damaged parcels (states that no insurance cover is offered); Areas explains the service-area rules.

## 2026-12-05 Animation engine loads after first paint
framer-motion now loads through LazyMotion (m components, domMax fetched as its own chunk). First-load JS 103.7 KB gzip; Lighthouse desktop home 100 performance (was 92), blocking time 0 ms (was 230). Full e2e: 181 passed, 10 failed while another session was testing on the same machine and database; all 10 passed when rerun alone. People files: WebP textures would save only about 22% (34 to 28 MB) since most of the size is geometry; not applied, because the current files may hold another session's rebuilds.

## 2026-12-05 Filling the sparse shots
flip: two lit sodium lamp posts and sagging street wires frame him against the stars. sunset: the red lorry rests behind him, the tea cart is open again, a lamp post, birds cross the pink sky. sunrise: a second stack by the wall, a porter carrying cartons, a DELIVERY POINT · OPEN 5 AM board, a lamp post, birds. thanks: lit windows with grilles, a No. 12 nameplate, a pot on the step and a kolam on the ground. Overlaps 0. Checked: typecheck, lint, 170 unit tests, 3D road e2e in Firefox and WebKit (8 pass).

## 2026-12-05 Chromium road test: slow software drawing
Cause: headless Chromium draws in software (about 3 s a frame at 1440x900), and the quality governor ignored frames over 250 ms, so it never lowered the resolution. The test failed with and without the shot fills (5d65796), at different steps. Fix in HomeRoad: a software renderer (SwiftShader, llvmpipe) starts at 0.5 resolution with a 0.4 floor; the governor now judges every 1.5 s (at least 8 frames), counts slow frames as 250 ms, and steps down harder when frames average over 120 ms. Graphics-chip machines keep the 1.5 start and 0.8 floor. Checked: 3D road tests 14 pass, 1 skipped as before (Chromium, Firefox, WebKit); 170 unit tests.

## 2026-12-06 sitemap.xml
public/sitemap.xml lists every public page, live service, area and guide on https://kadaisi-parcel.vercel.app; robots.txt points to it; tests/unit/sitemap.test.ts fails when the file drifts from the content (fix: UPDATE_SITEMAP=1 npx vitest run tests/unit/sitemap.test.ts).

## 2026-12-06 Tea stall filled
Tea scene: a man walks the far kerb under a navy umbrella in the rain, a parcel stack and a crate wait on the road beside him; overlaps 0. Desktop 3D road tests passed in Chromium, Firefox, WebKit (13 passed, 1 skipped as before). The phone-home test (phones and tablets get it too) failed once in WebKit with this change and passed at 390px without it, but its code was being edited by the 3D session at the time, so it is unproven either way.

## 2026-12-06 Second fill pass
Sunset: the two men now stand close enough to be in the frame with him. Thanks: a lit lamp post in the left foreground. End: two lorries with lamps lit stand behind the cast (not on phones). Overlaps 0. 172 unit tests; desktop 3D road tests pass in Chromium, Firefox and WebKit. The WebKit phone-road tests (390 and 1180) are intermittent: the 1180px one failed, passed, failed again with these changes, and failed once with road.ts at HEAD; the 390px one passed on rerun.

## 2026-12-06 fill: the signal shot
- done: the low-angle sky in `flip` no longer bare: flats with lit windows at both frame edges (one shared texture), finer star layer (fewer on phones), drifting cloud, a blinking plane; moving parts run through `updates`
- checked: shot captured at both ends, overlaps 0; other 29 stops re-captured warm and already dense
- next: owner reference sites; phone check of the same shot

## 2026-12-06 fill: dust in the light
- done: boss, coin, sunset, sunrise, handover, thanks and end carry floating dust (one cloud a scene, half on phones, moved through `updates`)
- checked: four shots captured, overlaps 0, road tests passed in Chromium (the one failure was the preview server being down mid-run; passed alone)
- reference site from the owner (getlayers.ai) studied: its lesson is atmosphere and depth in dark hero shots

## 2026-12-06 loading gaps
- found: while the road was still building (slow device or network) the canvas showed a half-built depot (no lorry, wall or people) over the poster
- done: the road canvas is invisible until its first scene is ready, then fades in (index.css); the poster stays meanwhile with a "BUILDING THE NIGHT ROAD…" label; regression test added (fails without the rule: 11 visible frames)
- checked: slow-device runs (CPU 3-4x, 1.6-20 Mbit) reach every scene fully built; test passes in Chromium, Firefox, WebKit

## 2026-12-06 regression and audit pass
- done: full e2e 200 passed, 1 skipped, 0 failed (12.8 min, all projects); vitest 172; typecheck, lint, npm audit 0; CSP allows the road worker (worker-src self); no unsafe sinks or secrets in src
- planning files reconciled (db5fca0); T-034 measured: 19 MB before first scene
- blocked: T-013, T-015, T-009, T-021, T-035 (owner); T-036 deploy waits for approval
- bugs open: none
- next: owner answers; T-034 if the owner accepts porters arriving after the first frame
- 2026-12-06 deployed to production from c092f0e (git archive copy; Vercel READY, aliased kadaisi-parcel.vercel.app); home, how-it-works, sitemap 200

## 2026-12-07 second card per home scene (T-037)
- done: six scene cards in the bare stretches of road, side-aligned, facts from site content only; shown with the 3D road
- tests: site, a11y, visual, responsive 54 passed 2 failed (both centring checks now scoped to the first cards, plus a new check for the side cards), then those two pass in Chromium, Firefox, WebKit
- note: a run killed by another script stopping every vite preview server is not a product failure
- 2026-12-07 pushed and deployed ca7cf4a (includes the new home cards, addb01c, and the phone no-overprint change, 3587566); live site checked: home 200, fares card seen with the 3D road
- 2026-12-07 phone visitors no longer see the performance read-out (only with ?perf); test added, passes in Chromium, Firefox, WebKit
- 2026-12-07 T-038 pushed and deployed (compact phone cards, ?bench); B-015 logged. T-034: 31 textures to WebP (-4.1 MB in repo, PSNR >= 36 dB, side-by-side screenshots same); motions.glb already optimal; under test
- 2026-12-07 T-034: no mp4 loads with the 3D on a phone; scene-0 files are ~all of the early bytes, so <8 MB needs a visible quality cut: not doing it [owner rule]. Texture slice only
- 2026-12-07 T-040 Lighthouse live mobile: perf 86, a11y 98, CLS 0.194, SEO 92 (robots.txt "unable to download" though it serves 200: tool artefact [A]); desktop run crashed. Fixed: road layout set before first paint, second-card headings h2; local mobile after: perf 93, a11y 100, CLS 0; site+a11y+responsive 54 passed, 1 skipped. Live re-measure after deploy
- 2026-12-07 pushed and deployed ed03711 (with the 3D session's WebP textures and frame pacing, its tests 157 passed). Live mobile Lighthouse: perf 93, a11y 100, CLS 0 (T-040 mobile met; desktop run still crashes). Road ready on live 24-57 s at ~220 KB/s from this Mac, 2.5-2.8 s served locally (R-020)
- 2026-12-07 T-041 + WebP textures live (ed03711); phone/desktop ready, overlaps 0 [peer check]; /real cached 1 d + 7 d stale-while-revalidate
- 2026-12-08 T-040 desktop: Lighthouse fails here (NO_FCP, known on this Mac); Playwright on live: CLS 0.000, blocking 0-34 ms; paint 29-54 s is NOT valid as a score (this network: HTML first byte 8 s, another CDN 180 KB/s). Re-time paint on a normal connection
- 2026-12-09 T-034 on branch t-034 (not merged): road shows before the porters; emulated 1 MB/s phone 17.8 s/13.3 MB -> 13.8 s/6.8 MB; 186 unit, 194 e2e + 2 reruns passed. Needs owner yes
- 2026-12-09 owner yes: T-034 and T-044 live (4a4a0ce); phone road visible after 8.9 MB (was 15.6); desktop blocking 0 ms
- 2026-12-09 T-045: road finishes while the view keeps moving (390x844, scrollBy 1px/250 ms: not ready in 60 s -> 1.1 s); 186 e2e + 7 rerun (DB was down) passed; merged to main by owner's blanket approval (via Campus session)
- 2026-12-09 T-046 live 0268369: unit 4 + e2e search on 3 engines pass, axe with palette open clean (red before the label-colour fix); live probe desktop+phone: no errors, no overflow
- 2026-12-10 T-052..T-056 + T-049 committed, not deployed; unit+db 193, e2e 221 + 50 rerun pass; migrations 20261210000000/100 applied locally only
- 2026-12-10 T-057..T-060, T-062, T-063 committed, not deployed; unit+db 195; e2e 224 + 12 rerun pass
- 2026-12-10 self red-team of the new code, fixed before release: error reports also drop emails, sign-in tokens and link parameters; an edited booking gets a new retry key; the parcel list file guards spreadsheet formulas; unit+db 197, e2e 50/50 (account, flow, pages)
- 2026-12-15 T-064 audit of the build since 10 December: 12 problems found and fixed, each tested except the search-box one (AUDIT.md); 203 unit and database tests pass; not deployed
- 2026-12-15 T-065 phone background at rest 15% -> 1% CPU, delivery-code order, smaller walking animations; 69 e2e + 2 rerun pass; not deployed
- 2026-12-15 T-066 second-pass audit (AUDIT.md E1-E28): dashboard query 2.2 s to 1 ms at 100k parcels (D-013), older parcels reachable, plain offline message, parcel page retry, large-text and tab-bar fixes; 205 unit and database tests pass; not deployed
- 2026-12-16 T-066 committed and merged with origin/main (not pushed): unit 245; e2e 253 passed, 1 flake passed 3 of 3 alone; migrations 20261210000000, 20261210000100, 20261215000000 applied locally only
- 2026-12-16 T-066 released: migrations 20261210000000, 20261210000100, 20261215000000 applied to the live database; main pushed (69732c2); deployed to Vercel, /version.txt matches
- 2026-12-17 T-066 E23: tracking page lookup is a plain request (no database client download); background page fetches wait 3 s; LCP 2.35 s to 1.5 s on slow 4G, 4x CPU; unit 257, browser 254 passed; not deployed
- 2026-12-17 T-066 E23 released: main 5ff8157 pushed (only my commit; the phone-map commits stay local) and deployed; /version.txt matches; live tracking LCP 2.2-2.5 s (best 1.98 s) on slow 4G + 4x CPU, 195 kB; no database change
- 2026-12-17 T-066 E23: tracking lookup starts from the first script (startTracking in main.tsx), used once; LCP 1.49 to 1.29 s on slow 4G, 4x CPU, one lookup; unit 259, browser 254 passed; not deployed
- 2026-12-17 T-066 E23 released: main ea46375 pushed and deployed; /version.txt matches; no database change; live tracking LCP six runs 1.7-3.8 s (about 2.5 s middle) on slow 4G + 4x CPU, one lookup, 194 kB, CLS 0
- 2026-12-17 B-025 / E29: SiteLayout scrolls to top only on new pages, not back or forward; browser test (fails without the fix on Firefox and WebKit); unit 259, browser 256 passed + 1 WebKit 3D-pointer flake that passed 4 of 4 alone; not deployed
- 2026-12-17 E30: header/footer/section-bar controls now 44 px (SiteLayout, interactive); browser test at 320 and 390; unit 259, browser 258 passed + 1 WebKit 3D-pointer test, also failing 1 of 3 on the released code (not caused by this); not deployed
- 2026-12-17 B-025 and E30 released: main ad8f213 pushed and deployed; /version.txt matches; live: back returns to the place on Chromium, Firefox and WebKit (4530 px), new page opens at 0, no header/footer/section control under 44 px at 320 and 390, no sideways scroll; no database change
- 2026-12-18 T-066 follow-ups released (c588472, owner "Yes, release"): full browser suite 281 passed, 1 skipped, 0 failed; 373 unit and component passed. Source: tracker.md (LOG.md catch-up on 2026-12-20, docs audit F-11)
- 2026-12-19 T-070 backup and restore drill on the local database passed; B-026 WebKit film picture fixed. Source: tracker.md
- 2026-12-20 B-027 and B-028 fixed; released 7a6f134 (owner "Yes, release"): migration 20261220000000_area_limits applied to production; 563 unit, component and database tests passed; build and budget passed (109.1 KB gzip). Source: tracker.md
- 2026-12-21 design audit and QA gate run, then findings 1, 3, 4, 5, 6, 10, 11, 12, 14 fixed (not released). Source: docs/qa/audit-2026-12-21.md
- 2026-12-23 full browser suite on work/design-audit: 281 passed, 1 skipped, 0 failed (21.8 min). B-029 fixed: migration 20261223000000, 564 tests pass; applied to local with psql because local history stops at 20261210000100 (later files are in the schema but unrecorded). Not on production.
- 2026-12-23 B-030 (F-14) fixed: rider loses parcel contacts once delivered or cancelled; assumption: follow the published promise; test red then green; 564 pass. Applied to local only.
- 2026-12-23 F-07 react-leaflet (Hippocratic-2.1) removed for own Leaflet wrapper + test; F-12 reworded. Browser suite 281 passed, 1 skipped.
- 2026-12-23 STATUS done: audit fixes, B-029, B-030, F-01, F-06 (written), F-07, F-12, minor deps. In progress: none. Blocked (owner): push and release, T-013 legal, T-035 SMTP, T-015 monitoring, OQ-06 backup setting, phone checks. Bugs open: none new. Next: pre-render for no-JS, text sizes.
- 2026-12-23 B-031 and tell-audit fixes: 570 unit and database tests passed; browser suite 305 passed, 1 skipped, 3 failed on a wrong test locator, fixed and re-run 3 passed. Pushed on the owner's word.
- 2026-12-23 released 2d15e6c to production; live smoke test (Chromium, WebKit): 51 sitemap routes 200, 0 errors.
- 2026-12-23 UX pass: shorter /services (planned services as one list, also /about), form first on /contact, film button only on home, header links on track and sign-in, one type scale via text-size-*.
