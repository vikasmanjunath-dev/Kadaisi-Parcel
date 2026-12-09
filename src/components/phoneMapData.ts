// The map behind the phone's home page (see PhoneTheme): south and west India drawn from real coordinates, with the
// road of one consignment from Bengaluru to Ahmedabad. A drawing, not a service map: it names places and highways only.
export const W = 791, H = 1138
const X = (lon: number) => (lon - 70.8) * 68.8, Y = (lat: number) => (24.8 - lat) * 72
type LL = [lon: number, lat: number]
const xy = ([lon, lat]: LL): [number, number] => [X(lon), Y(lat)]
const r1 = (n: number) => Math.round(n * 10) / 10

/** A smooth line through the points (Catmull-Rom), as many short straight pieces. */
export function smooth(pts: [number, number][], per = 14): [number, number][] {
  const out: [number, number][] = []
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)]
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t
      out.push([0, 1].map((j) => 0.5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t3)) as [number, number])
    }
  }
  out.push(pts[pts.length - 1])
  return out
}
const line = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`).join('')
const lined = (ll: LL[], per = 8) => smooth(ll.map(xy), per)

// ---- the route: [name, lon, lat, kind]; a pin is a scene's stop, a town is named, a bend only shapes the road
type Kind = 'pin' | 'town' | 'bend'
export const ROUTE_POINTS: [string, number, number, Kind][] = [
  ['Bengaluru', 77.59, 12.97, 'pin'], ['Hosur', 77.83, 12.74, 'town'], ['Krishnagiri', 78.21, 12.52, 'town'], ['Vellore', 79.13, 12.92, 'town'], ['', 79.95, 12.97, 'bend'],
  ['Chennai', 80.27, 13.08, 'pin'], ['', 80.05, 13.7, 'bend'], ['Nellore', 79.99, 14.44, 'town'], ['Ongole', 80.05, 15.5, 'town'], ['Guntur', 80.44, 16.31, 'town'],
  ['Vijayawada', 80.65, 16.51, 'pin'], ['Suryapet', 79.62, 17.14, 'town'], ['Hyderabad', 78.49, 17.39, 'pin'], ['', 77.6, 17.68, 'bend'], ['Solapur', 75.91, 17.66, 'town'],
  ['', 74.4, 18.3, 'bend'], ['Pune', 73.86, 18.52, 'town'], ['', 73.41, 18.75, 'bend'], ['Mumbai', 72.88, 19.08, 'pin'], ['', 72.95, 19.7, 'bend'], ['Vapi', 72.91, 20.37, 'town'],
  ['Surat', 72.83, 21.17, 'pin'], ['Bharuch', 72.97, 21.7, 'town'], ['Vadodara', 73.18, 22.31, 'town'], ['', 72.86, 22.69, 'bend'], ['Ahmedabad', 72.57, 23.02, 'pin'],
]
const PER = 16
const flat = smooth(ROUTE_POINTS.map(([, lon, lat]) => xy([lon, lat])), PER)
const cum = [0]
for (let i = 1; i < flat.length; i++) cum.push(cum[i - 1] + Math.hypot(flat[i][0] - flat[i - 1][0], flat[i][1] - flat[i - 1][1]))
export const TOTAL = cum[cum.length - 1]
export const ROUTE_D = line(flat)
/** Where along the route (0 to 1) each waypoint lies. */
export const WAYPOINT_S = ROUTE_POINTS.map((_, i) => cum[Math.min(i * PER, cum.length - 1)] / TOTAL)
export const PINS = ROUTE_POINTS.map((p, i) => ({ name: p[0], kind: p[3], lon: p[1], lat: p[2], x: X(p[1]), y: Y(p[2]), s: WAYPOINT_S[i] })).filter((p) => p.kind === 'pin')
export const TOWNS = ROUTE_POINTS.map((p, i) => ({ name: p[0], x: X(p[1]), y: Y(p[2]), s: WAYPOINT_S[i], kind: p[3] })).filter((p) => p.kind === 'town')
// the route sampled evenly by distance, with the way a vehicle faces at each sample (unwrapped, so it never spins the long way)
export const N = 1200
export const TABLE = (() => {
  const xs: number[] = [], ys: number[] = [], face: number[] = []
  let j = 0
  for (let i = 0; i <= N; i++) {
    const d = (TOTAL * i) / N
    while (j < cum.length - 2 && cum[j + 1] < d) j++
    const f = (d - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j])
    xs.push(flat[j][0] + (flat[j + 1][0] - flat[j][0]) * f); ys.push(flat[j][1] + (flat[j + 1][1] - flat[j][1]) * f)
  }
  for (let i = 0; i <= N; i++) {
    const a = Math.min(N, i + 4), b = Math.max(0, i - 4)
    let deg = (Math.atan2(ys[a] - ys[b], xs[a] - xs[b]) * 180) / Math.PI + 90
    if (i) { while (deg - face[i - 1] > 180) deg -= 360; while (deg - face[i - 1] < -180) deg += 360 }
    face.push(deg)
  }
  return { xs, ys, face }
})()

// ---- the land and the water
const WEST_COAST: LL[] = [[70.8, 20.85], [71.0, 20.71], [71.8, 21.07], [72.28, 21.68], [72.4, 22.1], [72.62, 22.31], [72.55, 21.7], [72.8, 21.62], [72.65, 21.15], [72.83, 20.42], [72.8, 19.4], [72.82, 19.0], [72.87, 18.64], [72.96, 18.3], [73.27, 16.99], [73.62, 15.86], [73.85, 15.5], [74.1, 14.8], [74.45, 14.28], [74.7, 13.35], [74.85, 12.87], [75.2, 11.8], [75.6, 11.25], [75.95, 10.8], [76.25, 10.0], [76.5, 9.4], [76.6, 9.0]]
const EAST_COAST: LL[] = [[79.2, 9.0], [79.4, 9.6], [79.85, 10.3], [79.85, 10.8], [79.85, 11.3], [79.77, 11.75], [79.83, 11.93], [79.95, 12.3], [80.2, 12.62], [80.3, 13.08], [80.32, 13.42], [80.1, 14.1], [80.1, 14.45], [80.2, 15.3], [80.35, 15.82], [80.45, 15.9], [81.15, 16.17], [81.7, 16.45], [82.25, 16.95], [82.3, 17.0]]
const west = lined(WEST_COAST), east = lined(EAST_COAST)
export const WEST_SEA = `${line(west)}L${r1(X(70.8))} ${r1(Y(9.0))}Z`
export const EAST_SEA = `${line(east)}L${r1(X(82.3))} ${r1(Y(9.0))}Z`
export const COASTS = [line(west), line(east)]
export const GHATS = line(lined([[73.5, 20.0], [73.45, 19.0], [73.4, 18.2], [73.65, 17.2], [74.0, 16.0], [74.3, 15.2], [74.8, 14.0], [75.3, 13.0], [75.6, 12.0], [75.9, 11.1], [76.2, 10.0]]))
export const RIVERS = [
  [[73.65, 17.92], [74.55, 16.85], [75.88, 16.33], [77.35, 16.2], [79.3, 16.55], [80.6, 16.52], [81.0, 15.75]],   // Krishna
  [[73.78, 20.0], [75.3, 19.4], [77.3, 19.15], [79.2, 18.8], [81.78, 17.0], [82.3, 16.7]],                         // Godavari
  [[75.7, 22.2], [74.5, 22.0], [73.0, 21.65], [72.8, 21.62]],                                                       // Narmada
  [[75.4, 21.05], [73.9, 21.15], [72.7, 21.12]],                                                                    // Tapti
  [[77.4, 14.9], [78.5, 14.7], [79.4, 14.5], [80.05, 14.45]],                                                       // Pennar
].map((r) => line(lined(r as LL[])))
/** Other highways, quiet. */
export const OTHER_ROADS = [
  [[77.59, 12.97], [77.1, 13.34], [76.6, 14.2], [75.12, 15.36], [74.5, 15.85], [74.24, 16.7], [73.86, 18.52]],  // Bengaluru to Pune
  [[80.27, 13.08], [79.42, 13.63], [78.8, 13.6]],                                                              // Chennai to Tirupati
  [[78.49, 17.39], [79.0, 17.8], [79.59, 17.98]],                                                              // Hyderabad to Warangal
  [[72.88, 19.08], [73.3, 19.6], [73.79, 20.0]],                                                               // Mumbai to Nashik
  [[72.82, 19.0], [72.96, 18.3], [73.27, 16.99], [73.85, 15.5]],                                               // the Konkan coast road
  [[77.59, 12.97], [77.0, 12.6], [76.64, 12.3]],                                                               // Bengaluru to Mysuru
].map((r) => line(lined(r as LL[])))
export const CITIES: [name: string, lon: number, lat: number][] = [['Mysuru', 76.64, 12.3], ['Tumakuru', 77.1, 13.34], ['Tirupati', 79.42, 13.63], ['Kanchipuram', 79.7, 12.83], ['Kadapa', 78.82, 14.47], ['Kurnool', 78.04, 15.83], ['Warangal', 79.59, 17.98], ['Belagavi', 74.5, 15.85], ['Kolhapur', 74.24, 16.7], ['Nashik', 73.79, 20.0], ['Chh. Sambhajinagar', 75.34, 19.88], ['Hubballi', 75.12, 15.36], ['Rajamahendravaram', 81.78, 17.0], ['Anantapur', 77.6, 14.68], ['Nanded', 77.3, 19.15], ['Mangaluru', 74.85, 12.87], ['Panaji', 73.83, 15.5]]
  .map(([n, lon, lat]) => [n as string, X(lon as number), Y(lat as number)] as [string, number, number])
export const STATES: [string, number, number][] = [['KARNATAKA', 75.5, 14.1], ['TAMIL NADU', 78.5, 12.15], ['ANDHRA PRADESH', 78.6, 15.1], ['TELANGANA', 78.0, 18.55], ['MAHARASHTRA', 75.2, 19.5], ['GUJARAT', 71.2, 22.5]]
  .map(([n, lon, lat]) => [n as string, X(lon as number), Y(lat as number)] as [string, number, number])
export const LATS = [10, 11, 12, 14, 16, 18, 20, 22, 24].map((l) => [l, Y(l)] as [number, number]), LONS = [71, 73, 75, 77, 79, 81].map((l) => [l, X(l)] as [number, number])

// ---- more of the real world: kilometres, railways, the overview
export const KM_PER_PX = 111.2 / 72
/** A railway beside the road between two points of the route (0 to 1), a few px to one side. */
const rail = (a: number, b: number, off: number) => {
  const pts: [number, number][] = []
  for (let i = Math.round(a * N); i <= Math.round(b * N); i += 5) {
    const p = Math.max(0, i - 3), q = Math.min(N, i + 3), dx = TABLE.xs[q] - TABLE.xs[p], dy = TABLE.ys[q] - TABLE.ys[p], d = Math.hypot(dx, dy) || 1
    pts.push([TABLE.xs[i] - (dy / d) * off, TABLE.ys[i] + (dx / d) * off])
  }
  return line(pts)
}
export const RAILS = [rail(WAYPOINT_S[0], WAYPOINT_S[5], 7), rail(WAYPOINT_S[5], WAYPOINT_S[10], -7), rail(WAYPOINT_S[10], WAYPOINT_S[12], 7), rail(WAYPOINT_S[14], WAYPOINT_S[16], -7), rail(WAYPOINT_S[18], WAYPOINT_S[25], 7)]
/** The overview map: the part of the drawing that holds the route. */
export const MINI = { x: 90, y: 150, w: 640, h: 960 }
/** The towns the map shows a street pattern around: the five scene hubs and the big cities beside the road. */
export const URBAN = [...PINS.map((p) => [p.x, p.y, 20] as const), ...CITIES.filter(([n]) => ['Mysuru', 'Nashik', 'Warangal', 'Kurnool', 'Tirupati'].includes(n)).map(([, x, y]) => [x, y, 11] as const)]
