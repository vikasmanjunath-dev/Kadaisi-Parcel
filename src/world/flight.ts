// The home page's camera: pure maths. One staged shot per part of the story along a road running down -z.
// In each section the camera makes one slow move (push in, low angle, arc), holds, then travels to the next.

export const GAP = 46 // road between two scenes

type Point = [number, number, number]
/** Camera position, point looked at and vertical field of view; x, y, z relative to the scene. */
export type Pose = { eye: Point; look: Point; fov: number }
export type Shot = { name: string; from: Pose; to: Pose; day: number; rain: boolean }
const pose = (eye: Point, look: Point, fov: number): Pose => ({ eye, look, fov })

export const SHOTS: Shot[] = [
  { name: 'depot', day: 0, rain: false, from: pose([0, 2.7, 14], [0, 1.9, -1], 40), to: pose([-0.6, 1.1, 7.4], [0, 1.6, -1.2], 44) },
  { name: 'boss', day: 0, rain: false, from: pose([2.4, 1.7, 8], [0, 1.45, 0], 34), to: pose([0.36, 1.58, 1.45], [-0.01, 1.66, 0], 26) },
  { name: 'lorry', day: 0.05, rain: true, from: pose([0.3, 1.15, 14], [-1.2, 1.7, -6], 40), to: pose([2.7, 0.6, 8.8], [-1.3, 1.7, -4.5], 38) },
  { name: 'tea', day: 0.05, rain: true, from: pose([-1.5, 1.7, 9], [3.6, 1.2, -1], 38), to: pose([1.1, 1.2, 6], [3.8, 1.35, -0.8], 34) },
  { name: 'specs', day: 0.08, rain: true, from: pose([2.0, 2.4, 9], [1.6, 2.7, -40], 46), to: pose([2.0, 2.35, -12], [1.6, 2.65, -62], 44) },
  { name: 'men', day: 0.08, rain: true, from: pose([-7.6, 1.2, 8.6], [-4.4, 2.5, -1], 34), to: pose([0.3, 0.8, 6.4], [0, 1.45, -0.5], 33) },
  // low angle against the sky: he flicks his glasses on with a twirl of the fingers
  { name: 'flip', day: 0, rain: false, from: pose([0.45, 0.28, 3.4], [0, 2.0, 0], 42), to: pose([0.12, 0.22, 2.3], [0, 1.95, 0], 36) },
  { name: 'eyes', day: 0, rain: true, from: pose([0.35, 1.72, 2.4], [0, 1.7, 0], 24), to: pose([0.02, 1.69, 1.05], [0, 1.69, 0], 19) },
  { name: 'touch', day: 0, rain: true, from: pose([-1.7, 1.55, 3.3], [0, 1.62, 0], 28), to: pose([-0.95, 1.62, 2], [0.04, 1.64, 0], 24) },
  { name: 'coin', day: 0, rain: false, from: pose([0.2, 0.4, 5.2], [0, 1.8, 0], 40), to: pose([0.3, 1.75, 3.1], [0, 2.1, 0], 32) },
  { name: 'sunset', day: 0.4, rain: false, from: pose([-3, 1.4, 8], [0, 1.7, 0], 36), to: pose([0.7, 1.55, 3.3], [0, 1.75, 0], 26) },
  { name: 'sunrise', day: 0.3, rain: false, from: pose([-5, 4.6, 15], [0, 1.6, -2], 40), to: pose([-2.2, 1.35, 8.6], [0.4, 1.5, -1.5], 36) },
  { name: 'handover', day: 0.3, rain: false, from: pose([0, 2, 10.5], [0, 1.35, 0], 36), to: pose([0.1, 1.5, 2.4], [0, 1.42, 0.1], 30) },
  { name: 'thanks', day: 0.35, rain: false, from: pose([3.4, 1.7, 7.6], [-0.9, 1.3, 0.2], 40), to: pose([2.4, 1.6, 5.6], [-0.7, 1.35, 0.4], 38) },
  { name: 'end', day: 0, rain: false, from: pose([0, 1.7, 10], [0, 2.3, 0], 40), to: pose([0, 1.25, 6.6], [0, 2.4, 0], 42) },
]

/** How much of a desktop shot's width an upright phone still shows (default 0.7): wide staging with people at the sides shows more. */
export const PORTRAIT_REACH: Record<string, number> = { lorry: 0.85, men: 0.9, sunrise: 1, handover: 1, thanks: 1, end: 0.9 }

/** The film's own captions, in its style, for each scene. */
export const CAPTIONS: Record<string, string> = {
  depot: '11:57 PM · CITY DEPOT', boss: '11:58 PM · LOADING', lorry: '12:20 AM · ON THE ROAD', tea: '1:40 AM · TEA STALL', specs: '3:10 AM · THROUGH THE SPECS',
  men: '4:55 AM · FIVE MINUTES', flip: '4:55 AM · THE SIGNAL', eyes: '4:56 AM · THREE LORRIES BEHIND', touch: '4:57 AM · STEADY',
  coin: '4:59 AM · LUCK TURNS', sunset: '5:00 AM · FIRST LIGHT', sunrise: '5:00 AM · DELIVERED', handover: '5:02 AM · RIGHT ON TIME', thanks: '5:04 AM · THANK YOU', end: '',
}

