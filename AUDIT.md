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
| Q6 | Browser tests on Chromium, Firefox, WebKit | ✅ Passed: 236 (226 in the first run; 10 timed out while the laptop slept and passed 10 of 10 on a rerun); 1 skipped |
| Q7 | Dependency audit: no known high or critical issue in shipped code | ✅ Passed: 0 vulnerabilities |
| Q8 | No secret in the built files | ✅ Passed: no secret in the built files |

## Second pass (2026-12-15): harder checks on the same features

Bar: no accessibility violation of any level, 320 to 1728 px in light and dark, keyboard only, reduced motion, offline and slow network, speed budgets, database abuse.

| ID | Task (found by reading the code) | Status |
|---|---|---|
| E1 | A lost connection shows "TypeError: Failed to fetch" in messages and the dashboard banner: say it in plain words | ✅ Fixed: "No connection. Check your internet and try again."; browser test |
| E2 | Parcel page: if the details fail to load, the grey placeholder stays for ever: say so and offer Retry | ✅ Fixed: the parcel page says so and offers Retry; browser test |
| E3 | Parcels older than the newest 200 cannot be opened; a direct link says "no longer visible", which is untrue | ✅ Fixed: "Load older parcels", and any parcel opens by its address; browser test with 205 parcels |
| E4 | When cancel or release is refused because the parcel moved on, the screen stays out of date for up to 8 s | ✅ Fixed: read again as soon as it is refused; browser test |
| E5 | The parcel file link is withdrawn after 1 s, too soon where the phone asks before saving | ✅ Fixed: kept for 40 s (by reading; no test) |
| E6 | After cancel or release the keyboard focus is lost | ✅ Fixed: focus goes to the new status, a rider who lets a job go lands on the dashboard; browser tests |
| E7 | Error log: reports queue on one lock while holding database connections, and input is not cut before processing | ✅ Fixed: dropped instead of queued, input cut first; database test |
| E8 | Error log: no index on the time column that every report and the daily job search | ✅ Fixed: index added |
| E9 | The delivery text to the receiver is two SMS long (the sender pays for two) | ✅ Fixed: one message (160 plain characters at most); unit test |
| E10 | Dashboard search misses a tracking number typed with spaces or dashes | ✅ Fixed: browser test |

| ID | Task (verified in a browser or database) | Status |
|---|---|---|
| E11 | No accessibility violation on any new screen or state, light and dark | ✅ Passed: no axe violation of any level on 9 screens, light and dark |
| E12 | No sideways scroll or cut-off text at 320, 390, 768, 1280, 1728 px | ✅ Fixed: long route names wrap instead of being cut (found at 320 px) |
| E13 | Long names, Tamil script, unbroken addresses and large fares do not break a screen | ✅ Passed: 58-letter rider name, Tamil receiver name, 112-letter unbroken address and ₹9,99,999.99, screenshots checked |
| E14 | Keyboard only: every new control is reachable, shows focus, works with Enter or Space | ✅ Passed: every new control reached with Tab, each shows focus |
| E15 | Touch targets are at least 44 px on phones | ✅ Fixed: "Back" was 38 px wide; small buttons already have a 44 px touch area |
| E16 | Reduced motion: nothing new moves | ✅ Passed: only fades run, nothing moves |
| E17 | No console error or warning on the new screens | ✅ Fixed: the home picture was preloaded, unused, on every page; now only the home page asks for it (a header in vercel.json) |
| E18 | Offline and slow network: each new button says what happened and never acts twice | ✅ Passed: offline, the list and the file say so; buttons are disabled while busy (by reading) |
| E19 | The label prints on exactly one page | ✅ Passed: one page, also with long words (page count of the PDF) |
| E20 | At 200% text size nothing overlaps | ✅ Fixed: the speed control wraps, the copy button is no longer squeezed or pushed off; browser test |
| E21 | First load: JavaScript at most 150 KB and styles at most 50 KB gzip, at most 2 font files | ✅ Passed: 108 KB of JavaScript, 20 KB of styles, no font files |
| E22 | Dashboard with 200 parcels on a 4 times slower processor: search and Show more respond within 200 ms | ✅ Passed: typing 16 to 32 ms, Show more 24 ms |
| E23 | Tracking page on slow 4G and a 4 times slower processor: main content within 2 s, no layout jump | ⚠️ Fixed in the code, not proven on live: here (steady local database) 1.29 s with one lookup. Live, over the real network to the real database, six runs gave 1.7 to 3.8 s (middle about 2.5 s), 194 KB, one lookup, layout jump 0. The spread comes from the real network, so one run proves nothing; a real phone check (X1) is the true test |
| E24 | Query plans stay fast with 100,000 parcels (tried inside a transaction that is rolled back) | ✅ Fixed: the dashboard query read every parcel (2.2 s at 100,000); it now takes 1 ms (rider 1.1 s to 4 ms), same rows for the same people (D-013) |
| E25 | Another account cannot read a parcel's address, code or history by its id | ✅ Passed: database tests; a rider sees a waiting parcel, and no longer after declining |
| E26 | A 1 MB or flood of error reports does not slow bookings | ✅ Passed: a 900 KB report is cut and stored at once; a report meeting a busy log is dropped in under 2 s |
| E27 | Records, full test suite, commit | ✅ 245 unit, component and database tests; browser suite on the merged code: 253 passed, 1 skipped, 1 timing flake (the wrong-code message) that passed 3 of 3 alone |
| E28 | Found by the sweep: the tab bar's underline flew 73 px up when a message arrived above a scrolled page | ✅ Fixed: browser test, which fails without the fix |
| E29 | Found by the 3D-scene session (B-025): going back to a page landed at the top | ✅ Fixed in Firefox and WebKit (it landed at 0 instead of 4,350 px; Chromium restored it anyway): a new page opens at the top, back and forward are left to the browser; browser test on three engines, fails without the fix on two |
| E30 | Header, footer and section-bar controls under 44 px (Auto 32, Log in 41, icon buttons 41, Terms 42, section pills 40 tall) | ✅ Fixed: browser test at 320 and 390 px on three pages fails on the old code and passes on the new, with no sideways scroll |

## Known limits (accepted for now)
- Anyone can use up the error log's 100 reports an hour; a per-visitor cap would mean keeping network addresses.
- The WebKit test "the 3D picture is real: moving the pointer shifts near and far differently" (site.spec.ts) is timing-sensitive: it failed 1 of 3 runs on the code as released, with none of this audit's changes. It belongs to the 3D scene work; not weakened.
- Rider totals count at most 1000 deliveries in seven days.

## Needs the owner or a device
| ID | Task | Status |
|---|---|---|
| X1 | Real iPhone and Android: share sheet, SMS link, label print (KR2.4) | ⚠️ |
| X2 | Deploy the site and the two migrations to production | ⚠️ |
| X3 | CI runs on every push and passes (T-061): lint, types, unit and component tests, audit, build, size budget | ✅ |
