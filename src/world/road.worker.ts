// The 3D road, drawn apart from the page: scrolling, touch and the page's own work never wait for a frame of it, and
// scenes can be built ahead while the visitor reads. The page sends where the camera is; this draws it and reports back.
import type { Region } from '../content/highway'
import { SHOTS, flightAt, shotPosition } from './flight'
import { createRoad, type Road, type RoadView } from './road'

type In =
  | { type: 'init'; canvas: OffscreenCanvas; phone: boolean; region: Region; width: number; height: number; ratio: number; floor: number; top: number }
  | { type: 'view'; view: RoadView }
  | { type: 'resize'; width: number; height: number }
  | { type: 'region'; region: Region }
  | { type: 'bench' }
  | { type: 'dispose' }

type Scope = { postMessage: (message: unknown) => void; onmessage: ((e: MessageEvent<In>) => void) | null; close: () => void; requestAnimationFrame?: (frame: () => void) => number }
const scope = self as unknown as Scope
let canvas: OffscreenCanvas | undefined
let road: Road | undefined, view: RoadView | null = null, pending = false, alive = true
let width = 1, height = 1, ratio = 1, floor = 0.75, top = 1, phone = true
let gpu = 0, infoAt = 0
let ready = false, framed = false, framedAt = 0, holdUntil = 0, lastProbe = 0, lastInfo = 0, spent = 0, frames = 0
const probes: number[] = []
let drewAt = 0, between = 0, gaps = 0, since = 0

const apply = () => road?.resize(width, height, ratio)

let benching = false
const rest = () => new Promise((resolve) => setTimeout(resolve, 30))
/** `?bench`: this phone times three scenes with everything on, then with one part left out at a time. Each frame is
 * waited for to the end, so the figures are what the processor and graphics chip really need together. */
async function bench(gl: WebGL2RenderingContext | null) {
  if (!road || benching) return
  while (!framed || road.busy()) await rest()
  benching = true
  const close: number[] = []
  for (let p = 0; p < 7; p += 0.02) if (SHOTS[flightAt(shotPosition(p)).gate].name === 'specs') close.push(p)
  const views = [0.2, 2.5, close[close.length >> 1] ?? 3.5]
  const chip = gl?.getExtension('WEBGL_debug_renderer_info')
  const lines = [chip ? String(gl!.getParameter(chip.UNMASKED_RENDERER_WEBGL)).slice(0, 44) : 'chip unknown', `${width}x${height} at ${ratio.toFixed(2)}  (ms a frame)`, 'left out     depot street specs']
  let time = view?.time ?? 10
  const parts = ['', 'shadows', 'lights', 'glow', 'smoothing', 'grade', 'blur', 'sharpness', ''] // (everything twice: the gap between the two is the noise)
  for (const [n, part] of parts.entries()) {
    post({ type: 'bench', text: [...lines, `measuring ${n + 1} of ${parts.length}…`].join('\n') })
    road.without?.(part)
    road.resize(width, height, part === 'sharpness' ? ratio * 0.7 : ratio)
    const row: string[] = []
    const draw = (progress: number) => { road!.render({ progress, time: (time += 0.033), light: false, rain: true, aim: { x: 0, y: 0 } }); road!.probe() }
    // all three scenes first, so that anything built for this variant (shaders, buffers) is built before the clock runs
    for (const progress of views) { for (let k = 0; k < 4; k++) draw(progress); await rest() }
    for (const progress of views) {
      for (let k = 0; k < 3; k++) draw(progress)
      const at = performance.now()
      for (let k = 0; k < 12; k++) draw(progress)
      row.push(((performance.now() - at) / 12).toFixed(0).padStart(5))
      await rest()
    }
    lines.push((part || (n ? 'nothing 2' : 'nothing')).padEnd(12) + row.join(' '))
  }
  road.without?.('')
  apply()
  benching = false
  post({ type: 'bench', text: [...lines, 'DONE: screenshot this'].join('\n') })
  schedule()
}

