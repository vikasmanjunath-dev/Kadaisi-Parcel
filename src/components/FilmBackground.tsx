import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowUp, CloudRain, Film, Volume2, VolumeX, X } from 'lucide-react'
import { SCRUB_END, SCRUB_START, TITLE_FROM, cueAt, scrubLength, timeAt, type Anchor } from '../content/film'
import { filmCamera } from '../content/camera'
import { atmosphereAt } from '../content/atmosphere'
import { createFilm3D, supports3D, type View, softwareGraphics } from '../lib/film3d'

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches || !!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData
const small = () => matchMedia('(max-width: 900px)').matches
// the 3D files carry depth and a background layer under the picture; the plain ones are for browsers without WebGL
// the full picture is about 22 MB: on a slow connection (where the browser says) send the 9 MB one
const slowLink = () => ((navigator as { connection?: { downlink?: number } }).connection?.downlink ?? 10) < 8
// in portrait the home page pins the whole frame at the top, so nothing may crop it
const upright = () => matchMedia('(orientation: portrait)').matches
const file = (threeD: boolean) => `/media/${threeD ? 'film3d-layers' : 'film'}-${small() || slowLink() ? 'small' : 'wide'}.mp4`

/**
 * The film, in 3D, fills the screen edge to edge and scrolling moves through it, scene by scene.
 * "Watch the film" plays it normally with sound. Under reduced motion or data saver
 * only the poster shows until the visitor asks to watch.
 */
