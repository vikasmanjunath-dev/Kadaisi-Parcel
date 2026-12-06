// The 3D road, drawn apart from the page: scrolling, touch and the page's own work never wait for a frame of it, and
// scenes can be built ahead while the visitor reads. The page sends where the camera is; this draws it and reports back.
import type { Region } from '../content/highway'
import { createRoad, type Road, type RoadView } from './road'

type In =
  | { type: 'init'; canvas: OffscreenCanvas; region: Region; width: number; height: number; ratio: number; top: number }
  | { type: 'view'; view: RoadView }
  | { type: 'resize'; width: number; height: number }
  | { type: 'region'; region: Region }
  | { type: 'dispose' }

type Scope = { postMessage: (message: unknown) => void; onmessage: ((e: MessageEvent<In>) => void) | null; close: () => void }
const scope = self as unknown as Scope
const FLOOR = 0.75
let road: Road | undefined, view: RoadView | null = null, pending = false, alive = true
let width = 1, height = 1, ratio = 1, top = 1
let gpu = 0, infoAt = 0
let ready = false, framed = false, framedAt = 0, holdUntil = 0, lastProbe = 0, lastInfo = 0, spent = 0, frames = 0
const probes: number[] = []

const apply = () => road?.resize(width, height, ratio)

function draw() {
  pending = false
  if (!road || !alive) return
  const began = performance.now()
  try { if (view) road.render(view) } catch (error) { post({ type: 'fail', message: String(error) }); alive = false; return }
  const now = performance.now()
  spent += now - began; frames++
  if (ready && !framed) { framed = true; framedAt = now; holdUntil = now + 3000; post({ type: 'drawn' }) }
  // the graphics chip is asked once a second how long it still needed after the picture was handed over: long means it
  // is the limit (so the picture gets fewer pixels), short means there is room (so it gets more, up to the screen's own)
  if (framed && now > holdUntil && now - lastProbe > 1000) {
    lastProbe = now
    probes.push(road.probe())
    if (probes.length >= 3) {
      const average = probes.reduce((a, b) => a + b, 0) / probes.length
      probes.length = 0
      gpu = average
      if (average > 40 && ratio > FLOOR) { ratio = Math.max(FLOOR, ratio * 0.85); apply(); holdUntil = now + 4000 }
      else if (average < 14 && ratio < top) { ratio = Math.min(top, ratio * 1.15); apply(); holdUntil = now + 4000 }
    }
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
// views that arrived while a frame was being drawn are all handled first, so only the newest is drawn
const schedule = () => { if (!pending) { pending = true; setTimeout(draw, 0) } }

scope.onmessage = (e) => {
  const m = e.data
  if (m.type === 'init') {
    ;({ width, height, ratio, top } = m)
    try {
      road = createRoad(m.canvas, { phone: true, region: m.region, worker: true })
      apply()
      road.ready.then(() => { ready = true; schedule() }).catch((error) => post({ type: 'fail', message: String(error) }))
      post({ type: 'ready-soon' })
    } catch (error) { post({ type: 'fail', message: String(error) }) }
  } else if (m.type === 'view') { view = m.view; schedule() }
  else if (m.type === 'resize') { width = m.width; height = m.height; apply() }
  else if (m.type === 'region') road?.setRegion(m.region)
  else if (m.type === 'dispose') { alive = false; road?.dispose(); road = undefined; scope.close() }
}
