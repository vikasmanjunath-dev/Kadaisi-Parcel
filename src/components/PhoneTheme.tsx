import { useEffect, useRef } from 'react'
import { CITIES, COASTS, EAST_SEA, GHATS, H, KM_PER_PX, LATS, LONS, MINI, N, OTHER_ROADS, PINS, RAILS, RIVERS, ROUTE_D, STATES, TABLE, TOTAL, TOWNS, URBAN, W, WEST_SEA } from './phoneMapData'

/**
 * The phone's home-page background: a live-tracking map of one consignment on the road from Bengaluru to Ahmedabad,
 * through Chennai, Andhra Pradesh, Hyderabad, Mumbai and Surat, drawn from real coordinates (coasts, rivers, highways,
 * towns). The camera follows the truck as the visitor scrolls: the truck stands at the stop of the scene in view when
 * that scene's card arrives, and the road behind it is traced. One quiet colour on a dark slate; the brand amber marks
 * what is the visitor's own. A drawing, not a service map: it names places and highways and promises nothing.
 * Nothing downloads. The map is one static SVG, rastered once; the camera and the truck are one transform each per
 * scroll frame, and the other trucks are four tiny transforms, so scrolling is never held up.
 */
export const SCENES = ['home', 'price', 'rider', 'areas', 'handover', 'questions', 'end']
// where a label sits against its dot: [dx, dy, anchor]
const SIDE: Record<string, [number, number, 'start' | 'end']> = {
  Bengaluru: [-13, -9, 'end'], Hosur: [7, 12, 'start'], Krishnagiri: [7, 11, 'start'], Chennai: [-14, 4, 'end'], Guntur: [-7, 10, 'end'], Vijayawada: [-14, 4, 'end'],
  Hyderabad: [-14, 14, 'end'], Mumbai: [14, 4, 'start'], Pune: [8, 12, 'start'], Surat: [13, 4, 'start'], Solapur: [7, 12, 'start'], Suryapet: [7, 11, 'start'],
  Kanchipuram: [-6, 10, 'end'], Mangaluru: [7, 3, 'start'], Panaji: [7, 3, 'start'], Rajamahendravaram: [-8, 12, 'end'],
}
const SHIELDS: [string, string][] = [['Vellore', 'NH 48'], ['Ongole', 'NH 16'], ['Suryapet', 'NH 65'], ['Solapur', 'NH 65'], ['Vapi', 'NH 48'], ['Vadodara', 'NH 48']]
const RIGS = [[96, 0, 0], [118, -37, 1], [84, -58, 0], [132, -81, 1]] as const // [seconds, delay, 1 = against the way]
const mono = 'phone-mono'
const STATUS = ['BOOKED', 'RIDER ASSIGNED', 'PICKED UP', 'ON THE WAY', 'CODE AT THE DOOR', 'CODE CHECKED', 'DELIVERED']
const pad = (n: number) => String(Math.max(0, Math.round(n))).padStart(4, '0')

