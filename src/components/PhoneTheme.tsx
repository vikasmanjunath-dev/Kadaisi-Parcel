import { useEffect, useRef, useState } from 'react'

/**
 * The phone's home-page background: a fleet control-tower view of Chennai. A quiet vector map (survey grid, road
 * hierarchy with casings, rail, river, coast contours, district names, ruler ticks, scale bar) with the route of one
 * consignment across it. One van follows the route as the visitor scrolls, heading and all, with a geofence ring and a
 * status tag; the route is traced up to the stop of the scene in view, and each stop is a depot, a hub or the door.
 * Other vans and riders move quietly along the streets. One restrained accent (the brand amber) marks what is yours.
 * Nothing downloads: the map is one static SVG (rastered once), everything that moves is a transform or an opacity, and
 * the van is a single transform per scroll frame.
 */
export const SCENES = ['home', 'price', 'rider', 'areas', 'handover', 'questions', 'end']
const STOPS = ['Depot · T. Nagar', 'Fare fixed', 'Rider assigned', 'Across Chennai', 'Code at the door', 'Closed with code', 'Delivered']
const ROUTE = 'M 64 118 C 64 210 214 196 250 290 C 286 384 120 392 112 492 C 104 592 300 580 292 676 C 288 740 200 748 168 790'
const SAMPLES = 240
// [street, axis, seconds, delay, fleet]: quiet traffic on the drawn streets; a few are the company's own (amber)
const ROADS_X = [150, 392, 610, 734], ROADS_Y = [82, 208, 336]
const TRAFFIC = [[150, 'x', 34, 0, 0], [392, 'x', 46, -19, 1], [610, 'x', 40, -7, 0], [734, 'x', 52, -31, 0], [82, 'y', 44, -12, 0], [208, 'y', 38, -22, 1], [336, 'y', 50, -3, 0], [392, 'x', 58, -40, 0]] as const
const DISTRICTS: [string, number, number][] = [['ANNA NAGAR', 30, 62], ['MYLAPORE', 214, 392], ['ADYAR', 40, 598], ['GUINDY', 36, 300], ['VELACHERY', 120, 826], ['BESANT NAGAR', 232, 760]]

