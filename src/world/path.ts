// The 3D world follows the film's story, one station after another along a street. Pure data and maths.
export type Station = {
  id: string; time: string; title: string; text: string; line?: { ta: string; en: string }
  sky: string; day: number            // 0 deep night .. 1 sunrise
  rain: boolean
  eye: [number, number, number]       // camera, relative to the station
  look: [number, number, number]
  half: number                        // half the width that must stay on screen
  lamps: [number, number, number, string, number][]   // x, y, z, colour, strength
}
export const SPACING = 34

export const STATIONS: Station[] = [
  { id: 'depot', time: '11:57 PM', title: 'City depot', text: 'The last parcels of the night go into the truck.', sky: '#060b1a', day: 0, rain: false,
    eye: [0, 3.4, 14.5], look: [0, 2.6, 0], half: 6, lamps: [[-6, 5.6, 2, '#ffb25a', 40], [6, 5.6, 2, '#ffb25a', 40], [0, 4, 3, '#ff8a4a', 14]] },
  { id: 'loading', time: '11:58 PM', title: 'Loading', text: 'Hand to hand, nothing dropped.', line: { ta: 'Oru sottu kooda sindhala.', en: 'Didn’t spill a single drop.' }, sky: '#070a14', day: 0, rain: false,
    eye: [0.4, 2.9, 12.6], look: [0, 2, 0], half: 5, lamps: [[0, 6, 1.5, '#ffc06a', 55], [-5, 2, 3, '#ff9a50', 10], [5, 2, 3, '#ff9a50', 10]] },
  { id: 'road', time: '12:20 AM', title: 'On the road', text: 'Out of the city, past the lit shop fronts.', sky: '#0a1330', day: 0.05, rain: true,
    eye: [-1, 3.2, 14], look: [0, 2.2, 0], half: 5.6, lamps: [[-7, 6, 3, '#ffa54d', 40], [7, 6, 3, '#ffa54d', 40], [0, 3, 4, '#6fd0ff', 8]] },
  { id: 'tea', time: '1:40 AM', title: 'Tea stall', text: 'One glass, while the truck waits.', sky: '#0b1126', day: 0.05, rain: true,
    eye: [0.5, 2.8, 12], look: [0, 2, 0], half: 5.6, lamps: [[-3.5, 4, 2, '#ffb04d', 45], [3, 3.5, 3, '#ff6aa0', 9], [6, 3, -2, '#5fe0ff', 12]] },
  { id: 'chase', time: '3:10 AM', title: 'Three trucks behind', text: 'Headlights through the specs, closing in.', line: { ta: 'Anna, pinnaadi moonu vandi.', en: 'Boss. Three trucks behind us.' }, sky: '#050917', day: 0, rain: true,
    eye: [0, 2.7, 13], look: [0, 2.2, -2], half: 5, lamps: [[-6, 1.4, -1, '#fff0c8', 28], [6, 1.4, -1, '#fff0c8', 28], [0, 4, 4, '#ff9a40', 14]] },
  { id: 'hero', time: '4:55 AM', title: 'Five minutes', text: 'He does not look back.', line: { ta: 'Namma pasanga dhaan.', en: 'Those are our boys.' }, sky: '#0a1028', day: 0.12, rain: true,
    eye: [0.3, 3.1, 8.2], look: [0, 2.9, 0], half: 3.2, lamps: [[-3, 4, 3, '#ff9a4a', 30], [3.4, 3, 2, '#4fb8c8', 14], [0, 2, -4, '#ffe0a0', 50]] },
  { id: 'sunrise', time: '5:00 AM', title: 'Delivered', text: 'The shutter goes up as the sun does.', sky: '#f29a6a', day: 1, rain: false,
    eye: [0, 3.4, 15], look: [0, 2.8, 0], half: 6.8, lamps: [[-8, 7, -6, '#ffd27a', 90], [4, 3, -2, '#ffd95a', 40], [0, 5, 6, '#ff9a70', 18]] },
  { id: 'handover', time: '5:02 AM', title: 'Right on time', text: 'The parcel reaches the people waiting for it.', line: { ta: 'Correct time-ku vandhutteenga!', en: 'You made it right on time!' }, sky: '#f4ae74', day: 0.95, rain: false,
    eye: [0, 3, 9.6], look: [0, 2.5, 0], half: 4.5, lamps: [[-4, 5, 4, '#ffd9a0', 38], [4, 3, 3, '#ffb070', 24], [0, 4, -4, '#ffdf8a', 40]] },
  { id: 'title', time: 'The end', title: 'Kadaisi Parcel', text: 'The last parcel.', sky: '#03060f', day: 0, rain: false,
    eye: [0, 3.2, 13], look: [0, 3, 0], half: 5.9, lamps: [[0, 6, 4, '#ffc862', 40], [-5, 2, 3, '#35c6c0', 8], [5, 2, 3, '#35c6c0', 8]] },
]

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const ease = (u: number) => u * u * (3 - 2 * u)
const mix = (a: number, b: number, u: number) => a + (b - a) * u

export const progressForScroll = (scrollY: number, max: number) => (max > 0 ? clamp(scrollY / max) * (STATIONS.length - 1) : 0)
export const stationAt = (progress: number) => Math.round(clamp(progress, 0, STATIONS.length - 1))

/** Which two stations the visitor is between and how far (eased, with a rest at each station). */
export function between(progress: number) {
  const p = clamp(progress, 0, STATIONS.length - 1)
  const i = Math.min(STATIONS.length - 2, Math.floor(p))
  return { a: STATIONS[i], b: STATIONS[i + 1], i, t: ease(clamp((p - i - 0.18) / 0.64)) }
}

/** Distance to stand from a scene so that its width fits this screen. */
export function reach(s: Station, aspect: number) {
  const usual = s.eye[2] * 1.08 * Math.max(1, Math.pow(1.55 / aspect, 0.4))
  return Math.max(usual, s.half / (0.364 * aspect)) // 0.364 = tan(half the 40 degree view)
}

/** Camera for a point of the journey. Narrow screens stand further back so each scene still fits. */
export function cameraAt(progress: number, aspect: number) {
  const { a, b, i, t } = between(progress)
  const lift = Math.sin(Math.PI * t)     // rise and pull back while travelling
  const x = (k: number) => k * SPACING
  const eye: [number, number, number] = [
    mix(x(i) + a.eye[0], x(i + 1) + b.eye[0], t),
    mix(a.eye[1], b.eye[1], t) + lift * 1.6,
    mix(reach(a, aspect), reach(b, aspect), t) + lift * 5,
  ]
  // aim a little low, so each scene sits above the caption card; more so on tall screens
  const low = aspect < 1 ? 2.1 : 1.15
  const look: [number, number, number] = [mix(x(i) + a.look[0], x(i + 1) + b.look[0], t), mix(a.look[1], b.look[1], t) - low, mix(a.look[2], b.look[2], t)]
  return { eye, look }
}