export default function FilmBackground({ watching, setWatching, pin }: { watching: boolean; setWatching: (v: boolean) => void ; pin?: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [threeD] = useState(supports3D)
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
  const pan = useRef(0) // framing for the scene in view (see data-pan and data-frame on the home page)
  const framing = useRef(0)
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
      // where the content starts: under the header, or under the pinned frame
      const below = pinRef.current && upright() && stage.current ? stage.current.getBoundingClientRect().bottom : 60
      const end = { at: scrubLength(footer ? footer.getBoundingClientRect().top + scrollY : page, page, innerHeight), time: SCRUB_END }
      const marks = [...document.querySelectorAll<HTMLElement>('[data-film]')]
        .map((m) => ({ at: Math.max(0, m.getBoundingClientRect().top + scrollY - below), time: Number(m.dataset.film), pan: Number(m.dataset.pan ?? 0), frame: Number(m.dataset.frame ?? 0) }))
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
      const along = (key: 'pan' | 'frame') => timeAt(scrollY, marks.map((m) => ({ at: m.at, time: key in m ? Number((m as unknown as Record<string, number>)[key]) : 0 })))
      pan.current = along('pan')
      framing.current = along('frame')
      shown += (goal - shown) * follow
      if (Math.abs(goal - shown) < 0.02) shown = goal
      if (!threeD) v.style.transform = pinRef.current && upright() ? '' : `scale(${1 + (filmCamera(v.currentTime).travel ?? 0)})`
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
        dolly: shot.dolly * 0.6 + (shot.travel ?? 0) * 0.3 * weight,
        travel: (shot.travel ?? 0) * weight * (watchingRef.current ? 0.5 : 1),
        still: shot.still,
        pan: watchingRef.current ? 0 : pan.current,
        // the light theme relights the picture; "Watch in 3D" always shows the film as made
        grade: !watchingRef.current && !!c.closest('.force-light'),
        dof: shot.dof,
        // the end card answers the pointer by turning
        tilt: ending && !still ? [(shot.tilt?.[0] ?? 0) + eye.x * 0.14, (shot.tilt?.[1] ?? 0) + eye.y * 0.08] : undefined,
        fit: watchingRef.current || (ending && tall) ? 'contain' : 'cover',
      }
      // all or nothing, like a cut: a half-shrunk picture showed a hard edge beside it
      const framed = pinRef.current && !watchingRef.current && !upright() && framing.current > 0.55 ? 1 : 0
      if (framed > 0) {
        const still_ = 1 - framed // the framed picture rests: no sway or travel, so nothing is cut
        Object.assign(view, { x: view.x * still_, y: view.y * still_, dolly: view.dolly * still_, travel: (view.travel ?? 0) * still_, frame: { amount: framed, share: Math.max(0.45, 1 - 440 / innerWidth) } })
      }
      if (pinRef.current && !watchingRef.current && upright()) Object.assign(view, { x: 0, y: 0, dolly: 0, travel: 0, pan: 0, tilt: undefined, fit: 'contain' })
      if (airRef.current && !still) {
        const air = atmosphereAt(v.currentTime)
        if (air.rain || air.dust || air.glows.length) view.air = { ...air, time: now / 1000 }
      }
      // nothing new to show: leave the last picture up and spare the battery
      const key = `${view.still} ${view.x.toFixed(5)} ${view.y.toFixed(5)} ${view.dolly.toFixed(5)} ${view.travel?.toFixed(5)} ${view.tilt?.map((n) => n.toFixed(5))} ${view.fit} ${view.pan?.toFixed(4)} ${view.frame?.amount.toFixed(4)} ${view.grade} ${!!view.air} ${c.clientWidth}x${c.clientHeight}`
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
      <div ref={stage} data-testid="film-stage" className={`film-stage fixed inset-0 -z-10 overflow-hidden bg-black ${pin && !watching ? 'pinned' : ''}`} aria-hidden>
        {/* with 3D the video only feeds the canvas, so it is invisible */}
        <video ref={video} src={src} poster={threeD ? undefined : '/media/poster.webp'} muted playsInline preload="auto" data-testid="film"
          onLoadedData={prime} onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)} onSeeked={(e) => setTime(e.currentTarget.currentTime)}
          // edge to edge; on tall screens the end title is fitted so its lettering is not cut off
          className={`absolute inset-0 h-full w-full ${threeD ? 'opacity-0' : watching ? 'object-contain' : 'object-cover'} ${!threeD && time >= TITLE_FROM ? '[@media(max-aspect-ratio:3/2)]:object-contain' : ''}`} />
        {threeD && !drawn && <img src="/media/poster.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />}
        {threeD && <canvas ref={canvas} data-testid="film-3d" className={`absolute inset-0 h-full w-full ${drawn ? '' : 'opacity-0'}`} />}
        <div className={`film-vignette absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_60%,rgba(0,0,0,.3))] ${watching ? 'opacity-40' : ''}`} />
        <div className={`film-veil absolute inset-0 bg-gradient-to-b from-black/45 via-black/25 to-black/60 transition-opacity duration-300 ${watching ? 'opacity-0' : 'opacity-100'}`} />
      </div>
      {cue && (
        <p data-testid="subtitle" lang="ta-Latn"
          className={`film-cue ${pin && !watching ? 'pinned' : ''} pointer-events-none fixed left-1/2 z-40 w-max max-w-[92vw] -translate-x-1/2 rounded-card bg-black/90 px-5 py-2 text-center ${watching ? 'bottom-24' : 'top-[calc(76px+env(safe-area-inset-top))]'}`}>
          <span className="block text-title2 text-[#FFD46B]">{cue.ta}</span>
          <span lang="en" className="block text-body italic text-white">{cue.en}</span>
        </p>
      )}
      <div data-testid="film-controls" className={`film-controls ${pin && !watching ? 'pinned' : ''} fixed bottom-[calc(16px+env(safe-area-inset-bottom))] right-4 z-40 flex items-center gap-2`}>
        {far && !watching && (
          <button type="button" className={`${btn} ${pin ? 'portrait:hidden' : ''}`} aria-label="Back to top" onClick={() => scrollTo({ top: 0, behavior: calm() ? 'instant' : 'smooth' })}>
            <ArrowUp size={20} strokeWidth={1.75} aria-hidden />
          </button>
        )}
        {loading && <span role="status" className={btn}>Loading film…</span>}
        {threeD && !calmPage && (
          <button type="button" className={`${btn} ${airOn ? '' : 'opacity-70'}`} onClick={toggleAir} aria-pressed={airOn} aria-label="Rain and light effects">
            <CloudRain size={20} strokeWidth={1.75} className={airOn ? 'text-[var(--blue-text)]' : ''} aria-hidden />
          </button>
        )}
        {watching && <button type="button" className={btn} onClick={toggleSound} aria-label={muted ? 'Turn sound on' : 'Turn sound off'}>{muted ? <VolumeX size={20} strokeWidth={1.75} /> : <Volume2 size={20} strokeWidth={1.75} />}</button>}
        <button type="button" className={btn} onClick={() => watch(!watching)} aria-label={watching ? 'Back to site' : 'Watch the film'}>
          {watching ? <X size={20} strokeWidth={1.75} /> : <><Film size={20} strokeWidth={1.75} aria-hidden /><span className="sm:hidden">Film</span><span className="hidden sm:inline">Watch the film</span></>}
        </button>
      </div>
    </>
  )
}
