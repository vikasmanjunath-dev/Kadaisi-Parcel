# KP-THREAT Threat model
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: security reviewer, builder   Answers: What can go wrong, what stops it, and what is left?
Classification: confidential
Source of truth: `blueprint.md` STRIDE table, migrations, `public/_headers`
Current as of: f328171, 2026-12-20

## Assets and boundaries
Assets: customers' and receivers' phone numbers and addresses, delivery codes, rider positions, parcel integrity, availability of booking. Boundary: browser to Supabase (see [DATA_PRIVACY_SECURITY](../specs/DATA_PRIVACY_SECURITY.md)). The browser is untrusted. Next free: TH-14.

| ID | Threat (STRIDE) | Mitigation | Test | Residual |
| --- | --- | --- | --- | --- |
| TH-01 | Spoofing: fake sign-ups, unverified emails | Supabase Auth, min password 8 | `signup.test.tsx` | Confirmation off (R-019), phone not verified |
| TH-02 | Spoofing: a person poses as a rider | Vehicle plate unique and format-checked | `rls.test.ts` | No identity or permit check (R-017) |
| TH-03 | Tampering: client sets price, status or rider | Clients cannot write those tables; definer functions recompute fare | `rls.test.ts`, `fare-sync` | none known |
| TH-04 | Disclosure: a tracking number shows status, areas and times; AWB is 10 digits from `gen_random_bytes` (B-029, not yet on production); `track()` has no rate limit | `track` returns no names, phones, addresses or code | `rls.test.ts:45` | Enumeration is possible in principle; impact is area and status only |
| TH-05 | Disclosure: contacts read before acceptance | RLS and `get_contact` | `rls.test.ts`, `multiuser.test.ts` | none known |
| TH-06 | Tampering: rider guesses the delivery code | 5 tries then lock; code from `gen_random_bytes` | `rls.test.ts`, `actions.test.tsx` | 4 digits: 5 guesses succeed about 0.05% of the time per parcel; only the operator unlocks |
| TH-07 | Disclosure: rider location to strangers | Consent, ghost, 3-minute expiry, blocked users filtered | `rls.test.ts` | Customers see riders on duty by design |
| TH-08 | DoS: flood of bookings, requests, reports, enquiries, errors | Per-hour caps in functions | `rls.test.ts` | One abuser can fill the global enquiry cap (R-003); no cap on `track` or `quote_paise` |
| TH-09 | Injection: stored XSS through profile or address | React escaping; CSP `script-src 'self'` | `hardening.spec.ts` | `style-src 'unsafe-inline'` is allowed |
| TH-10 | Tampering: spreadsheet formula in the CSV | Value prefixed with an apostrophe | `domain.test.ts` | none known |
| TH-11 | Disclosure: personal data in error logs | Server-side scrub | `rls.test.ts` | Patterns can miss a format; 30-day purge limits harm |
| TH-13 | Disclosure: a rider keeps reading pickup and drop addresses and the receiver's name and phone after delivery | Policy limits rows to the assigned rider; `get_contact` ends at delivery | `rls.test.ts:138` covers only `get_contact` | Policy `read` on `shipment_contacts` has no status condition (init:391); site text says contact details disappear (F-14) |
| TH-12 | Supply chain: malicious or vulnerable dependency; seed password leaked | `npm audit` in CI, Dependabot, lockfile; seed never loaded to hosted | CI | F-01: installed Vitest differs from lockfile; 4 moderate dev advisories (tracker T-021, RECORDED) |

Repudiation: `shipment_events` records status changes with times; there is no audit trail of operator SQL runs. Elevation: no service key in the browser, checked 2026-12-01 (`blueprint.md`); not re-checked today.

## Known limits
Model written from the code and existing STRIDE table, not from a workshop. No penetration test. Operator scripts run with a full database connection and are trusted.

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | Expanded `blueprint.md` STRIDE rows into TH-01 to TH-12 |
