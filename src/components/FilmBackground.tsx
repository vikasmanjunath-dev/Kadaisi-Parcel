import { useCallback, useEffect, useRef, useState } from 'react'
import { CloudRain, Film, Volume2, VolumeX, X } from 'lucide-react'
import { SCRUB_END, SCRUB_START, TITLE_FROM, cueAt, pushAt, scrubLength, timeAt, type Anchor } from '../content/film'
import { filmCamera } from '../content/camera'
import { atmosphereAt } from '../content/atmosphere'
import { createFilm3D, supports3D, type View } from '../lib/film3d'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData
const small = () => matchMedia('(max-width: 900px)').matches
// the 3D files carry depth and a background layer under the picture; the plain ones are for browsers without WebGL
const file = (threeD: boolean) => `/media/${threeD ? 'film3d-layers' : 'film'}-${small() ? 'small' : 'wide'}.mp4`

/**
 * The film, in 3D, fills the screen edge to edge and scrolling moves through it, scene by scene.
 * "Watch the film" plays it normally with sound. Under reduced motion or data saver
 * only the poster shows until the visitor asks to watch.
 */
export default function FilmBackground({ watching, setWatching }: { watching: boolean; setWatching: (v: boolean) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const push = useRef(0)
  const [threeD] = useState(supports3D)
  const [drawn, setDrawn] = useState(false)
  const [awake, setAwake] = useState(false)
  const [calmPage] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [airOn, setAirOn] = useState(() => { try { return localStorage.getItem('kp-air') !== 'off' } catch { return true } })
  const airRef = useRef(airOn)
  airRef.current = airOn
  const [src, setSrc] = useState<string>()
  const [loading, setLoading] = useState(false)
  const [muted, setMuted] = useState(watching) // opened straight into the film: no sound until asked
  const [time, setTime] = useState(0)
  const watchingRef = useRef(watching)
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
    if (calm()) return
    let t: number
    const start = () => { t = window.setTimeout(load, 600) }
    if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true })
    return () => { removeEventListener('load', start); clearTimeout(t) }
  }, [load])

  useEffect(() => () => { if (src) URL.revokeObjectURL(src) }, [src])

  // Ease the film towards the scene that matches the scroll position.
  useEffect(() => {
    const v = video.current
    if (!v || !src || watching || calm()) return
    let frame = 0
    let shown = v.currentTime
    const anchors = (): Anchor[] => {
      const page = document.documentElement.scrollHeight
      const footer = document.querySelector('footer')
      const end = { at: scrubLength(footer ? footer.getBoundingClientRect().top + scrollY : page, page, innerHeight), time: SCRUB_END }
      const marks = [...document.querySelectorAll<HTMLElement>('[data-film]')]
        .map((m) => ({ at: Math.max(0, m.getBoundingClientRect().top + scrollY - 60), time: Number(m.dataset.film) }))
      return marks.length ? [...marks, end] : [{ at: 0, time: SCRUB_START }, end]
    }
    let lean = 0, before = 0
    const step = (now: number) => {
      // eased by elapsed time: a slow device arrives just as soon, in fewer steps
      const passed = before ? Math.min(250, now - before) : 16.7
      before = now
      const follow = 1 - Math.exp(-passed / 75)
      const marks = anchors()
      const goal = timeAt(scrollY, marks)
      const reach = pushAt(scrollY, marks)
      shown += (goal - shown) * follow
      lean += (reach - lean) * follow * 0.75
      if (Math.abs(goal - shown) < 0.02) shown = goal
      if (Math.abs(reach - lean) < 0.005) lean = reach
      push.current = lean
      if (!threeD) v.style.transform = `scale(${1 + lean * 0.14})`
      if (!v.seeking && Math.abs(v.currentTime - shown) > 0.02) v.currentTime = shown
      frame = shown === goal && lean === reach && !v.seeking && Math.abs(v.currentTime - goal) <= 0.02 ? 0 : requestAnimationFrame(step)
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
      cancelAnimationFrame(frame); resized.disconnect(); v.style.transform = ''; push.current = 0
      removeEventListener('scroll', wake); removeEventListener('resize', wake); v.removeEventListener('loadeddata', wake)
    }
  }, [src, watching, threeD])

  // Nothing moves until the visitor does, so setting up 3D waits for that and stays out of page load.
  useEffect(() => {
    if (!threeD || awake) return
    const events = ['pointermove', 'pointerdown', 'touchstart', 'wheel', 'scroll', 'keydown']
    const wake = () => setAwake(true)
    events.forEach((name) => addEventListener(name, wake, { passive: true }))
    return () => events.forEach((name) => removeEventListener(name, wake))
  }, [threeD, awake])

  // Draw the current frame in 3D, with the viewpoint following the shot, the scroll and the pointer.
  useEffect(() => {
    const v = video.current, c = canvas.current
    if (!threeD || !src || !v || !c || !(awake || watching)) return
    const phone = small()
    let limit = phone ? 1100 : 1600
    const film = createFilm3D(c, v, { columns: phone ? 320 : 536, maxWidth: limit, particles: phone ? { rain: 300, dust: 130 } : {} })
    if (!film) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const touch = matchMedia('(pointer: coarse)').matches
    const aim = { x: 0, y: 0 }, eye = { x: 0, y: 0 }
    let frame = 0, fresh = true, first = true, last = performance.now(), drawnView = '', draws = 0, slow = 0, shared = '', drawnAt = 0, posedAt = 0
    const page = c.closest<HTMLElement>('.site')
    const move = (e: PointerEvent) => { aim.x = e.clientX / innerWidth - 0.5; aim.y = e.clientY / innerHeight - 0.5 }
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return
      aim.x = Math.max(-0.5, Math.min(0.5, e.gamma / 40)); aim.y = Math.max(-0.5, Math.min(0.5, (e.beta - 45) / 50))
    }
    const changed = () => { fresh = true }
    const events = ['loadeddata', 'seeked', 'timeupdate', 'play', 'pause']
    events.forEach((name) => v.addEventListener(name, changed))
    if (!still) { addEventListener('pointermove', move, { passive: true }); addEventListener('deviceorientation', tilt) }
    const render = (now: number) => {
      frame = requestAnimationFrame(render)
      const newPicture = fresh || !v.paused
      if (newPicture) { if (!film.upload()) return; fresh = v.seeking }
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
        dolly: shot.dolly + (watchingRef.current ? 0 : push.current * 0.13 * weight),
        still: shot.still,
        dof: shot.dof,
        // the end card answers the pointer by turning
        tilt: ending && !still ? [(shot.tilt?.[0] ?? 0) + eye.x * 0.14, (shot.tilt?.[1] ?? 0) + eye.y * 0.08] : undefined,
        fit: watchingRef.current || (ending && tall) ? 'contain' : 'cover',
      }
      // The website's text shares the film's space: panels on screen follow the same camera (see index.css).
      // Each panel is set on its own, a few times a second; restyling the whole page every frame is far too
      // slow. Phones skip it.
      if (!still && !phone && !watchingRef.current && now - posedAt > 66) {
        posedAt = now
        const pose = [shot.x + eye.x * 0.1 * weight, shot.y + eye.y * 0.055 * weight, view.dolly].map((n) => n.toFixed(3))
        const key = `${pose} ${Math.round(scrollY / 40)}`
        if (key !== shared) {
          shared = key
          const panels = [...(page?.querySelectorAll<HTMLElement>('main .glass, aside .glass') ?? [])]
          const onScreen = panels.filter((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight })
          for (const el of onScreen) { el.style.setProperty('--film-x', pose[0]); el.style.setProperty('--film-y', pose[1]); el.style.setProperty('--film-d', pose[2]) }
        }
      }
      if (airRef.current && !still) {
        const air = atmosphereAt(v.currentTime)
        if (air.rain || air.dust || air.glows.length) view.air = { ...air, time: now / 1000 }
      }
      // nothing new to show: leave the last picture up and spare the battery
      const key = `${view.still} ${view.x.toFixed(5)} ${view.y.toFixed(5)} ${view.dolly.toFixed(5)} ${view.tilt?.map((n) => n.toFixed(5))} ${view.fit} ${!!view.air} ${c.clientWidth}x${c.clientHeight}`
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
      removeEventListener('pointermove', move); removeEventListener('deviceorientation', tilt)
      for (const el of page?.querySelectorAll<HTMLElement>('.glass') ?? []) for (const name of ['--film-x', '--film-y', '--film-d']) el.style.removeProperty(name)
      film.dispose()
    }
  }, [src, threeD, awake || watching]) // eslint-disable-line react-hooks/exhaustive-deps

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
      <div className="fixed inset-0 -z-10 overflow-hidden bg-black" aria-hidden>
        {/* with 3D the video only feeds the canvas, so it is invisible */}
        <video ref={video} src={src} poster={threeD ? undefined : '/media/poster.webp'} muted playsInline preload="auto" data-testid="film"
          onLoadedData={prime} onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} onSeeked={(e) => setTime(e.currentTarget.currentTime)}
          // edge to edge; on tall screens the end title is fitted so its lettering is not cut off
          className={`absolute inset-0 h-full w-full ${threeD ? 'opacity-0' : watching ? 'object-contain' : 'object-cover'} ${!threeD && time >= TITLE_FROM ? '[@media(max-aspect-ratio:3/2)]:object-contain' : ''}`} />
        {threeD && !drawn && <img src="/media/poster.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />}
        {threeD && <canvas ref={canvas} data-testid="film-3d" className={`absolute inset-0 h-full w-full ${drawn ? '' : 'opacity-0'}`} />}
        <div className={`absolute inset-0 bg-gradient-to-b from-black/65 via-black/50 to-black/75 transition-opacity duration-300 ${watching ? 'opacity-0' : 'opacity-100'}`} />
      </div>
      {cue && (
        <p data-testid="subtitle" lang="ta-Latn"
          className={`pointer-events-none fixed left-1/2 z-40 w-max max-w-[92vw] -translate-x-1/2 rounded-card bg-black/90 px-5 py-2 text-center ${watching ? 'bottom-24' : 'top-[calc(76px+env(safe-area-inset-top))]'}`}>
          <span className="block text-title2 text-[#FFD46B]">{cue.ta}</span>
          <span lang="en" className="block text-body italic text-white">{cue.en}</span>
        </p>
      )}
      <div className="fixed bottom-[calc(16px+env(safe-area-inset-bottom))] right-4 z-40 flex items-center gap-2">
        {loading && <span role="status" className={btn}>Loading film…</span>}
        {threeD && !calmPage && (
          <button type="button" className={`${btn} ${airOn ? '' : 'opacity-70'}`} onClick={toggleAir} aria-pressed={airOn} aria-label="Rain and light effects">
            <CloudRain size={20} strokeWidth={1.75} className={airOn ? 'text-[var(--blue-text)]' : ''} aria-hidden />
          </button>
        )}
        {watching && <button type="button" className={btn} onClick={toggleSound} aria-label={muted ? 'Turn sound on' : 'Turn sound off'}>{muted ? <VolumeX size={20} strokeWidth={1.75} /> : <Volume2 size={20} strokeWidth={1.75} />}</button>}
        <button type="button" className={btn} onClick={() => watch(!watching)} aria-label={watching ? 'Back to site' : 'Watch in 3D'}>
          {watching ? <X size={20} strokeWidth={1.75} /> : <><Film size={20} strokeWidth={1.75} aria-hidden /><span className="sm:hidden">3D</span><span className="hidden sm:inline">Watch in 3D</span></>}
        </button>
      </div>
    </>
  )
}
