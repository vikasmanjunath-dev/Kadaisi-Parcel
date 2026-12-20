# Security policy

## Reporting a problem
Please do not open a public issue for a security problem. Use **Security → Report a vulnerability** on this repository (GitHub private reporting) and include:
- what you found and the page, request or database function involved;
- the steps to repeat it, and what a person could do with it.

You will get a reply acknowledging the report. Please give a reasonable time to fix it before sharing details.

## In scope
- The website and the signed-in app.
- The database rules and functions in `supabase/migrations` (row-level security, the booking, delivery-code and contact functions).
- Anything that shows one person another person's phone number, address, delivery code or location when it should not.

## Out of scope
- Third-party services (map tiles, the hosting provider).
- Volume attacks (denial of service) and automated scanner reports with no demonstrated impact.

## What the project promises
- Only the public anon key is in the browser build. Service keys, passwords and personal data are never committed.
- `supabase/seed.sql` holds test accounts with a known password and is never loaded into the hosted project.
- Phone numbers and addresses are shown only after a rider accepts, and the delivery code is checked on the server, with five wrong tries locking it.
