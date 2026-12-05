import { useEffect, useRef } from 'react'
import { SHOTS, flightAt, progressAt, sectionOf, shotPosition } from '../world/flight'
import { createRoad, type Road } from '../world/road'

type Props = { light: boolean; rain: boolean; onGate: (g: number) => void; onScene: (name: string) => void; onDrawn: () => void; onFail: () => void }

/** The home page's 3D world. Scrolling moves the camera from one staged shot of the story to the next. */
export default function HomeRoad(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef(props)
  latest.current = props

  useEffect(() => {
    const c = canvas.current!
    let road: Road
    const fail = (error: unknown) => { console.warn('3D road unavailable', error); latest.current.onFail() }
    try { road = createRoad(c) } catch (error) { fail(error); return }
    let frame = 0, shown = -1, gate = -1, drawn = false, loaded = false, checked = 0, gone = false, last = performance.now()
    road.ready.then(() => { loaded = true }).catch((error) => { if (!gone) fail(error) })
    const aim = { x: 0, y: 0 }, eye = { x: 0, y: 0 }
    const move = (e: PointerEvent) => { aim.x = e.clientX / innerWidth - 0.5; aim.y = e.clientY / innerHeight - 0.5 }
    // sharp on a retina screen (1.5 pixels per point); phones start lighter. Slower machines step down below
    const phone = matchMedia('(pointer: coarse), (max-width: 900px)').matches
    let ratio = Math.min(devicePixelRatio || 1, phone ? 1.25 : 1.5), spent = 0, counted = 0, settled = 0
    const floor = phone ? 0.6 : 0.8
    const resize = () => road.resize(c.clientWidth || innerWidth, c.clientHeight || innerHeight, ratio)
    const observer = new ResizeObserver(resize)
    observer.observe(c)
    resize()
    // where each scene's section starts: measured when the page changes shape, not on every frame
    let tops: number[] = [], measured = -1e9
    const measure = (now: number) => { measured = now; tops = [...document.querySelectorAll<HTMLElement>('main [data-film]')].map((e) => Math.max(0, e.getBoundingClientRect().top + scrollY - 60)) }
    let stale = true
    const shape = new ResizeObserver(() => { stale = true })
    shape.observe(document.body)

    const step = (now: number) => {
      frame = requestAnimationFrame(step)
      const passed = Math.min(600, now - last) // by real time, so a slow computer arrives just as soon, in fewer steps
      last = now
      if (document.hidden) return // nothing to show: no drawing, no heat
      if (stale || now - measured > 2000) { stale = false; measure(now) }
      const goal = progressAt(scrollY, tops, document.documentElement.scrollHeight - innerHeight)
      shown = shown < 0 ? goal : shown + (goal - shown) * (1 - Math.exp(-passed / 260)) // a heavy, filmic follow
      if (Math.abs(goal - shown) < 0.002) shown = goal
      const follow = 1 - Math.exp(-passed / 350)
      eye.x += (aim.x - eye.x) * follow
      eye.y += (aim.y - eye.y) * follow
      const { gate: g } = flightAt(shotPosition(shown))
      if (g !== gate) { gate = g; c.dataset.gate = String(g); c.dataset.scene = SHOTS[g].name; latest.current.onScene(SHOTS[g].name); latest.current.onGate(sectionOf(g)) }
      if (now - checked > 1500) { checked = now; const bad = road.problems(); c.dataset.overlaps = String(bad.length); c.dataset.overlapList = bad.join('; ') }
      road.render({ progress: shown, time: now / 1000, light: latest.current.light, rain: latest.current.rain, aim: eye })
      if (!loaded) return
      if (!drawn) { drawn = true; c.dataset.ready = '1'; latest.current.onDrawn() }
      // quality follows the machine: every 40 frames, if they averaged slower than ~50 fps, draw fewer pixels
      if (++settled > 60 && passed < 250) { spent += passed; if (++counted === 40) { if (spent / counted > 20 && ratio > floor) { ratio = Math.max(floor, ratio * 0.85); c.dataset.ratio = ratio.toFixed(2); resize() } spent = counted = 0 } }
    }
    addEventListener('pointermove', move, { passive: true })
    frame = requestAnimationFrame(step)
    return () => {
      gone = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      shape.disconnect()
      removeEventListener('pointermove', move)
      road.dispose()
    }
  }, [])

  return <canvas ref={canvas} data-testid="home-road" className="absolute inset-0 h-full w-full" />
}
