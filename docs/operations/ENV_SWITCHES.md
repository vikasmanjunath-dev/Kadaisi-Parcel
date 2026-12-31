# KP-ENV Settings and tunable numbers
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: builder, operator   Answers: Which setting or number can change behaviour, where does it live, and who may change it?
Classification: internal
Source of truth: `.env.example`, `src/lib/config.ts`, `src/lib/domain.ts`, `supabase/migrations/`
Current as of: f328171, 2026-12-20

Build-time variables are baked into the bundle at `npm run build`. Never put a service key in one: only the public anon key belongs in the browser.

## Environment variables
| Name | Default | Effect | Who may change |
| --- | --- | --- | --- |
| `VITE_SUPABASE_URL` | none (local `http://127.0.0.1:54321`) | Database address. If unset the app runs in "not configured" mode | owner, in Vercel and `.env.local` |
| `VITE_SUPABASE_ANON_KEY` | none | Public key | owner |
| `VITE_AREA_BOUNDS` | `12.85,13.23,80.10,80.32` | Service box. Malformed means Chennai. Must match `app_config` | owner with a migration |
| `VITE_SUPPORT_EMAIL`, `VITE_SUPPORT_PHONE` | blank | Shown on Support. Blank until real (OQ-03) | owner |

## Browser storage switches
`kp-theme` (system, light, dark). `kp-road` (`on`, `off`: force the 3D road). `kp-air` (`on`, `off`: rain, dust, glow).

## Code constants (change with a test run)
| Name | Value | File | Mirrored in the database |
| --- | --- | --- | --- |
| Fares `SERVICES` | standard 4,900 + 900/km; express 9,900 + 1,100/km; same_day 14,900 + 1,400/km (paise) | `src/lib/domain.ts` | `quote_paise`; `fare-sync.test.ts` |
| `EXTRA_KG_PAISE` | 1,500 | `domain.ts` | `quote_paise` |
| Road factor | 1.3 x straight line | `domain.ts` | none (client estimate) |
| `ACTIVE_MS`, `HEARTBEAT_MS` | 3 min, 30 s | `domain.ts` | 3 minutes in policies and `request_pickup` |
| `COOLDOWN_MS` | 24 h | `domain.ts` | `request_pickup` |
| `RATE_LIMIT` | 20 per hour | `domain.ts` | functions |
| `CLUSTER_BELOW_ZOOM` | 13 | `domain.ts` | none |
| `LISTED` | 200 parcels per page | `src/lib/api.ts` | none |
| `AREAS`, `VEHICLES`, `TAGS` | 10 areas, bike, auto, van, truck, 5 tags | `src/lib/config.ts` | `vehicle_type` check |
| `SHOW_CIGAR` | true | `src/world/models.ts` | none; tobacco rule R-001 |
| Rain, dust, glow | see file | `src/content/atmosphere.ts` | none |
| Size budget | JS 250 KB, CSS 40 KB gzip | `scripts/budget.mjs` | none |

## Database numbers (change only by a new migration)
Weight 30 kg; 20 bookings, 20 requests per hour; 10 reports per hour; 5 code tries; 3 and 200 enquiries per hour; error log 100 per hour, 30 days, job `client-errors-retention` at 03:17; photo 60,000 characters; areas 1 to 40 characters. Site text that quotes these is guarded by `tests/unit/claims.test.ts`.

## Hosting settings (outside the repository)
Supabase Auth: email confirmation (currently OFF, R-019), site URL, reset redirect `https://<domain>/reset`, SMTP sender. Vercel: deploy on push to `main`. Values: [UNKNOWN: current dashboard values -> owner].

## Known limits
Dashboard settings are not in code, so this file cannot prove them.

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
