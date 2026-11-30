// One camera move per shot of the film. Moves restart at each cut, where the jump is invisible.
import { TITLE_FROM } from './film'

/** Where the film cuts, in seconds. */
export const CUTS = [0, 2.5, 3.75, 6.25, 6.875, 9.375, 10.625, 12.5, 14.375, 17.5, 18.75, 21.25, 23.125, 25, 28.125, 31.25, 33.125, 34.375,
  36.625, 36.875, 38.125, 39.375, 40.625, 42.5, 45, 46.875, 49.375, 51.25, TITLE_FROM, 60]

/** On-screen captions at the lower left: their lettering is held still while the whole shot moves behind it. */
const CAPTIONS = [[0, 2.5], [17.5, 18.75], [42.5, 45]]

/** x, y: sideways viewpoint. dolly: walking in (near things grow more than far). travel: how far the whole view has moved forward. still: a caption is on screen. dof: soften the far background. */
export type Camera = { x: number; y: number; dolly: number; still: boolean; dof: number; travel?: number; tilt?: [number, number] }

// One hand-written move per shot: [x, y, dolly at the start, dolly at the end].
// x and y sweep from minus to plus over the shot, so their sign sets the direction.
export const MOVES: [number, number, number, number][] = [
  [0.036, -0.006, 0.02, 0.1], // city depot: ease in past the porters
  [0.012, -0.022, 0.04, 0.1], // parcel on the line: crane down
  [0.066, 0, 0.05, 0.07], // loading: arc across, the parcels slide past the wall
  [0.03, 0, 0.05, 0.08], // legs
  [-0.038, 0.006, 0.03, 0.16], // porter: walk up to him
  [0.018, 0, 0.0, 0.18], // truck head-on: it comes at you
  [0.06, 0, 0.04, 0.07], // truck on the road: track alongside
  [-0.062, 0, 0.04, 0.07], // tea stall: slide past the counter and poles
  [0.032, 0, 0.05, 0.13], // mirror: lean in
  [-0.046, 0, 0.02, 0.09], // clock
  [0.07, -0.006, 0.04, 0.1], // line of men: arc round the leader
  [0.042, 0, 0.03, 0.12], // face
  [-0.064, 0, 0.05, 0.08], // face with the truck behind
  [0.03, -0.01, 0.02, 0.17], // road: drive into it
  [0.062, 0, 0.03, 0.09], // glasses: the road shifts behind the lens
  [-0.046, 0, 0.1, 0.02], // face: pull back
  [0.04, 0.02, 0.04, 0.08], // coin toss: rise with the coin
  [0.06, 0, 0.04, 0.08], // coin and man
  [0.02, 0, 0.05, 0.07], // flash
  [0.022, 0, 0.02, 0.17], // raised fist: charge in
  [0.066, 0, 0.04, 0.07], // sunset hills: the onlookers sweep by
  [-0.052, 0, 0.04, 0.1], // sunset face
  [0.046, 0.006, 0.03, 0.11], // tea sip
  [0.046, 0, 0.02, 0.08], // five o'clock: delivered
  [0.012, -0.008, 0.02, 0.17], // the handover: reach for the parcel
  [-0.056, 0, 0.03, 0.08], // family
  [0.04, 0, 0.12, 0.02], // couple: pull back
  [0.056, -0.006, 0.02, 0.14], // all together
]

const TRAVEL = 0.45

/** Movement at time t, in fractions of the frame. */
export function filmCamera(t: number): Camera {
  if (t >= TITLE_FROM) {
    // the end card turns gently in space and eases toward the viewer, its lettering kept whole
    const s = t - TITLE_FROM
    const rise = Math.min(1, s)
    return { x: 0, y: 0, dolly: 0.08 * rise, still: false, dof: 0, tilt: [0.11 * rise * Math.sin(s * 1.5), 0.05 * rise * Math.sin(s * 1.1)] }
  }
  let i = 0
  while (i < CUTS.length - 2 && t >= CUTS[i + 1]) i++
  const length = CUTS[i + 1] - CUTS[i]
  const linear = Math.min(1, Math.max(0, (t - CUTS[i]) / length))
  const u = (linear + linear * linear * (3 - 2 * linear)) / 2 // always moving, softer at the ends
  const calm = Math.min(1, 0.4 + length / 3) // very short shots must not whip
  const [x, y, from, to] = MOVES[i]
  // captioned shots have their lettering over the bottom edge, so keep that edge in view
  const still = CAPTIONS.some(([a, b]) => t >= a && t < b)
  return {
    x: x * (u * 2 - 1) * calm,
    y: y * (u * 2 - 1) * calm * (still ? 0.4 : 1),
    dolly: (from + (to - from) * u) * calm * (still ? 0.4 : 1),
    still,
    dof: 1,
    // Forward only, through the whole shot. It starts again at the cut, where the jump cannot be seen,
    // so scrolling feels like going further and further in without ever backing out.
    travel: TRAVEL * u * calm * (still ? 0.3 : 1),
  }
}