function draw() {
  pending = false
  if (!road || !alive || benching) return
  const began = performance.now()
  try { if (view) road.render(view) } catch (error) { post({ type: 'fail', message: String(error) }); alive = false; return }
  const now = performance.now()
  spent += now - began; frames++
  if (ready && !framed) { framed = true; framedAt = now; holdUntil = now + (phone ? 3000 : 2000); post({ type: 'drawn' }) } // first frames compile shaders: not judged
  // a computer is judged by the time from one frame to the next, as when the page draws (see HomeRoad): over at least 8
  // frames and 1.5 s, so a slow machine steps down in seconds. A long pause (a hidden tab) is not counted
  if (!phone && framed && now > holdUntil) {
    if (drewAt && began - drewAt < 2000) { between += Math.min(began - drewAt, 250); gaps++ }
    since ||= now
    if (gaps >= 8 && now - since > 1500) {
      if (between / gaps > 20 && ratio > floor) { ratio = Math.max(floor, ratio * (between / gaps > 120 ? 0.7 : 0.85)); apply() }
      between = gaps = 0; since = now
    }
  }
  drewAt = began
  // the graphics chip is asked once a second how long it still needed after the picture was handed over: long means it
  // is the limit (so the picture gets fewer pixels), short means there is room (so it gets more, up to the screen's own)
  if (phone && framed && now > holdUntil && now - lastProbe > 1000) {
    lastProbe = now
    askChip((wait) => {
      probes.push(wait)
      if (probes.length < 3) return
      const average = probes.reduce((a, b) => a + b, 0) / probes.length
      probes.length = 0
      gpu = average
      const then = performance.now()
      if (average > 40 && ratio > floor) { ratio = Math.max(floor, ratio * 0.85); apply(); holdUntil = then + 4000; schedule() }
      else if (average < 14 && ratio < top) { ratio = Math.min(top, ratio * 1.15); apply(); holdUntil = then + 4000; schedule() }
    })
  }
  if (now - lastInfo > 1500) {
    lastInfo = now
    post({ type: 'info', problems: road.problems(), stats: road.stats(), ratio, gpu, ms: frames ? spent / frames : 0, fps: infoAt ? frames / ((now - infoAt) / 1000) : 0, framedFor: framed ? now - framedAt : 0 })
    spent = 0; frames = 0; infoAt = now
  }
  // still building ahead: keep going without waiting for the page to send another view
  if (road.busy()) schedule()
}
const post = (message: unknown) => scope.postMessage(message)
/** How long the graphics chip still needs for what it was just handed. A marker is left in its queue and looked at
 * later, so the drawing never stands still to ask (reading a pixel back did, once a second). */
function askChip(done: (wait: number) => void) {
  const gl = canvas?.getContext('webgl2')
  const mark = gl?.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!gl || !mark) return
  gl.flush()
  const at = performance.now()
  const look = () => {
    if (!alive) return
    const wait = performance.now() - at
    if (gl.getSyncParameter(mark, gl.SYNC_STATUS) !== gl.SIGNALED && wait < 500) { setTimeout(look, 4); return }
    gl.deleteSync(mark)
    done(wait)
  }
  setTimeout(look, 0)
}
// one frame for each refresh of the screen at most, drawn from the newest view. The browser holds the next one back until
// the screen has taken the last, so frames arrive evenly and never queue up behind a busy chip (which showed as lag).
const schedule = () => {
  if (pending) return
  pending = true
  if (scope.requestAnimationFrame) scope.requestAnimationFrame(draw)
  else setTimeout(draw, 0)
}

scope.onmessage = (e) => {
  const m = e.data
  if (m.type === 'init') {
    ;({ width, height, ratio, floor, top, phone } = m)
    canvas = m.canvas
    try {
      road = createRoad(m.canvas, { phone, region: m.region, worker: true })
      apply()
      road.ready.then(() => { ready = true; schedule() }).catch((error) => post({ type: 'fail', message: String(error) }))
      post({ type: 'ready-soon' })
    } catch (error) { post({ type: 'fail', message: String(error) }) }
  } else if (m.type === 'view') { view = m.view; schedule() }
  else if (m.type === 'resize') { width = m.width; height = m.height; apply() }
  else if (m.type === 'region') road?.setRegion(m.region)
  else if (m.type === 'bench') void bench(canvas?.getContext('webgl2') ?? null).catch((error) => post({ type: 'bench', text: 'bench failed: ' + String(error) }))
  else if (m.type === 'dispose') { alive = false; road?.dispose(); road = undefined; scope.close() }
}
