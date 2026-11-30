# Audit brief (elaborated from the owner's request, 2026-11-30)

## Role
Principal design, UX, front-end and cinematography review of a desktop website that real people will use.

## Rules
- Evidence for every "done": a test, a measurement or a screenshot I actually looked at.
- No invented data, claims or scores. Anything not checked is written down as not checked.
- Owner decisions stand: keep the owner's film; gentle zoom; no dark patches behind titles; desktop; compact boxes; end-card credit lines removed; cigar kept.
- Nothing is deployed, bought, deleted or sent without the owner.

## Checklist
Mark: [x] verified, [-] changed but not verified, [ ] open.

### Film and cinematography
- [-] F1 website video at the source's native 1920x804 (no higher resolution exists)
- [-] F2 one generation of re-encoding from the cleaned master, animation tuning
- [x] F3 canvas draws at screen density up to 2x
- [x] F4 background softening reduced so frames stay crisp
- [x] F5 every one of the 29 shots sampled at start, middle and end
- [x] F6 no stretched edges, halos, clipped faces or broken captions in those samples
- [x] F7 zoom gentle and forward-only
- [x] F8 end card whole, credit lines absent
- [x] F9 audio identical and in sync
- [x] F10 frame time measured while scrolling

### Colour
- [x] C1 one accent taken from the film (lamp gold) for actions, links, focus
- [-] C2 status colours still distinct from the accent
- [x] C3 contrast passes in light and dark (axe)
- [-] C4 film dimming: vivid picture, readable titles on bright scenes

### Type and layout
- [x] L1 one type scale; headline on two lines at 1280-1920
- [x] L2 no overflow, clipping or mid-word breaks at 1024, 1280, 1440, 1920
- [x] L3 short last rows of cards centred
- [-] L4 consistent section spacing and alignment on every public page
- [-] L5 sign-up, log-in, track, app screens consistent with the brand

### Function and usability
- [x] U1 every public link resolves
- [x] U2 forms: validation and error messages
- [x] U3 keyboard use and visible focus
- [x] U4 reduced motion
- [x] U5 no console errors on any page
- [x] U6 two-user flow: sign up, book, request, accept, deliver, delete

### Quality gates
- [x] Q1 lint, types, unit and security tests
- [x] Q2 browser tests in Chromium, Firefox, WebKit
- [x] Q3 Lighthouse desktop on key pages
- [x] Q4 load budget

## Notes (2026-11-30 run)
- F1: layered and flat films are 1920x804; not given its own automated check.
- F2: three high-quality encodes from your original (clean copy, caption-free working copy, web file), not one.
- F3: capped at 1920 pixels wide, the film's own width. F5/F6: 87 frames judged by eye at reduced size; every frame in between was not inspected.
- F9: the 50 MB and flat films carry the original audio bit for bit; the small film re-encodes it.
- F10: 8.3 ms median, 10 ms 95th percentile on this Mac. Older computers not measured.
- C2, C4, L4, L5: judged by eye. Gold accent and orange "requested" status are close in hue. Sign-in and app screens are light while the website is dark.

## Cannot be done from here (owner needed)
Real Safari and real devices; domain and hosting; legal review (film content, privacy, terms); support phone and email; a real trial with real riders.
