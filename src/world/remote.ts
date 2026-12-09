import type { Region } from '../content/highway'
import type { Road, RoadView } from './road'

/** The road as the page sees it when it is drawn in a worker: the same calls, answered from what the worker last reported. */
export type RemoteRoad = Road & { framed: () => boolean; info: () => { ratio: number; ms: number; gpu: number; fps: number }; bench: (show: (text: string) => void) => void }

/** Drawing in a worker needs a canvas that can be handed over, WebGL 2 there, and a browser whose workers can load
 * pictures (the Chrome family): elsewhere the page draws the road itself. */
export function remoteSupported(canvas: HTMLCanvasElement) {
  try {
    return typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && 'transferControlToOffscreen' in canvas && typeof createImageBitmap !== 'undefined'
      && !!(navigator as Navigator & { userAgentData?: unknown }).userAgentData && !!new OffscreenCanvas(1, 1).getContext('webgl2')
  } catch { return false }
}

export function createRemoteRoad(canvas: HTMLCanvasElement, env: { phone: boolean; region: Region; width: number; height: number; ratio: number; floor: number; top: number }, onFail: (e: unknown) => void): RemoteRoad {
  const worker = new Worker(new URL('./road.worker.ts', import.meta.url), { type: 'module' })
  const offscreen = canvas.transferControlToOffscreen()
  let problems: string[] = [], stats = { calls: 0, triangles: 0, geometries: 0, textures: 0 }, drawn = false, ratio = env.ratio, ms = 0, gpu = 0, fps = 0
  let report: (text: string) => void = () => {}
  let settle: () => void = () => {}, refuse: (e: unknown) => void = () => {}
  const ready = new Promise<void>((resolve, reject) => { settle = resolve; refuse = reject })
  worker.onmessage = (e: MessageEvent<{ type: string; message?: string; problems?: string[]; stats?: typeof stats; ratio?: number; ms?: number; gpu?: number; fps?: number; text?: string }>) => {
    const m = e.data
    if (m.type === 'drawn') { drawn = true; settle() }
    else if (m.type === 'info') { problems = m.problems ?? []; stats = m.stats ?? stats; ratio = m.ratio ?? ratio; ms = m.ms ?? ms; gpu = m.gpu ?? gpu; fps = m.fps ?? fps }
    else if (m.type === 'bench') report(m.text ?? '')
    else if (m.type === 'fail') { refuse(new Error(m.message)); onFail(new Error(m.message)) }
  }
  worker.onerror = (e) => { refuse(e); onFail(e) }
  worker.postMessage({ type: 'init', canvas: offscreen, ...env }, [offscreen])
  return {
    render: (view: RoadView) => worker.postMessage({ type: 'view', view }),
    problems: () => problems,
    stats: () => stats,
    ready,
    resize: (width, height) => worker.postMessage({ type: 'resize', width, height }),
    setRegion: (region) => worker.postMessage({ type: 'region', region }),
    probe: () => 0,
    busy: () => false,
    framed: () => drawn,
    bench: (show) => { report = show; worker.postMessage({ type: 'bench' }) },
    info: () => ({ ratio, ms, gpu, fps }),
    dispose: () => { worker.postMessage({ type: 'dispose' }); setTimeout(() => worker.terminate(), 500) },
  }
}