export default function PhoneTheme({ scene }: { scene: string }) {
  const root = useRef<HTMLDivElement>(null)
  const map = useRef<HTMLDivElement>(null)
  const truck = useRef<HTMLDivElement>(null)
  const nose = useRef<HTMLDivElement>(null)
  const odo = useRef<HTMLSpanElement>(null)
  const next = useRef<HTMLSpanElement>(null)
  const hdg = useRef<HTMLSpanElement>(null)
  const spd = useRef<HTMLSpanElement>(null)
  const dot = useRef<HTMLElement>(null)
  const at = Math.max(0, SCENES.indexOf(scene))
  const here = PINS[at]

  useEffect(() => {
    const stage = root.current, sheet = map.current, mover = truck.current, heading = nose.current, pin = dot.current
    if (!stage || !sheet || !mover || !heading || !pin) return
    let frame = 0, k = 1.5, vw = innerWidth, vh = innerHeight, lastY = scrollY, speed = 0
    const text = (el: HTMLElement | null, v: string) => { if (el && el.textContent !== v) el.textContent = v }
    const marks = SCENES.map((id) => document.querySelector<HTMLElement>(`main [data-still="${id}"]`))
    const place = () => {
      frame = 0
      // how far along the road: each scene's card brings the truck to that scene's stop (the same line the scene is chosen by)
      const line = vh * 0.55, tops = marks.map((m) => (m?.isConnected ? m.getBoundingClientRect().top : NaN))
      let s = 0
      if (tops.some(Number.isNaN)) s = Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - vh))
      else {
        let i = -1
        for (let j = 0; j < tops.length; j++) if (tops[j] <= line) i = j
        if (i >= PINS.length - 1) s = 1
        else if (i >= 0) {
          // the first stretch starts at the top of the page (the first card is already past the line there)
          const f = i === 0 ? scrollY / Math.max(1, scrollY + tops[1] - line) : (line - tops[i]) / Math.max(1, tops[i + 1] - tops[i])
          s = PINS[i].s + (PINS[i + 1].s - PINS[i].s) * Math.min(1, Math.max(0, f))
        }
      }
      const p = s * N, i = Math.min(N - 1, Math.floor(p)), f = p - i
      const x = TABLE.xs[i] + (TABLE.xs[i + 1] - TABLE.xs[i]) * f, y = TABLE.ys[i] + (TABLE.ys[i + 1] - TABLE.ys[i]) * f
      mover.classList.toggle('flip', x * k + (parseFloat(sheet.dataset.tx ?? '0')) > vw * 0.55)
      mover.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`
      const face = TABLE.face[i] + (TABLE.face[i + 1] - TABLE.face[i]) * f
      heading.style.transform = `rotate(${face.toFixed(1)}deg)`
      // the read-outs: distance along the drawn road, to the next stop, the bearing, and a speed that follows the visitor's scrolling
      const km = s * TOTAL * KM_PER_PX, nextPin = PINS.find((q) => q.s > s + 1e-4)
      text(odo.current, pad(km)); text(next.current, nextPin ? `${nextPin.name.toUpperCase()} ${pad((nextPin.s - s) * TOTAL * KM_PER_PX)} KM` : 'ARRIVED')
      text(hdg.current, `${String(Math.round(((face % 360) + 360) % 360)).padStart(3, '0')}°`)
      speed += (Math.min(1, Math.abs(scrollY - lastY) / 60) * 82 - speed) * 0.25; lastY = scrollY
      text(spd.current, String(Math.round(speed)).padStart(3, '0'))
      pin.style.transform = `translate3d(${(((x - MINI.x) / MINI.w) * 64).toFixed(1)}px,${(((y - MINI.y) / MINI.h) * 96).toFixed(1)}px,0)`
      // the camera keeps the truck in the lower middle of the screen and never shows beyond the map
      const tx = Math.min(0, Math.max(vw - W * k, vw * 0.5 - x * k)), ty = Math.min(0, Math.max(vh - H * k, vh * (0.86 - 0.2 * Math.min(1, s / 0.07)) - y * k))
      sheet.dataset.tx = String(tx)
      sheet.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${k})`
    }
    const size = () => { vw = innerWidth; vh = innerHeight; k = Math.max(1.5, vh / H, vw / W); stage.style.setProperty('--k', String(k)); place() }
    const ask = () => { if (!frame) frame = requestAnimationFrame(place) }
    size()
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', size)
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', ask); removeEventListener('resize', size) }
  }, [])

  return (
    <div ref={root} data-testid="phone-theme" data-scene={scene} className="phone-theme absolute inset-0 overflow-hidden">
      <div ref={map} className="phone-map" style={{ ['--route' as string]: `path('${ROUTE_D}')` }}>
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="phone-svg" aria-hidden>
          <defs>
            <pattern id="pt-water" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(32)"><path d="M0 0V8" stroke="#1a4a78" strokeWidth=".7" strokeOpacity=".5" /></pattern>
            <pattern id="pt-land" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".45" fill="#1d2b49" fillOpacity=".55" /></pattern>
            <pattern id="pt-urban" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(18)"><path d="M5 0H0V5" fill="none" stroke="#33497a" strokeWidth=".7" /></pattern>
            <radialGradient id="pt-ring"><stop offset=".5" stopColor="#f2b040" stopOpacity="0" /><stop offset="1" stopColor="#f2b040" stopOpacity=".16" /></radialGradient>
            <linearGradient id="pt-deep" x1="0" x2="1"><stop offset="0" stopColor="#0b2c52" stopOpacity=".7" /><stop offset="1" stopColor="#081a30" stopOpacity=".2" /></linearGradient>
          </defs>
          <rect width={W} height={H} fill="#070c17" /><rect width={W} height={H} fill="url(#pt-land)" />
          {/* graticule */}
          <g stroke="#1b2a47" strokeWidth=".7" fill="none">{LATS.map(([, y]) => <path key={y} d={`M0 ${y}H${W}`} />)}{LONS.map(([, x]) => <path key={x} d={`M${x} 0V${H}`} />)}</g>
          <g className={mono} fontSize="8" fill="#51668f" fillOpacity=".8" letterSpacing="1">
            {LATS.map(([l, y]) => [10, 270, 530, 745].map((x) => <text key={`${l}${x}`} x={x} y={y - 3}>{l}°N</text>))}
            {LONS.map(([l, x]) => [24, 300, 580, 850, 1120].map((y) => <text key={`${l}${y}`} x={x + 3} y={Math.min(H - 6, y)}>{l}°E</text>))}
          </g>
          {/* sea, shore, contours */}
          <path d={WEST_SEA} fill="url(#pt-deep)" /><path d={WEST_SEA} fill="url(#pt-water)" /><path d={EAST_SEA} fill="url(#pt-deep)" /><path d={EAST_SEA} fill="url(#pt-water)" />
          {COASTS.map((d, i) => <path key={i} d={d} fill="none" stroke="#5b97cf" strokeOpacity=".7" strokeWidth="1.2" strokeLinejoin="round" />)}
          {COASTS.map((d, i) => <path key={`c${i}`} d={d} fill="none" stroke="#5b97cf" strokeOpacity=".2" strokeWidth="7" strokeLinejoin="round" />)}
          <g className={mono} fontSize="10" letterSpacing="6" fill="#3a6a9c" fillOpacity=".75"><text x="24" y="640" transform="rotate(-90 24 640)">ARABIAN SEA</text><text x="722" y="960" transform="rotate(-90 722 960)">BAY OF BENGAL</text></g>
          {URBAN.map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="url(#pt-urban)" stroke="#2c4170" strokeWidth=".8" strokeDasharray="2 3" />)}
          {/* hills, rivers, other highways, the railways */}
          <path d={GHATS} fill="none" stroke="#2c4268" strokeWidth="5" strokeOpacity=".5" strokeDasharray="1 5" strokeLinecap="round" />
          <g fill="none" stroke="#1f5b86" strokeOpacity=".85" strokeWidth="1.6" strokeLinecap="round">{RIVERS.map((d, i) => <path key={i} d={d} />)}</g>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">{OTHER_ROADS.map((d, i) => <g key={i}><path d={d} stroke="#0a111f" strokeWidth="4" /><path d={d} stroke="#26385e" strokeWidth="2.2" /></g>)}</g>
          <g fill="none" strokeLinecap="round">{RAILS.map((d, i) => <g key={i}><path d={d} stroke="#5d7199" strokeWidth="2" /><path d={d} stroke="#070c17" strokeWidth="1.1" strokeDasharray="2.5 3.5" /></g>)}</g>
          <g className={mono} fontSize="12" letterSpacing="5" fill="#3a4f7c" fillOpacity=".7">{STATES.map(([n, x, y]) => <text key={n} x={x} y={y} textAnchor="middle">{n}</text>)}</g>
          {/* other cities */}
          <g className={mono} fontSize="8.5" letterSpacing=".6" fill="#6b7ea6">
            {CITIES.map(([n, x, y]) => { const [dx, dy, a] = SIDE[n] ?? [7, 3, 'start']; return <g key={n}><circle cx={x} cy={y} r="2.2" fill="#3a4f7c" /><text x={x + dx} y={y + dy} textAnchor={a}>{n.toUpperCase()}</text></g> })}
          </g>
          {/* the road: casing, surface, the plan, then the part driven so far, traced scene by scene */}
          <path d={ROUTE_D} fill="none" stroke="#050912" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          <path d={ROUTE_D} fill="none" stroke="#2a3f6b" strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d={ROUTE_D} fill="none" stroke="#f2b040" strokeOpacity=".42" strokeWidth="1" strokeDasharray="5 5" strokeLinejoin="round" />
          <path d={ROUTE_D} pathLength="1" fill="none" stroke="#f2b040" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1" className="phone-driven" style={{ strokeDashoffset: 1 - here.s }} />
          {SHIELDS.map(([town, nh]) => { const t = TOWNS.find((x) => x.name === town)!; return (
            <g key={town + nh} transform={`translate(${t.x - 36} ${t.y - 6})`}><rect width="27" height="12" rx="3" fill="#0e1a30" stroke="#41609a" strokeWidth=".9" /><text x="13.5" y="8.6" textAnchor="middle" fontSize="7.2" fontWeight="700" fill="#b7c8ee" className={mono}>{nh}</text></g>
          ) })}
          {/* towns on the road */}
          <g className={mono} fontSize="9" fontWeight="600" letterSpacing=".7" fill="#9fb2db">
            {TOWNS.map((t) => { const [dx, dy, a] = SIDE[t.name] ?? [8, 3, 'start']; const done = t.s <= here.s; return <g key={t.name}><circle cx={t.x} cy={t.y} r="3" fill="#0a1220" stroke={done ? '#f2b040' : '#7f93bd'} strokeWidth="1.2" /><text x={t.x + dx} y={t.y + dy} textAnchor={a}>{t.name.toUpperCase()}</text></g> })}
          </g>
          {/* the stops: Bengaluru the depot, the door at Ahmedabad, a hub between */}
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
        {RIGS.map(([secs, delay, back], i) => <i key={i} className={`phone-rig ${i % 2 ? 'phone-rig-fleet' : ''}`} style={{ animationDuration: `${secs}s`, animationDelay: `${delay}s`, offsetRotate: back ? 'auto 270deg' : 'auto 90deg', animationDirection: back ? 'reverse' : 'normal' }} />)}
        <div className="phone-parcel-track">
          <div ref={truck} className="phone-van">
            <span className="phone-range"><i /><i /><b>100 KM</b></span>
            <span className="phone-sweep" />
            <span className="phone-geofence" />
            <div ref={nose} className="phone-heading">
              <svg viewBox="-12 -62 24 100" width="24" height="100" className="phone-truck" aria-hidden>
                <defs><linearGradient id="pt-beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ffe9b0" stopOpacity=".34" /><stop offset="1" stopColor="#ffe9b0" stopOpacity="0" /></linearGradient></defs>
                <path d="M-5 -6 -11 -58H11L5 -6Z" fill="url(#pt-beam)" />
                <rect x="-6" y="2" width="12" height="30" rx="1.6" fill="#dbe3f2" /><path d="M-6 10H6M-6 18H6M-6 26H6" stroke="#9aa9c6" strokeWidth=".6" />
                <rect x="-6" y="-8" width="12" height="9" rx="2" fill="#f2b040" /><rect x="-4.6" y="-6.4" width="9.2" height="3.4" rx="1" fill="#1a2438" />
                <rect x="-5.4" y="-9" width="2" height="1.4" rx=".6" fill="#fff3d0" /><rect x="3.4" y="-9" width="2" height="1.4" rx=".6" fill="#fff3d0" />
              </svg>
            </div>
            <span className="phone-tag phone-mono"><b />IN TRANSIT</span>
          </div>
        </div>
      </div>
      <div className="phone-hud phone-mono" aria-hidden>
        <div className="phone-hud-top"><span><b />ROUTE PREVIEW</span><span>BENGALURU → AHMEDABAD</span></div>
        <div key={at} className="phone-status">{STATUS[at]}</div>
        <dl>
          <div><dt>TRAVELLED</dt><dd><span ref={odo}>0000</span> KM</dd></div>
          <div><dt>NEXT STOP</dt><dd ref={next}>—</dd></div>
          <div><dt>HEADING</dt><dd ref={hdg}>000°</dd></div>
          <div><dt>SPEED</dt><dd><span ref={spd}>000</span> KM/H</dd></div>
        </dl>
      </div>
      <div key={`t${at}`} className="phone-toast phone-mono" aria-hidden>{at === 0 ? 'DISPATCHED' : at === PINS.length - 1 ? 'DELIVERED' : 'ARRIVED'} · {here.name.toUpperCase()}</div>
      <div className="phone-mini" aria-hidden>
        <svg viewBox={`${MINI.x} ${MINI.y} ${MINI.w} ${MINI.h}`} width="64" height="96">
          {COASTS.map((d, i) => <path key={i} d={d} fill="none" stroke="#4b7fb2" strokeOpacity=".7" strokeWidth="6" />)}
          <path d={ROUTE_D} fill="none" stroke="#3a4f7c" strokeWidth="9" strokeLinejoin="round" />
          <path d={ROUTE_D} pathLength="1" fill="none" stroke="#f2b040" strokeWidth="9" strokeLinejoin="round" strokeDasharray="1" className="phone-driven" style={{ strokeDashoffset: 1 - here.s }} />
          {PINS.map((p) => <circle key={p.name} cx={p.x} cy={p.y} r="12" fill="#0a1220" stroke="#8ea0c8" strokeWidth="5" />)}
        </svg>
        <i ref={dot} />
      </div>
      <div className="phone-scale phone-mono" aria-hidden><i />100 KM</div>
      <div className="phone-vignette" />
    </div>
  )
}
