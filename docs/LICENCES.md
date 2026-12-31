# KP-LIC Licence and dependency register
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: owner, lawyer, builder   Answers: What licence covers each thing we ship, and which carry risk?
Classification: internal
Source of truth: `package.json`, each `node_modules/<name>/package.json` (read 2026-12-20), `public/real/**/LICENSE*`
Current as of: f328171, 2026-12-20

Licences below are the `license` field of each installed package, not legal advice.

## Shipped (browser) dependencies
| Package | Licence | Risk |
| --- | --- | --- |
| react, react-dom, react-router-dom, framer-motion, three, @supabase/supabase-js | MIT | low |
| leaflet | BSD-2-Clause | low |
| lucide-react | ISC | low |
| react-leaflet (removed 2026-12-23) | was Hippocratic-2.1 | Replaced by `src/components/leaflet-react.tsx` on `leaflet` (BSD-2-Clause); closes F-07 once released |

Transitive dependencies of the shipped bundle were not enumerated: [UNKNOWN -> builder, run a licence scan].

## Build and test tools (not shipped)
MIT for 29 of 33 direct packages. Others: Apache-2.0 (`@playwright/test`, `lighthouse`, `typescript`), MPL-2.0 (`@axe-core/playwright`). Full list is in `package.json`; installed licences read 2026-12-20.

## Assets
| Asset | Licence | Source |
| --- | --- | --- |
| People and motions (Microsoft Rocketbox) | MIT | `public/real/people/LICENSE-Microsoft-Rocketbox.txt` |
| Skies, textures, props (Poly Haven) | CC0 | `public/real/LICENSE-PolyHaven.txt` |
| The film, its audio, stills, posters, Tamil lines | owner's own work [UNKNOWN: music, voice and any third-party rights -> owner] | `public/media/` |
| Map tiles | OpenStreetMap, "light use only"; attribution required [UNKNOWN: is attribution shown? -> builder]; R-008 | tile host |
| Fonts | [UNKNOWN: font files and licence -> builder]; `font-src 'self'` | `public/` |
| Icons (lucide-react) | ISC | package |

## Other
Tobacco imagery (cigar, `SHOW_CIGAR` in `src/world/models.ts`) is a legal question, not a licence one: R-001. The project's own licence: [UNKNOWN: none stated in the repository -> owner].

## Known limits
Dev-dependency advisories are tracked in `tracker.md` T-021 (4 moderate, RECORDED 2026-12-09); `npm audit` not re-run today.

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue; found F-07 |
