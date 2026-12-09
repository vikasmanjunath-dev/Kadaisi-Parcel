import { useEffect, useRef } from 'react'
import { SHOTS, flightAt, progressAt, sectionOf, shotPosition, travel } from '../world/flight'
import { chosen, type Region } from '../content/highway'
import { createRoad, type Road } from '../world/road'
import { createRemoteRoad, remoteSupported, type RemoteRoad } from '../world/remote'

type Props = { light: boolean; rain: boolean; onGate: (g: number) => void; onScene: (name: string) => void; onDrawn: () => void; onFail: () => void }

/** The home page's 3D world. Scrolling moves the camera from one staged shot of the story to the next. */
export default function HomeRoad(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  latest.current = props

  useEffect(() => {
    // made here, not in the markup: a canvas handed to a worker can never be handed over again (development mounts twice)
    const c = document.createElement('canvas')
    c.dataset.testid = 'home-road'
    c.className = 'absolute inset-0 h-full w-full'
    host.current!.append(c)
    let road: Road | RemoteRoad
    const fail = (error: unknown) => { console.warn('3D road unavailable', error); latest.current.onFail() }
    // a phone starts at 1 pixel per point; a computer drawing in software (no graphics chip) starts at half resolution
    // and may go lower. (Asked of a scratch surface: the road's own canvas may be handed to a worker, and then gives no context.)
    const phone = matchMedia('(pointer: coarse), (max-width: 900px)').matches
    const scratch = document.createElement('canvas').getContext('webgl2'), info = scratch?.getExtension('WEBGL_debug_renderer_info')
    const software = /swiftshader|llvmpipe|software/i.test(info ? String(scratch!.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '')
    scratch?.getExtension('WEBGL_lose_context')?.loseContext()
    if (phone) travel.from = 0.4 // (the road does the same where it runs: a worker has its own copy)
    const floor = software ? 0.4 : phone ? 0.55 : 0.8
    let ratio = software ? 0.5 : Math.min(devicePixelRatio || 1, phone ? 1 : 1.5), spent = 0, counted = 0, since = 0
    // the road is built and drawn in a worker (the page stays free to scroll and click, whatever it costs); where that is
    // not possible the page draws it
    const remote = remoteSupported(c)
    // a phone's picture follows the scroll as it is, drawn a little ahead; a computer's has a heavy, filmic follow
    const direct = remote && phone
    try {
      road = remote
        ? createRemoteRoad(c, { phone, region: chosen.region, width: c.clientWidth || innerWidth, height: c.clientHeight || innerHeight, ratio: phone ? (software ? 0.6 : 1) : ratio, floor: phone ? 0.75 : floor, top: phone ? Math.min(devicePixelRatio || 1, 1.5) : ratio }, fail)
        : createRoad(c, { phone, region: chosen.region })
    } catch (error) { c.remove(); fail(error); return }
    const onRegion = (e: Event) => road.setRegion((e as CustomEvent<Region>).detail)
    addEventListener('road:region', onRegion)
    let frame = 0, shown = -1, gate = -1, drawn = false, loaded = false, checked = 0, gone = false, last = performance.now()
    road.ready.then(() => { loaded = true }).catch((error) => { if (!gone) fail(error) })
    const aim = { x: 0, y: 0 }, eye = { x: 0, y: 0 }
    const move = (e: PointerEvent) => { if (e.pointerType === 'touch') return; aim.x = e.clientX / innerWidth - 0.5; aim.y = e.clientY / innerHeight - 0.5 }
    // phone pacing: an even 30 frames a second while the view moves, leaving the other half of the time to the page's
    // own scrolling; while it rests only the ambient life moves (breath, rain, people), so 20 frames a second, then 10
    let cap = phone ? 33 : 0 // a phone that still cannot keep up at its lowest size settles on an even 20 a second
    let lastDraw = 0, drewLast = false, movedAt = 0
    const resize = () => road.resize(c.clientWidth || innerWidth, c.clientHeight || innerHeight, ratio)
    const observer = new ResizeObserver(resize)
    observer.observe(c)
    resize()
    // where each scene's section starts: measured when the page changes shape, not on every frame
    let speed = 0, lastGoal = 0, lead = 0
    let tops: number[] = [], measured = -1e9, maxScroll = 1
    const measure = (now: number) => { measured = now; maxScroll = document.documentElement.scrollHeight - innerHeight; tops = [...document.querySelectorAll<HTMLElement>('main [data-film]')].map((e) => Math.max(0, e.getBoundingClientRect().top + scrollY - 60)) }
    let stale = true
    const shape = new ResizeObserver(() => { stale = true })
    shape.observe(document.body)

    // `?perf` on the address shows what this device manages: frames drawn a second, the slowest gap between callbacks (a
    // stutter), what a frame costs the page, draws and triangles, and the pixel ratio
    let readout: HTMLPreElement | null = null, drawnCount = 0, worstGap = 0, spentDrawing = 0, shownAt = performance.now(), lastTick = 0
    // `?bench` on a phone: it times what each part of the picture costs it and shows a table to screenshot
    let table: HTMLPreElement | null = null
    if (new URLSearchParams(location.search).has('bench')) {
      table = document.createElement('pre')
      table.dataset.testid = 'road-bench'
      table.style.cssText = 'position:fixed;left:6px;right:6px;top:64px;z-index:99999;margin:0;padding:10px;border-radius:8px;background:#000;color:#9f9;font:12px/1.5 ui-monospace,monospace;white-space:pre-wrap'
      table.textContent = remote ? 'Getting ready to measure. Keep the screen on and do not touch (about a minute).' : 'This browser cannot run the measurement. Use Chrome on the Android phone.'
      document.body.append(table)
      if (remote) (road as RemoteRoad).bench((text) => { table!.textContent = text })
    }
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
      const goal = progressAt(scrollY, tops, maxScroll)
      shown = shown < 0 || direct ? goal : shown + (goal - shown) * (1 - Math.exp(-passed / (phone ? 150 : 260))) // (livelier on a phone the page draws)
      if (Math.abs(goal - shown) < 0.002) shown = goal
      // a worker's picture is a frame or two old when it arrives, so it is drawn where the scroll is about to be
      if (direct) { speed = speed * 0.7 + ((goal - lastGoal) / Math.max(1, passed)) * 0.3; lastGoal = goal; lead = Math.min(110, (road as RemoteRoad).info().ms * 1.5 + 25) }
      const follow = 1 - Math.exp(-passed / 350)
      eye.x += (aim.x - eye.x) * follow
      eye.y += (aim.y - eye.y) * follow
      const { gate: g } = flightAt(shotPosition(shown))
      if (g !== gate) { gate = g; c.dataset.gate = String(g); c.dataset.scene = SHOTS[g].name; latest.current.onScene(SHOTS[g].name); latest.current.onGate(sectionOf(g)) }
      // quality follows the machine: the time from a drawn frame to the next callback is what that frame cost.
      // Judged over at least 8 frames and 1.5 s, so a slow machine steps down in seconds, not minutes; a very slow frame counts as 250 ms
      if (!remote && drawn && drewLast && now > since) {
        spent += Math.min(passed, 250); counted++
        if (counted >= 8 && now - since > 1500) {
          const average = spent / counted
          if (average > 28 && phone && ratio <= floor && cap < 50) cap = 50
          if (average > 20 && ratio > floor) { ratio = Math.max(floor, ratio * (average > 120 ? 0.7 : 0.85)); c.dataset.ratio = ratio.toFixed(2); resize() }
          spent = counted = 0; since = now
        }
      }
      if (Math.abs(goal - shown) > 0.0005 || Math.abs(aim.x - eye.x) + Math.abs(aim.y - eye.y) > 0.002 || !drawn) movedAt = now
      const gap = !phone ? 0 : now === movedAt ? (remote ? 0 : cap) : now - movedAt < 5000 ? 50 : 100
      drewLast = !gap || now - lastDraw >= gap - 4
      if (!drewLast) return
      lastDraw = now
      if (now - checked > 1500) { checked = now; if (remote) c.dataset.ratio = (road as RemoteRoad).info().ratio.toFixed(2); const bad = road.problems(); c.dataset.overlaps = String(bad.length); c.dataset.overlapList = bad.join('; ') }
      const began = readout ? performance.now() : 0
      road.render({ progress: direct ? Math.max(0, shown + speed * lead) : shown, time: now / 1000, light: latest.current.light, rain: latest.current.rain, aim: eye })
      if (readout) {
        drawnCount++; spentDrawing += performance.now() - began
        if (now - shownAt > 1000) {
          const s = road.stats(), seconds = (now - shownAt) / 1000
          readout.textContent = `sent ${(drawnCount / seconds).toFixed(0)}/s ${remote ? `worker ${(road as RemoteRoad).info().fps.toFixed(0)} fps ` : ''} page ${remote ? '-' : (spentDrawing / drawnCount).toFixed(1)}ms/frame${remote ? `  worker ${(road as RemoteRoad).info().ms.toFixed(1)}ms/frame  chip wait ${(road as RemoteRoad).info().gpu.toFixed(1)}ms` : ''}\nworst gap ${worstGap.toFixed(0)}ms  ratio ${(remote ? (road as RemoteRoad).info().ratio : ratio).toFixed(2)}${remote ? '  worker' : ''}\ncalls ${s.calls}  tris ${(s.triangles / 1000).toFixed(0)}k\ngeometries ${s.geometries}  textures ${s.textures}`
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
      removeEventListener('road:region', onRegion)
      readout?.remove(); table?.remove()
      road.dispose()
      c.remove()
    }
  }, [])

  return <div ref={host} className="contents" />
}