/** Why each scene is in the story: shown small beside the caption. */
export const PURPOSES: Record<string, string> = {
  depot: 'Time is running out: the last parcel must leave before midnight.',
  boss: 'The one who will not be stopped. Everything on the road rests on him.',
  lorry: 'The lorry is the hero of the city: it keeps going, whatever the rain.',
  tea: 'Ordinary people watch it pass. He pauses for one glass of tea, no more.',
  specs: 'He reads the night through his glasses: lorries together, every district ahead.',
  men: 'He is not alone: his people stand with him, five minutes to the deadline.',
  flip: 'His signal. The glasses go on and the night is his.',
  eyes: 'He has already seen it coming: three lorries, mirrored in the lenses.',
  touch: 'Steady. One touch of the frame, then calm.',
  coin: 'Luck turns. A coin, a star, a laugh.',
  sunset: 'Calm after the storm: first light, one more sip of tea.',
  sunrise: 'Arrival: the shutter rises with the sun.',
  handover: 'The promise kept: the parcel reaches the one who waited, and she smiles.',
  thanks: 'Thank you, from the heart. He waves, and the lorry rolls on to the next town.',
  end: '',
}

/** What is said in the scenes where people speak: [who, line], shown as subtitles. */
export const DIALOGUE: Record<string, [string, string][]> = {
  handover: [['Hero', 'Your parcel, amma. Sealed, safe, and right on time.'], ['Customer', 'All night on the road, in this rain? You kept your word. Thank you!']],
  thanks: [['Customer', 'God bless you, thambi. Come for tea when you pass this way.'], ['Hero', 'Next time, amma. Next parcel, next town. We never stop.']],
}

/** The home page's sections, each flying through these shots in turn. */
export const SECTIONS: number[][] = [[0], [1, 2], [3, 4], [5, 6, 7, 8], [9, 10, 11], [12, 13], [14]]
const FIRST = SECTIONS.map((_, i) => SECTIONS.slice(0, i).reduce((n, s) => n + s.length, 0))
/** Page progress (section number and fraction) as a position along the shot list. */
/** How much of its section's scroll each shot gets (1 unless said): the highway through the specs is held longer. */
const WEIGHT: Record<string, number> = { specs: 2.4 }
export const shotPosition = (progress: number) => {
  const s = Math.min(SECTIONS.length - 1, Math.max(0, Math.floor(progress)))
  const weights = SECTIONS[s].map((k) => WEIGHT[SHOTS[k].name] ?? 1), total = weights.reduce((a, b) => a + b, 0)
  let at = Math.min(0.999, Math.max(0, progress - s)) * total
  for (let k = 0; k < weights.length; k++) { if (at < weights[k] || k === weights.length - 1) return FIRST[s] + k + Math.min(0.999, at / weights[k]); at -= weights[k] }
  return FIRST[s]
}
/** The section a shot belongs to. */
export const sectionOf = (shot: number) => FIRST.findLastIndex((first) => first <= shot)

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (u: number) => u * u * u * (u * (u * 6 - 15) + 10)
const mix = (a: number, b: number, u: number) => a + (b - a) * u
const blend = (a: Point, b: Point, u: number): Point => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]
const place = (p: Pose, i: number): Pose => ({ eye: [p.eye[0], p.eye[1], p.eye[2] + gateZ(i)], look: [p.look[0], p.look[1], p.look[2] + gateZ(i)], fov: p.fov })

export const gateZ = (i: number) => -i * GAP

/** Progress through the page: whole number = which section is at the top, fraction = how far through. */
export function progressAt(scroll: number, tops: number[], end: number) {
  if (!tops.length || scroll <= tops[0]) return 0
  let i = tops.length - 1
  while (i > 0 && scroll < tops[i]) i--
  const next = i + 1 < tops.length ? tops[i + 1] : Math.max(end, tops[i] + 1)
  return i + clamp((scroll - tops[i]) / Math.max(1, next - tops[i]), 0, 0.999)
}

/** Where the camera is. Within a section: the shot's move (to .64), then the journey to the next shot. */
/** Where in a section the camera stops moving about its shot and sets off for the next one (the rest of the section is the journey).
 * A phone's sections are two screens tall, so it sets off sooner: the picture then keeps changing with the scroll. */
export const travel = { from: 0.64 }

export function flightAt(progress: number) {
  const hold = travel.from
  const last = SHOTS.length - 1
  const p = clamp(progress, 0, last + 0.999)
  const i = Math.min(last, Math.floor(p))
  const u = p - i
  const shot = SHOTS[i]
  const a = place(shot.from, i), b = place(shot.to, i)
  if (i === last || u <= hold) {
    const t = ease(clamp(u / hold))
    return { eye: blend(a.eye, b.eye, t), look: blend(a.look, b.look, t), fov: mix(a.fov, b.fov, t), gate: i, move: t, travel: 0 }
  }
  const next = place(SHOTS[i + 1].from, i + 1)
  const t = ease((u - hold) / (1 - hold))
  const eye = blend(b.eye, next.eye, t)
  eye[1] += Math.sin(Math.PI * t) * 3.2 // lift over the people on the way
  return { eye, look: blend(b.look, next.look, ease(clamp((u - hold) / ((1 - hold) * 0.72)))), fov: mix(b.fov, next.fov, t), gate: u < hold + (1 - hold) * 0.44 ? i : i + 1, move: 1, travel: t }
}
