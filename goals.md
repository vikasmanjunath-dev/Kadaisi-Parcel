# Goals
**Vision:** same-day Chennai parcel delivery, told through the owner's film.
**Problem:** sending one parcel across the city means calls, haggling and sharing your number [A-006].
**Personas:** sender (consumer or small shop, 100-200 at start [A]); rider with own vehicle; receiver (no account).
**North Star:** parcels delivered and closed with the receiver's code, per week. Inputs: bookings, riders on duty, accept rate, minutes to accept.

## OKRs
| ID | Key result (baseline -> target) | Date | Measured by |
|---|---|---|---|
| O1 | **Live and lawful** | | |
| KR1.1 | not deployed -> on a domain with HTTPS and hosted database: live on kadaisi-parcel.vercel.app (HTTPS, Supabase) 2026-12-03; custom domain open | owner sets at M3 start | deployment |
| KR1.2 | drafts -> legal pages and goods-carriage rule confirmed | before KR1.1 | lawyer's written answer |
| KR1.3 | unset -> support phone and email shown | before KR1.1 | Support page |
| O2 | **Quality** | | |
| KR2.1 | Lighthouse desktop >=95, mobile >=90 (perf, a11y, best practices): mobile met on live 2026-12-07 (perf 93, a11y 100); desktop met on live 2026-12-09 after T-044 (perf 100, a11y 100, best practices 100); five inner pages also meet it | every release | Lighthouse |
| KR2.2 | 0 serious or critical axe violations: met | every release | e2e |
| KR2.3 | initial JS <=250 KB gzip: 106.0 KB (2026-12-09) | every release | `npm run budget` |
| KR2.4 | test engines pass -> real Safari and iPhone pass | before KR1.1 | manual checklist |
| O3 | **Proof of use** | | |
| KR3.1 | 0 -> 30 delivered parcels in the first 4 weeks [A, set by owner] | launch + 4 weeks | `shipments` |
| KR3.2 | 0 -> 10 riders on duty on a typical weekday [A] | launch + 4 weeks | `presence` |

**Guardrails:** 0 contact details seen before acceptance; delivery-code lockouts and block reports reviewed weekly.
**Must:** booking, tracking, code handover, privacy rules. **Should:** enquiry alerts, rate limit. **Could:** poster/film tuning. **Won't (now):** online payment, native apps, services marked Planned.
**Kill/pivot:** no lawful way to carry goods with the available riders; no permitted way to publish the film; KR3.1 under 10 deliveries at launch + 4 weeks.
