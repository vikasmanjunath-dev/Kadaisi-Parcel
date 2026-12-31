# KP-ONB Onboarding: first day to first change
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: new builder   Answers: How do I run it, test it and make my first safe change?
Classification: internal
Source of truth: `README.md`, `CONTRIBUTING.md`, `package.json`
Current as of: f328171, 2026-12-20

## Before you start
Node 22 or newer (`.nvmrc`), Docker running, `psql`. Setup commands are in `README.md` "Run it on this Mac": `npm install`, `npm run db:start`, copy `.env.example` to `.env.local` and paste the key, `npm run dev`, open http://localhost:5173. Demo accounts are in `supabase/seed.sql` (local only).

## Read in this order
1. [STATE](STATE.md): what is true today. 2. [ARCHITECTURE](specs/ARCHITECTURE.md). 3. [API](specs/API.md) and [DATA_MODEL](specs/DATA_MODEL.md). 4. [DELIVERY](specs/DELIVERY.md) rules. 5. [REVIEW_CHECKLIST](REVIEW_CHECKLIST.md).

## First change (safe)
1. Change a line of wording in `src/content/` (text never touches layout).
2. Run `npm run check`. Expect green.
3. Run the matching browser test, for example `npx playwright test --project=site`.
4. Update any document the [impact map](specs/DELIVERY.md) names, then `python3 tools/docs_check.py`.

## Traps
Fares and limits exist twice (client and database): change both and run the sync tests. Never edit an applied migration. Security and browser tests need the local database; CI does not run them. Another agent session may share the working tree (R-021): commit by path.

## Known limits
This path was written from the repository, not walked by a new person.

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
