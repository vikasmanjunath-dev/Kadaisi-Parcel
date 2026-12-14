# Production audit of the recent build (T-049, T-052 to T-060, T-062, T-063)

Started 2026-12-15 at commit 2654e42 (not deployed). Status: ⬜ to do, ✅ passed or fixed with evidence, ⚠️ open (needs the owner or a real device).

Result: 12 real problems fixed (D1, D2, D3, B1, B2, B3, B4, B5, B8, P2, P3, P7). One suspected problem (P1) turned out not to exist.

## Database, privacy, deploy
| ID | Task | Status |
|---|---|---|
| D1 | Error reports are deleted after 30 days even when no new report arrives (today only the next report deletes) | ✅ Fixed: a daily job in the database deletes them; a database test runs that job |
| D2 | Phone numbers written with spaces or dashes never reach the error log | ✅ Fixed: spaced and dashed numbers are removed; database test |
| D3 | Errors from browser extensions and other sites are not logged as ours | ✅ Fixed: errors thrown by an add-on are dropped; unit test |
| D4 | Error log: unreadable and unwritable directly; hourly cap holds | ✅ Passed: direct write refused, the 101st report in an hour is dropped; test added |
| D5 | Two identical booking requests at the same moment book one parcel | ✅ Passed: database test |
| D6 | Anonymous visitors cannot book; another sender's key gives no access to my parcel | ✅ Passed: database test |
| D7 | New site on the old database still books; old site on the new database still books | ✅ Passed: browser test added for an old database; every test booking uses the old call shape |
| D8 | Privacy page says exactly what is stored and for how long | ✅ Fixed: wording names phone numbers; a daily job now backs the 30 days |
| D9 | RUNBOOK: migration order, daily job check and rollback for the two migrations | ✅ Done: RUNBOOK.md |

## Dashboard: search, list, file, rider totals
| ID | Task | Status |
|---|---|---|
| B1 | Parcel file holds every parcel, not only the newest 200 | ✅ Fixed: the file pages through everything; browser test with 205 parcels |
| B2 | Parcel file uses readable status and speed names and a year-month-day date | ✅ Fixed: "On the way", "Rush", year-month-day; unit test |
| B3 | More than 20 parcels can be reached, with a count of what is shown | ✅ Fixed: "Show more" and a note at 200; browser test |
| B4 | Search box stays while a search is applied | ✅ Fixed: the box stays while it has text (checked by reading, no test) |
| B5 | Rider totals stay right after more than 200 jobs | ✅ Fixed: totals no longer depend on the dashboard list; the tally browser test passes, 200+ jobs not simulated |
| B6 | Today and 7-day totals follow Chennai time | ✅ Passed: unit test |
| B7 | Parcel file cannot run a spreadsheet formula | ✅ Passed: unit test |
| B8 | A failed download says so and can be tried again | ✅ Fixed: a message, then retry works; browser test |

## Parcel page: share, code, label, book again, cancel
| ID | Task | Status |
|---|---|---|
| P1 | Going back to another parcel never shows the previous parcel's code, receiver or address | ✅ No bug: each address gets a fresh page; test added, and it fails if that is removed |
| P2 | "Book again" keeps addresses and receiver even when tapped at once | ✅ Fixed: offered once the details are in; test fails without the fix |
| P3 | Cancel and release: focus returns after "Keep it", Escape closes, the question is read aloud | ✅ Fixed: focus, Escape, description; browser test |
| P4 | Printing gives only the label; other pages still print | ✅ Passed: browser test |
| P5 | Label: no receiver phone, long address wraps | ✅ Passed: screenshot checked; paper background set white |
| P6 | Share link: closing the share sheet is silent; clipboard fallback works | ✅ Passed: browser test |
| P7 | Text to receiver: right number, code and link; copy fallback | ✅ Fixed: at 320 px the button cut off the name and squashed its icon; screenshot and browser test |
| P8 | Address copy buttons appear only for the assigned rider | ✅ Passed: browser test |

## Booking and tracking
| ID | Task | Status |
|---|---|---|
| K1 | Prefill from an earlier parcel sends nothing until confirmed | ✅ Passed: browser test fills the form; only the form sends |
| K2 | Retry key: same details same key, changed details new key, old database falls back | ✅ Passed: browser test added |
| K3 | "Use my last pickup" with no usable last parcel is harmless | ✅ Passed: by reading, shows a message |
| T1 | Receiver reminder only while the parcel moves; no code, name or phone on the public page | ✅ Passed: browser test (shown on the way, gone after delivery, no phone) |

## Quality gates
| ID | Task | Status |
|---|---|---|
| Q1 | No serious axe violation on the changed screens, light and dark | ✅ Passed: axe, both themes, including the cancel question and tracking on the way |
| Q2 | 320 px wide: no sideways scroll, targets big enough | ✅ Passed: no sideways scroll on the parcel page and the long list; new buttons are 44 px or taller |
| Q3 | Card hover: none on touch screens or reduced motion, no layout shift | ✅ Passed: by the CSS rule (pointer and motion only, transform only) |
| Q4 | First-load JavaScript within budget | ✅ Passed: 107.8 KB of 250 |
| Q5 | Typecheck, lint, unit, database tests | ✅ Passed: 203 unit and database tests, typecheck, lint |
| Q6 | Browser tests on Chromium, Firefox, WebKit | ⬜ |
| Q7 | Dependency audit: no known high or critical issue in shipped code | ✅ Passed: 0 vulnerabilities |
| Q8 | No secret in the built files | ✅ Passed: no secret in the built files |

## Known limits (accepted for now)
- Anyone can use up the error log's 100 reports an hour; a per-visitor cap would mean keeping network addresses.
- The dashboard lists the newest 200 parcels or jobs; the downloaded file has every parcel.
- Rider totals count at most 1000 deliveries in seven days.

## Needs the owner or a device
| ID | Task | Status |
|---|---|---|
| X1 | Real iPhone and Android: share sheet, SMS link, label print (KR2.4) | ⚠️ |
| X2 | Deploy the site and the two migrations to production | ⚠️ |
| X3 | CI has never run on GitHub (T-061) | ⚠️ |
