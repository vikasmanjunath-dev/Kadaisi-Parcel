import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from 'react'
import { ArrowUp, CloudRain, Film, Volume2, VolumeX, X } from 'lucide-react'
import { SCRUB_END, SCRUB_START, TITLE_FROM, cueAt, scrubLength, timeAt, type Anchor } from '../content/film'
import { filmCamera } from '../content/camera'
import { CAPTIONS } from '../world/flight'
import { atmosphereAt } from '../content/atmosphere'
import { createFilm3D, supports3D, type View, softwareGraphics } from '../lib/film3d'

// three.js: fetched only where the road is drawn. If it cannot be fetched, the film backdrop takes over.
import RegionPicker from './RegionPicker'
import { Link } from 'react-router-dom'
import { SCENE_SERVICE } from '../content/scenes'
import { DIALOGUE, PURPOSES } from '../world/flight'
const HomeRoad = lazy(() => import('./HomeRoad').catch(() => ({ default: RoadMissing })))
function RoadMissing({ onFail }: ComponentProps<typeof import('./HomeRoad').default>) {
  useEffect(() => { onFail() }, [onFail])
  return <></>
}
const PARTS = ['Start', 'Price', 'Riders', 'Tracking', 'Hand over', 'Questions', 'The end']

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData
/** The home page's 3D road: any screen with a graphics chip, phones included (a phone draws a lighter version, see
 * HomeRoad). Elsewhere the film itself lies behind the page. `kp-road` in storage forces it on or off. */
const roadAllowed = () => {
  let choice: string | null = null
  try { choice = localStorage.getItem('kp-road') } catch { /* private mode */ }
  if (choice === 'off' || calm() || !supports3D()) return false
  return choice === 'on' || !softwareGraphics()
}
const small = () => matchMedia('(max-width: 900px)').matches
/** Phones and tablets: scrubbing a video while a finger scrolls makes the page stutter there (every seek decodes
 * frames), so the home page shows each scene's still instead, faded in as its card arrives. */
/** A phone: a touch screen under 600 px wide, or held sideways (under 500 px tall). Only phones get PhoneTheme; tablets and narrow desktop windows keep the road. */
const isPhone = () => matchMedia('(pointer: coarse) and (max-width: 600px), (pointer: coarse) and (orientation: landscape) and (max-height: 500px)').matches
const handheld = () => matchMedia('(pointer: coarse), (max-width: 900px)').matches
// the 3D files carry depth and a background layer under the picture; the plain ones are for browsers without WebGL
// the full picture is about 22 MB: on a slow connection (where the browser says) send the 9 MB one
const slowLink = () => ((navigator as { connection?: { downlink?: number } }).connection?.downlink ?? 10) < 8
// in portrait the home page pins the whole frame at the top, still
const upright = () => matchMedia('(orientation: portrait)').matches
const file = (threeD: boolean) => `/media/${threeD ? 'film3d-layers' : 'film'}-${small() || slowLink() ? 'small' : 'wide'}.mp4`

/**
 * The film, in 3D, lies behind the site and scrolling moves through it, scene by scene. The home page
 * shows the whole frame under the header; other pages fill the screen with it.
 * "Watch the film" plays it normally with sound. Under reduced motion or data saver
 * only the poster shows until the visitor asks to watch.
 */
// the phone's background is its own chunk: computers never fetch it
// (if it cannot be fetched, the page simply has no picture behind it: a failed lazy() would take the page down)
const PhoneTheme = lazy(() => import('./PhoneTheme').catch(() => ({ default: (() => null) as unknown as typeof import('./PhoneTheme').default })))

