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
    const move = (e: PointerEvent) => { if (e.pointerType === 'touch') return; aim.x = e.clientX / innerWidth - 0.5; aim.y = e.clientY / innerHeight - 0.5 }
    // sharp on a retina screen (1.5 pixels per point); slower machines step down below
    // a computer drawing in software (no graphics chip) starts at half resolution and may go lower; others start sharp
    const gl = c.getContext('webgl2'), info = gl?.getExtension('WEBGL_debug_renderer_info')
    const software = /swiftshader|llvmpipe|software/i.test(info ? String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '')
    // a phone starts at 1 pixel per point and may go down to about half (the page scales it up)
    const phone = matchMedia('(pointer: coarse), (max-width: 900px)').matches
    const floor = software ? 0.4 : phone ? 0.55 : 0.8
    let ratio = software ? 0.5 : Math.min(devicePixelRatio || 1, phone ? 1 : 1.5), spent = 0, counted = 0, since = 0
    // phone pacing: an even 30 frames a second while the view moves, leaving the other half of the time to the page's
    // own scrolling; while it rests only the ambient life moves (breath, rain, people), so 20 frames a second, then 10
    let cap = phone ? 33 : 0 // a phone that still cannot keep up at its lowest size settles on an even 20 a second
    let lastDraw = 0, drewLast = false, movedAt = 0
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

    // `?perf` on the address shows what this device manages: frames drawn a second, the slowest gap between callbacks (a
    // stutter), what a frame costs the page, draws and triangles, and the pixel ratio
    let readout: HTMLPreElement | null = null, drawnCount = 0, worstGap = 0, spentDrawing = 0, shownAt = performance.now(), lastTick = 0
    if (new URLSearchParams(location.search).has('perf')) {
      readout = document.createElement('pre')
      readout.style.cssText = 'position:fixed;left:6px;top:64px;z-index:99999;margin:0;padding:6px 8px;border-radius:8px;background:rgba(0,0,0,.72);color:#9f9;font:11px/1.35 ui-monospace,monospace;pointer-events:none;white-space:pre'
      document.body.append(readout)
    }
    const step = (now: number) => {
      frame = requestAnimationFrame(step)
      if (readout && lastTick) worstGap = Math.max(worstGap, now - lastTick)
      lastTick = now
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
      // quality follows the machine: the time from a drawn frame to the next callback is what that frame cost.
      // Judged over at least 8 frames and 1.5 s, so a slow machine steps down in seconds, not minutes; a very slow frame counts as 250 ms
      if (drawn && drewLast && now > since) {
        spent += Math.min(passed, 250); counted++
        if (counted >= 8 && now - since > 1500) {
          const average = spent / counted
          if (average > 28 && phone && ratio <= floor && cap < 50) cap = 50
          if (average > 20 && ratio > floor) { ratio = Math.max(floor, ratio * (average > 120 ? 0.7 : 0.85)); c.dataset.ratio = ratio.toFixed(2); resize() }
          spent = counted = 0; since = now
        }
      }
      if (Math.abs(goal - shown) > 0.0005 || Math.abs(aim.x - eye.x) + Math.abs(aim.y - eye.y) > 0.002 || !drawn) movedAt = now
      const gap = !phone ? 0 : now === movedAt ? cap : now - movedAt < 5000 ? 50 : 100
      drewLast = !gap || now - lastDraw >= gap - 4
      if (!drewLast) return
      lastDraw = now
      if (now - checked > 1500) { checked = now; const bad = road.problems(); c.dataset.overlaps = String(bad.length); c.dataset.overlapList = bad.join('; ') }
      const began = readout ? performance.now() : 0
      road.render({ progress: shown, time: now / 1000, light: latest.current.light, rain: latest.current.rain, aim: eye })
      if (readout) {
        drawnCount++; spentDrawing += performance.now() - began
        if (now - shownAt > 1000) {
          const s = road.stats(), seconds = (now - shownAt) / 1000
          readout.textContent = `drawn ${(drawnCount / seconds).toFixed(0)}/s  page ${(spentDrawing / drawnCount).toFixed(1)}ms/frame\nworst gap ${worstGap.toFixed(0)}ms  ratio ${ratio.toFixed(2)}\ncalls ${s.calls}  tris ${(s.triangles / 1000).toFixed(0)}k\ngeometries ${s.geometries}  textures ${s.textures}`
          shownAt = now; drawnCount = 0; spentDrawing = 0; worstGap = 0
        }
      }
      if (!loaded) return
      if (!drawn) { drawn = true; c.dataset.ready = '1'; latest.current.onDrawn(); since = now + 2000 } // first frames compile shaders: not judged
    }
    addEventListener('pointermove', move, { passive: true })
    frame = requestAnimationFrame(step)
    return () => {
      gone = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      shape.disconnect()
      removeEventListener('pointermove', move)
      readout?.remove()
      road.dispose()
    }
  }, [])

  return <canvas ref={canvas} data-testid="home-road" className="absolute inset-0 h-full w-full" />
}
