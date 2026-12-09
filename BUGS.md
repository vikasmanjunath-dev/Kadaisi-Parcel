# Bugs
Earlier fixed bugs: TEST_REPORT.md.
| ID | Repro | Root cause | Fix | Regression test |
|---|---|---|---|---|
| B-001 | open an unknown URL: silently lands on home | catch-all redirect | NotFound page | e2e hardening |
| B-002 | a lazy page fails to download: blank screen | no error boundary | ErrorBoundary | e2e hardening |
| B-003 | /pricing skips a heading level | quote card used h3 under h1 | h2 when not compact | Lighthouse a11y |
| B-004 | tracking input with ? or # builds a wrong address | not URL-encoded | encodeURIComponent | e2e hardening |
| B-005 | about 400 ms per frame without a graphics chip | full 3D mesh in software drawing | coarse mesh, fewer pixels, no blur | film e2e tests time out without it |
| B-006 | phone header: brand overlaps theme button | too many items under 440 px | Sign up moves into the menu | e2e B-006 |
| B-007 | phone: Tab to an area link, it sits under the pinned film | no scroll padding for the fixed frame | scroll-padding in portrait home | e2e B-007 |
| B-008 | phone: film buttons cover panels and content | free-floating buttons | solid bar upright; top corner on its side | e2e B-008 |
| B-009 | full suite: Firefox focus test or WebKit parallax test fails once | Firefox sometimes leaves keyboard focus off screen when Tab is pressed quickly on a narrow window; parallax: timing [A] | focus brought into view after the browser's own scroll (2026-12-01); parallax unchanged | focus fixed: 8 of 8; parallax: watch |
| B-010 | full-page capture of home: giant blurry bands, long empty stretches | capture tool unpins the fixed film, which grew to page height; 180-screen-percent scenes | film layer one screen tall; scene stills behind; one screen per scene | e2e desktop home |
| B-011 | desktop home: clock, lamps and porters cut off; light theme looked washed out; film buttons over the picture | cover fit plus camera zoom, header over the film, daylight grade | whole frame under the header, shown as made, buttons in a bar below | e2e whole frame |
| B-012 | orange stripe by the first caption; blocks on a porter's arm and under the lorry | caption removal took any pale thin detail for lettering, and reached past the text | mask only very pale strokes that stay put, within each caption's width; films rebuilt | frames compared by eye |
| B-013 | end of home: a lone coin under the title | scroll stopped at 58.5 s, after the coin lands and before its line appears | stop at 59.4 s, before the final fade | frame at the end checked by eye |
| B-014 | other pages: film lettering and subtitle box over their content | caption layer and subtitles drawn on every page | home and "Watch the film" only | screenshots of /about and an area page |
| B-015 | WebKit only, sometimes: 'every public link works' reports 'Importing a module script failed' (also on 9d406d0) | the animation file's import had no catch: leaving the page while it loaded raised the error (same message when the file is blocked) [A for the flake] | probably fixed with B-016; reopen if seen again | e2e site (flaky) |
| B-016 | if the animation file fails to load (weak signal), panels that fade in stay invisible, e.g. the suggestion on /services | no catch on the lazy animation engine, so elements kept their starting opacity of 0 | catch it and show them still (`data-still`, `data-appear`) | e2e pages: content still shows when the animation file fails to load |
| B-017 | home: a scrolling card (e.g. 'How a booking works') sat over the fixed film captions at the bottom left, text on text, at windows about 1000x570 | captions fixed at z-30 above the cards; left cards (5vw, 420 wide) cross them | cards paint above (z 2), a caption a card covers fades out (`data-covered`) | e2e site: 'a card passing the captions covers them' at 1000x570 and 1280x720 |
| B-018 | live 0268369: at 320 px wide the new search button, theme and menu buttons shrank to 23-24 px wide (too small to tap) | search button added to a header row that was already full | below 380 px the button is hidden and 'Search the site' sits in the menu | e2e responsive 'every page fits and works at phone-320' (found by it; missed because I had not run that suite) |
| B-019 | open: at 320 px the header title 'Kadaisi Parcel' runs into the theme button | header row too full; title is nowrap | not fixed | none yet |
| B-020 | open: webkit 'every public link works' at 768 px raises 'due to access control checks' (fails on live cfd45eb 2 of 3 and fa2d4ac 4 of 4; passed 3 of 3 on 0e4f721) | unknown; entered between 0e4f721 and cfd45eb | not fixed | e2e site.spec.ts (the failing test) |
