// Timings measured from the film. The re-encodes crop off the black bars that held the
// burned-in subtitles, so the site draws them as text (never cut off on narrow screens).
export const SCRUB_START = 0.75 // the film fades in from black before this
export const SCRUB_END = 58.5 // seconds; after this the film fades to black
export const TITLE_FROM = 56.25
export const CUES = [
  { from: 5.29, to: 6.25, ta: 'Oru sottu kooda sindhala.', en: 'Didn’t spill a single drop.' },
  { from: 15.92, to: 17.5, ta: 'Anna, pinnaadi moonu vandi.', en: 'Boss. Three cars behind us.' },
  { from: 20.04, to: 21.25, ta: 'Tea aarudhu.', en: 'My tea’s getting cold.' },
  { from: 28.92, to: 30.88, ta: 'Namma pasanga dhaan.', en: 'Those are our boys.' },
  { from: 49.58, to: 51.25, ta: 'Correct time-ku vandhutteenga!', en: 'You made it right on time!' },
]
export const cueAt = (t: number) => CUES.find((c) => t >= c.from && t < c.to)
export type Anchor = { at: number; time: number }
/** Which stretch between two anchors the scroll position is in, and how far through it (0..1). */
function locate(scrollY: number, anchors: Anchor[]) {
  let i = 0
  while (i < anchors.length - 2 && scrollY >= anchors[i + 1].at) i++
  const a = anchors[i], b = anchors[i + 1]
  const progress = b.at > a.at ? Math.min(1, Math.max(0, (scrollY - a.at) / (b.at - a.at))) : 0
  return { i, a, b, progress }
}
/** Scroll position to film time, so each section shows its own moment of the film. */
export function timeAt(scrollY: number, anchors: Anchor[]) {
  const { a, b, progress } = locate(scrollY, anchors)
  return a.time + progress * (b.time - a.time)
}
/** Camera push, 0..1: walks forward through a section, steps back quickly at the next. Still on the end title. */
export function pushAt(scrollY: number, anchors: Anchor[]) {
  const { i, progress } = locate(scrollY, anchors)
  if (i >= anchors.length - 2) return 0
  return progress < 0.85 ? progress / 0.85 : (1 - progress) / 0.15
}
/** The film finishes as the footer comes into view, so the footer never covers the last scene. */
export const scrubLength = (footerTop: number, pageHeight: number, viewport: number) =>
  footerTop - viewport > viewport ? footerTop - viewport : pageHeight - viewport
