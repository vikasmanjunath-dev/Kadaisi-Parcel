import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { createWorld, type World as Scene3D } from '../world/scene'
import { STATIONS, progressForScroll, stationAt } from '../world/path'
import { buttonClass } from '../components/ui'

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export default function World() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const orbit = useRef({ yaw: 0, pitch: 0 })
  const drag = useRef<{ x: number; y: number } | null>(null)
  const wanted = useRef<number | null>(null) // the scene last asked for, so quick presses add up
  const [station, setStation] = useState(0)
  const [failed, setFailed] = useState(false)
  const [turned, setTurned] = useState(false)

  useEffect(() => {
    document.title = '3D world · Kadaisi Parcel'
    const c = canvas.current!
    let stop = () => {}
    // let the words appear first; setting up the scene takes a moment
    const wait = window.setTimeout(() => {
      const phone = matchMedia('(max-width: 900px)').matches
      const still = reduced()
      let world: Scene3D
      try { world = createWorld(c, { shadows: !phone, drops: phone ? 400 : 900 }) } catch { setFailed(true); return }
      const max = () => document.documentElement.scrollHeight - innerHeight
      let progress = progressForScroll(scrollY, max()), frame = 0, current = -1, last = performance.now(), clock = 0
      const size = () => world.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, phone ? 1.4 : 1.7))
      size()
      addEventListener('resize', size)
      const loop = (now: number) => {
        frame = requestAnimationFrame(loop)
        const dt = Math.min(0.05, (now - last) / 1000)
        last = now
        if (!still) clock += dt
        const goal = progressForScroll(scrollY, max())
        progress = still ? goal : progress + (goal - progress) * Math.min(1, dt * 5)
        const at = stationAt(progress)
        if (at !== current) {
          current = at
          setStation(at)
          orbit.current = { yaw: 0, pitch: 0 } // each new scene starts from the film's viewpoint
          setTurned(false)
        }
        world.render(still ? stationAt(progress) : progress, orbit.current, clock)
      }
      frame = requestAnimationFrame(loop)
      stop = () => { cancelAnimationFrame(frame); removeEventListener('resize', size); world.dispose() }
    }, 60)
    return () => { clearTimeout(wait); stop() }
  }, [])

  const go = useCallback((delta: number) => {
    const from = wanted.current ?? stationAt(progressForScroll(scrollY, document.documentElement.scrollHeight - innerHeight))
    const next = Math.max(0, Math.min(STATIONS.length - 1, from + delta))
    wanted.current = next
    const max = document.documentElement.scrollHeight - innerHeight
    scrollTo({ top: (next / (STATIONS.length - 1)) * max, behavior: reduced() ? 'instant' : 'smooth' })
  }, [])

  // scrolling by hand starts again from wherever the visitor ends up
  useEffect(() => {
    const forget = () => { wanted.current = null }
    addEventListener('wheel', forget, { passive: true }); addEventListener('touchstart', forget, { passive: true })
    return () => { removeEventListener('wheel', forget); removeEventListener('touchstart', forget) }
  }, [])

  const turn = useCallback((yaw: number, pitch: number) => {
    const o = orbit.current
    orbit.current = { yaw: Math.max(-1.35, Math.min(1.35, o.yaw + yaw)), pitch: Math.max(-0.2, Math.min(0.75, o.pitch + pitch)) }
    setTurned(true)
  }, [])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (['ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); go(1) }
      else if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); go(-1) }
      else if (e.key === 'ArrowLeft') turn(0.15, 0)
      else if (e.key === 'ArrowRight') turn(-0.15, 0)
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [go, turn])

  const down = (e: ReactPointerEvent) => { drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId) }
  const move = (e: ReactPointerEvent) => {
    if (!drag.current) return
    turn((drag.current.x - e.clientX) * 0.005, e.pointerType === 'mouse' ? (e.clientY - drag.current.y) * 0.004 : 0)
    drag.current = { x: e.clientX, y: e.clientY }
  }
  const up = () => { drag.current = null }
  const s = STATIONS[station]
  const round = 'press grid h-12 w-12 place-items-center rounded-full bg-black/80 text-white shadow-float disabled:opacity-40'

  return (
    <div className="force-dark bg-black" data-station={s.id} style={{ height: `${STATIONS.length * 90}svh` }}>
      {/* vertical swipes scroll the story; sideways drags turn the camera */}
      <canvas ref={canvas} data-testid="world" aria-hidden onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        className="fixed inset-0 h-full w-full cursor-grab touch-pan-y active:cursor-grabbing" />
      <header className="pointer-events-none fixed inset-x-0 top-0 z-10 flex items-center justify-between gap-3 p-3 pt-[calc(12px+env(safe-area-inset-top))]">
        <h1 className="whitespace-nowrap rounded-full bg-black/80 px-3 py-2 text-headline text-white max-[359px]:sr-only">3D world</h1>
        <nav aria-label="Leave the 3D world" className="pointer-events-auto ml-auto flex gap-2">
          <Link to="/?watch" className={`${buttonClass('secondary', true)} !h-11 whitespace-nowrap !bg-black/80`}>Watch the film</Link>
          <Link to="/" className={`${buttonClass('primary', true)} !h-11`}>Website</Link>
        </nav>
      </header>
      <main className="pointer-events-none fixed inset-x-0 bottom-0 z-10 mx-auto flex max-w-[720px] flex-col gap-3 p-3 pb-[calc(12px+env(safe-area-inset-bottom))]">
        {failed ? (
          <p role="alert" className="pointer-events-auto rounded-card bg-black/90 p-5 text-body text-white">This device cannot draw the 3D world. <Link to="/?watch" className="underline">Watch the film instead.</Link></p>
        ) : (
          <>
            <section aria-live="polite" className="pointer-events-auto rounded-card bg-black/80 p-4 text-white sm:p-5">
              <p className="text-footnote font-bold uppercase tracking-widest text-[var(--orange-text)]">{s.time} · {station + 1} of {STATIONS.length}</p>
              <h2 className="text-title1 sm:text-large">{s.title}</h2>
              <p className="text-body text-label-2">{s.text}</p>
              {s.line && <p className="mt-1"><span lang="ta-Latn" className="text-headline text-[#FFD46B]">{s.line.ta}</span> <span className="text-subhead italic">{s.line.en}</span></p>}
              {station === STATIONS.length - 1 && <Link to="/signup" className={`${buttonClass()} mt-3`}>Send your parcel</Link>}
            </section>
            <div className="pointer-events-auto flex items-center justify-between gap-2">
              <button type="button" className={round} onClick={() => go(-1)} disabled={station === 0} aria-label="Previous scene"><ChevronLeft aria-hidden /></button>
              <p className="rounded-full bg-black/80 px-4 py-2 text-center text-footnote text-white">Scroll to travel · drag to look around</p>
              {turned && <button type="button" className={round} onClick={() => { orbit.current = { yaw: 0, pitch: 0 }; setTurned(false) }} aria-label="Reset view"><RotateCcw size={20} aria-hidden /></button>}
              <button type="button" className={round} onClick={() => go(1)} disabled={station === STATIONS.length - 1} aria-label="Next scene"><ChevronRight aria-hidden /></button>
            </div>
          </>
        )}
        <ol className="sr-only" aria-label="The whole story">{STATIONS.map((x) => <li key={x.id}>{x.time}: {x.title}. {x.text}</li>)}</ol>
      </main>
    </div>
  )
}
