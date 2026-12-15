import { useEffect, useRef, useState } from 'react'
import { CITIES, COASTS, EAST_SEA, GHATS, H, HIGHWAYS, KM_PER_PX, LATS, LONS, MINI, N, PINS, RAILS, RIVERS, ROUTE_D, STATES, TABLE, TOTAL, TOWNS, URBAN, W, WEST_SEA, ZONE } from './phoneMapData'
import { AREAS, CHT, CITY_RIVERS, CITY_ROUTE_D, CW, HUB, LANDMARKS, METRO_BLUE, METRO_GREEN, MRTS, OTHERS, PARKS, ROADS_MAJOR, ROADS_MINOR, SEA, SHORE, SUBURBAN, cityAt, cityFace } from './phoneCityData'

/**
 * The phone's home-page background: a tracking view of one consignment on the road from Bengaluru to Ahmedabad, drawn
 * on real coordinates: India's south and west with its coasts, rivers, ghats, about two hundred cities and district
 * headquarters, the national highways and the railways. Through Chennai the camera drops to a city map (neighbourhoods,
 * Adyar and Cooum, suburban rail, metro, the ten areas of the service). The camera follows the truck as the visitor
 * scrolls: it stands at the stop of the scene in view when that scene's card arrives, and the road behind is traced.
 * A tracking panel shows the consignment's steps, distance and ETA; a four-digit code is entered at the door.
 * One quiet colour on a dark slate; the brand amber marks what is the visitor's own. A drawing, not a service map: it
 * names places and highways, and only the ten Chennai areas are marked as served. Nothing downloads: both maps are
 * static SVGs (rastered once); the camera and the truck are a few transforms per scroll frame.
 */
