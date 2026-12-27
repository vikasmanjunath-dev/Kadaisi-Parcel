# Kadaisi Parcel

Website and installable web app for same-day parcel delivery in Chennai. Your 60-second film fills the screen behind the public website in 3D and moves scene by scene as the visitor scrolls.

## Run it on this Mac

Needs Node 20+, Docker (running) and `psql`.

```bash
npm install
```

```bash
npm run db:start
```

```bash
cp .env.example .env.local
```

Paste the publishable key printed by `db:start` into `VITE_SUPABASE_ANON_KEY` (skip these two steps if `.env.local` already exists).

```bash
npm run dev
```

Open http://localhost:5173.

- Demo accounts and their test password are in `supabase/seed.sql`. They are for local use only.
- To keep the 30 seeded riders visible on the map, run this in a second terminal:

```bash
./scripts/keep-riders-live.sh
```

## What is in it

- **Public website:** home, a service catalogue with a page for each service, solutions and industries, pricing and quote calculator, a fare page for each area, partners, riders, business, about, careers, guides, contact, support and FAQ, policies, tracking.
- **Desktop home page:** a 3D night road with the film's story acted in thirteen staged scenes (depot, the boss, the lorry, the tea stall, the mirror, his men, the sunglasses close-up, the glasses held up, the coin, sunset, sunrise, the handover, the end). People move with recorded human motion (Microsoft Rocketbox). Each scene's meaning and rules are in [PLAN-3D.md](PLAN-3D.md). Scrolling moves a directed camera from shot to shot. No film clips; always dark.
- **Customers:** book (the price worked out on a public page carries into the form, which shows how it is made up), search and filter parcels, find riders with those on duty first, live map with the nearest first, request a pickup, delivery code, contact after acceptance, a message when a parcel is picked up, on the way and delivered.
- **Also for customers:** star riders and filter to them; reopen recently tracked numbers, pasting a whole link if that is what you have; see how long a delivery took and print a record of it.
- **Also for riders:** one-tap directions to the pickup and drop of an accepted job.
- **Riders:** go on duty (with consent), ghost mode, see each request's distance and speed, a buzz and an app-icon count for new ones, accept or decline, update status, close a delivery with the receiver's code.
- **Offline:** the app says when there is no connection, and re-reads when it returns.
- **Safety:** block, report, account deletion, row-level security on every table.
- **`/world`:** the film's story rebuilt as a real 3D street with nine scenes. Scroll to travel, drag to look around.
- **`/design`:** every component in light and dark.

## Where things are

| Folder | What is in it |
|---|---|
| `src/pages` | One file per screen. `site/` holds the public pages; the rest are the sign-in, tracking and signed-in app screens |
| `src/components` | Shared pieces: buttons and fields (`ui`), the booking and parcel parts (`domain-ui`, `shipment-actions`), site sections (`site-blocks`, `interactive`) and the 3D road |
| `src/content` | All public wording, services, guides and scene text, so a text change never touches layout code |
| `src/lib` | Fares and statuses (`domain`), areas and settings (`config`), the database client (`api`), session and duty (`session`), error text, search and page titles |
| `src/world` | The 3D road and its worker |
| `supabase/migrations` | The database, in order. Never edit one that has been applied: add a new file |
| `tests` | `unit` and `component` (no database), `security` (real local database), `e2e` (browser) |
| `scripts` | Size budget, operator SQL (`ops`), demo helpers |

## Configure

