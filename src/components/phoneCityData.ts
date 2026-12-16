import { declutter, dot, labelBox, type Box } from './phoneLabels'
// Chennai at city zoom (see PhoneTheme): coast, rivers, roads, suburban railway, metro, neighbourhoods. The ten
// areas the service really covers are marked as such; everything else is only part of the drawing.
import { CITY_POINTS, CITY_I0, PER_SEG, smooth, line } from './phoneMapData'
type LL = [lon: number, lat: number]
export const CW = 690, CHT = 800
const X = (lon: number) => (lon - 80.04) * 2240, Y = (lat: number) => (13.22 - lat) * 2300
const xy = ([lon, lat]: LL): [number, number] => [X(lon), Y(lat)]
const path = (ll: LL[], per = 6) => line(smooth(ll.map(xy), per))
export const cityXY = xy

const COAST: LL[] = [[80.258, 12.88], [80.262, 12.95], [80.268, 12.985], [80.2755, 13.008], [80.279, 13.033], [80.285, 13.05], [80.2905, 13.08], [80.2985, 13.11], [80.304, 13.14], [80.318, 13.18], [80.327, 13.22]]
export const SEA = `${path(COAST)}L${CW + 40} ${CHT + 40}L${CW + 40} -40Z`
export const SHORE = path(COAST)
export const CITY_RIVERS = [
  [[80.04, 12.965], [80.1, 12.985], [80.15, 12.99], [80.2, 13.005], [80.245, 13.0105], [80.2745, 13.0075]],      // Adyar
  [[80.04, 13.1], [80.1, 13.085], [80.15, 13.075], [80.2, 13.071], [80.235, 13.075], [80.255, 13.075], [80.28, 13.0745]], // Cooum
  [[80.268, 12.9], [80.27, 12.95], [80.2735, 13.0], [80.2785, 13.04], [80.2855, 13.08], [80.2955, 13.12], [80.31, 13.18]], // Buckingham Canal
].map((r) => path(r as LL[]))
export const PARKS: [x: number, y: number, w: number, h: number, name: string][] = [[80.2255, 13.0105, 0.012, 0.012, 'GUINDY NATIONAL PARK'], [80.2335, 13.0035, 0.007, 0.008, 'IIT MADRAS']].map(([lon, lat, w, h, n]) => [X(lon as number), Y(lat as number), (w as number) * 2240, (h as number) * 2300, n as string])
const road = (...pts: [number, number][]) => path(pts)
export const ROADS_MAJOR = [
  road([80.1100, 13.0470], [80.1655, 13.0688], [80.1955, 13.0694], [80.2410, 13.0830], [80.2757, 13.0827]),                       // Poonamallee High Road
  road([80.1190, 12.9250], [80.1500, 12.9680], [80.1693, 12.9941], [80.2206, 13.0067]),                                               // GST Road
  road([80.2206, 13.0067], [80.2230, 13.0230], [80.2500, 13.0400], [80.2650, 13.0600], [80.2750, 13.0690]),                          // Anna Salai
  road([80.2480, 13.0090], [80.2590, 12.9830], [80.2410, 12.9650], [80.2270, 12.9010], [80.2230, 12.88]),                              // OMR
  road([80.2630, 12.9800], [80.2620, 12.95], [80.2585, 12.88]),                                                                       // ECR
  road([80.1955, 13.0694], [80.2100, 13.0850], [80.2080, 13.1070], [80.1830, 13.1880], [80.19, 13.22]),                              // to Redhills (NH 16)
  road([80.2206, 13.0067], [80.2210, 12.9815], [80.2150, 12.9500], [80.1920, 12.9200], [80.1190, 12.9250]),                          // Velachery to Tambaram
  road([80.2000, 13.0690], [80.2020, 13.0500], [80.2100, 13.0300], [80.2206, 13.0067]),                                               // Inner Ring Road
  road([80.1100, 13.0470], [80.1560, 13.0382], [80.1980, 13.0000]),                                                                   // Mount-Poonamallee Road
  road([80.2757, 13.0827], [80.2860, 13.1130], [80.3040, 13.1670], [80.3250, 13.2150]),                                               // to Ennore
  road([80.2410, 13.0830], [80.2400, 13.1180], [80.2400, 13.1480], [80.2600, 13.1650]),                                               // Perambur to Manali
].map((d) => d)
export const ROADS_MINOR = [
  road([80.1560, 13.0382], [80.2120, 13.0500], [80.2340, 13.0418], [80.2500, 13.0400]),
  road([80.2250, 13.0490], [80.2430, 13.0594], [80.2610, 13.0732]), road([80.2200, 13.0380], [80.2340, 13.0418], [80.2400, 13.0200], [80.2570, 13.0067]),
  road([80.2780, 13.0580], [80.2850, 13.0495], [80.2815, 13.0300]), road([80.1655, 13.0688], [80.1750, 13.0850], [80.1840, 13.1000], [80.1548, 13.1143]),
  road([80.1900, 12.9800], [80.2210, 12.9815], [80.2410, 12.9650]), road([80.1420, 12.9516], [80.1500, 12.9680]), road([80.2570, 13.0067], [80.2667, 13.0002], [80.2640, 12.985]),
  road([80.2100, 13.0850], [80.2400, 13.0830]), road([80.2080, 13.1070], [80.2400, 13.1180]), road([80.1000, 13.1147], [80.1548, 13.1143], [80.1840, 13.1000]),
]
const rail = (...pts: [number, number][]) => path(pts, 5)
export const SUBURBAN = rail([80.2930, 13.0930], [80.2790, 13.0830], [80.2610, 13.0732], [80.2450, 13.0640], [80.2330, 13.0560], [80.2250, 13.0490], [80.2300, 13.0380], [80.2240, 13.0245], [80.2206, 13.0067], [80.1980, 13.0000], [80.1500, 12.9680], [80.1190, 12.9250])
export const MRTS = rail([80.2930, 13.0930], [80.2720, 13.0360], [80.2560, 13.0140], [80.2250, 12.9850], [80.2210, 12.9815], [80.2185, 12.9755])
export const METRO_BLUE = rail([80.1693, 12.9941], [80.2206, 13.0067], [80.2290, 13.0130], [80.2230, 13.0230], [80.2490, 13.0390], [80.2570, 13.0580], [80.2700, 13.0680], [80.2757, 13.0827], [80.2860, 13.1130], [80.3040, 13.1670])
export const METRO_GREEN = rail([80.2757, 13.0827], [80.2610, 13.0732], [80.2490, 13.0820], [80.2380, 13.0830], [80.2280, 13.0830], [80.2200, 13.0850], [80.2100, 13.0840], [80.2040, 13.0770], [80.1955, 13.0694], [80.2000, 13.0650], [80.2100, 13.0510], [80.2120, 13.0370], [80.2050, 13.0230], [80.2010, 13.0030], [80.1990, 12.9960])
/** The ten areas of the same-day service (see the site's FAQ), then the other neighbourhoods and landmarks. */
export const AREAS: [string, number, number][] = ([['T. Nagar', 80.234, 13.0418], ['Adyar', 80.257, 13.0067], ['Anna Nagar', 80.21, 13.085], ['Velachery', 80.221, 12.9815], ['Mylapore', 80.2707, 13.0339], ['Guindy', 80.2206, 13.0067], ['Porur', 80.156, 13.0382], ['Tambaram', 80.127, 12.9249], ['Perambur', 80.24, 13.118], ['Egmore', 80.261, 13.0732]] as [string, number, number][]).map(([n, lon, lat]) => [n, X(lon), Y(lat)] as [string, number, number])
export const OTHERS: [string, number, number][] = ([['Nungambakkam', 80.242, 13.0594], ['Kodambakkam', 80.225, 13.052], ['Vadapalani', 80.2121, 13.05], ['Besant Nagar', 80.2667, 13.0002], ['Thiruvanmiyur', 80.259, 12.983], ['Sholinganallur', 80.227, 12.901], ['Pallavaram', 80.15, 12.968], ['Chromepet', 80.142, 12.9516], ['Alandur', 80.201, 13.003], ['Saidapet', 80.223, 13.023], ['Teynampet', 80.25, 13.04], ['Kilpauk', 80.241, 13.083], ['Ambattur', 80.1548, 13.1143], ['Avadi', 80.1, 13.1147], ['Poonamallee', 80.11, 13.047], ['Villivakkam', 80.208, 13.107], ['Madhavaram', 80.24, 13.148], ['Royapuram', 80.296, 13.11], ['Thiruvottiyur', 80.3, 13.164], ['Ennore', 80.325, 13.215], ['Redhills', 80.183, 13.188], ['Thoraipakkam', 80.235, 12.935], ['Medavakkam', 80.192, 12.92], ['Pallikaranai', 80.215, 12.95], ['Perungudi', 80.241, 12.965], ['Mambalam', 80.22, 13.038], ['Kotturpuram', 80.24, 13.02], ['Triplicane', 80.278, 13.058], ['Chetpet', 80.243, 13.072], ['Virugambakkam', 80.19, 13.056], ['Maduravoyal', 80.1655, 13.0688], ['Mogappair', 80.175, 13.085], ['Padi', 80.184, 13.1], ['Manali', 80.26, 13.165], ['Nanganallur', 80.19, 12.98], ['St Thomas Mount', 80.198, 13.0], ['Washermanpet', 80.286, 13.113], ['Koyambedu', 80.1955, 13.0694], ['Sembakkam', 80.1450, 12.9060], ['Mugalivakkam', 80.1550, 13.0170]] as [string, number, number][]).map(([n, lon, lat]) => [n, X(lon), Y(lat)] as [string, number, number])
export const LANDMARKS: [string, number, number][] = ([['CHENNAI AIRPORT', 80.1693, 12.9941], ['CHENNAI CENTRAL', 80.2757, 13.0827], ['MARINA BEACH', 80.284, 13.05]] as [string, number, number][]).map(([n, lon, lat]) => [n, X(lon), Y(lat)] as [string, number, number])
// the route through the city: the national route's own waypoints, drawn at this scale; index-aligned with it
export const CITY_FLAT = smooth(CITY_POINTS.map(([, lon, lat]) => xy([lon, lat])), PER_SEG)
export const CITY_ROUTE_D = line(CITY_FLAT)
export const HUB: [number, number] = xy([CITY_POINTS.find((p) => p[0] === 'Chennai')![1], CITY_POINTS.find((p) => p[0] === 'Chennai')![2]])
export { CITY_I0 }
/** Where, on the city route, a national table index lands; null outside Chennai. */
export const cityAt = (u: number): [number, number] | null => {
  if (u < 0 || u > CITY_FLAT.length - 1) return null
  const i = Math.min(CITY_FLAT.length - 2, Math.floor(u)), f = u - i
  return [CITY_FLAT[i][0] + (CITY_FLAT[i + 1][0] - CITY_FLAT[i][0]) * f, CITY_FLAT[i][1] + (CITY_FLAT[i + 1][1] - CITY_FLAT[i][1]) * f]
}
export const cityFace = (u: number): number => {
  const a = cityAt(Math.min(CITY_FLAT.length - 1, u + 3)), b = cityAt(Math.max(0, u - 3))
  return a && b ? (Math.atan2(a[1] - b[1], a[0] - b[0]) * 180) / Math.PI + 90 : 0
}

