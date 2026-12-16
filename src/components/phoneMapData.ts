import { declutter, dot, labelBox, type Box } from './phoneLabels'
// The map behind the phone's home page (see PhoneTheme): south and west India drawn from real coordinates (coasts,
// rivers, ghats, towns, district headquarters, highways, railways), with the road of one consignment from Bengaluru
// to Ahmedabad. A drawing, not a service map: it names places and highways and promises nothing outside Chennai.
export const LON0 = 69.5, LAT0 = 27, W = 1032, H = 1368
const X = (lon: number) => (lon - LON0) * 68.8, Y = (lat: number) => (LAT0 - lat) * 72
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
export const line = (pts: [number, number][]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${r1(x)} ${r1(y)}`).join('')
const lined = (ll: LL[], per = 8) => smooth(ll.map(xy), per)

// ---- the route: [name, lon, lat, kind]; a pin is a scene's stop, a town is named, a bend only shapes the road
type Kind = 'pin' | 'town' | 'bend'
export const ROUTE_POINTS: [string, number, number, Kind][] = [
  ['Bengaluru', 77.59, 12.97, 'pin'], ['Hosur', 77.83, 12.74, 'town'], ['Krishnagiri', 78.21, 12.52, 'town'], ['Vellore', 79.13, 12.92, 'town'], ['Sriperumbudur', 79.95, 12.97, 'town'],
  ['Poonamallee', 80.11, 13.047, 'town'], ['', 80.1655, 13.0688, 'bend'], ['Chennai', 80.1955, 13.0694, 'pin'], ['', 80.21, 13.085, 'bend'], ['', 80.208, 13.107, 'bend'], ['Redhills', 80.183, 13.188, 'town'],
  ['Ponneri', 80.19, 13.33, 'town'], ['Gummidipoondi', 80.11, 13.41, 'town'], ['', 80.02, 13.7, 'bend'], ['Nellore', 79.99, 14.44, 'town'], ['Ongole', 80.05, 15.5, 'town'], ['Guntur', 80.44, 16.31, 'town'],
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
export const WAYPOINT_S = ROUTE_POINTS.map((_, i) => cum[Math.min(i * PER, cum.length - 1)] / TOTAL)
const idx = (name: string) => ROUTE_POINTS.findIndex((p) => p[0] === name)
export const PINS = ROUTE_POINTS.map((p, i) => ({ name: p[0], kind: p[3], lon: p[1], lat: p[2], x: X(p[1]), y: Y(p[2]), s: WAYPOINT_S[i] })).filter((p) => p.kind === 'pin')
export const TOWNS = ROUTE_POINTS.map((p, i) => ({ name: p[0], x: X(p[1]), y: Y(p[2]), s: WAYPOINT_S[i], kind: p[3] })).filter((p) => p.kind === 'town')
/** The stretch through Chennai, where the camera drops to the city map: from Poonamallee to Redhills. */
export const CITY_I0 = idx('Poonamallee'), CITY_I1 = idx('Redhills')
export const ZONE = { a: WAYPOINT_S[CITY_I0], b: WAYPOINT_S[CITY_I1] }
export const CITY_POINTS = ROUTE_POINTS.slice(CITY_I0, CITY_I1 + 1)
// the route sampled evenly by distance, with the way a vehicle faces at each sample (unwrapped, so it never spins the long way)
// and, where it runs through Chennai, the index along the city route (the same waypoints, so the two maps agree)
export const N = 1200
export const TABLE = (() => {
  const xs: number[] = [], ys: number[] = [], face: number[] = [], u: number[] = []
  let j = 0
  for (let i = 0; i <= N; i++) {
    const d = (TOTAL * i) / N
    while (j < cum.length - 2 && cum[j + 1] < d) j++
    const f = (d - cum[j]) / Math.max(1e-6, cum[j + 1] - cum[j])
    xs.push(flat[j][0] + (flat[j + 1][0] - flat[j][0]) * f); ys.push(flat[j][1] + (flat[j + 1][1] - flat[j][1]) * f)
    u.push(j + f - CITY_I0 * PER)
  }
  for (let i = 0; i <= N; i++) {
    const a = Math.min(N, i + 4), b = Math.max(0, i - 4)
    let deg = (Math.atan2(ys[a] - ys[b], xs[a] - xs[b]) * 180) / Math.PI + 90
    if (i) { while (deg - face[i - 1] > 180) deg -= 360; while (deg - face[i - 1] < -180) deg += 360 }
    face.push(deg)
  }
  return { xs, ys, face, u }
})()
export const PER_SEG = PER

// ---- the land and the water
const WEST_COAST: LL[] = [[69.5, 21.9], [69.52, 21.62], [70.11, 21.12], [70.37, 20.9], [71.0, 20.71], [71.8, 21.07], [72.28, 21.68], [72.4, 22.1], [72.62, 22.31], [72.55, 21.7], [72.8, 21.62], [72.65, 21.15], [72.83, 20.42], [72.76, 20.05], [72.68, 19.7], [72.8, 19.4], [72.82, 19.0], [72.8, 18.64], [72.96, 18.3], [73.27, 16.99], [73.62, 15.86], [73.76, 15.5], [73.88, 15.27], [74.05, 14.8], [74.4, 14.28], [74.65, 13.35], [74.79, 12.87], [74.93, 12.5], [75.3, 11.87], [75.71, 11.25], [76.0, 10.7], [76.24, 9.97], [76.33, 9.49], [76.6, 8.88], [76.95, 8.5], [77.3, 8.15], [77.55, 8.08]]
const EAST_COAST: LL[] = [[77.55, 8.08], [77.95, 8.3], [78.14, 8.76], [78.8, 9.2], [79.3, 9.28], [79.2, 9.7], [79.55, 10.2], [79.85, 10.3], [79.85, 10.77], [79.85, 11.3], [79.82, 11.75], [79.9, 11.93], [79.95, 12.3], [80.2, 12.62], [80.3, 13.08], [80.32, 13.42], [80.1, 14.1], [80.1, 14.45], [80.2, 15.3], [80.4, 15.82], [80.53, 15.9], [81.15, 16.17], [81.7, 16.45], [82.25, 16.95], [83.3, 17.7], [84.0, 18.3], [84.5, 18.7]]
const west = lined(WEST_COAST), east = lined(EAST_COAST)
export const WEST_SEA = `${line(west)}L${r1(X(77.55))} ${r1(Y(8.0))}L${r1(X(LON0))} ${r1(Y(8.0))}Z`
export const EAST_SEA = `${line(east)}L${r1(X(84.5))} ${r1(Y(8.0))}L${r1(X(77.55))} ${r1(Y(8.0))}Z`
export const COASTS = [line(west), line(east)]
export const GHATS = line(lined([[73.5, 20.0], [73.45, 19.0], [73.4, 18.2], [73.65, 17.2], [74.0, 16.0], [74.3, 15.2], [74.8, 14.0], [75.3, 13.0], [75.6, 12.0], [76.0, 11.0], [76.7, 10.0], [77.2, 9.0], [77.45, 8.4]]))
export const RIVERS = [
  [[73.65, 17.92], [74.55, 16.85], [75.88, 16.33], [77.35, 16.2], [79.3, 16.55], [80.6, 16.52], [81.0, 15.75]],   // Krishna
  [[73.78, 20.0], [75.3, 19.4], [77.3, 19.15], [79.2, 18.8], [81.78, 17.0], [82.3, 16.7]],                         // Godavari
  [[75.7, 22.2], [74.5, 22.0], [73.0, 21.65], [72.8, 21.62]],                                                       // Narmada
  [[75.4, 21.05], [73.9, 21.15], [72.7, 21.12]],                                                                    // Tapti
  [[77.4, 14.9], [78.5, 14.7], [79.4, 14.5], [80.05, 14.45]],                                                       // Pennar
  [[75.7, 12.4], [77.0, 12.3], [78.1, 11.5], [78.7, 10.85], [79.4, 10.9], [79.85, 10.8]],                           // Kaveri
  [[75.7, 14.3], [77.0, 15.7], [78.2, 15.95]],                                                                      // Tungabhadra
  [[72.6, 25.0], [72.4, 24.0], [72.58, 23.02], [72.3, 22.4]],                                                       // Sabarmati
  [[79.6, 18.9], [80.6, 18.0], [81.6, 17.35]],                                                                      // Indravati to the Godavari
].map((r) => line(lined(r as LL[])))

// ---- the cities: name | lon | lat | tier (1 metro, 2 city, 3 district headquarters); the route's own towns are drawn separately
const RAW = `Mysuru|76.64|12.30|2;Mangaluru|74.85|12.87|2;Hubballi|75.12|15.36|2;Belagavi|74.5|15.85|2;Kalaburagi|76.83|17.33|2;Ballari|76.92|15.14|3;Davanagere|75.92|14.47|3;Shivamogga|75.57|13.93|3;Tumakuru|77.1|13.34|3;Udupi|74.74|13.34|3;Hassan|76.10|13.01|3;Vijayapura|75.71|16.83|3;Raichur|77.36|16.21|3;Bidar|77.52|17.91|3;Chitradurga|76.4|14.23|3;Mandya|76.9|12.52|3;Karwar|74.13|14.81|3;Madikeri|75.74|12.42|3;Chikkamagaluru|75.78|13.32|3;Kolar|78.13|13.14|3;Chikkaballapur|77.73|13.43|3;Ramanagara|77.28|12.72|3;Gadag|75.62|15.43|3;Koppal|76.15|15.35|3;Haveri|75.4|14.79|3;Bagalkot|75.7|16.18|3;Yadgir|77.14|16.77|3;Chamarajanagar|76.94|11.93|3;
Kanchipuram|79.7|12.83|3;Chengalpattu|79.98|12.69|3;Tiruvallur|79.91|13.14|3;Ranipet|79.33|12.93|3;Tirupathur|78.57|12.49|3;Dharmapuri|78.16|12.13|3;Tiruvannamalai|79.07|12.23|3;Villupuram|79.49|11.94|3;Kallakurichi|78.96|11.74|3;Cuddalore|79.77|11.75|3;Salem|78.16|11.66|2;Namakkal|78.17|11.22|3;Erode|77.72|11.34|3;Tiruppur|77.34|11.11|3;Coimbatore|76.96|11.02|2;Udhagamandalam|76.7|11.41|3;Karur|78.08|10.96|3;Tiruchirappalli|78.7|10.8|2;Perambalur|78.88|11.23|3;Ariyalur|79.08|11.14|3;Thanjavur|79.14|10.79|3;Tiruvarur|79.64|10.77|3;Nagapattinam|79.84|10.77|3;Mayiladuthurai|79.65|11.1|3;Pudukkottai|78.82|10.38|3;Madurai|78.12|9.92|2;Dindigul|77.98|10.37|3;Theni|77.48|10.01|3;Sivaganga|78.48|9.85|3;Virudhunagar|77.96|9.59|3;Ramanathapuram|78.83|9.37|3;Thoothukudi|78.13|8.76|3;Tirunelveli|77.7|8.73|3;Tenkasi|77.31|8.96|3;Nagercoil|77.43|8.18|3;Puducherry|79.83|11.93|2;
Kochi|76.27|9.93|2;Thiruvananthapuram|76.95|8.52|2;Kozhikode|75.78|11.25|2;Thrissur|76.21|10.53|3;Palakkad|76.65|10.78|3;Kannur|75.37|11.87|3;Kollam|76.6|8.89|3;Alappuzha|76.34|9.49|3;Kottayam|76.52|9.59|3;Malappuram|76.07|11.07|3;Kasaragod|74.99|12.5|3;Painavu|76.94|9.85|3;Pathanamthitta|76.79|9.26|3;Kalpetta|76.08|11.61|3;
Visakhapatnam|83.22|17.69|2;Tirupati|79.42|13.63|2;Kurnool|78.04|15.83|2;Kadapa|78.82|14.47|3;Anantapur|77.6|14.68|3;Rajamahendravaram|81.78|17.0|2;Kakinada|82.25|16.99|3;Eluru|81.1|16.71|3;Machilipatnam|81.14|16.18|3;Srikakulam|83.9|18.3|3;Vizianagaram|83.4|18.11|3;Chittoor|79.1|13.22|3;Nandyal|78.48|15.48|3;Amaravati|80.52|16.51|3;Bapatla|80.47|15.9|3;Puttaparthi|77.81|14.17|3;Narasaraopet|80.05|16.24|3;Hindupur|77.49|13.83|3;Proddatur|78.55|14.75|3;Markapur|79.27|15.74|3;
Warangal|79.59|17.98|2;Karimnagar|79.13|18.44|3;Nizamabad|78.09|18.67|3;Khammam|80.15|17.25|3;Nalgonda|79.27|17.05|3;Mahabubnagar|77.98|16.74|3;Adilabad|78.53|19.66|3;Siddipet|78.85|18.1|3;Medak|78.27|18.05|3;Sangareddy|78.09|17.62|3;Kothagudem|80.62|17.55|3;Jagtial|78.91|18.79|3;Nirmal|78.34|19.1|3;
Nashik|73.79|20.0|2;Nagpur|79.09|21.15|2;Chh. Sambhajinagar|75.34|19.88|2;Kolhapur|74.24|16.7|3;Satara|74.0|17.69|3;Sangli|74.56|16.85|3;Nanded|77.32|19.15|3;Latur|76.58|18.4|3;Ahilyanagar|74.74|19.09|3;Amravati|77.75|20.93|3;Akola|77.0|20.71|3;Jalgaon|75.57|21.01|3;Dhule|74.77|20.9|3;Thane|72.98|19.22|3;Ratnagiri|73.3|16.99|3;Alibag|72.87|18.64|3;Oros|73.68|16.01|3;Beed|75.76|18.99|3;Jalna|75.88|19.84|3;Parbhani|76.78|19.27|3;Dharashiv|76.04|18.18|3;Yavatmal|78.12|20.39|3;Wardha|78.6|20.75|3;Chandrapur|79.3|19.96|3;Gondia|80.19|21.46|3;Bhandara|79.65|21.17|3;Buldhana|76.18|20.53|3;Washim|77.13|20.11|3;Hingoli|77.15|19.72|3;Nandurbar|74.24|21.37|3;Palghar|72.77|19.7|3;Gadchiroli|80.0|20.18|3;Panaji|73.83|15.5|3;Margao|73.95|15.27|3;
Rajkot|70.8|22.3|2;Bhavnagar|72.15|21.76|3;Jamnagar|70.07|22.47|3;Gandhinagar|72.68|23.22|3;Anand|72.95|22.56|3;Navsari|72.93|20.95|3;Valsad|72.93|20.6|3;Mehsana|72.37|23.59|3;Palanpur|72.43|24.17|3;Junagadh|70.46|21.52|3;Bhuj|69.67|23.25|3;Surendranagar|71.65|22.73|3;Amreli|71.22|21.6|3;Godhra|73.62|22.78|3;Dahod|74.26|22.84|3;Himatnagar|72.96|23.6|3;Morbi|70.84|22.82|3;Patan|72.12|23.85|3;
Indore|75.86|22.72|2;Bhopal|77.41|23.26|2;Ujjain|75.78|23.18|3;Jabalpur|79.94|23.18|2;Ratlam|75.04|23.33|3;Khandwa|76.35|21.83|3;Burhanpur|76.23|21.31|3;Betul|77.9|21.91|3;Chhindwara|78.94|22.06|3;Seoni|79.54|22.09|3;Dewas|76.05|22.97|3;Sagar|78.74|23.84|3;Udaipur|73.71|24.58|2;Chittorgarh|74.63|24.89|3;Kota|75.83|25.18|2;Banswara|74.44|23.54|3;Bhilwara|74.63|25.35|3;Raipur|81.63|21.25|2;Durg|81.28|21.19|3;Jagdalpur|82.02|19.07|3;Balaghat|80.19|21.81|3;Koraput|82.71|18.81|3`
const PLACE: Record<string, LL> = { Chennai: [80.27, 13.08], Bengaluru: [77.59, 12.97], Hyderabad: [78.49, 17.39], Mumbai: [72.88, 19.08], Ahmedabad: [72.57, 23.02], Pune: [73.86, 18.52], Surat: [72.83, 21.17], Vijayawada: [80.65, 16.51], Vellore: [79.13, 12.92], Krishnagiri: [78.21, 12.52], Nellore: [79.99, 14.44], Ongole: [80.05, 15.5], Guntur: [80.44, 16.31], Vadodara: [73.18, 22.31], Solapur: [75.91, 17.66] }
const ROUTE_NAMES = new Set(ROUTE_POINTS.map((p) => p[0]))
export const CITIES: [name: string, x: number, y: number, tier: number][] = RAW.split(';').map((s) => s.trim().split('|')).filter((p) => p.length === 4 && !ROUTE_NAMES.has(p[0]))
  .map(([n, lon, lat, t]) => { PLACE[n] = [+lon, +lat]; return [n, X(+lon), Y(+lat), +t] as [string, number, number, number] })
const at = (names: string[]) => lined(names.map((n) => PLACE[n]).filter(Boolean), 6)
/** The national highway network, quiet: each chain runs through the named cities. */
export const HIGHWAYS = [
  ['Pune', 'Satara', 'Kolhapur', 'Belagavi', 'Hubballi', 'Davanagere', 'Chitradurga', 'Tumakuru', 'Bengaluru'],
  ['Bengaluru', 'Chikkaballapur', 'Hindupur', 'Anantapur', 'Kurnool', 'Mahabubnagar', 'Hyderabad'],
  ['Hyderabad', 'Nizamabad', 'Nirmal', 'Adilabad', 'Nagpur'], ['Vijayawada', 'Eluru', 'Rajamahendravaram', 'Kakinada', 'Vizianagaram', 'Visakhapatnam'],
  ['Chennai', 'Chengalpattu', 'Villupuram', 'Tiruchirappalli', 'Dindigul', 'Madurai', 'Virudhunagar', 'Tirunelveli', 'Nagercoil'],
  ['Bengaluru', 'Salem', 'Erode', 'Coimbatore', 'Palakkad', 'Thrissur', 'Kochi', 'Alappuzha', 'Kollam', 'Thiruvananthapuram'],
  ['Mumbai', 'Alibag', 'Ratnagiri', 'Oros', 'Panaji', 'Karwar', 'Udupi', 'Mangaluru', 'Kannur', 'Kozhikode', 'Thrissur'],
  ['Mumbai', 'Thane', 'Nashik', 'Dhule', 'Indore'], ['Ahmedabad', 'Surendranagar', 'Rajkot', 'Jamnagar'], ['Ahmedabad', 'Himatnagar', 'Udaipur', 'Chittorgarh', 'Kota'],
  ['Ahmedabad', 'Mehsana', 'Palanpur'], ['Vadodara', 'Godhra', 'Dahod', 'Ratlam', 'Indore'], ['Indore', 'Dewas', 'Bhopal'], ['Hyderabad', 'Warangal', 'Khammam', 'Vijayawada'],
  ['Chennai', 'Tiruvallur', 'Tirupati', 'Chittoor', 'Kolar', 'Bengaluru'], ['Chennai', 'Puducherry', 'Cuddalore', 'Nagapattinam'], ['Pune', 'Ahilyanagar', 'Chh. Sambhajinagar', 'Jalna', 'Akola', 'Nagpur'],
  ['Salem', 'Karur', 'Tiruchirappalli', 'Thanjavur'], ['Coimbatore', 'Dindigul', 'Madurai'], ['Nagpur', 'Bhandara', 'Raipur'], ['Hyderabad', 'Karimnagar', 'Nagpur'], ['Surat', 'Dhule'], ['Indore', 'Bhopal', 'Sagar', 'Jabalpur'],
].map(at).map(line)
export const STATES: [string, number, number][] = ([['KARNATAKA', 75.6, 14.3], ['TAMIL NADU', 78.5, 10.6], ['KERALA', 76.5, 10.3], ['ANDHRA PRADESH', 78.9, 15.2], ['TELANGANA', 78.3, 18.2], ['MAHARASHTRA', 76.2, 19.9], ['GUJARAT', 71.9, 22.6], ['MADHYA PRADESH', 77.6, 23.1], ['CHHATTISGARH', 82.0, 21.5], ['GOA', 74.2, 15.35], ['RAJASTHAN', 74.0, 25.6]] as [string, number, number][]).map(([n, lon, lat]) => [n, X(lon), Y(lat)] as [string, number, number])
export const LATS = [9, 10, 12, 14, 16, 18, 20, 22, 24, 26].map((l) => [l, Y(l)] as [number, number]), LONS = [70, 72, 74, 76, 78, 80, 82, 84].map((l) => [l, X(l)] as [number, number])

// ---- kilometres, railways, the overview
export const KM_PER_PX = 111.2 / 72
/** Road kilometres from Bengaluru at each stop (about: Bengaluru-Chennai 346, -Vijayawada 430, -Hyderabad 275, -Pune-Mumbai 710, -Surat 285, -Ahmedabad 265). The drawn line cuts corners, so the read-outs use these. */
export const ROAD_KM = [0, 346, 776, 1051, 1761, 2046, 2311]
/** Road kilometres from Bengaluru at a place along the route (0 to 1), between the stops. */
export const kmAt = (s: number) => {
  const at = PINS.map((p) => p.s)
  let i = at.findIndex((v, k) => k > 0 && s <= v)
  if (i < 0) i = at.length - 1
  return ROAD_KM[i - 1] + (ROAD_KM[i] - ROAD_KM[i - 1]) * Math.min(1, Math.max(0, (s - at[i - 1]) / (at[i] - at[i - 1])))
}
export const ROAD_TOTAL = ROAD_KM[ROAD_KM.length - 1]
const rail = (a: number, b: number, off: number) => {
  const pts: [number, number][] = []
  for (let i = Math.round(a * N); i <= Math.round(b * N); i += 5) {
    const p = Math.max(0, i - 3), q = Math.min(N, i + 3), dx = TABLE.xs[q] - TABLE.xs[p], dy = TABLE.ys[q] - TABLE.ys[p], d = Math.hypot(dx, dy) || 1
    pts.push([TABLE.xs[i] - (dy / d) * off, TABLE.ys[i] + (dx / d) * off])
  }
  return line(pts)
}
export const RAILS = [rail(WAYPOINT_S[0], WAYPOINT_S[idx('Redhills')], 7), rail(WAYPOINT_S[idx('Redhills')], WAYPOINT_S[idx('Vijayawada')], -7), rail(WAYPOINT_S[idx('Vijayawada')], WAYPOINT_S[idx('Hyderabad')], 7), rail(WAYPOINT_S[idx('Solapur')], WAYPOINT_S[idx('Pune')], -7), rail(WAYPOINT_S[idx('Mumbai')], WAYPOINT_S[ROUTE_POINTS.length - 1], 7)]
export const MINI = { x: 150, y: 240, w: 700, h: 850 }
export const URBAN = [...PINS.map((p) => [p.x, p.y, 20] as const), ...CITIES.filter((c) => c[3] === 2).map((c) => [c[1], c[2], 10] as const)]

// ---- which names are printed: pins, route towns and highway shields first, then cities by size, each only where clear
export const SIDE: Record<string, [number, number, 'start' | 'end']> = {
  Bengaluru: [-14, -11, 'end'], Hosur: [8, 13, 'start'], Krishnagiri: [8, 12, 'start'], Chennai: [-15, 4, 'end'], Guntur: [-8, 12, 'end'], Vijayawada: [-15, 4, 'end'],
  Hyderabad: [-15, 14, 'end'], Mumbai: [15, 4, 'start'], Pune: [8, 13, 'start'], Surat: [14, 4, 'start'], Solapur: [8, 13, 'start'], Suryapet: [8, 12, 'start'], Sriperumbudur: [-8, 13, 'end'],
  Poonamallee: [-8, 4, 'end'], Redhills: [8, 4, 'start'],
}
export const LEFT = new Set(['Visakhapatnam', 'Kakinada', 'Machilipatnam', 'Srikakulam', 'Vizianagaram', 'Cuddalore', 'Nagapattinam', 'Puducherry', 'Rajamahendravaram', 'Ponneri', 'Nagercoil', 'Thoothukudi', 'Ramanathapuram', 'Thiruvananthapuram', 'Kollam', 'Alappuzha', 'Kochi', 'Kozhikode', 'Kannur', 'Mangaluru', 'Udupi', 'Karwar', 'Panaji', 'Margao', 'Oros', 'Ratnagiri', 'Alibag', 'Thane', 'Palghar', 'Valsad', 'Navsari', 'Bhavnagar', 'Jamnagar', 'Junagadh', 'Kasaragod'])
export const SHIELDS: [string, string][] = [['Vellore', 'NH 48'], ['Ongole', 'NH 16'], ['Suryapet', 'NH 65'], ['Solapur', 'NH 65'], ['Vapi', 'NH 48'], ['Vadodara', 'NH 48'], ['Nellore', 'NH 16']]
const SHIELD_BOX = (name: string): Box => { const t = TOWNS.find((x) => x.name === name)!; return [t.x - 36, t.y - 6, t.x - 9, t.y + 6] }
const ON_ROUTE: Box[] = TABLE.xs.filter((_, i) => i % 3 === 0).map((x, i) => dot(x, TABLE.ys[i * 3], 3.5))
export const SHOWN: Set<string> = (() => {
  const items = [
    ...PINS.map((p) => { const [dx, dy, a] = SIDE[p.name] ?? [14, 4, 'start']; return { id: p.name, box: labelBox(p.x + dx, p.y + dy, p.name.toUpperCase(), 11.5, 1, a), rank: 0 } }),
    ...TOWNS.map((t) => { const [dx, dy, a] = SIDE[t.name] ?? [8, 3, 'start']; return { id: t.name, box: labelBox(t.x + dx, t.y + dy, t.name.toUpperCase(), 9, 0.7, a), rank: 1 } }),
    ...CITIES.map(([n, x, y, tier]) => ({ id: n, box: labelBox(x + (LEFT.has(n) ? -6 : 6), y + 3, n.toUpperCase(), tier === 2 ? 9.5 : 7.6, 0.5, LEFT.has(n) ? 'end' : 'start'), rank: tier + 1 })),
  ]
  // the pins, towns and shields are fixed marks; the route and every city's dot are obstacles for the small names
  const marks: Box[] = [...PINS.map((p) => dot(p.x, p.y, 13)), ...TOWNS.map((t) => dot(t.x, t.y, 4)), ...SHIELDS.map(([n]) => SHIELD_BOX(n))]
  const pins = new Set(PINS.map((p) => p.name))
  const big = declutter(items.filter((i) => i.rank === 1), marks)                    // route towns
  const city = items.filter((i) => i.rank === 3), rest = items.filter((i) => i.rank === 4)
  const mid = declutter(city, [...marks, ...items.filter((i) => big.has(i.id)).map((i) => i.box), ...items.filter((i) => pins.has(i.id)).map((i) => i.box)])
  const small = declutter(rest, [...marks, ...items.filter((i) => big.has(i.id) || mid.has(i.id) || pins.has(i.id)).map((i) => i.box), ...ON_ROUTE, ...CITIES.map(([, x, y]) => dot(x, y, 2))])
  return new Set([...pins, ...big, ...mid, ...small])
})()
