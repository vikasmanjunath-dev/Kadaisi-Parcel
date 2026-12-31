# KP-REVIEW Sensitive-change review checklist
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: builder, owner   Answers: Which changes need a second look, and what must be checked?
Classification: internal
Source of truth: [ARCHITECTURE](specs/ARCHITECTURE.md) section 9, [THREAT_MODEL](security/THREAT_MODEL.md)
Current as of: f328171, 2026-12-20

Tick Builder when done and Owner when approved. Add the commit in the last column.

| Area touched | Check before merge | Builder | Owner | Commit |
| --- | --- | --- | --- | --- |
| Any migration | New file, never an edit; privileges revoked then granted; `security definer` with `search_path = public`; RLS on any new table; test in `tests/security`; RUNBOOK rollback note | | | |
| Fares or limits | Change both `domain.ts` and SQL; `fare-sync`, `limits-sync`, `claims` tests pass; site text updated | | | |
| Service area | `VITE_AREA_BOUNDS` and `app_config` equal; `app_config` migration | | | |
| Contact, address, code or location exposure | Who can read it, when; policy test added; privacy page wording matches | | | |
| `public/_headers` or `vercel.json` | Both equal; CSP not loosened; `headers.test.ts` | | | |
| Auth settings | Redirect URLs, SMTP, confirmation recorded in ENV_SWITCHES | | | |
| New dependency or asset | Licence read and added to [LICENCES](LICENCES.md); `npm audit` | | | |
| Film, tobacco imagery, people assets | Legal answer R-001 recorded | | | |
| Operator scripts | Tested on local data; RUNBOOK updated | | | |
| Error reports | No new personal data reaches `client_errors`; scrub test extended | | | |

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
