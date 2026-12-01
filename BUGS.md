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
| B-009 | full suite: Firefox focus test or WebKit parallax test fails once | timing under load [A] | longer settle time for focus; parallax unchanged | open: watch |
| B-010 | full-page capture of home: giant blurry bands, long empty stretches | capture tool unpins the fixed film, which grew to page height; 180-screen-percent scenes | film layer one screen tall; scene stills behind; one screen per scene | e2e desktop home |
