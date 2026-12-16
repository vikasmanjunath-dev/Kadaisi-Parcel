// Label placement for the phone maps: a label is shown only where it covers no more important label, mark or stretch of
// the route, so no two names print over each other. Widths are the monospace advance (0.6 em plus the letter spacing).
export type Box = [x0: number, y0: number, x1: number, y1: number]
export type Anchor = 'start' | 'end' | 'middle'
/** The box a text label covers, from the point it is anchored at (SVG baseline position). */
export const labelBox = (x: number, y: number, text: string, size: number, spacing: number, anchor: Anchor): Box => {
  const w = text.length * (0.6 * size + spacing), x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2
  return [x0, y - size * 0.8, x0 + w, y + size * 0.25]
}
export const overlaps = (a: Box, b: Box, gap = 1) => a[0] < b[2] + gap && b[0] < a[2] + gap && a[1] < b[3] + gap && b[1] < a[3] + gap
/** Marks as small boxes: a dot or a pin of radius r. */
export const dot = (x: number, y: number, r: number): Box => [x - r, y - r, x + r, y + r]
export interface Item { id: string; box: Box; rank: number }
/** The ids that may be drawn: higher rank first, each kept only if clear of every kept box and every obstacle. */
export function declutter(items: Item[], obstacles: Box[]): Set<string> {
  const kept: Box[] = [...obstacles], shown = new Set<string>()
  for (const it of [...items].sort((a, b) => a.rank - b.rank)) {
    if (kept.some((k) => overlaps(it.box, k))) continue
    kept.push(it.box); shown.add(it.id)
  }
  return shown
}
