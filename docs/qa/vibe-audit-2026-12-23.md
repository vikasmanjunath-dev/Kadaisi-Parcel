# Tell audit, 2026-12-23 (16-domain prompt v2, AUDIT mode, domain: logistics)

Read-only. Branch `work/design-audit` plus the uncommitted fixes. Scan: the prompt's `vibe-scan.mjs` on a copy of `src`, `public`, `index.html` and package files (82 files, 44 rules), then every hit checked by hand.

## Result

| Measure | Scanner | After checking |
| --- | --- | --- |
| Raw score | 53 | 33 |
| Band | vibe-coded | vibe-coded (31+) by the rubric, mostly from deliberate style choices |
| Critical / major / minor | 2 / 10 / 3 | 0 / 10 / 3 |
| Ship gate | fails | fails: 10 majors have no written exception |

## False positives

| ID | Claim | Fact |
| --- | --- | --- |
| TR05, TR06 (critical) | no Terms or Privacy page | `/terms` and `/privacy` are registered in `src/main.tsx:22`; the scanner only matches file names and literal `href`s |
| UX01 | focus outline removed | global 3 px `:focus-visible` ring; the removals have another cue (checked 2026-12-21, 40 Tab stops) |

## Fix (real problems)

| # | ID | Finding | Evidence | Size |
| --- | --- | --- | --- | --- |
| V1 | logistics 9.2 | Map pin status is colour only: "connected" (green) and "requested" (orange) are the same dot. | `index.css:251-252` | S: give "requested" a hollow ring |
| V2 | logistics 9.2 | No "as of" time on the public tracking page or the live rider count. | no match in `Track.tsx`, `MapPage.tsx`, `Timeline.tsx` | S/M |
| V3 | TR07 | No company address, registered name, email or phone anywhere. | `src/content`, `index.html` | owner supplies facts, then S |
| V4 | CD03 | 117 raw colour literals in `src/components` (another 458 are 3D scene colours in `src/world`, which are art, not UI). | grep count | M |
| V5 | CW01 | An em dash stands for "no value" in the phone map readout. | `PhoneTheme.tsx:247` | S |

## Excuse, if the owner agrees (needs a line each in `docs/design-brief.md`)

| ID | Present | Proposed reason |
| --- | --- | --- |
| IC01 | Lucide icons | one icon family, one stroke weight, used consistently |
| SD01, SD06, MO01, SD09 | large radii, glass, hover lift | the Apple-style pages the owner asked for; blur is already off on inner-page cards |
| CL01 | gradients | film legibility scrim; avatar colour derived from the name to tell people apart |
| IC02 | a heart glyph | drawn inside the 3D scene, not a UI icon |
| TR14 | "Coming soon" | planned services are labelled as not bookable, which is honest |
| MO04, CP01 | loading pulse, check bullets | loading feedback; lists of what is included |

Note: the logistics pack asks for a denser "operational" style (language L2) for dispatch screens. This product has no dispatcher console, so only its tracking, map and rider rules were applied.

## Not covered

The scan reads text only. Not run: the squint, greyscale and logo-swap tests, screenshots for this prompt, offline and poor-GPS behaviour of rider actions (only one `navigator.onLine` use exists), 56 dp rider targets, and the other tells among the prompt's 154 that no script checks. Proof tells (fake testimonials, metrics, logos) found none by text search.

## Fixed 2026-12-23 (not pushed)

| # | Change |
| --- | --- |
| V1 | "Requested" map dot is a white ring with an orange edge; "connected" stays filled. |
| V2 | Public tracking shows "Status as of <time>" (Chennai time), and "Could not refresh" when a refresh fails; the live map adds "last updated" while reconnecting. Tests: `tests/component/track.test.tsx`. |
| V5 | The phone map readout starts with "NEXT …". |

V3 needs the owner's business details; V4 is not started.
