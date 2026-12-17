# Contributing

## Run it
See the README: `npm install`, `npm run db:start`, copy `.env.example` to `.env.local`, `npm run dev`.

## Before every commit
```bash
npm run check
```
Then, for anything a visitor can see, `npm run build && npm run budget` (first-load JavaScript stays under 250 KB gzip, CSS under 40 KB) and the browser tests for the pages you touched.

## Rules that are easy to break
- **Never edit a migration that has been applied.** Add a new file in `supabase/migrations/`.
- **Fares and the service area live twice**: in `src/lib/domain.ts` and `src/lib/config.ts`, and in the database. Change both together; a test checks they agree.
- **Never load `supabase/seed.sql` into the hosted project.** It holds test accounts with a known password.
- **A new public page** needs a route, an entry in the footer or navigation, and a line in `public/sitemap.xml`. `UPDATE_SITEMAP=1 npx vitest run tests/unit/sitemap.test.ts` rewrites the file.
- **Page text** lives in `src/content/`; keep sentences short and say what is *not* offered yet.

## Commits
One change per commit. The first line says what changed for a user or a developer; the body says why, and how it was checked. Do not put keys, passwords or personal data in a commit, a test or a log.
