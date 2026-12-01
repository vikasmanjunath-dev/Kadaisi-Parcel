import { useEffect, useRef } from 'react'
import { GATES, flightAt, progressAt } from '../world/flight'
import { createRoad, type Road } from '../world/road'

type Props = {
  light: boolean; rain: boolean; film: string
  onTime: (t: number) => void; onGate: (g: number) => void; onClose: (close: boolean) => void; onDrawn: () => void; onFail: () => void
}

/** The home page's 3D road. Scrolling flies the camera; the screen ahead plays its part of the film. */
export default function HomeRoad(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const latest = useRef(props)
  latest.current = props

  useEffect(() => {
    const c = canvas.current!, v = video.current!
    let road: Road
    try { road = createRoad(c) } catch (error) { console.warn('3D road unavailable', error); latest.current.onFail(); return }
    let frame = 0, shown = -1, gate = -1, drawn = false, close = false, last = performance.now()
    const aim = { x: 0, y: 0 }, eye = { x: 0, y: 0 }
    const move = (e: PointerEvent) => { aim.x = e.clientX / innerWidth - 0.5; aim.y = e.clientY / innerHeight - 0.5 }
    const resize = () => road.resize(c.clientWidth || innerWidth, c.clientHeight || innerHeight, Math.min(devicePixelRatio || 1, 1.6))
    const observer = new ResizeObserver(resize)
    observer.observe(c)
    resize()

    const open = (g: number) => {
      gate = g
      c.dataset.gate = String(g)
      v.currentTime = GATES[g].from
      road.play(g, v)
      v.play().catch(() => {}) // a refusal leaves the still of that moment on the screen
      latest.current.onGate(g)
    }
    const keep = () => { // stay inside this screen's part of the film
      const part = GATES[gate]
      if (v.seeking || (v.currentTime < part.to && !v.ended && v.currentTime > part.from - 0.3)) return
      if (!part.loop && v.currentTime >= part.to) { if (!v.paused) v.pause(); return }
      v.currentTime = part.from
      if (v.paused) v.play().catch(() => {})
    }
    const step = (now: number) => {
      frame = requestAnimationFrame(step)
      const passed = Math.min(100, now - last)
      last = now
      const tops = [...document.querySelectorAll<HTMLElement>('main [data-film]')].map((e) => Math.max(0, e.getBoundingClientRect().top + scrollY - 60))
      const goal = progressAt(scrollY, tops, document.documentElement.scrollHeight - innerHeight)
      shown = shown < 0 ? goal : shown + (goal - shown) * (1 - Math.exp(-passed / 140))
      if (Math.abs(goal - shown) < 0.002) shown = goal
      const follow = 1 - Math.exp(-passed / 220)
      eye.x += (aim.x - eye.x) * follow
      eye.y += (aim.y - eye.y) * follow
      const at = flightAt(shown, c.clientWidth / Math.max(1, c.clientHeight))
      if (at.gate !== gate) open(at.gate)
      if (at.into > 0.6 !== close) { close = !close; latest.current.onClose(close) } // the screen fills the window
      keep()
      road.render({ progress: shown, time: now / 1000, light: latest.current.light, rain: latest.current.rain, aim: eye })
      if (!drawn) { drawn = true; c.dataset.ready = '1'; latest.current.onDrawn() }
    }
    const seen = () => { if (document.hidden) v.pause(); else if (gate >= 0 && GATES[gate].loop) v.play().catch(() => {}) }
    addEventListener('pointermove', move, { passive: true })
    document.addEventListener('visibilitychange', seen)
    frame = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      removeEventListener('pointermove', move)
      document.removeEventListener('visibilitychange', seen)
      v.pause()
      road.dispose()
    }
  }, [])

  return (
    <>
      <video ref={video} src={props.film} muted playsInline preload="auto" data-testid="road-film" className="road-film pointer-events-none absolute opacity-0"
        onTimeUpdate={(e) => props.onTime(e.currentTarget.currentTime)} />
      <canvas ref={canvas} data-testid="home-road" className="absolute inset-0 h-full w-full" />
    </>
  )
}