export default function FilmBackground({ watching, setWatching, pin, light, onRoad }: { watching: boolean; setWatching: (v: boolean) => void ; pin?: boolean; light?: boolean; onRoad?: (on: boolean) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [threeD] = useState(supports3D)
  const [roadOK, setRoadOK] = useState(roadAllowed)
  const [lite] = useState(handheld)
  // phones get their own light background (PhoneTheme, the parcel's journey); the 3D road is for every larger screen
  const [phone] = useState(isPhone)
  const road = !!pin && !watching && roadOK && !phone
  // The film is needed only on the home page or while it is being watched: other pages lie on their own canvas.
  // On a phone the home page shows stills, so the film is fetched only when the visitor asks to watch it.
  const filmNeeded = watching || (!!pin && !lite)
  // phones without the road (no graphics chip, reduced motion, data saver, or the road failed): each scene's still instead
  const stills = !!pin && !watching && lite && (phone || !roadOK)
  const [still, setStill] = useState('home')
  const [roadDrawn, setRoadDrawn] = useState(false)
  useEffect(() => { onRoad?.(road) }, [road, onRoad])
  const [part, setPart] = useState(0)
  const [scene, setScene] = useState('')
  // the captions are fixed to the screen and the cards scroll past: while a card is over a caption, the caption steps aside
  useEffect(() => {
    if (!road || !roadDrawn) return
    let frame = 0
    const check = () => {
      frame = 0
      const cards = [...document.querySelectorAll('main .scene-column > div, main .scene-beat > div')].map((e) => e.getBoundingClientRect())
      for (const el of document.querySelectorAll<HTMLElement>('[data-caption]')) {
        const a = el.getBoundingClientRect()
        el.toggleAttribute('data-covered', cards.some((b) => b.right > a.left + 4 && b.left < a.right - 4 && b.bottom > a.top + 4 && b.top < a.bottom - 4))
      }
    }
    const queue = () => { frame ||= requestAnimationFrame(check) }
    addEventListener('scroll', queue, { passive: true })
    addEventListener('resize', queue)
    const again = setInterval(check, 400) // a new scene swaps its captions without any scroll; a timer, not a frame, so a busy screen cannot starve it
    queue()
    return () => { removeEventListener('scroll', queue); removeEventListener('resize', queue); clearInterval(again); cancelAnimationFrame(frame) }
  }, [road, roadDrawn, scene])
  const [drawn, setDrawn] = useState(false)
  const [awake, setAwake] = useState(false)
  const [calmPage] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [airOn, setAirOn] = useState(() => { try { return localStorage.getItem('kp-air') === 'on' } catch { return false } })
  const airRef = useRef(airOn)
  airRef.current = airOn
  const [src, setSrc] = useState<string>()
  const [loading, setLoading] = useState(false)
  const [muted, setMuted] = useState(watching) // opened straight into the film: no sound until asked
  const [time, setTime] = useState(0)
  const [far, setFar] = useState(false) // past the first screen: offer a way back up
  useEffect(() => {
    const on = () => setFar(scrollY > innerHeight)
    on()
    addEventListener('scroll', on, { passive: true })
    return () => removeEventListener('scroll', on)
  }, [])
  const watchingRef = useRef(watching)
  const pinRef = useRef(pin)
  pinRef.current = pin
  const stage = useRef<HTMLDivElement>(null)
  watchingRef.current = watching
  const started = useRef(false)

  // Download the whole file once, so that any scene can be shown instantly.
  const load = useCallback(() => {
    if (started.current) return
    started.current = true
    setLoading(true)
    const url = file(threeD)
    fetch(url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error('film unavailable'))))
      .then((b) => setSrc(URL.createObjectURL(b)))
      .catch(() => { started.current = false })
      .finally(() => setLoading(false))
  }, [threeD])

  useEffect(() => {
    if (watchingRef.current) return load()
    if (calm() || road || !filmNeeded) return // the road streams its own copy of the film
    let t: number
    const start = () => { t = window.setTimeout(load, 600) }
    if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true })
    return () => { removeEventListener('load', start); clearTimeout(t) }
  }, [load, road, filmNeeded])

  // Phones, home page: the theme tint of the scene whose card is in view. Measured once a frame at most, while scrolling.
  // A layout effect, so the page has its phone layout before the first paint (no cards jumping when it arrives).
  useLayoutEffect(() => {
    if (!stills) return
    let frame = 0
    const pick = () => {
      frame = 0
      const line = innerHeight * 0.55
      let name = 'home'
      for (const m of document.querySelectorAll<HTMLElement>('main [data-still]')) if (m.getBoundingClientRect().top < line) name = m.dataset.still!
      setStill(name)
    }
    const ask = () => { if (!frame) frame = requestAnimationFrame(pick) }
    // the stills fill the screen behind the cards, as the road does on a desktop (see index.css)
    const site = stage.current?.closest('.site')
    site?.setAttribute('data-stills', '')
    pick()
    addEventListener('scroll', ask, { passive: true })
    addEventListener('resize', ask)
    return () => { cancelAnimationFrame(frame); site?.removeAttribute('data-stills'); removeEventListener('scroll', ask); removeEventListener('resize', ask) }
  }, [stills])

  // B-009: under the pinned frame of a tall screen the browser sometimes leaves keyboard focus off screen
  // (Firefox, when Tab is pressed quickly); bring it into view once the browser has done its own scrolling
  useEffect(() => {
    if (!pin) return
    let timer = 0
    const keep = (e: FocusEvent) => {
      const el = e.target as HTMLElement
      if (!upright() || !el.closest('main') || !el.matches(':focus-visible')) return
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        const box = el.getBoundingClientRect()
        if (box.top < (stage.current?.getBoundingClientRect().bottom ?? 0) || box.bottom > innerHeight - 88) el.scrollIntoView({ block: 'center' })
      }, 120)
    }
    addEventListener('focusin', keep)
    return () => { clearTimeout(timer); removeEventListener('focusin', keep) }
  }, [pin])

  // the road gives every part of the home page a stretch to fly through. Set before the first paint: set after it,
  // the cards moved on arrival (a layout shift of 0.19 on phones)
  useLayoutEffect(() => {
    if (!road) { setRoadDrawn(false); return }
    const site = stage.current?.closest('.site')
    site?.setAttribute('data-road', '')
    return () => site?.removeAttribute('data-road')
  }, [road])

  // a phone held upright: the scene's words would lie across a card, so they wait until the card has moved on
  const [clear, setClear] = useState(true)
  // the footer has come up: the scene's words and the side dots would print across it
  const [ended, setEnded] = useState(false)
  // on a narrow phone the round buttons give way while a card's own button is under them
  const [crowded, setCrowded] = useState(false)
  const [topped, setTopped] = useState(false) // the same for the district buttons under the header
  useEffect(() => {
    if (!road) { setClear(true); setEnded(false); setCrowded(false); setTopped(false); return }
    let frame = 0
    const check = () => {
      frame = 0
      const line = innerHeight * 0.5
      const foot = document.querySelector('footer')?.getBoundingClientRect().top ?? Infinity
      setEnded(foot < innerHeight - 90)
      // each card is measured once a frame, then asked three questions
      const cards = Array.from(document.querySelectorAll('main .scene-column > div, main .scene-beat > div'), (e) => e.getBoundingClientRect())
      const across = (from: number, to: number) => cards.some((r) => r.bottom > from && r.top < to)
      setClear(!upright() || !across(line, innerHeight - 40))
      setCrowded(across(innerHeight - 64, innerHeight - 16))
      setTopped(across(68, 116))
    }
    const ask = () => { if (!frame) frame = requestAnimationFrame(check) }
    check()
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask)
    return () => { cancelAnimationFrame(frame); removeEventListener('scroll', ask); removeEventListener('resize', ask) }
  }, [road])
  // a phone with the stills: the film button steps aside while a card's own button or field is under it
  useEffect(() => {
    if (!stills) return
    let frame = 0
    const check = () => {
      frame = 0
      // the buttons themselves: on a phone their container is as wide as the screen
      const own = Array.from(document.querySelectorAll('[data-testid=film-controls] > *'), (e) => e.getBoundingClientRect())
      setCrowded(Array.from(document.querySelectorAll('main :is(a, button, input, select)'), (e) => e.getBoundingClientRect())
        .some((r) => r.width > 0 && own.some((o) => r.right > o.left && r.left < o.right && r.bottom > o.top && r.top < o.bottom)))
    }
    const ask = () => { if (!frame) frame = requestAnimationFrame(check) }
    check()
    // the cards arrive after the first paint: a page that grows is checked again without waiting for a scroll
    const grown = new ResizeObserver(ask)
    grown.observe(document.body)
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask)
    return () => { grown.disconnect(); cancelAnimationFrame(frame); removeEventListener('scroll', ask); removeEventListener('resize', ask); setCrowded(false) }
  }, [stills])
  const words = `transition-opacity duration-300 ${clear && !ended ? '' : 'pointer-events-none invisible opacity-0'}`

  useEffect(() => () => { if (src) URL.revokeObjectURL(src) }, [src])

  // Ease the film towards the scene that matches the scroll position.
  useEffect(() => {
    const v = video.current
    if (!v || !src || watching || road || calm() || !filmNeeded) return
    let frame = 0
    let shown = v.currentTime
    const anchors = (): Anchor[] => {
      const page = document.documentElement.scrollHeight
      const footer = document.querySelector('footer')
      // where the content starts: under the header, or under the frame pinned at the top of a tall screen
      const below = pinRef.current && upright() && stage.current ? stage.current.getBoundingClientRect().bottom : 60
      const end = { at: scrubLength(footer ? footer.getBoundingClientRect().top + scrollY : page, page, innerHeight), time: SCRUB_END }
      const marks = [...document.querySelectorAll<HTMLElement>('[data-film]')]
        .map((m) => ({ at: Math.max(0, m.getBoundingClientRect().top + scrollY - below), time: Number(m.dataset.film) }))
      return marks.length ? [...marks, end] : [{ at: 0, time: SCRUB_START }, end]
    }
    let before = 0
    const step = (now: number) => {
      // eased by elapsed time: a slow device arrives just as soon, in fewer steps
      const passed = before ? Math.min(250, now - before) : 16.7
      before = now
      const follow = 1 - Math.exp(-passed / 75)
      const marks = anchors()
      const goal = timeAt(scrollY, marks)
      shown += (goal - shown) * follow
      if (Math.abs(goal - shown) < 0.02) shown = goal
      if (!threeD) v.style.transform = pinRef.current ? '' : `scale(${1 + (filmCamera(v.currentTime).travel ?? 0)})`
      if (!v.seeking && Math.abs(v.currentTime - shown) > 0.02) v.currentTime = shown
      frame = shown === goal && !v.seeking && Math.abs(v.currentTime - goal) <= 0.02 ? 0 : requestAnimationFrame(step)
      if (!frame) before = 0
    }
    const wake = () => { if (!frame) frame = requestAnimationFrame(step) }
    const resized = new ResizeObserver(wake) // page changes alter the scroll length
    resized.observe(document.body)
    addEventListener('scroll', wake, { passive: true })
    addEventListener('resize', wake)
    v.addEventListener('loadeddata', wake)
    wake()
    return () => {
      cancelAnimationFrame(frame); resized.disconnect(); v.style.transform = ''
      removeEventListener('scroll', wake); removeEventListener('resize', wake); v.removeEventListener('loadeddata', wake)
    }
  }, [src, watching, threeD, road, filmNeeded])

  // Nothing moves until the visitor does, so setting up 3D waits for that and stays out of page load.
  useEffect(() => {
    if (!threeD || awake) return
    const events = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'scroll', 'keydown']
    const wake = () => setAwake(true)
    events.forEach((name) => addEventListener(name, wake, { passive: true }))
    // the road starts on its own a moment after the page has loaded, so its scenes are built while the visitor reads
    // the first screen and not in the middle of the first scroll
    let timer = 0
    if (road) {
      const start = () => { timer = window.setTimeout(wake, 1500) }
      if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true })
    }
    return () => { events.forEach((name) => removeEventListener(name, wake)); clearTimeout(timer) }
  }, [threeD, awake, road])

  // Draw the current frame in 3D, with the viewpoint following the shot, the scroll and the pointer.
  useEffect(() => {
    const v = video.current, c = canvas.current
    if (!threeD || !src || !v || !c || road || !filmNeeded || !(awake || watching)) return
    const phone = small()
    const weak = softwareGraphics()
    // without a graphics chip: a coarse mesh, fewer pixels and solid panels instead of blurred glass
    if (weak) c.closest('.site')?.setAttribute('data-plain', '')
    let limit = weak ? 720 : phone ? 1100 : 1920 // the film is 1920 wide: more pixels add no detail
    const film = createFilm3D(c, v, { columns: weak ? 160 : phone ? 320 : 720, maxWidth: limit, particles: phone ? { rain: 300, dust: 130 } : {} })
    if (!film) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const touch = matchMedia('(pointer: coarse)').matches
    const aim = { x: 0, y: 0 }, eye = { x: 0, y: 0 }
    let frame = 0, fresh = true, first = true, last = performance.now(), drawnView = '', draws = 0, slow = 0, drawnAt = 0
    const move = (e: PointerEvent) => { aim.x = e.clientX / innerWidth - 0.5; aim.y = e.clientY / innerHeight - 0.5 }
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return
      aim.x = Math.max(-0.5, Math.min(0.5, e.gamma / 40)); aim.y = Math.max(-0.5, Math.min(0.5, (e.beta - 45) / 50))
    }
    // Safari says "seeked" before it has a picture to hand over: the first upload can be black and, with the
    // film paused, nothing would ask again. So for a moment after every jump the picture is taken again, and
    // again whenever a picture is really shown (where the browser says so).
    let keepAsking = 0, shownCall = 0
    const changed = () => { fresh = true; keepAsking = performance.now() + 1200 }
    // WebKit can leave a film that has never played with its size known but no picture held, until it is moved
    let nudged = performance.now()
    const nudge = (now: number) => { if (v.readyState === 1 && !v.seeking && now - nudged > 1000) { nudged = now; v.currentTime += 0.001 } }
    const events = ['loadeddata', 'seeked', 'timeupdate', 'play', 'pause']
    events.forEach((name) => v.addEventListener(name, changed))
    const onShown = () => { fresh = true; keepAsking = Math.max(keepAsking, performance.now() + 300); shownCall = v.requestVideoFrameCallback(onShown) }
    if ('requestVideoFrameCallback' in v) shownCall = v.requestVideoFrameCallback(onShown)
    if (!still) { addEventListener('pointermove', move, { passive: true }); addEventListener('deviceorientation', tilt) }
    const render = (now: number) => {
      frame = requestAnimationFrame(render)
      if (now < keepAsking) fresh = true
      const newPicture = fresh || !v.paused
      if (newPicture) { if (!film.upload()) return nudge(now); fresh = v.seeking }
      const shot = still ? { x: 0, y: 0, dolly: 0, still: false, dof: 0 } : filmCamera(v.currentTime)
      const ending = v.currentTime >= TITLE_FROM
      // eased by time, not by frame count, so slow devices feel the same
      const follow = 1 - Math.exp(-(now - last) / 220)
      last = now
      for (const k of ['x', 'y'] as const) eye[k] = Math.abs(aim[k] - eye[k]) < 0.002 ? aim[k] : eye[k] + (aim[k] - eye[k]) * follow
      const sway = touch ? Math.sin(now / 1700) * 0.026 : 0
      const weight = still || ending ? 0 : 1
      const within = (value: number, most: number) => Math.max(-most, Math.min(most, value))
      const tall = innerWidth / innerHeight < 1.5
      const view: View = {
        x: within(shot.x + (eye.x * 0.1 + sway) * weight, 0.095),
        y: within(shot.y + eye.y * 0.055 * weight, 0.055),
        dolly: shot.dolly * 0.6 + (shot.travel ?? 0) * 0.3 * weight,
        travel: (shot.travel ?? 0) * weight * (watchingRef.current ? 0.5 : 1),
        still: shot.still,
        dof: shot.dof,
        // the end card answers the pointer by turning
        tilt: ending && !still ? [(shot.tilt?.[0] ?? 0) + eye.x * 0.14, (shot.tilt?.[1] ?? 0) + eye.y * 0.08] : undefined,
        fit: watchingRef.current || (ending && tall) ? 'contain' : 'cover',
        // behind other pages the film is only a backdrop: no lettering running through their content
        captions: !!pinRef.current || watchingRef.current,
      }
      // The home page shows the whole frame: the camera barely moves, so nothing at the edges is lost.
      // On a tall screen the frame is small and rests completely.
      if (pinRef.current && !watchingRef.current) {
        const move = upright() ? 0 : 1
        Object.assign(view, { x: view.x * 0.2 * move, y: view.y * 0.2 * move, dolly: view.dolly * 0.2 * move, travel: (view.travel ?? 0) * 0.4 * move, tilt: undefined, fit: 'contain' })
      }
      if (airRef.current && !still) {
        const air = atmosphereAt(v.currentTime)
        if (air.rain || air.dust || air.glows.length) view.air = { ...air, time: now / 1000 }
      }
      // nothing new to show: leave the last picture up and spare the battery
      const key = `${view.still} ${view.x.toFixed(5)} ${view.y.toFixed(5)} ${view.dolly.toFixed(5)} ${view.travel?.toFixed(5)} ${view.tilt?.map((n) => n.toFixed(5))} ${view.fit} ${view.captions} ${!!view.air} ${c.clientWidth}x${c.clientHeight}`
      if (!newPicture && key === drawnView && !(view.air && now - drawnAt > 30)) return // weather alone: 30 a second
      drawnView = key
      drawnAt = now
      film.draw(view)
      // Slower graphics: drop the weather first, then draw fewer pixels. Timed now and then, from the
      // drawing itself, so a throttled window or low-power mode is not mistaken for a slow device.
      if (++draws === 4 || draws % 20 === 0) {
        const cost = film.cost()
        slow = cost > 24 ? slow + 1 : 0
        if (slow >= 2 || cost > 90) {
          if (airRef.current) { airRef.current = false; setAirOn(false) } // not saved: the visitor can switch it back
          else if (limit > 640) { limit = Math.round(limit * (cost > 90 ? 0.5 : 0.75)); film.limit(limit) }
          slow = 0
        }
      }
      if (first) { first = false; setDrawn(true) }
    }
    frame = requestAnimationFrame(render)
    return () => {
      cancelAnimationFrame(frame)
      events.forEach((name) => v.removeEventListener(name, changed))
      if (shownCall) v.cancelVideoFrameCallback(shownCall)
      removeEventListener('pointermove', move); removeEventListener('deviceorientation', tilt)
      film.dispose()
    }
  }, [src, threeD, road, filmNeeded, awake || watching]) // eslint-disable-line react-hooks/exhaustive-deps

  // iOS only paints seeked frames after the video has played once.
  const prime = () => {
    const v = video.current!
    if (watchingRef.current) { v.currentTime = 0; v.play().catch(() => {}); return }
    v.play().then(() => { if (!watchingRef.current) v.pause() }).catch(() => {})
  }

  const watch = (on: boolean) => {
    setWatching(on)
    setMuted(false)
    const v = video.current!
    v.muted = !on
    if (!on) return v.pause()
    if (!src) return load()
    v.currentTime = 0
    v.play().catch(() => {})
  }
  const toggleAir = () => {
    try { localStorage.setItem('kp-air', airOn ? 'off' : 'on') } catch { /* private mode */ }
    setAirOn(!airOn)
  }
  const toggleSound = () => { const v = video.current!; v.muted = !muted; setMuted(!muted) }

  useEffect(() => {
    if (!watching) return
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setWatching(false)
      if (video.current) { video.current.muted = true; video.current.pause() }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [watching, setWatching])

  const cue = cueAt(time)
  const btn = 'press glass flex h-12 min-w-12 items-center justify-center gap-2 rounded-full px-3 text-subhead font-semibold text-label shadow-float'
  return (
    <>
      <div ref={stage} data-testid="film-stage" className={`film-stage fixed inset-0 -z-10 overflow-hidden bg-black ${pin && !watching ? 'pinned' : ''} ${road ? 'road' : ''} ${stills ? 'stills' : ''}`} aria-hidden>
        {/* with 3D the video only feeds the canvas, so it is invisible */}
        <video ref={video} src={src} poster={threeD ? undefined : '/media/poster.webp'} muted playsInline preload="auto" data-testid="film"
          onLoadedData={prime} onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} onSeeked={(e) => setTime(e.currentTarget.currentTime)}
          // edge to edge; on tall screens the end title is fitted so its lettering is not cut off
          className={`absolute inset-0 h-full w-full ${threeD ? 'opacity-0' : watching ? 'object-contain' : 'object-cover'} ${!threeD && time >= TITLE_FROM ? '[@media(max-aspect-ratio:3/2)]:object-contain' : ''}`} />
        {stills ? <Suspense fallback={null}><PhoneTheme scene={still} /></Suspense> : threeD && !(road ? roadDrawn : drawn) && <img src="/media/poster.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />}
        {threeD && !stills && <canvas ref={canvas} data-testid="film-3d" className={`absolute inset-0 h-full w-full ${drawn && !road ? '' : 'opacity-0'}`} />}
        {road && awake && (
          <Suspense fallback={null}>
            <HomeRoad light={!!light} rain={airOn} onGate={setPart} onScene={setScene} onDrawn={() => setRoadDrawn(true)} onFail={() => setRoadOK(false)} />
          </Suspense>
        )}
        <div className={`film-vignette absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_60%,rgba(0,0,0,.3))] ${watching ? 'opacity-40' : ''}`} />
        <div className={`film-veil absolute inset-0 bg-gradient-to-b from-black/45 via-black/25 to-black/60 transition-opacity duration-300 ${watching ? 'opacity-0' : 'opacity-100'}`} />
      </div>
      {road && roadDrawn && scene === 'specs' && !ended && <RegionPicker under={topped} />}
      {road && roadDrawn && DIALOGUE[scene] && (
        <div data-caption data-testid="scene-dialogue" aria-live="polite" className={`pointer-events-none fixed bottom-[232px] left-5 z-[1] max-w-[46ch] space-y-1.5 text-subhead leading-snug ${words}`}>
          {DIALOGUE[scene].map(([who, line]) => <p key={line} className="film-caption text-[#fff6dc]"><span className="mr-2 text-caption font-semibold uppercase tracking-[0.18em] text-[#ffd27a]">{who}</span>{line}</p>)}
        </div>
      )}
      {road && roadDrawn && (PURPOSES[scene] || SCENE_SERVICE[scene]) && (
        <div data-caption className={`fixed bottom-[100px] left-5 z-[1] max-w-[36ch] space-y-1 text-caption leading-snug ${words}`}>
          {PURPOSES[scene] && <p data-testid="scene-purpose" className="film-caption pointer-events-none text-[#f1e6c8]/80">{PURPOSES[scene]}</p>}
          {SCENE_SERVICE[scene] && (
            <p data-testid="scene-service" className="film-caption text-[#f1e6c8]/90">
              <Link to={SCENE_SERVICE[scene].to} className="font-semibold text-[#ffd27a] hover:underline">{SCENE_SERVICE[scene].name}</Link>
              <span className="ml-1.5 text-caption font-semibold uppercase tracking-[0.14em] text-[#f1e6c8]/60">{SCENE_SERVICE[scene].live ? 'Live' : 'Coming soon'}</span>
              <span className="block">{SCENE_SERVICE[scene].line}</span>
            </p>
          )}
        </div>
      )}
      {road && awake && !roadDrawn && <p data-testid="road-loading" aria-hidden className="film-caption pointer-events-none fixed bottom-[72px] left-5 z-[1] animate-pulse text-subhead font-semibold tracking-[.22em] text-[#f1e6c8]">BUILDING THE NIGHT ROAD…</p>}
      {road && roadDrawn && CAPTIONS[scene] && <p data-caption data-testid="scene-caption" className={`film-caption pointer-events-none fixed bottom-[72px] left-5 z-[1] text-subhead font-semibold tracking-[.22em] text-[#f1e6c8] ${words}`}>{CAPTIONS[scene]}</p>}
      {road && roadDrawn && (
        <nav aria-label="Parts of the page" className={`road-dots fixed right-4 top-1/2 z-30 flex -translate-y-1/2 flex-col max-sm:right-0 ${ended ? 'invisible' : ''}`}>
          {PARTS.map((name, i) => (
            <button key={name} type="button" aria-label={`Go to: ${name}`} aria-current={i === part ? 'step' : undefined} title={name} className="grid h-7 w-7 place-items-center max-sm:w-4"
              onClick={() => { const to = document.querySelectorAll('main [data-film]')[i]; if (to) scrollTo({ top: to.getBoundingClientRect().top + scrollY - 60, behavior: 'smooth' }) }}>
              <span className={`block rounded-full shadow-float ${i === part ? 'h-2.5 w-2.5 bg-blue' : 'h-2 w-2 bg-white/60'}`} />
            </button>
          ))}
        </nav>
      )}
      {cue && (pin || watching) && !road && !stills && (
        <p data-testid="subtitle" lang="ta-Latn"
          className={`film-cue ${pin && !watching ? 'pinned' : ''} pointer-events-none fixed left-1/2 z-40 w-max max-w-[92vw] -translate-x-1/2 rounded-card bg-black/90 px-5 py-2 text-center ${watching ? 'bottom-24' : 'top-[calc(76px+env(safe-area-inset-top))]'}`}>
          <span className="block text-title2 text-[#FFD46B]">{cue.ta}</span>
          <span lang="en" className="block text-body italic text-white">{cue.en}</span>
        </p>
      )}
      <div data-testid="film-controls" className={`film-controls ${pin && !watching ? 'pinned' : ''} fixed bottom-[calc(16px+env(safe-area-inset-bottom))] right-4 z-40 flex items-center gap-2 ${crowded && !watching ? 'max-sm:invisible' : ''}`}>
        {far && !watching && (
          <button type="button" className={`${btn} ${pin ? 'portrait:hidden' : ''}`} aria-label="Back to top" onClick={() => scrollTo({ top: 0, behavior: calm() ? 'instant' : 'smooth' })}>
            <ArrowUp size={20} strokeWidth={1.75} aria-hidden />
          </button>
        )}
        {loading && <span role="status" className={btn}>Loading film…</span>}
        {(pin || watching) && threeD && !calmPage && !stills && (
          <button type="button" className={`${btn} ${airOn ? '' : 'opacity-70'}`} onClick={toggleAir} aria-pressed={airOn} aria-label="Rain and light effects">
            <CloudRain size={20} strokeWidth={1.75} className={airOn ? 'text-[var(--blue-text)]' : ''} aria-hidden />
          </button>
        )}
        {watching && <button type="button" className={btn} onClick={toggleSound} aria-label={muted ? 'Turn sound on' : 'Turn sound off'}>{muted ? <VolumeX size={20} strokeWidth={1.75} /> : <Volume2 size={20} strokeWidth={1.75} />}</button>}
        {/* the film belongs to the home page: on the inner pages this button only covered their cards */}
        {(pin || watching) && (
          <button type="button" className={btn} onClick={() => watch(!watching)} aria-label={watching ? 'Back to site' : 'Watch the film'}>
            {watching ? <X size={20} strokeWidth={1.75} /> : <><Film size={20} strokeWidth={1.75} aria-hidden /><span className="sm:hidden">Film</span><span className="hidden sm:inline">Watch the film</span></>}
          </button>
        )}
      </div>
    </>
  )
}
