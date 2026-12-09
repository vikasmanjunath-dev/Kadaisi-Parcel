import { useEffect, useRef, useState } from 'react'

/**
 * The phone's home-page background: "the parcel's journey". A dim night map of Chennai (streets, the Adyar river, the
 * coast) with the route of one parcel across it. A glowing parcel travels the route as the visitor scrolls, and a pin
 * lights at every scene it reaches. Nothing downloads: the map is one static SVG (rastered once), the traffic is a few
 * transforms, the parcel is one transform per scroll frame, and the main thread is otherwise idle.
 */
export const SCENES = ['home', 'price', 'rider', 'areas', 'handover', 'questions', 'end']
// one colour pair per scene: the glow behind the cards shifts as the parcel reaches each stop
const TINTS: [string, string][] = [['#ffb43a', '#3a4bff'], ['#19d3b0', '#2a62ff'], ['#ff7a3a', '#c23aff'], ['#3aa7ff', '#19d3b0'], ['#ffcf4a', '#ff6a3a'], ['#9a6bff', '#3aa7ff'], ['#ffb43a', '#ff5e8a']]
const STOPS = ['T. Nagar', 'Guindy', 'Adyar', 'Velachery', 'Mylapore', 'Besant Nagar', 'At your door']
const ROUTE = 'M 64 118 C 64 210 214 196 250 290 C 286 384 120 392 112 492 C 104 592 300 580 292 676 C 288 740 200 748 168 790'
const SAMPLES = 240
const TRAFFIC = [[150, 'x', 18, 0], [392, 'x', 24, -9], [610, 'x', 21, -4], [734, 'x', 27, -15], [82, 'y', 23, -6], [208, 'y', 19, -11], [336, 'y', 26, -2]] as const

export default function PhoneTheme({ scene }: { scene: string }) {
  const root = useRef<HTMLDivElement>(null)
  const route = useRef<SVGPathElement>(null)
  const parcel = useRef<HTMLDivElement>(null)
  const at = Math.max(0, SCENES.indexOf(scene))
  const [pins, setPins] = useState<{ x: number; y: number }[]>([])

  useEffect(() => {
    const path = route.current, dot = parcel.current, box = root.current?.firstElementChild as HTMLElement | null
    if (!path || !dot || !box) return
    const total = path.getTotalLength(), pts = Array.from({ length: SAMPLES + 1 }, (_, i) => path.getPointAtLength((total * i) / SAMPLES))
    // one pin per scene, evenly along the route, the last at the door
    setPins(SCENES.map((_, i) => path.getPointAtLength((total * i) / (SCENES.length - 1))))
    let frame = 0, k = 1
    const place = () => {
      frame = 0
      const max = Math.max(1, document.documentElement.scrollHeight - innerHeight)
      const p = Math.min(1, Math.max(0, scrollY / max)) * SAMPLES, i = Math.min(SAMPLES - 1, Math.floor(p)), f = p - i
      const x = pts[i].x + (pts[i + 1].x - pts[i].x) * f, y = pts[i].y + (pts[i + 1].y - pts[i].y) * f
      dot.style.transform = `translate3d(${(x * k).toFixed(1)}px,${(y * k).toFixed(1)}px,0)`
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
        {TINTS.map(([a, b], i) => (
          <div key={SCENES[i]} className="phone-tint" style={{ opacity: i === at ? 1 : 0, background: `radial-gradient(70% 34% at 20% 14%, ${a}40, transparent 70%), radial-gradient(80% 40% at 88% 70%, ${b}3a, transparent 72%)` }} />
        ))}
        <svg viewBox="0 0 390 844" preserveAspectRatio="none" className="phone-svg" aria-hidden>
          <defs>
            <pattern id="pt-grid" width="46" height="46" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
              <path d="M46 0H0V46" fill="none" stroke="#243459" strokeWidth="1" />
            </pattern>
            <linearGradient id="pt-sea" x1="0" x2="1"><stop offset="0" stopColor="#0b2a4a" stopOpacity="0" /><stop offset="1" stopColor="#0d3a63" stopOpacity=".75" /></linearGradient>
          </defs>
          <rect width="390" height="844" fill="url(#pt-grid)" opacity=".55" />
          <path d="M292 0C318 120 276 250 318 380S300 600 340 700 330 800 350 844H390V0Z" fill="url(#pt-sea)" />
          <path d="M292 0C318 120 276 250 318 380S300 600 340 700 330 800 350 844" fill="none" stroke="#3aa7ff" strokeOpacity=".35" strokeWidth="1.5" />
          <path d="M-10 560C80 520 150 600 230 548S300 470 318 480" fill="none" stroke="#1b5f86" strokeOpacity=".7" strokeWidth="6" strokeLinecap="round" />
          <g fill="none" stroke="#33477a" strokeWidth="3" strokeLinecap="round" opacity=".8">
            <path d="M-10 90C110 150 200 240 400 330" /><path d="M20 844C90 640 190 520 300 400" /><path d="M-10 700C120 690 230 780 400 760" /><path d="M200 -10C190 120 220 200 160 330S190 560 140 700" />
          </g>
          <g fill="#0f1a34" stroke="#2b3d68" strokeWidth="1" opacity=".9">
            <rect x="22" y="236" width="64" height="46" rx="10" /><rect x="214" y="500" width="54" height="40" rx="10" /><rect x="40" y="700" width="70" height="44" rx="10" /><rect x="236" y="104" width="48" height="52" rx="10" />
          </g>
          <path ref={route} d={ROUTE} fill="none" stroke="#ffb43a" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 9" />
          <path d={ROUTE} fill="none" stroke="#ffb43a" strokeOpacity=".12" strokeWidth="14" strokeLinecap="round" />
          {pins.map((p, i) => (
            <g key={STOPS[i]} opacity={i <= at ? 1 : 0.35}>
              <circle cx={p.x} cy={p.y} r="6" fill={i <= at ? '#ffb43a' : '#4a5c8c'} />
              <circle cx={p.x} cy={p.y} r="10.5" fill="none" stroke={i <= at ? '#ffd27a' : '#4a5c8c'} strokeOpacity=".6" />
              <text x={p.x + 15} y={p.y + 4} fontSize="11" fontWeight="600" fill="#b9c6ec" fillOpacity=".75">{STOPS[i]}</text>
            </g>
          ))}
        </svg>
        {TRAFFIC.map(([line, axis, secs, delay]) => (
          <i key={`${axis}${line}`} className={`phone-car ${axis === 'x' ? 'phone-car-x' : 'phone-car-y'}`}
            style={{ [axis === 'x' ? 'top' : 'left']: `${(line / (axis === 'x' ? 844 : 390)) * 100}%`, animationDuration: `${secs}s`, animationDelay: `${delay}s` }} />
        ))}
        <div className="phone-parcel-track">
          <div ref={parcel} className="phone-parcel"><span className="phone-halo" /><span className="phone-box" /></div>
        </div>
      </div>
    </div>
  )
}
