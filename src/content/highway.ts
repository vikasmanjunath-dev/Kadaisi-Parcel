// The district boards that stream past the convoy on the night highway. Names only: no distances, no route numbers.
export type Region = 'all' | 'ap' | 'tn' | 'mh'
export type HighwayBoard = { state: string; kind: 'state' | 'territory'; towns: [string, string, string] }
/** What the visitor last chose, so a road built after the choice (or rebuilt) starts with it. */
export const chosen: { region: Region } = { region: 'all' }
export const REGIONS: { id: Region; label: string }[] = [
  { id: 'all', label: 'All' }, { id: 'ap', label: 'Andhra Pradesh' }, { id: 'tn', label: 'Tamil Nadu' }, { id: 'mh', label: 'Maharashtra' },
]
const board = (state: string, towns: [string, string, string], kind: HighwayBoard['kind'] = 'state'): HighwayBoard => ({ state, kind, towns })

const AP = [
  board('ANDHRA PRADESH', ['NELLORE', 'TIRUPATI', 'CHITTOOR']), board('ANDHRA PRADESH', ['VIJAYAWADA', 'GUNTUR', 'KRISHNA']),
  board('ANDHRA PRADESH', ['VISAKHAPATNAM', 'EAST GODAVARI', 'KAKINADA']), board('ANDHRA PRADESH', ['KURNOOL', 'ANANTAPUR', 'KADAPA']),
]
const TN = [
  board('TAMIL NADU', ['KANCHEEPURAM', 'VELLORE', 'CHENGALPATTU']), board('TAMIL NADU', ['COIMBATORE', 'SALEM', 'ERODE']),
  board('TAMIL NADU', ['MADURAI', 'TIRUCHIRAPPALLI', 'THANJAVUR']), board('TAMIL NADU', ['TIRUNELVELI', 'KANYAKUMARI', 'THOOTHUKUDI']),
]
const MH = [
  board('MAHARASHTRA', ['MUMBAI (BOMBAY)', 'THANE', 'PALGHAR']), board('MAHARASHTRA', ['PUNE', 'NASHIK', 'KOLHAPUR']),
  board('MAHARASHTRA', ['NAGPUR', 'SOLAPUR', 'SATARA']), board('MAHARASHTRA', ['RAIGAD', 'SANGLI', 'AHMEDNAGAR']),
]
const OTHER = [
  board('KARNATAKA', ['BENGALURU', 'MYSURU', 'MANGALURU']), board('UNION TERRITORIES', ['PUDUCHERRY', 'CHANDIGARH', 'DELHI (NCT)'], 'territory'),
  board('TELANGANA', ['HYDERABAD', 'WARANGAL', 'KHAMMAM']), board('UNION TERRITORIES', ['PORT BLAIR', 'KAVARATTI', 'SILVASSA'], 'territory'),
  board('KERALA', ['KOCHI', 'THIRUVANANTHAPURAM', 'KOZHIKODE']), board('ODISHA', ['BHUBANESWAR', 'CUTTACK', 'PURI']),
]

/** The order boards come up in: one region's districts over and over, or all three states in turn with their neighbours between. */
export function boardSequence(region: Region): HighwayBoard[] {
  if (region === 'ap') return AP
  if (region === 'tn') return TN
  if (region === 'mh') return MH
  return AP.flatMap((a, i) => [a, TN[i], MH[i], OTHER[i], OTHER[i + 2] ?? OTHER[i]].filter((b, k, all) => all.indexOf(b) === k))
}