export const SCENES = ['home', 'price', 'rider', 'areas', 'handover', 'questions', 'end']
const STEPS = ['BOOKED', 'ACCEPTED', 'PICKED UP', 'IN TRANSIT', 'DELIVERED']
// how far through the story each step starts: the truck waits at the sender's door until the parcel is picked up
const STEP_AT = [0, 0.09, 0.2, 0.34, 6]
const SIDE: Record<string, [number, number, 'start' | 'end']> = {
  Bengaluru: [-14, -11, 'end'], Hosur: [8, 13, 'start'], Krishnagiri: [8, 12, 'start'], Chennai: [-15, 4, 'end'], Guntur: [-8, 12, 'end'], Vijayawada: [-15, 4, 'end'],
  Hyderabad: [-15, 14, 'end'], Mumbai: [15, 4, 'start'], Pune: [8, 13, 'start'], Surat: [14, 4, 'start'], Solapur: [8, 13, 'start'], Suryapet: [8, 12, 'start'], Sriperumbudur: [-8, 13, 'end'],
  Poonamallee: [-8, 4, 'end'], Redhills: [8, 4, 'start'],
}
const LEFT = new Set(['Visakhapatnam', 'Kakinada', 'Machilipatnam', 'Srikakulam', 'Vizianagaram', 'Cuddalore', 'Nagapattinam', 'Puducherry', 'Rajamahendravaram', 'Ponneri', 'Nagercoil', 'Thoothukudi', 'Ramanathapuram', 'Thiruvananthapuram', 'Kollam', 'Alappuzha', 'Kochi', 'Kozhikode', 'Kannur', 'Mangaluru', 'Udupi', 'Karwar', 'Panaji', 'Margao', 'Oros', 'Ratnagiri', 'Alibag', 'Thane', 'Palghar', 'Valsad', 'Navsari', 'Bhavnagar', 'Porbandar', 'Jamnagar', 'Junagadh', 'Kasaragod'])
const SHIELDS: [string, string][] = [['Vellore', 'NH 48'], ['Ongole', 'NH 16'], ['Suryapet', 'NH 65'], ['Solapur', 'NH 65'], ['Vapi', 'NH 48'], ['Vadodara', 'NH 48'], ['Nellore', 'NH 16']]
const RIGS = [[196, 0, 0], [238, -75, 1], [168, -118, 0], [264, -161, 1], [210, -43, 0]] as const
const RIDERS = [[34, 0, 0], [42, -13, 1], [38, -22, 0], [46, -31, 1], [30, -7, 0], [40, -17, 0]] as const
const mono = 'phone-mono'
const pad = (n: number) => String(Math.max(0, Math.round(n))).padStart(4, '0')
const eta = (km: number) => { const m = Math.round((km / 55) * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}H ${String(m % 60).padStart(2, '0')}M` }
const smoothstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
// scroll to road: each scene's anchor brings the truck to that scene's stop; Chennai is given room for the city zoom
const KNOTS: [number, number][] = [[0, 0], [0.34, 0], [0.64, ZONE.a], [1, PINS[1].s], [1.4, ZONE.b], [2, PINS[2].s], [3, PINS[3].s], [4, PINS[4].s], [5, PINS[5].s], [6, PINS[6].s]]
const roadAt = (t: number) => { for (let i = 1; i < KNOTS.length; i++) if (t <= KNOTS[i][0]) { const [t0, s0] = KNOTS[i - 1], [t1, s1] = KNOTS[i]; return s0 + (s1 - s0) * ((t - t0) / (t1 - t0)) } return 1 }

/** The other vehicles move by transform-only keyframes, which the compositor runs alone (offset-path restyled the page every frame). */
const drive = (el: HTMLElement, xs: number[], ys: number[], [secs, delay, back]: readonly [number, number, number]) => {
  const run = [0]
  for (let i = 1; i < xs.length; i++) run.push(run[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]))
  let last = 0
  const frames = xs.map((x, i) => {
    const a = Math.max(0, i - 1), b = Math.min(xs.length - 1, i + 1)
    let deg = (Math.atan2(ys[b] - ys[a], xs[b] - xs[a]) * 180) / Math.PI + (back ? 270 : 90)
    while (i && deg - last > 180) deg -= 360
    while (i && deg - last < -180) deg += 360
    last = deg
    return { transform: `translate3d(${x.toFixed(1)}px,${ys[i].toFixed(1)}px,0) rotate(${deg.toFixed(0)}deg)`, offset: run[i] / run[run.length - 1] }
  })
  return el.animate(frames, { duration: secs * 1000, delay: delay * 1000, iterations: Infinity, direction: back ? 'reverse' : 'normal' })
}
const every = (a: number[], n: number) => a.filter((_, i) => i % n === 0 || i === a.length - 1)

const Truck = ({ id }: { id: string }) => (
  <svg viewBox="-12 -62 24 100" width="24" height="100" className="phone-truck" aria-hidden>
    <defs><linearGradient id={id} x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ffe9b0" stopOpacity=".34" /><stop offset="1" stopColor="#ffe9b0" stopOpacity="0" /></linearGradient></defs>
    <path d="M-5 -6 -11 -58H11L5 -6Z" fill={`url(#${id})`} />
    <rect x="-6" y="2" width="12" height="30" rx="1.6" fill="#dbe3f2" /><path d="M-6 10H6M-6 18H6M-6 26H6" stroke="#9aa9c6" strokeWidth=".6" />
    <rect x="-6" y="-8" width="12" height="9" rx="2" fill="#f2b040" /><rect x="-4.6" y="-6.4" width="9.2" height="3.4" rx="1" fill="#1a2438" />
    <rect x="-5.4" y="-9" width="2" height="1.4" rx=".6" fill="#fff3d0" /><rect x="3.4" y="-9" width="2" height="1.4" rx=".6" fill="#fff3d0" />
  </svg>
)

export default function PhoneTheme({ scene }: { scene: string }) {
  const root = useRef<HTMLDivElement>(null)
  const map = useRef<HTMLDivElement>(null), town = useRef<HTMLDivElement>(null)
  const van = useRef<HTMLDivElement>(null), nose = useRef<HTMLDivElement>(null), cvan = useRef<HTMLDivElement>(null), cnose = useRef<HTMLDivElement>(null)
  const odo = useRef<HTMLSpanElement>(null), next = useRef<HTMLSpanElement>(null), etaEl = useRef<HTMLSpanElement>(null), dot = useRef<HTMLElement>(null)
  const [inCity, setInCity] = useState(false)
  const [step, setStep] = useState(0)
  const at = Math.max(0, SCENES.indexOf(scene))
  const here = PINS[at]

  useEffect(() => {
    const stage = root.current, sheet = map.current, city = town.current, mover = van.current, heading = nose.current, cmover = cvan.current, cheading = cnose.current, pin = dot.current
    if (!stage || !sheet || !city || !mover || !heading || !cmover || !cheading || !pin) return
    let frame = 0, k = 1.5, vw = innerWidth, vh = innerHeight, lastCity = 0, was = false
    const text = (el: HTMLElement | null, v: string) => { if (el && el.textContent !== v) el.textContent = v }
    const marks = SCENES.map((id) => document.querySelector<HTMLElement>(`main [data-still="${id}"]`))
    const place = () => {
      frame = 0
      // how far through the story: 0 to 6, a whole number when a scene's card reaches the reading line
      const line = vh * 0.55, tops = marks.map((m) => (m?.isConnected ? m.getBoundingClientRect().top : NaN))
      let t = 0
      if (tops.some(Number.isNaN)) t = (6 * scrollY) / Math.max(1, document.documentElement.scrollHeight - vh)
      else {
        let i = -1
        for (let j = 0; j < tops.length; j++) if (tops[j] <= line) i = j
        if (i >= 6) t = 6
        else if (i >= 0) t = i + Math.min(1, Math.max(0, i === 0 ? scrollY / Math.max(1, scrollY + tops[1] - line) : (line - tops[i]) / Math.max(1, tops[i + 1] - tops[i])))
      }
      setStep(STEP_AT.reduce((n, from, i) => (t >= from ? i : n), 0))
      const s = roadAt(t), p = s * N, i = Math.min(N - 1, Math.floor(p)), f = p - i
      const x = TABLE.xs[i] + (TABLE.xs[i + 1] - TABLE.xs[i]) * f, y = TABLE.ys[i] + (TABLE.ys[i + 1] - TABLE.ys[i]) * f
      const face = TABLE.face[i] + (TABLE.face[i + 1] - TABLE.face[i]) * f
      // the drop into Chennai: the national map zooms and fades, the city map takes over, and back again
      const z = smoothstep(0.48, 0.64, t) * (1 - smoothstep(1.4, 1.56, t)), kn = k * (1 + 0.9 * z)
      mover.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`
      heading.style.transform = `rotate(${face.toFixed(1)}deg)`
      sheet.style.opacity = String(1 - z)
      sheet.style.transform = `translate3d(${Math.min(0, Math.max(vw - W * kn, vw * 0.5 - x * kn)).toFixed(1)}px,${Math.min(0, Math.max(vh - H * kn, vh * (0.86 - 0.2 * Math.min(1, s / 0.07)) - y * kn)).toFixed(1)}px,0) scale(${kn.toFixed(3)})`
      sheet.dataset.tx = String(Math.min(0, Math.max(vw - W * kn, vw * 0.5 - x * kn)))
      mover.classList.toggle('flip', x * kn + Number(sheet.dataset.tx) > vw * 0.55)
      const on = z > 0.02
      if (!on) city.style.opacity = '0'
      if (on) {
        const u = TABLE.u[i] + (TABLE.u[Math.min(N, i + 1)] - TABLE.u[i]) * f, c = cityAt(u) ?? [CW / 2, CHT / 2]
        const kc = 1.4 * (0.8 + 0.2 * z)
        cmover.style.transform = `translate3d(${c[0].toFixed(1)}px,${c[1].toFixed(1)}px,0)`
        let deg = cityFace(u); while (deg - lastCity > 180) deg -= 360; while (deg - lastCity < -180) deg += 360
        lastCity = deg; cheading.style.transform = `rotate(${deg.toFixed(1)}deg)`
        city.style.opacity = String(z)
        city.style.transform = `translate3d(${Math.min(0, Math.max(vw - CW * kc, vw * 0.5 - c[0] * kc)).toFixed(1)}px,${Math.min(0, Math.max(vh - CHT * kc, vh * 0.6 - c[1] * kc)).toFixed(1)}px,0) scale(${kc.toFixed(3)})`
      }
      if (on !== was) { was = on; setInCity(z > 0.6) } else if (on && (z > 0.6) !== inCityRef.current) setInCity(z > 0.6)
      inCityRef.current = z > 0.6
      // the read-outs: distance along the drawn road, to the next stop, the time left at 55 km/h
      const km = s * TOTAL * KM_PER_PX, nextPin = PINS.find((q) => q.s > s + 1e-4)
      text(odo.current, pad(km)); text(next.current, nextPin ? `NEXT ${nextPin.name.toUpperCase()} ${pad((nextPin.s - s) * TOTAL * KM_PER_PX)} KM` : 'ARRIVED')
      text(etaEl.current, nextPin ? eta((1 - s) * TOTAL * KM_PER_PX) : '00H 00M')
      pin.style.transform = `translate3d(${(((x - MINI.x) / MINI.w) * 72).toFixed(1)}px,${(((y - MINI.y) / MINI.h) * 88).toFixed(1)}px,0)`
    }
    const size = () => { vw = innerWidth; vh = innerHeight; k = Math.max(1.5, vh / H, vw / W); stage.style.setProperty('--k', String(k)); place() }
    const ask = () => { if (!frame) frame = requestAnimationFrame(place) }
    size()
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', size)
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', ask); removeEventListener('resize', size) }
  }, [])
  const inCityRef = useRef(false)

  // the fleet on whichever map is out of sight rests; with reduced motion the whole fleet stands still
  const fleet = useRef<{ far: Animation[]; near: Animation[] }>({ far: [], near: [] })
  useEffect(() => {
    const all = (kind: string) => [...(root.current?.querySelectorAll<HTMLElement>(`[data-rig="${kind}"]`) ?? [])]
    const xs = every(TABLE.xs, 6), ys = every(TABLE.ys, 6)
    const roads = ROADS_MAJOR.map((d) => (d.match(/-?[\d.]+/g) ?? []).map(Number))
    fleet.current = {
      far: all('far').map((el, i) => drive(el, xs, ys, RIGS[i])),
      near: all('near').map((el, i) => { const n = roads[i % roads.length]; return drive(el, n.filter((_, j) => !(j % 2)), n.filter((_, j) => j % 2), RIDERS[i]) }),
    }
    return () => [...fleet.current.far, ...fleet.current.near].forEach((a) => a.cancel())
  }, [])
  useEffect(() => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    for (const [list, shown] of [[fleet.current.far, !inCity], [fleet.current.near, inCity]] as const) list.forEach((a) => (shown && !still ? a.play() : a.pause()))
  }, [inCity])

  return (
    <div ref={root} data-testid="phone-theme" data-scene={scene} data-zoom={inCity ? 'city' : 'country'} className="phone-theme absolute inset-0 overflow-hidden">
      <div ref={map} className="phone-map">
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="phone-svg" aria-hidden>
          <defs>
            <pattern id="pt-water" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0V8" stroke="#1a4a78" strokeWidth=".7" strokeOpacity=".5" /></pattern>
            <pattern id="pt-land" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".45" fill="#1d2b49" fillOpacity=".55" /></pattern>
            <pattern id="pt-urban" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><path d="M5 0H0V5" fill="none" stroke="#33497a" strokeWidth=".7" /></pattern>
            <linearGradient id="pt-deep" x1="0" x2="1"><stop offset="0" stopColor="#0b2c52" stopOpacity=".7" /><stop offset="1" stopColor="#081a30" stopOpacity=".2" /></linearGradient>
          </defs>
          <rect width={W} height={H} fill="#070c17" /><rect width={W} height={H} fill="url(#pt-land)" />
          <g stroke="#1b2a47" strokeWidth=".7" fill="none">{LATS.map(([, y]) => <path key={y} d={`M0 ${y}H${W}`} />)}{LONS.map(([, x]) => <path key={x} d={`M${x} 0V${H}`} />)}</g>
          <g className={mono} fontSize="8" fill="#51668f" fillOpacity=".8" letterSpacing="1">
            {LATS.map(([l, y]) => [10, 270, 530, 790].map((x) => <text key={`${l}${x}`} x={x} y={y - 3}>{l}°N</text>))}
            {LONS.map(([l, x]) => [24, 330, 640, 950, 1260].map((y) => <text key={`${l}${y}`} x={x + 3} y={Math.min(H - 6, y)}>{l}°E</text>))}
          </g>
          <path d={WEST_SEA} fill="url(#pt-deep)" /><path d={WEST_SEA} fill="url(#pt-water)" /><path d={EAST_SEA} fill="url(#pt-deep)" /><path d={EAST_SEA} fill="url(#pt-water)" />
          {COASTS.map((d, i) => <path key={i} d={d} fill="none" stroke="#5b97cf" strokeOpacity=".7" strokeWidth="1.2" strokeLinejoin="round" />)}
          {COASTS.map((d, i) => <path key={`c${i}`} d={d} fill="none" stroke="#5b97cf" strokeOpacity=".2" strokeWidth="7" strokeLinejoin="round" />)}
          <g className={mono} fontSize="10" letterSpacing="6" fill="#3a6a9c" fillOpacity=".75"><text x="24" y="1000" transform="rotate(-90 24 1000)">ARABIAN SEA</text><text x="1000" y="1200" transform="rotate(-90 1000 1200)">BAY OF BENGAL</text></g>
          {URBAN.map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="url(#pt-urban)" stroke="#2c4170" strokeWidth=".8" strokeDasharray="2 3" />)}
          <path d={GHATS} fill="none" stroke="#2c4268" strokeWidth="5" strokeOpacity=".5" strokeDasharray="1 5" strokeLinecap="round" />
          <g fill="none" stroke="#1f5b86" strokeOpacity=".85" strokeWidth="1.6" strokeLinecap="round">{RIVERS.map((d, i) => <path key={i} d={d} />)}</g>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">{HIGHWAYS.map((d, i) => <g key={i}><path d={d} stroke="#0a111f" strokeWidth="4.2" /><path d={d} stroke="#26385e" strokeWidth="2.3" /></g>)}</g>
          <g fill="none" strokeLinecap="round">{RAILS.map((d, i) => <g key={i}><path d={d} stroke="#5d7199" strokeWidth="2" /><path d={d} stroke="#070c17" strokeWidth="1.1" strokeDasharray="2.5 3.5" /></g>)}</g>
          <g className={mono} fontSize="13" letterSpacing="6" fill="#3a4f7c" fillOpacity=".62">{STATES.map(([n, x, y]) => <text key={n} x={x} y={y} textAnchor="middle">{n}</text>)}</g>
          <g className={mono} letterSpacing=".5" fill="#6b7ea6">
            {CITIES.map(([n, x, y, tier]) => { const left = LEFT.has(n); return <g key={n}><circle cx={x} cy={y} r={tier === 2 ? 2.8 : 1.9} fill={tier === 2 ? '#5d7199' : '#3a4f7c'} /><text x={x + (left ? -6 : 6)} y={y + 3} textAnchor={left ? 'end' : 'start'} fontSize={tier === 2 ? 9.5 : 7.6} fillOpacity={tier === 2 ? 1 : .8}>{n.toUpperCase()}</text></g> })}
          </g>
          <path d={ROUTE_D} fill="none" stroke="#050912" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          <path d={ROUTE_D} fill="none" stroke="#2a3f6b" strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d={ROUTE_D} fill="none" stroke="#f2b040" strokeOpacity=".42" strokeWidth="1" strokeDasharray="5 5" strokeLinejoin="round" />
          <path d={ROUTE_D} pathLength="1" fill="none" stroke="#f2b040" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1" className="phone-driven" style={{ strokeDashoffset: 1 - here.s }} />
          {SHIELDS.map(([name, nh]) => { const t = TOWNS.find((x) => x.name === name)!; return (
            <g key={name + nh} transform={`translate(${t.x - 36} ${t.y - 6})`}><rect width="27" height="12" rx="3" fill="#0e1a30" stroke="#41609a" strokeWidth=".9" /><text x="13.5" y="8.6" textAnchor="middle" fontSize="7.2" fontWeight="700" fill="#b7c8ee" className={mono}>{nh}</text></g>
          ) })}
          <g className={mono} fontSize="9" fontWeight="600" letterSpacing=".7" fill="#9fb2db">
            {TOWNS.map((t) => { const [dx, dy, a] = SIDE[t.name] ?? [8, 3, 'start']; return <g key={t.name}><circle cx={t.x} cy={t.y} r="3" fill="#0a1220" stroke={t.s <= here.s ? '#f2b040' : '#7f93bd'} strokeWidth="1.2" /><text x={t.x + dx} y={t.y + dy} textAnchor={a}>{t.name.toUpperCase()}</text></g> })}
          </g>
          {PINS.map((p, i) => {
            const done = i <= at, [dx, dy, a] = SIDE[p.name] ?? [14, 4, 'start']
            return (
              <g key={p.name} transform={`translate(${p.x} ${p.y})`}>
                <circle r="13" fill="#080f1d" fillOpacity=".92" stroke={done ? '#f2b040' : '#3d5282'} strokeWidth="1.5" />
                {i === 0 ? <path d="M-6 3.5V-2L0-6 6-2V3.5ZM-2.2 3.5V.4H2.2V3.5" fill="none" stroke="#f2b040" strokeWidth="1.3" strokeLinejoin="round" />
                  : i === PINS.length - 1 ? <path d="M-5.6 2 0-4 5.6 2M-3.6.6V5H3.6V.6" fill="none" stroke="#f2b040" strokeWidth="1.3" strokeLinejoin="round" />
                    : <><rect x="-4.2" y="-4.2" width="8.4" height="8.4" rx="1.6" fill={done ? '#f2b040' : '#3d5282'} /><path d="M-4.2 0H4.2M0 -4.2V4.2" stroke="#080f1d" strokeWidth="1" /></>}
                <text x={dx} y={dy} textAnchor={a} fontSize="11.5" fontWeight="700" letterSpacing="1" fill={done ? '#e7eeff' : '#8d9fc9'} className={mono}>{p.name.toUpperCase()}</text>
              </g>
            )
          })}
        </svg>
        {RIGS.map((_, i) => <i key={i} data-rig="far" className={`phone-rig ${i % 2 ? 'phone-rig-fleet' : ''}`} />)}
        <div className="phone-parcel-track">
          <div ref={van} className="phone-van">
            <span className="phone-range"><i /><i /><b>100 KM</b></span><span className="phone-sweep" /><span className="phone-geofence" />
            <div ref={nose} className="phone-heading"><Truck id="pt-beam" /></div>
            <span className="phone-tag phone-mono"><b />{STEPS[step]}</span>
          </div>
        </div>
      </div>

      <div ref={town} className="phone-city" style={{ opacity: 0 }}>
        <svg viewBox={`0 0 ${CW} ${CHT}`} width={CW} height={CHT} className="phone-svg" aria-hidden>
          <defs>
            <pattern id="pc-fabric" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(14)"><path d="M7 0H0V7" fill="none" stroke="#1a2745" strokeWidth=".6" /></pattern>
            <pattern id="pc-water" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0V7" stroke="#1a4a78" strokeWidth=".7" strokeOpacity=".5" /></pattern>
          </defs>
          <rect width={CW} height={CHT} fill="#08101d" /><rect width={CW} height={CHT} fill="url(#pc-fabric)" />
          <path d={SEA} fill="#0a2542" fillOpacity=".8" /><path d={SEA} fill="url(#pc-water)" /><path d={SHORE} fill="none" stroke="#5b97cf" strokeOpacity=".8" strokeWidth="1.6" />
          <g fill="none" stroke="#1f5b86" strokeLinecap="round" strokeLinejoin="round"><g strokeWidth="5" strokeOpacity=".75">{CITY_RIVERS.slice(0, 2).map((d, i) => <path key={i} d={d} />)}</g><path d={CITY_RIVERS[2]} strokeWidth="2.2" strokeOpacity=".6" strokeDasharray="5 3" /></g>
          <g fill="#0d2a28" stroke="#1d5048" strokeWidth=".8">{PARKS.map(([x, y, w, h, n]) => <rect key={n} x={x} y={y} width={w} height={h} rx="4" />)}</g>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {ROADS_MINOR.map((d, i) => <g key={i}><path d={d} stroke="#0a111f" strokeWidth="5.2" /><path d={d} stroke="#202f50" strokeWidth="3.4" /></g>)}
            {ROADS_MAJOR.map((d, i) => <g key={i}><path d={d} stroke="#0a111f" strokeWidth="9" /><path d={d} stroke="#2a3f6b" strokeWidth="6.4" /><path d={d} stroke="#41609a" strokeWidth=".8" strokeDasharray="5 5" /></g>)}
          </g>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={SUBURBAN} stroke="#5d7199" strokeWidth="2.4" /><path d={SUBURBAN} stroke="#08101d" strokeWidth="1.3" strokeDasharray="3 4" /><path d={MRTS} stroke="#5d7199" strokeWidth="2" strokeDasharray="1 0" /><path d={MRTS} stroke="#08101d" strokeWidth="1" strokeDasharray="3 4" />
            <path d={METRO_BLUE} stroke="#3a8bff" strokeWidth="3" strokeOpacity=".75" /><path d={METRO_GREEN} stroke="#2fbf71" strokeWidth="3" strokeOpacity=".7" />
          </g>
          <g className={mono} fontSize="7.4" fontWeight="700" letterSpacing="1.2" fill="#6f82a8"><text x="14" y="26" fill="#3a8bff">METRO BLUE</text><text x="94" y="26" fill="#2fbf71">GREEN</text><text x="138" y="26">SUBURBAN RAIL</text></g>
          <path d={CITY_ROUTE_D} fill="none" stroke="#050912" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" /><path d={CITY_ROUTE_D} fill="none" stroke="#2a3f6b" strokeWidth="6.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d={CITY_ROUTE_D} fill="none" stroke="#f2b040" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" strokeOpacity=".9" strokeDasharray="1 7" />
          <g className={mono} fill="#6b7ea6" letterSpacing=".5">{OTHERS.map(([n, x, y]) => <g key={n}><circle cx={x} cy={y} r="2" fill="#40557f" /><text x={x + 5} y={y + 3} fontSize="7.6">{n.toUpperCase()}</text></g>)}</g>
          <g transform={`translate(${HUB[0]} ${HUB[1]})`}><circle r="12" fill="#080f1d" stroke="#f2b040" strokeWidth="1.6" /><rect x="-4.2" y="-4.2" width="8.4" height="8.4" rx="1.6" fill="#f2b040" /><path d="M-4.2 0H4.2M0 -4.2V4.2" stroke="#080f1d" strokeWidth="1" /><text x="-17" y="-12" textAnchor="end" fontSize="8.6" fontWeight="700" letterSpacing="1" fill="#e7eeff" className={mono}>CHENNAI HUB</text></g>
          <g className={mono} letterSpacing=".7">
            {AREAS.map(([n, x, y]) => <g key={n}><circle cx={x} cy={y} r="7" fill="#0a1220" stroke="#f2b040" strokeWidth="1.5" /><circle cx={x} cy={y} r="2.4" fill="#f2b040" /><text x={x + 11} y={y + 3.5} fontSize="10" fontWeight="700" fill="#ffe2a0">{n.toUpperCase()}</text></g>)}
          </g>
          <g className={mono} fontSize="7.4" fontWeight="700" letterSpacing="1.4" fill="#4d6a9a">{LANDMARKS.map(([n, x, y]) => <text key={n} x={x - 4} y={y - 8}>{n}</text>)}{PARKS.map(([x, y, , h, n]) => <text key={n} x={x} y={y + h + 9} fill="#3f8a72">{n}</text>)}</g>
          <text x={CW - 16} y="470" transform={`rotate(-90 ${CW - 16} 470)`} className={mono} fontSize="10" letterSpacing="6" fill="#3a6a9c" fillOpacity=".75" textAnchor="middle">BAY OF BENGAL</text>
        </svg>
        {RIDERS.map((_, i) => <i key={i} data-rig="near" className="phone-rig phone-rig-fleet phone-rider" />)}
        <div className="phone-parcel-track">
          <div ref={cvan} className="phone-van"><span className="phone-geofence" /><div ref={cnose} className="phone-heading"><Truck id="pt-beam2" /></div></div>
        </div>
      </div>

      <div className="phone-hud phone-mono" aria-hidden>
        <div className="phone-hud-top"><b /><span>ROUTE PREVIEW</span><em>SAMPLE · KP0000000042</em></div>
        <div className="phone-note">ILLUSTRATION · WE DELIVER IN CHENNAI ONLY</div>
        <ol className="phone-steps">{STEPS.map((s, i) => <li key={s} className={i < step ? 'done' : i === step ? 'now' : ''}><i />{s}</li>)}</ol>
        <div className="phone-hud-row"><span ref={odo}>0000</span> KM<i>·</i><span ref={next}>—</span><i>·</i>ETA <span ref={etaEl}>00H 00M</span></div>
      </div>
      {at >= 4 && <div key={`c${at}`} className="phone-code phone-mono" aria-hidden><span>{at < 6 ? 'DELIVERY CODE' : 'CHECKED AT THE DOOR'}</span>{['4', '7', '2', '9'].map((d, i) => <i key={i} style={{ animationDelay: `${at === 4 ? 0.25 * i : 0}s` }}>{at < 6 ? d : '✓'}</i>)}<em>SAMPLE</em></div>}
      <div key={`t${at}`} className="phone-toast phone-mono" aria-hidden>{at === 0 ? 'BOOKED' : at === PINS.length - 1 ? 'DELIVERED' : 'REACHED'} · {here.name.toUpperCase()}</div>
      {inCity && <div className="phone-legend phone-mono" aria-hidden><i className="a" />SAME-DAY SERVICE AREAS (10)<i className="b" />OTHER PLACES: DRAWING ONLY</div>}
      <div className="phone-mini" aria-hidden>
        <svg viewBox={`${MINI.x} ${MINI.y} ${MINI.w} ${MINI.h}`} width="72" height="88">
          {COASTS.map((d, i) => <path key={i} d={d} fill="none" stroke="#4b7fb2" strokeOpacity=".7" strokeWidth="6" />)}
          <path d={ROUTE_D} fill="none" stroke="#3a4f7c" strokeWidth="9" strokeLinejoin="round" />
          <path d={ROUTE_D} pathLength="1" fill="none" stroke="#f2b040" strokeWidth="9" strokeLinejoin="round" strokeDasharray="1" className="phone-driven" style={{ strokeDashoffset: 1 - here.s }} />
          {PINS.map((p) => <circle key={p.name} cx={p.x} cy={p.y} r="12" fill="#0a1220" stroke="#8ea0c8" strokeWidth="5" />)}
        </svg>
        <i ref={dot} />
      </div>
      <div className="phone-scale phone-mono" aria-hidden><i />{inCity ? '2 KM' : '100 KM'}</div>
      <div className="phone-vignette" />
    </div>
  )
}