export default function PhoneTheme({ scene }: { scene: string }) {
  const root = useRef<HTMLDivElement>(null)
  const route = useRef<SVGPathElement>(null)
  const van = useRef<HTMLDivElement>(null)
  const cab = useRef<HTMLDivElement>(null)
  const at = Math.max(0, SCENES.indexOf(scene))
  const [pins, setPins] = useState<{ x: number; y: number }[]>([])

  useEffect(() => {
    const path = route.current, mover = van.current, nose = cab.current, box = root.current?.firstElementChild as HTMLElement | null
    if (!path || !mover || !nose || !box) return
    const total = path.getTotalLength(), pts = Array.from({ length: SAMPLES + 1 }, (_, i) => path.getPointAtLength((total * i) / SAMPLES))
    // the way the van faces at each sample, unwrapped so it never spins the long way round
    const face: number[] = []
    pts.forEach((_, i) => {
      const a = pts[Math.min(SAMPLES, i + 3)], b = pts[Math.max(0, i - 3)]
      let deg = (Math.atan2(a.y - b.y, a.x - b.x) * 180) / Math.PI + 90
      if (i) while (deg - face[i - 1] > 180) deg -= 360
      if (i) while (deg - face[i - 1] < -180) deg += 360
      face.push(deg)
    })
    // one stop per scene, evenly along the route, the last at the door
    setPins(SCENES.map((_, i) => path.getPointAtLength((total * i) / (SCENES.length - 1))))
    let frame = 0, k = 1
    const place = () => {
      frame = 0
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight)
      const p = Math.min(1, Math.max(0, scrollY / max)) * SAMPLES, i = Math.min(SAMPLES - 1, Math.floor(p)), f = p - i
      const x = pts[i].x + (pts[i + 1].x - pts[i].x) * f, y = pts[i].y + (pts[i + 1].y - pts[i].y) * f
      mover.classList.toggle('flip', x > 200)
      mover.style.transform = `translate3d(${(x * k).toFixed(1)}px,${(y * k).toFixed(1)}px,0)`
      nose.style.transform = `rotate(${(face[i] + (face[i + 1] - face[i]) * f).toFixed(1)}deg)`
    }
    const size = () => { k = box.offsetWidth / 390; place() }
    const ask = () => { if (!frame) frame = requestAnimationFrame(place) }
    size()
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', size)
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', ask); removeEventListener('resize', size) }
  }, [])

  return (
    <div ref={root} data-testid="phone-theme" data-scene={scene} className="phone-theme absolute inset-0 overflow-hidden">
      <div className="phone-map">
        <svg viewBox="0 0 390 844" preserveAspectRatio="none" className="phone-svg" aria-hidden>
          <defs>
            <pattern id="pt-minor" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="#16213a" strokeWidth=".6" /></pattern>
            <pattern id="pt-major" width="96" height="96" patternUnits="userSpaceOnUse"><path d="M96 0H0V96" fill="none" stroke="#1e2d4b" strokeWidth=".8" /></pattern>
            <pattern id="pt-water" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><path d="M0 0V7" stroke="#17406a" strokeWidth=".8" strokeOpacity=".55" /></pattern>
            <linearGradient id="pt-sea" x1="0" x2="1"><stop offset="0" stopColor="#0a2745" stopOpacity="0" /><stop offset="1" stopColor="#0c3258" stopOpacity=".6" /></linearGradient>
            <radialGradient id="pt-fade" cx=".5" cy=".5" r=".75"><stop offset=".55" stopColor="#04070d" stopOpacity="0" /><stop offset="1" stopColor="#04070d" stopOpacity=".85" /></radialGradient>
            <path id="pt-shore" d="M292 0C318 120 276 250 318 380S300 600 340 700 330 800 350 844" />
          </defs>
          <rect width="390" height="844" fill="url(#pt-minor)" /><rect width="390" height="844" fill="url(#pt-major)" />
          {/* sea, with the coast drawn as a hairline and two depth contours */}
          <path d="M292 0C318 120 276 250 318 380S300 600 340 700 330 800 350 844H390V0Z" fill="url(#pt-sea)" />
          <path d="M292 0C318 120 276 250 318 380S300 600 340 700 330 800 350 844H390V0Z" fill="url(#pt-water)" />
          <use href="#pt-shore" fill="none" stroke="#4a86bd" strokeOpacity=".55" strokeWidth="1.2" />
          <use href="#pt-shore" x="26" fill="none" stroke="#4a86bd" strokeOpacity=".22" strokeWidth=".8" strokeDasharray="3 4" />
          <use href="#pt-shore" x="54" fill="none" stroke="#4a86bd" strokeOpacity=".14" strokeWidth=".8" strokeDasharray="3 4" />
          {/* the river */}
          <path d="M-10 560C80 520 150 600 230 548S300 470 318 480" fill="none" stroke="#0e2b47" strokeWidth="11" strokeLinecap="round" />
          <path d="M-10 560C80 520 150 600 230 548S300 470 318 480" fill="none" stroke="#2a6a9c" strokeOpacity=".6" strokeWidth="5" strokeLinecap="round" />
          {/* parks and blocks */}
          <g fill="#0b1426" stroke="#22324f" strokeWidth=".8">
            <rect x="22" y="236" width="64" height="46" rx="4" /><rect x="214" y="500" width="54" height="40" rx="4" /><rect x="40" y="700" width="70" height="44" rx="4" /><rect x="236" y="104" width="48" height="52" rx="4" />
          </g>
          <g fill="#0d2230" stroke="#1d4a52" strokeWidth=".8" strokeOpacity=".8"><rect x="236" y="104" width="48" height="52" rx="4" /><rect x="22" y="236" width="64" height="46" rx="4" /></g>
          {/* streets: casing, then fill, then a centre line */}
          <g fill="none" strokeLinecap="round">
            {ROADS_X.map((y) => <path key={`h${y}`} d={`M-10 ${y}H400`} stroke="#0a1120" strokeWidth="8" />)}
            {ROADS_Y.map((x) => <path key={`v${x}`} d={`M${x} -10V854`} stroke="#0a1120" strokeWidth="8" />)}
            {ROADS_X.map((y) => <path key={`hf${y}`} d={`M-10 ${y}H400`} stroke="#18253f" strokeWidth="6" />)}
            {ROADS_Y.map((x) => <path key={`vf${x}`} d={`M${x} -10V854`} stroke="#18253f" strokeWidth="6" />)}
            {ROADS_X.map((y) => <path key={`hc${y}`} d={`M-10 ${y}H400`} stroke="#2f4268" strokeWidth=".8" strokeDasharray="5 6" />)}
            {ROADS_Y.map((x) => <path key={`vc${x}`} d={`M${x} -10V854`} stroke="#2f4268" strokeWidth=".8" strokeDasharray="5 6" />)}
            {/* arterials and the ring road */}
            {['M-10 90C110 150 200 240 400 330', 'M20 844C90 640 190 520 300 400', 'M-10 700C120 690 230 780 400 760'].map((d) => (
              <g key={d}><path d={d} stroke="#0a1120" strokeWidth="10" /><path d={d} stroke="#1f2f50" strokeWidth="7.5" /><path d={d} stroke="#3b5283" strokeWidth=".9" strokeDasharray="6 6" /></g>
            ))}
            <path d="M200 -10C190 120 220 200 160 330S190 560 140 700" stroke="#0a1120" strokeWidth="11" /><path d="M200 -10C190 120 220 200 160 330S190 560 140 700" stroke="#243760" strokeWidth="8.5" />
            <path d="M200 -10C190 120 220 200 160 330S190 560 140 700" stroke="#f2b04055" strokeWidth=".9" strokeDasharray="7 5" />
            {/* the suburban railway: a track with sleepers */}
            <path d="M-10 250C60 300 120 440 70 520S60 700 -10 760" stroke="#2c3d60" strokeWidth="2.4" />
            <path d="M-10 250C60 300 120 440 70 520S60 700 -10 760" stroke="#0a1120" strokeWidth="1" strokeDasharray="1 5" />
          </g>
          {/* the way of the consignment: the plan, then the part already driven (traced stop by stop) */}
          <path ref={route} d={ROUTE} fill="none" stroke="#f2b040" strokeOpacity=".28" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 7" />
          <path d={ROUTE} pathLength="1" fill="none" stroke="#f2b040" strokeWidth="2.6" strokeLinecap="round" strokeDasharray="1" className="phone-driven" style={{ strokeDashoffset: 1 - at / (SCENES.length - 1) }} />
          {/* stops: the depot, hubs along the way, the door */}
          {pins.map((p, i) => {
            const done = i <= at, left = p.x > 210
            return (
              <g key={STOPS[i]} transform={`translate(${p.x} ${p.y})`}>
                <circle r="9" fill="#08101e" stroke={done ? '#f2b040' : '#34476f'} strokeWidth="1.2" />
                {i === 0 ? <path d="M-4.5 2.5V-1.5L0-4.5 4.5-1.5V2.5ZM-1.6 2.5V.2H1.6V2.5" fill="none" stroke="#f2b040" strokeWidth="1" strokeLinejoin="round" />
                  : i === SCENES.length - 1 ? <path d="M-4 1.5 0-3 4 1.5M-2.6 .4V3.4H2.6V.4" fill="none" stroke="#f2b040" strokeWidth="1" strokeLinejoin="round" />
                    : <rect x="-3" y="-3" width="6" height="6" rx="1" fill={done ? '#f2b040' : '#34476f'} />}
                <text x={left ? -15 : 15} y="3" textAnchor={left ? 'end' : 'start'} fontSize="8.5" fontWeight="600" letterSpacing=".6" fill={done ? '#cdd8f0' : '#6f82a8'} className="phone-mono">{STOPS[i].toUpperCase()}</text>
              </g>
            )
          })}
          {/* district names, ruler ticks, coordinates, scale bar, north */}
          <g className="phone-mono" fontSize="7.5" letterSpacing="2" fill="#4c6089" fillOpacity=".85">
            {DISTRICTS.map(([name, x, y]) => <text key={name} x={x} y={y}>{name}</text>)}
            <text x="14" y="80" letterSpacing="1" fill="#6f82a8">13.0827° N  80.2707° E</text>
            <text x="14" y="830" letterSpacing="1" fill="#6f82a8">1 KM</text>
          </g>
          <path d="M14 818H62M14 814V822M62 814V822M38 816V820" stroke="#6f82a8" strokeWidth="1" fill="none" />
          <g stroke="#34476f" fill="none"><path d="M5 0V844" strokeWidth="6" strokeDasharray="1 23" strokeOpacity=".8" /><path d="M2 0V844" strokeWidth="10" strokeDasharray="1 95" strokeOpacity=".9" /><path d="M0 4H390" strokeWidth="6" strokeDasharray="1 23" strokeOpacity=".8" /></g>
          <g stroke="#6f82a8" strokeWidth="1" fill="none"><path d="M356 70V92M356 70l-4 8M356 70l4 8" /></g>
          <text x="352.5" y="104" fontSize="8" fill="#6f82a8" className="phone-mono">N</text>
          <rect width="390" height="844" fill="url(#pt-fade)" />
        </svg>
        {TRAFFIC.map(([line, axis, secs, delay, fleet]) => (
          <i key={`${axis}${line}${secs}`} className={`phone-car ${axis === 'x' ? 'phone-car-x' : 'phone-car-y'} ${fleet ? 'phone-car-fleet' : ''}`}
            style={{ [axis === 'x' ? 'top' : 'left']: `${((line + (secs % 2 ? 1.6 : -2.4)) / (axis === 'x' ? 844 : 390)) * 100}%`, animationDuration: `${secs}s`, animationDelay: `${delay}s` }} />
        ))}
        <div className="phone-parcel-track">
          <div ref={van} className="phone-van">
            <span className="phone-geofence" />
            <div ref={cab} className="phone-heading">
              <svg viewBox="-12 -62 24 100" width="30" height="125" className="phone-truck" aria-hidden>
                <defs><linearGradient id="pt-beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#ffe9b0" stopOpacity=".32" /><stop offset="1" stopColor="#ffe9b0" stopOpacity="0" /></linearGradient></defs>
                <path d="M-5 -6 -11 -58H11L5 -6Z" fill="url(#pt-beam)" />
                <rect x="-6" y="2" width="12" height="30" rx="1.6" fill="#dbe3f2" /><path d="M-6 10H6M-6 18H6M-6 26H6" stroke="#9aa9c6" strokeWidth=".6" />
                <rect x="-6" y="-8" width="12" height="9" rx="2" fill="#f2b040" /><rect x="-4.6" y="-6.4" width="9.2" height="3.4" rx="1" fill="#1a2438" />
                <rect x="-5.4" y="-9" width="2" height="1.4" rx=".6" fill="#fff3d0" /><rect x="3.4" y="-9" width="2" height="1.4" rx=".6" fill="#fff3d0" />
              </svg>
            </div>
            <span className="phone-tag phone-mono"><b />VAN 12 · ON ROUTE</span>
          </div>
        </div>
      </div>
    </div>
  )
}
