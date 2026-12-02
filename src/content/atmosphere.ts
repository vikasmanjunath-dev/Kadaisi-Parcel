// Weather and light added in front of the film, shot by shot. It is not part of the film itself,
// so visitors can switch it off. Positions are fractions of the picture; level is depth (0 far, 1 near).
import { TITLE_FROM } from './film'

export type Glow = { x: number; y: number; level: number; size: number; power: number }
export type Air = { rain: number; dust: number; glows: Glow[] }

type Lamp = { from: number; to: number; level: number; size: number; power: number; at: [number, number][]; end?: [number, number][] }
const LAMPS: Lamp[] = [
  // depot lamps, drifting outward as the shot pushes in
  { from: 0, to: 2.5, level: 0.22, size: 0.07, power: 0.28, at: [[0.13, 0.28], [0.87, 0.28]], end: [[0.1, 0.27], [0.9, 0.27]] },
  { from: 3.75, to: 6.25, level: 0.2, size: 0.08, power: 0.3, at: [[0.5, 0.12]] },
  // headlights behind the porter: he stands in front of them
  { from: 6.875, to: 9.375, level: 0.3, size: 0.12, power: 0.28, at: [[0.38, 0.84], [0.62, 0.84]] },
  // truck coming head-on
  { from: 9.375, to: 10.625, level: 0.5, size: 0.1, power: 0.4, at: [[0.43, 0.68], [0.57, 0.68]], end: [[0.36, 0.8], [0.62, 0.8]] },
  // trucks through the specs
  { from: 14.375, to: 17.5, level: 0.4, size: 0.035, power: 0.5, at: [[0.37, 0.41], [0.4, 0.41], [0.48, 0.46], [0.55, 0.46], [0.62, 0.38], [0.66, 0.37]] },
  // headlights between the line of men
  { from: 18.75, to: 21.25, level: 0.28, size: 0.075, power: 0.3, at: [[0.09, 0.74], [0.26, 0.74], [0.74, 0.74], [0.9, 0.74]] },
  { from: 36.875, to: 38.125, level: 0.22, size: 0.2, power: 0.22, at: [[0.33, 0.74], [0.66, 0.74]] },
]

const between = (t: number, spans: [number, number][]) => (spans.some(([a, b]) => t >= a && t < b) ? 1 : 0)

export function atmosphereAt(t: number): Air {
  if (t >= TITLE_FROM) return { rain: 0, dust: 0, glows: [] }
  return {
    rain: between(t, [[10.625, 17.5], [18.75, 38.125]]),
    dust: between(t, [[0, 10.625], [38.125, TITLE_FROM]]),
    glows: LAMPS.filter((l) => t >= l.from && t < l.to).flatMap((l) => {
      const u = (t - l.from) / (l.to - l.from)
      return l.at.map(([x, y], i) => {
        const [ex, ey] = l.end?.[i] ?? [x, y]
        return { x: x + (ex - x) * u, y: y + (ey - y) * u, level: l.level, size: l.size, power: l.power }
      })
    }),
  }
}
