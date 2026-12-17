## What changed and why

## How it was checked
- [ ] `npm run lint` and `npm run typecheck`
- [ ] `npm run test:unit`
- [ ] Browser tests for the pages touched (`npm run test:e2e`)
- [ ] `npm run build && npm run budget`

## Could it break something?
- [ ] Changes the database (new migration, nothing edited in an old one)
- [ ] Changes fares or the service area (the code and the migration are changed together)
- [ ] Changes what a visitor sees on a phone (checked at 390 px wide)