// which names are printed: the ten service areas first, then landmarks, then other neighbourhoods, each only where clear
const CITY_ROUTE: Box[] = CITY_FLAT.filter((_, i) => i % 2 === 0).map(([x, y]) => dot(x, y, 4))
export const CITY_SHOWN: Set<string> = (() => {
  const area = AREAS.map(([n, x, y]) => ({ id: n, box: labelBox(x + 11, y + 3.5, n.toUpperCase(), 10, 0.7, 'start'), rank: 0 }))
  const marks: Box[] = [...AREAS.map(([, x, y]) => dot(x, y, 7)), dot(HUB[0], HUB[1], 12), labelBox(HUB[0] - 17, HUB[1] - 12, 'CHENNAI', 8.6, 1, 'end'), [10, 14, 260, 30]]
  const first = declutter(area, marks)
  const land = declutter(LANDMARKS.map(([n, x, y]) => ({ id: n, box: labelBox(x - 4, y - 8, n, 7.4, 1.4, 'start'), rank: 1 })), [...marks, ...area.filter((a) => first.has(a.id)).map((a) => a.box)])
  const others = OTHERS.map(([n, x, y]) => ({ id: n, box: labelBox(x + 5, y + 3, n.toUpperCase(), 7.6, 0.5, 'start'), rank: 2 }))
  const kept = [...area.filter((a) => first.has(a.id)).map((a) => a.box), ...LANDMARKS.filter(([n]) => land.has(n)).map(([n, x, y]) => labelBox(x - 4, y - 8, n, 7.4, 1.4, 'start'))]
  return new Set([...first, ...land, ...declutter(others, [...marks, ...kept, ...CITY_ROUTE, ...OTHERS.map(([, x, y]) => dot(x, y, 2))])])
})()
