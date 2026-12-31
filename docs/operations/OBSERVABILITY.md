# KP-OBS Observability and service-level targets
Version: 1.0   Date: 2026-12-20   Status: DRAFT
Owner: project owner   Reader: operator, owner   Answers: What do we watch, what are the targets, and what alerts exist?
Classification: internal
Source of truth: `supabase/migrations/20261210000100_client_errors.sql`, `scripts/ops/review.sql`, [NFR](../specs/NFR.md)
Current as of: f328171, 2026-12-20

## What is measured today
| Signal | Source | Read by | Frequency |
| --- | --- | --- | --- |
| Browser errors (scrubbed) | `client_errors` through `log_client_error` | `review.sql` | daily by hand |
| Stuck parcels, reports, enquiries | `review.sql` | operator | daily by hand |
| Live build id | `/version.txt` | operator after deploy | per deploy |
| Test and size results | CI, `npm run budget` | builder | per push |
| Lighthouse | manual runs | builder | per release (by habit, not enforced) |

## Targets (SLO) and state
| Target | Value | Measured by | State |
| --- | --- | --- | --- |
| Availability | 99.5% monthly | uptime monitor | NOT MEASURED, no monitor (OQ-05) |
| API p95 from Chennai | under 800 ms | after deploy | NOT MEASURED |
| Booking success | [UNKNOWN: target -> owner] | `shipments` vs errors | NOT MEASURED |
| Minutes to accept | [UNKNOWN: target -> owner] | `pickup_requests` times | NOT MEASURED; North Star input |
| Error rate | [UNKNOWN: target -> owner] | `client_errors` count | NOT MEASURED |

## Alerts
None. T-015 (error and uptime monitoring) is blocked on the owner's service choice (D-012: own table chosen for errors; uptime check still to choose).

## Proposed queries (PROPOSED, not run)
```sql
select date_trunc('day', at) d, count(*) from client_errors group by 1 order by 1 desc limit 14;
```
```sql
select status, count(*) from shipments where created_at > now() - interval '7 days' group by 1;
```

## Known limits
No server-side logs of our own; Supabase and Vercel dashboards hold platform logs [UNKNOWN: retention -> owner].

## Document control
| Version | Date | Author | Change |
| --- | --- | --- | --- |
| 1.0 | 2026-12-20 | documentation engineer | First issue |
