# Bugs
Earlier fixed bugs: TEST_REPORT.md.
| ID | Repro | Root cause | Fix | Regression test |
|---|---|---|---|---|
| B-001 | open an unknown URL: silently lands on home | catch-all redirect | NotFound page | e2e hardening |
| B-002 | a lazy page fails to download: blank screen | no error boundary | ErrorBoundary | e2e hardening |
| B-003 | /pricing skips a heading level | quote card used h3 under h1 | h2 when not compact | Lighthouse a11y |
| B-004 | tracking input with ? or # builds a wrong address | not URL-encoded | encodeURIComponent | none yet |