| What | Where |
|---|---|
| Service area | `VITE_AREA_BOUNDS` (`minLat,maxLat,minLng,maxLng`; a missing or malformed value means Chennai) **and** the `app_config` table (both must match) |
| Areas, vehicle types, tags | `src/lib/config.ts` (map centre and prices use each area's coordinates) |
| Fares | `SERVICES` in `src/lib/domain.ts` **and** `quote_paise` in the migration (a test checks they agree) |
| Services and their status | `src/content/services.ts`: `live` shows a Book button; `planned` shows an enquiry form and no price |
| Website text | `src/content/` and `src/pages/site/` |
| Enquiries from the contact forms | `enquiries` table in the database (there is no email alert) |
| Support phone and email | `VITE_SUPPORT_PHONE`, `VITE_SUPPORT_EMAIL` |
| Email domain restriction | Not used: anyone with a valid email can sign up |
| The 3D film | `public/media/film3d-layers-wide.mp4`, `film3d-layers-small.mp4` (picture, cut-outs, filled background, depths and caption corner stacked); rebuild with `scripts/film3d/make.sh` (macOS) |
| Rain, dust and headlight glow | `src/content/atmosphere.ts` (visitors can switch it off with the cloud button) |
| 3D world | `src/world/path.ts` (scenes, text, camera), `models.ts` (people and vehicles), `scene.ts` |
| Home world | `src/world/flight.ts` (the thirteen shots and which section shows which), `road.ts` (street, sets, light, grade), `cast.ts` (people, motions, vehicles); assets in `public/real/` |
| Shot-by-shot 3D corrections | `scripts/film3d/tune.py` (what to cut out and how near it sits), then run `make.sh` |
| Camera moves | `src/content/camera.ts`, one per shot |
| Flat fallback | `public/media/film-wide.mp4`, `film-small.mp4` (browsers without WebGL), `poster.webp`; subtitles in `src/content/film.ts` |
| Home scenes | `src/pages/Landing.tsx`: each `film={…}` is the second of the film where that scene starts; `src/components/scene-panels.tsx` |

## End card

The two credit lines on the end card are removed from the site's videos. Before rebuilding with `make.sh`, clean the film and build from the cleaned copy: `scripts/film3d/endcard.sh FILM.mp4 CLEAN.mp4 17 400,640,1120,106`.

## Deploy

1. Create a Supabase project. Run `npx supabase link`, then `npx supabase db push`. **Do not run `seed.sql` on it.**
2. In Auth settings: turn email confirmation on, set the site URL, allow `https://YOUR-DOMAIN/reset`, add your own SMTP sender.
3. Build with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set, using `npm run build`.
4. Host `dist/` on any static host with HTTPS (needed for location and install). `vercel.json` and `public/_redirects` handle page routing.
5. Use a map tile provider whose terms cover your traffic. The default OpenStreetMap server is for light use only.

## Tests

The local database must be running. If `db:start` fails on a missing image, `supabase/.temp` is asking for the hosted project's versions: start it from a copy of the repository without that folder.

```bash
npm run lint && npm run typecheck && npm test
```

Without the database (what CI runs): `npm run test:unit`. Lint, types and those tests together: `npm run check`.

The browser tests start their own server on port 4173. If another copy is already using it, run a one-off config that sets `baseURL` and the `webServer` command to another port and pass it with `-c`.

```bash
npm run test:e2e
```

| Folder | Checks | Needs the database |
|---|---|---|
| `tests/unit` | Fares, search, areas, config, the numbers on the site against the migrations and the data they describe, the header files, the sitemap and every link | no |
| `tests/component` | One screen or widget at a time, with the database replaced, plus an accessibility check (axe) of every public page and the main app screens | no |
| `tests/security` | Row-level security, booking keys and the operator scripts | yes |
| `tests/e2e` | A real browser: the two-user flow, accessibility, phone to desktop sizes, search-engine basics, headers | yes |

Run one file with `npx vitest run tests/unit/links.test.ts`, or one browser group with `npx playwright test --project=site`.

Tests create accounts ending `@example.test` and remove them afterwards. They refuse to run against a non-local database. Screenshot baselines are macOS-specific. Results are in `TEST_REPORT.md`.

## Decisions made

- The college-campus brief was applied to delivery: student → customer or rider, connect request → pickup request, campus → Chennai service area, USN → vehicle registration, vibes → rider specialities.
- Only riders publish a location. Customers do not appear on the map.
- A connection ends when the parcel is delivered, and contact access ends with it.
- A parcel already picked up stays assigned through a block, and blocks account deletion until delivered.
- Photos are stored as small images in the profile row, so deleting an account removes them with no storage service.
- Writes go through database functions; clients can only read tables, plus edit their own profile.
- Map pins cluster below zoom 13 (the brief said 17, which would cluster almost everything at city scale).
- Accent text colours and secondary label opacity are adjusted from the brief to meet AA contrast.
- The film is made 3D from two surfaces per frame: subjects cut out by macOS's built-in subject detection, plus hand corrections, over a background filled in where they hide it. Each of the 29 shots has its own camera move. Captions are laid back flat and the end card tilts as one plate.
- Where the film is the backdrop (phones, computers without a graphics chip, other pages), each shot moves forward as you scroll and starts again at the cut. Rain, dust and glow are additions, off until the visitor turns them on.
- The 3D world is a separate rebuild in simple shapes (three.js). It imitates the film; it is not the film. The hero has the film's cigar; set `SHOW_CIGAR` in `src/world/models.ts` to `false` to remove it. Tobacco imagery in commercial promotion is restricted in India, so get advice before publishing.
- The film view is not a 3D remodel. Nothing behind a character was ever filmed, so look closely and the filled background can be soft. Smoke is not cut out; it moves with its smoker. `src/content/camera.ts` sets the camera.
- "Watch the film" (or adding `?watch` to the address) plays the whole film with the camera moves. The viewpoint follows the mouse, or phone tilt where the browser allows it.
- 3D starts at the visitor's first scroll, touch or mouse move. Under reduced motion the camera does not move. Slow devices draw fewer pixels.
- The 3D files are about 21 MB (wide) and 7 MB (small), downloaded once after the page loads.
- The home page shows the whole film frame. Other pages use it as a full-screen backdrop, so its sides are cropped there.
- The film's black bars were removed in the web copies. Its subtitles sat in those bars, so the site draws them as text.
- The film's lettering and subtitles appear only on the home page and in "Watch the film", never behind other pages' content. Scrolling home stops at 59.4 s, with the whole ending on screen.
- The home page is six scenes, one idea and one main button each, then the end card with nothing over it. Panels never animate; only the film moves.
- With the 3D world, scrolling moves the camera between scenes. Elsewhere scrolling moves the film itself. "Watch the film" plays it whole with sound. With reduced motion or data saver there is no 3D world.

## Look

- One accent, the film's lamp gold, for actions, links and focus (`--blue*` tokens in `src/index.css`). Green, red and orange stay for status.
- Theme button: System, Light or Dark, shared with the app; System follows the device. The theme changes the site and the road (night or day); the film is always shown as made. The 3D world stays dark.
- Desktop home is one screen per scene. Each scene has a still (`public/media/stills/`) behind the film, so full-page captures and printouts show it.
- Portrait screens pin the whole, uncropped frame under the header; content passes beneath it.
- The road is drawn in windows 1024 px and wider, held sideways, with a graphics chip and without reduced motion or data saver; `kp-road` = `on` or `off` in the browser's storage overrides. Without it, a desktop home shows the whole film frame under the header.
- Third-party assets: Microsoft Rocketbox avatars and motions (MIT, licence in `public/real/people/`), Poly Haven skies, textures and props (CC0). They are about 40 MB, fetched as the visitor scrolls, never cached offline.
- Home cards are centred (600 px). On the price card the three speed cards are the speed choice. Phones held sideways keep the card at the side.
- Desktop app screens have a top bar; phones keep the bottom tabs. Log in, sign up and tracking use the brand bar and one centred card.
- Without a graphics chip the film uses a coarse mesh and panels lose their blur.
- Type, radius and control sizes follow the Apple scale in `tailwind.config.js`.
- [MARKET.md](MARKET.md): competitor patterns and the Tamil Nadu goods-carriage question.
- The website film is 1920x804, the source's full picture size (about 21 MB). Rendering stops at 1920 pixels wide. Where the browser reports a connection under 8 Mbps, the 7 MB version is sent.
- [FILM_PRODUCTION_BRIEF.md](FILM_PRODUCTION_BRIEF.md): shot list for a live-action or 3D remake.

## Not built

- Everything marked Planned in the service catalogue, including heavy goods, house shifting, freight, warehousing, API, cash on delivery, insurance and online payment.
- Admin or dispatch screen. Stuck parcels, reports and enquiries are handled with [RUNBOOK.md](RUNBOOK.md).
- Push or SMS notifications. In-app updates appear while the app is open.
- Address search. Distance, price and map pickup point use the selected area's centre, not the street address.
- Location sharing while the app is closed or in the background.
- From the motion spec: pin exit animation; the go-live ripple is on the duty card rather than the map pin; the "layers" map button is a list view; dark map tiles use a colour filter.

## Speed and caching

- `/assets/*` files are named by their content and cached for a year. Pictures, icons and 3D files are cached for a day, then refreshed in the background (`vercel.json`).
- The offline cache leaves out the 3D engine and models. A newly installed version takes over open pages, so nobody stays on an old build.
- Phones fetch the log-in and tracking code only when a finger heads for one of those links.
- `npm run budget` (also run in CI) fails above 250 KB gzip of first-load JavaScript or 40 KB of first-load CSS, lists every first-load file by size and names the largest chunk that loads later.
- Pushing to `main` deploys to production.
