// The home page's road: pure maths for the flight. The camera flies down -z past one gate per part of
// the story; on each gate a screen plays that part of the film and the camera flies into it.

export const GAP = 46 // road between two gates
export const SCREEN = { w: 13, h: (13 * 804) / 1920, y: 3.6 } // the film's own shape, never stretched
export const FOV = 45 // vertical, degrees
const EYE = 2.9 // camera height on the open road
const FAR = 24, NEAR = 17 // distances from a gate: arriving, and while its card is read

/** One gate per home section, then the end card. Film seconds it plays, and which story scenery stands
 * beside the road before it (indices into STATIONS), left and right. */
export const GATES: { still: string; from: number; to: number; loop: boolean; left?: number; right?: number }[] = [
  { still: 'home', from: 0.05, to: 3.7, loop: true, left: 0 },          // depot
  { still: 'price', from: 3.8, to: 6.2, loop: true, right: 1 },         // loading
  { still: 'rider', from: 9.45, to: 12.4, loop: true, left: 2, right: 3 }, // road, tea stall
  { still: 'areas', from: 18.8, to: 23.0, loop: true, right: 4, left: 5 }, // headlights, the boss
  { still: 'handover', from: 42.55, to: 46.8, loop: true, left: 6 },    // sunrise
  { still: 'questions', from: 49.45, to: 56.1, loop: true, right: 7 },  // the family
  { still: 'end', from: 56.3, to: 59.4, loop: false },
]

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (u: number) => u * u * (3 - 2 * u)
const mix = (a: number, b: number, u: number) => a + (b - a) * u
const part = (u: number, from: number, to: number) => ease(clamp((u - from) / (to - from)))
const half = Math.tan((FOV * Math.PI) / 360)

export const gateZ = (i: number) => -i * GAP

/** How far to stand from a screen so that it fills the window without losing any of the picture. */
export const fullDistance = (aspect: number) => Math.max(SCREEN.w / 2 / (half * aspect), SCREEN.h / 2 / half)

/** Progress through the page: whole number = which section is at the top, fraction = how far through. */
export function progressAt(scroll: number, tops: number[], end: number) {
  if (!tops.length || scroll <= tops[0]) return 0
  let i = tops.length - 1
  while (i > 0 && scroll < tops[i]) i--
  const next = i + 1 < tops.length ? tops[i + 1] : Math.max(end, tops[i] + 1)
  return i + clamp((scroll - tops[i]) / Math.max(1, next - tops[i]), 0, 0.999)
}

/**
 * Where the camera is. Within a section: drift towards the gate while its card is read (to .3), fly into
 * the screen (.3 to .6), stay while the film fills the window (to .72), then pass through and on to the
 * next gate. The last gate is simply arrived at.
 */
export function flightAt(progress: number, aspect: number) {
  const last = GATES.length - 1
  const p = clamp(progress, 0, last + 0.999)
  const i = Math.min(last, Math.floor(p))
  const u = p - i
  const full = fullDistance(aspect)
  let away: number // distance in front of gate i (negative: past it)
  let into: number // 0 open road .. 1 the screen fills the window
  if (i === last) {
    into = part(u, 0.02, 0.45)
    away = mix(FAR, full, into)
  } else if (u < 0.3) {
    into = 0
    away = mix(FAR, NEAR, part(u, 0, 0.3))
  } else if (u < 0.72) {
    into = part(u, 0.3, 0.6)
    away = mix(NEAR, full, into) - 0.35 * part(u, 0.6, 0.72)
  } else {
    const on = part(u, 0.72, 1)
    away = mix(full - 0.35, FAR - GAP, on)
    into = 1 - clamp(on * 3)
  }
  return {
    z: gateZ(i) + away,
    y: mix(EYE, SCREEN.y, into),
    into,
    /** the gate whose screen plays now: the next one as soon as the camera sets off towards it */
    gate: i < last && u >= 0.75 ? i + 1 : i,
  }
}

/** A screen fades as the camera passes through it. */
export const screenOpacity = (cameraZ: number, i: number) => clamp((cameraZ - gateZ(i) - 1.2) / 3)
