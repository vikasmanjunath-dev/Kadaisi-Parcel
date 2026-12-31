# Changelog
Format: newest first. Dates are ISO. Source of every line: `LOG.md` and `tracker.md`. Current stamp: [docs/STATE.md](docs/STATE.md).

## Unreleased
- 2026-12-20: documentation suite added under `docs/`.
- 2026-12-21: design audit and QA gate (`docs/qa/audit-2026-12-21.md`), then fixes: inner-page glows use the accent token (no second hue); glass shadows use `--shadow-*`; 16 radii and 3 shadows moved onto tokens; film captions at 12 px minimum; region chips and price chips get 44 px hit areas; mobile header fits at 390 px and reflows under the WCAG text-spacing override at 320 px; service-worker script deferred (mobile Lighthouse 94 -> 95 to 98); `<noscript>` now carries readable copy and links. Visual baselines refreshed for the header. Old files kept in `_archive/2026-12-21-small-fixes/`.

## 2026-12-20 release `7a6f134` (owner "Yes, release", `tracker.md`)
- Migration `20261220000000_area_limits.sql` applied to production: area names 1 to 40 characters, no control characters (B-027).
- `/track/<impossible number>` answers Not found at once, with no lookup (B-026 in `tracker.md`; see F-09 for the ID clash).
- Site layout tests and fixes: canonical address, key press with no element target, public pages with one h1 and no axe violations (git log 2026-12-20).

## 0.2.0 (version in `package.json`; no tag, [UNKNOWN: release date -> owner])
- 2026-12-18 released `c588472`: back keeps scroll, 44 px targets, canonical `/track` (`tracker.md`).
- 2026-12-17 released `ad8f213`: back navigation keeps scroll position (B-025), header, footer and section controls are 44 px (E30).
- 2026-12-17 released `ea46375`: tracking lookup starts from the first script, LCP 1.29 s locally on slow 4G (T-066 E23).
- 2026-12-16 released `69732c2`: migrations `20261210000000`, `20261210000100`, `20261215000000` applied to the live database (booking retry key, error reports, parcel read rule).
- 2026-12-10 to 2026-12-15: parcel file export, parcel page actions, rider totals, audit T-064 (12 problems fixed, `AUDIT.md`).
- 2026-12-09: phone background replaced by an SVG map (D-014).
- 2026-12-03: first live deploy on vercel.app with hosted Supabase.

## 0.1.0 (tag exists per `plan.md`)
- Public site, customer and rider app, 3D film background, `/world`.

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | Created from `LOG.md` and `tracker.md` |
