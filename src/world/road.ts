// The home page's world: a night road in 3D with the film's story acted along it by people moved by motion
// capture. Real skies light it, the road is wet asphalt, and the picture is graded like a night film.
import { loadTexture, makeCanvas } from './canvas'
import {
  ACESFilmicToneMapping, AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, DirectionalLight, EquirectangularReflectionMapping,
  CapsuleGeometry, CylinderGeometry, ConeGeometry, SphereGeometry, CanvasTexture, MeshBasicMaterial, SpotLight, DoubleSide, Fog, Group, HalfFloatType, HemisphereLight, LineBasicMaterial, LineSegments, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, PointLight, CatmullRomCurve3, TubeGeometry, Points, PointsMaterial, RepeatWrapping, Scene, ShaderMaterial, SRGBColorSpace, Vector2, Vector3,
  WebGLRenderer, WebGLRenderTarget, type Texture,
} from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { lighten, mergeStill } from './merge'
import { LiteBloomPass } from './bloom'
import { GAP, PORTRAIT_REACH, SHOTS, flightAt, gateZ, shotPosition, travel } from './flight'
import { glassesProp, lorry, person, reach, smile, type LightSink, type LightSpec, type Motion, type Person, type Vehicle, type Who } from './cast'
import { canvasPlane, glow } from './models'
import { boardSequence, type HighwayBoard, type Region } from '../content/highway'

export type RoadView = { progress: number; time: number; light: boolean; rain: boolean; aim: { x: number; y: number } }
export type Road = {
  render: (view: RoadView) => void
  /** Footprints that overlap in the scenes built so far; empty when everything is aligned. */
  problems: () => string[]
  /** What the last frame cost the graphics chip's queue: draws, triangles, and what is held in memory. */
  stats: () => { calls: number; triangles: number; geometries: number; textures: number }
  /** The visitor chose another state's districts for the highway boards. */
  setRegion: (region: Region) => void
  /** Waits for the graphics chip to finish what it was given and says how long that took (ms): the chip is the limit when it is long. */
  probe: () => number
  /** For `?bench` only: draw without one part ('' = everything), so the phone can time what that part costs it. */
  without?: (part: string) => void
  /** True while there is building-ahead work left to do (a worker keeps drawing until it is done). */
  busy: () => boolean
  /** Resolves when the first scene's people and sky have arrived. */
  ready: Promise<void>
  resize: (width: number, height: number, ratio: number) => void
  dispose: () => void
}

let seed = 5
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

/** Teal shadows, warm highlights, vignette and fine grain. */
const GRADE = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, day: { value: 0 } },
  vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time; uniform float day; varying vec2 v;
    void main() {
      vec2 d = v - 0.5;
      vec3 c = texture2D(tDiffuse, v).rgb;
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c += mix(vec3(-0.012, 0.006, 0.022), vec3(0.0), smoothstep(0.0, 0.35, l)) * (1.0 - day);
      c *= mix(vec3(1.0), vec3(1.07, 1.0, 0.9), smoothstep(0.25, 1.0, l));
      c = mix(vec3(l), c, 1.1);
      c = (c - 0.5) * 1.07 + 0.5;
      c *= 1.0 - 0.42 * smoothstep(0.25, 0.85, dot(d, d) * 2.0);
      float n = fract(sin(dot(v * 1000.0 + fract(time), vec2(12.9898, 78.233))) * 43758.5453);
      c += (n - 0.5) * 0.028;
      gl_FragColor = vec4(c, 1.0);
    }`,
}

/** A highway board: green with a white border, the state across the top, three districts below. */
function paintBoard(c: CanvasRenderingContext2D, b: HighwayBoard) {
  c.fillStyle = '#0b5a3c'; c.fillRect(0, 0, 1024, 640)
  c.strokeStyle = '#f3f1e6'; c.lineWidth = 14; c.strokeRect(14, 14, 996, 612)
  c.fillStyle = b.kind === 'territory' ? '#6d1f55' : '#06402a'; c.fillRect(28, 28, 968, 140)
  c.fillStyle = '#ffe08a'; c.textAlign = 'center'; c.font = '800 84px "Arial Narrow", Arial'; c.fillText(b.state, 512, 128, 920)
  c.fillStyle = '#f3f1e6'; c.font = '700 92px "Arial Narrow", Arial'
  b.towns.forEach((town, k) => {
    const y = 270 + k * 134
    c.textAlign = 'left'; c.fillText(town, 64, y, 760); c.textAlign = 'right'; c.fillText('→', 960, y)
    if (k < 2) { c.fillRect(60, y + 34, 904, 4) }
  })
}

type Stage = { group: Group; ready: Promise<unknown>; specs: LightSpec[]; problems: () => string[]; animate: (t: number, dt: number, move: number, active: boolean) => void }

/** Props with a lighter copy for phones (`<name>-phone.gltf`, made by scripts/phone-props.mjs): the scans have tens of thousands of triangles each. */
const PHONE_PROPS = new Set(['cardboard_box_01', 'street_lamp_01', 'plastic_crate_01', 'CoffeeCart_01', 'wooden_crate_01', 'brass_pot_01', 'Barrel_01'])

/** What the page tells the road about the device (a worker has no screen to ask). `worker`: it runs apart from the page, so
 * building scenes cannot stall scrolling, and it may build ahead at any time. */
export type RoadEnv = { phone: boolean; region: Region; worker?: boolean }

export function createRoad(canvas: HTMLCanvasElement | OffscreenCanvas, env: RoadEnv): Road {
  if (env.phone) travel.from = 0.4
  seed = 5
  let alive = true
  // the visitor picks which state's districts the highway boards name (see RegionPicker)
  let region: Region = env.region
  const regionWatch: (() => void)[] = []
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  // a phone's graphics chip: fewer lights lent at once, smaller shadows and filtering, shadows redrawn less often,
  // and scenes fetched just ahead of the visitor rather than all at once
  const idle: (f: () => void) => void = (f) => (typeof requestIdleCallback !== 'undefined' ? requestIdleCallback(f, { timeout: 2000 }) : setTimeout(f, 300))
  const phone = env.phone
  // a phone does its heavy one-off work (building a scene, joining its parts) only while the view rests, one job per frame,
  // so none of it lands in the middle of a scroll
  const later: (() => void)[] = []
  const restAfter = env.worker ? 0 : 0.6 // apart from the page, building a scene cannot stall scrolling: it may start at once
  const atRest = (f: () => void) => { later.push(f) }
  let movedAt = 0, lastProgress = -1, up = false, lastJob = 0 // (up: the first scene is shown)
  renderer.outputColorSpace = SRGBColorSpace
  renderer.info.autoReset = false
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap
  renderer.shadowMap.autoUpdate = false // redrawn every other frame in render(): a shadow one frame late is invisible, and it halves that cost

  const scene = new Scene()
  const night = new Color('#070b18')
  scene.background = night.clone()
  // a phone sees less far down the road: the mist closes in sooner, and nothing past it is drawn
  scene.fog = new Fog(night, 22, phone ? 70 : 105)
  const camera = new PerspectiveCamera(36, 1, 0.1, phone ? 75 : 300)

    const surface = (name: string, rx: number, ry: number) => {
    const map = (kind: string, colour = false) => {
      // (WebP, identical to the eye; the one grainy road relief that WebP would soften stays as it was)
      const t = loadTexture(`/real/tex/${name}_${kind}.${name === 'asphalt_02' && kind === 'nor' ? 'jpg' : 'webp'}`)
      t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = Math.min(phone ? 4 : 16, renderer.capabilities.getMaxAnisotropy())
      if (colour) t.colorSpace = SRGBColorSpace
      return t
    }
    return { map: map('diff', true), normalMap: map('nor'), roughnessMap: map('rough') }
  }

  const sky = new HemisphereLight('#6f86c9', '#241912', 0.5)
  const key = new DirectionalLight('#ffd9ae', 1.6)
  key.castShadow = true
  key.shadow.mapSize.setScalar(phone ? 1024 : 1536)
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 9, bottom: -5, near: 1, far: 50 })
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.02
  const rim = new DirectionalLight('#4fc7d6', 1.5) // backlight that separates people from the night
  scene.add(sky, key, key.target, rim, rim.target)
  // the only lights the scenes ever use: lent, each frame, to the nearest requests
  const pointPool = Array.from({ length: phone ? 5 : 8 }, () => { const l = new PointLight('#ffffff', 0, 9, 1.8); scene.add(l); return l })
  const spotPool = Array.from({ length: phone ? 3 : 5 }, () => { const l = new SpotLight('#ffffff', 0, 20, 0.5, 0.7, 1.5); scene.add(l, l.target); return l })
  const fill = [0, 1, 2].map(() => { const l = new PointLight('#ff9d4a', 0, 24, 1.6); scene.add(l); return l })

  // skies: they light every surface and reflect in paint and wet road
  const hdr = new HDRLoader()
  const skies: { night?: Texture; dawn?: Texture } = {}
  const skyReady = hdr.loadAsync('/real/sky/satara_night.hdr').then((t) => { t.mapping = EquirectangularReflectionMapping; skies.night = t })
  const dawnSky = () => hdr.loadAsync('/real/sky/qwantani_sunrise_puresky.hdr').then((t) => { if (alive) { t.mapping = EquirectangularReflectionMapping; skies.dawn = t } }).catch(() => {})
  if (!phone) dawnSky() // a phone fetches it once the first scene is up

  const length = GAP * SHOTS.length + 80, middle = -length / 2 + 40
  // (a phone's road is plain standard material: the lacquer layer costs every pixel of the half of the screen the road covers)
  const asphalt = surface('asphalt_02', 3, length / 5)
  const wet = phone
    ? new MeshStandardMaterial({ map: asphalt.map, normalMap: asphalt.normalMap, color: '#5d626c', roughness: 0.42 })
    : new MeshPhysicalMaterial({ ...asphalt, color: '#5d626c', roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.25 })
  const flat = (w: number, material: MeshStandardMaterial, x: number, y: number) => {
    const m = new Mesh(new PlaneGeometry(w, length), material)
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, middle); m.receiveShadow = true
    scene.add(m)
  }
  flat(15, wet, 0, 0)
  const dawnRoad = new Color('#3c3d42'), nightRoad = new Color('#5d626c')
  const pavement = new MeshStandardMaterial({ ...surface('asphalt_02', 6, length / 4), color: '#4a4440' })
  flat(40, pavement, -27.5, -0.01); flat(40, pavement, 27.5, -0.01)
  const line = new MeshStandardMaterial({ color: '#c9a45a', roughness: 0.4 })
  for (const x of [-7, 7]) { const m = new Mesh(new BoxGeometry(0.14, 0.03, length), line); m.position.set(x, 0.01, middle); scene.add(m) }

  // the street: brick buildings with shutters and lit windows. On a phone the street is laid out in blocks
  // (see `lot`), and each block's parts are joined into a few meshes once they have all arrived
  const blocks = new Map<number, Group>()
  const lot = (z: number): Object3D => {
    if (!phone) return scene
    const n = Math.floor(z / 42)
    let block = blocks.get(n)
    if (!block) { blocks.set(n, (block = new Group())); scene.add(block) }
    return block
  }
  const brick = new MeshStandardMaterial({ ...surface('brick_wall_09', 3, 3), color: '#8d8178' })
  const shutter = new MeshStandardMaterial({ ...surface('corrugated_iron_02', 2, 1), metalness: 0.65, color: '#8b9096' })
  const unit = new BoxGeometry(1, 1, 1)
  const lights = (c: CanvasRenderingContext2D) => {
    for (let row = 0; row < 4; row++) for (let col = 0; col < 5; col++) {
      const x = 14 + col * 48, y = 16 + row * 60, on = random() < 0.2
      c.fillStyle = '#120f10'; c.fillRect(x - 3, y - 3, 36, 44)
      c.fillStyle = on ? ['#ffb85a', '#ffd9a0', '#7fd7d0'][Math.floor(random() * 3)] : '#1a2130'; c.fillRect(x, y, 30, 38)
      c.fillStyle = '#120f10'; c.fillRect(x + 14, y, 2, 38)
    }
  }
  const front = new PlaneGeometry(1, 1)
  const SHOPS: [string, string, string][] = [['TEA · COFFEE', '#7a1f1f', '#ffe9a8'], ['MEDICALS', '#0e5a4a', '#ffffff'], ['SWEETS · BAKERY', '#8a3a12', '#ffe9a8'], ['TAILORS', '#1d3a6b', '#ffffff'], ['HARDWARE', '#3d3d3d', '#f3d27a'], ['PROVISIONS', '#4a2a6b', '#ffffff'], ['STATIONERY', '#14506b', '#ffffff'], ['CYCLE MART', '#6b1d4a', '#ffe9a8']]
  const board = (c: CanvasRenderingContext2D, [text, back, ink]: [string, string, string]) => { c.fillStyle = back; c.fillRect(0, 0, 512, 128); c.fillStyle = ink; c.textAlign = 'center'; c.font = '800 70px "Arial Narrow", Arial'; c.fillText(text, 256, 92, 480) }
  /** A phone paints all the windows (or all the shop boards) side by side on one picture, each panel showing its own
   * part, so a block's panels share one material and join into one mesh. */
  const sheet = (count: number, [w, h]: [number, number], draw: (c: CanvasRenderingContext2D, k: number) => void) => {
    const c = makeCanvas(); c.width = w; c.height = h * count
    const x = c.getContext('2d')!
    for (let k = 0; k < count; k++) { x.save(); x.translate(0, k * h); x.beginPath(); x.rect(0, 0, w, h); x.clip(); draw(x, k); x.restore() }
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4
    const material = new MeshBasicMaterial({ map: t, transparent: true })
    return Array.from({ length: count }, (_, k) => {
      const g = new PlaneGeometry(1, 1), uv = g.attributes.uv
      for (let n = 0; n < uv.count; n++) uv.setY(n, (count - 1 - k + uv.getY(n)) / count)
      return () => new Mesh(g, material)
    })
  }
  const panes = phone ? sheet(5, [256, 256], (c) => lights(c)) : Array.from({ length: 5 }, () => {
    const m = canvasPlane(1, 1, [256, 256], lights).material
    m.fog = true
    return () => new Mesh(front, m)
  })
  const shopSign = (phone ? sheet(SHOPS.length, [512, 128], (c, k) => board(c, SHOPS[k])) : SHOPS.map((shop) => {
    const m = canvasPlane(1, 1, [512, 128], (c) => board(c, shop)).material
    return () => new Mesh(front, m)
  }))
  for (let z = 30; z > middle - length / 2; z -= 8.4) for (const side of [-1, 1]) {
    const h = 5 + random() * 6, w = 7.6, x = side * (15.5 + random() * 2.5)
    const body = new Mesh(unit, brick); body.scale.set(4, h, w); body.position.set(x, h / 2, z); body.receiveShadow = true
    const door = new Mesh(unit, shutter); door.scale.set(0.1, 2.5, w * 0.55); door.position.set(x - side * 2.02, 1.25, z)
    const shop = shopSign[Math.floor(random() * SHOPS.length)](); shop.scale.set(w * 0.8, 0.8, 1); shop.position.set(x - side * 2.06, 2.95, z); shop.rotation.y = -side * Math.PI / 2; lot(z).add(shop)
    const windows = panes[Math.floor(random() * panes.length)]()
    windows.scale.set(w * 0.9, h - 3.2, 1); windows.position.set(x - side * 2.03, 3 + (h - 3.2) / 2, z); windows.rotation.y = -side * Math.PI / 2
    lot(z).add(body, door, windows)
  }

  const gltf = new GLTFLoader()
  const props = new Map<string, Promise<Group>>()
  const put = (parent: Object3D, name: string, x: number, y: number, z: number, turn = 0, size = 1) => {
    let hit = props.get(name)
    if (!hit) props.set(name, hit = gltf.loadAsync(`/real/props/${name}/${name}${phone && PHONE_PROPS.has(name) ? '-phone' : ''}.gltf`).then((g) => {
      g.scene.traverse((o) => { if ((o as Mesh).isMesh) o.castShadow = o.receiveShadow = true })
      return g.scene
    }))
    return hit.then((source) => {
      if (!alive) return
      const o = source.clone(true)
      o.position.set(x, y, z); o.rotation.y = turn; o.scale.setScalar(size); parent.add(o)
    })
  }
  const lamps: Promise<unknown>[] = []
  for (let z = 20, n = 0; z > middle - length / 2; z -= 15, n++) {
    const side = n % 2 ? 1 : -1
    lamps.push(put(lot(z), 'street_lamp_01', side * 8.2, 0, z, -side * Math.PI / 2, 1.5))
    glow('#ffab4a', 1.8, [side * 7.8, 4.6, z], lot(z), 0.42)
  }

  // highway boards along the road: districts, states and territories to the south, north and west of Chennai
  const BOARDS: [string, string][] = [
    ['NELLORE · TIRUPATI', 'ANDHRA PRADESH'], ['KANCHEEPURAM · VELLORE', 'TAMIL NADU'], ['PUNE · NASHIK', 'MAHARASHTRA'], ['MUMBAI (BOMBAY)', 'MAHARASHTRA'],
    ['VISAKHAPATNAM · GUNTUR', 'ANDHRA PRADESH'], ['MADURAI · COIMBATORE', 'TAMIL NADU'], ['BENGALURU', 'KARNATAKA'], ['PUDUCHERRY', 'UNION TERRITORY'],
    ['HYDERABAD', 'TELANGANA'], ['CHITTOOR · KURNOOL', 'ANDHRA PRADESH'], ['THANE · NAGPUR', 'MAHARASHTRA'], ['KANYAKUMARI · TIRUNELVELI', 'TAMIL NADU'],
    ['KOCHI · THIRUVANANTHAPURAM', 'KERALA'], ['BHUBANESWAR', 'ODISHA'], ['DELHI', 'NATIONAL CAPITAL TERRITORY'], ['KOLKATA', 'WEST BENGAL'],
    ['SALEM · TIRUCHIRAPPALLI', 'TAMIL NADU'], ['VIJAYAWADA · KRISHNA', 'ANDHRA PRADESH'], ['KOLHAPUR · SOLAPUR', 'MAHARASHTRA'], ['CHANDIGARH', 'UNION TERRITORY'],
  ]
  const boardPost = new MeshStandardMaterial({ color: '#5b5f66', metalness: 0.7, roughness: 0.5 })
  BOARDS.forEach(([place, region], k) => {
    const side = k % 2 ? 1 : -1, z = 14 - k * 33
    const sign = canvasPlane(2.9, 1.45, [640, 320], (c) => {
      c.fillStyle = '#0a5a39'; c.fillRect(0, 0, 640, 320); c.strokeStyle = '#f3f1e6'; c.lineWidth = 10; c.strokeRect(10, 10, 620, 300)
      c.fillStyle = '#f3f1e6'; c.textAlign = 'center'; c.font = '700 54px Arial'; c.fillText(place, 320, 140, 580)
      c.font = '600 38px Arial'; c.fillText(region, 320, 214, 580)
      c.fillStyle = '#f3f1e6'; c.beginPath(); c.moveTo(250, 262); c.lineTo(390, 262); c.lineTo(390, 248); c.lineTo(430, 276); c.lineTo(390, 304); c.lineTo(390, 290); c.lineTo(250, 290); c.closePath(); c.fill()
    })
    sign.position.set(side * 8.6, 3.6, z)
    sign.rotation.y = side > 0 ? -Math.PI / 2 + 0.3 : Math.PI / 2 - 0.3
    scene.add(sign)
    for (const dx of [-0.9, 0.9]) { const p = new Mesh(new BoxGeometry(0.08, 3.6, 0.08), boardPost); p.position.set(side * 8.6, 1.8, z + dx * (side > 0 ? 1 : -1) * 0.9); lot(z).add(p) }
    glow('#ffffff', 2.2, [side * 8.3, 3.6, z], lot(z), 0.12)
  })
  /** The film's coin: gold, a star on both faces. */
  const goldCoin = () => {
    const face = canvasPlane(1, 1, [256, 256], (c) => {
      c.fillStyle = '#f1b53a'; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill()
      c.strokeStyle = '#a56d12'; c.lineWidth = 10; c.beginPath(); c.arc(128, 128, 112, 0, 7); c.stroke()
      c.fillStyle = '#a56d12'; c.beginPath()
      for (let k = 0; k < 10; k++) { const r = k % 2 ? 36 : 84, a2 = k * Math.PI / 5 - Math.PI / 2; c.lineTo(128 + r * Math.cos(a2), 128 + r * Math.sin(a2)) }
      c.fill()
    }).material as MeshBasicMaterial
    const edge = new MeshStandardMaterial({ color: '#f1b53a', metalness: 1, roughness: 0.25 })
    const coin = new Mesh(new CylinderGeometry(0.15, 0.15, 0.026, 48), [edge, new MeshStandardMaterial({ map: face.map, metalness: 0.9, roughness: 0.3 }), new MeshStandardMaterial({ map: face.map, metalness: 0.9, roughness: 0.3 })])
    return coin
  }

  // ───────── the scenes ─────────
  type Claim = { id: string; x0: number; x1: number; z0: number; z1: number }
  function stage(i: number): Stage {
    const group = new Group()
    group.position.z = gateZ(i)
    const jobs: Promise<unknown>[] = [], casting: (() => Promise<unknown>)[] = []
    const people: Person[] = []
    const claims: Claim[] = []
    const updates: ((t: number, dt: number, move: number, active: boolean) => void)[] = []
    /** Everything standing in the scene takes up ground; no two may overlap. */
    const claim = (id: string, x: number, z: number, w: number, d: number, turn = 0) => {
      const hw = (Math.abs(Math.cos(turn)) * w + Math.abs(Math.sin(turn)) * d) / 2, hd = (Math.abs(Math.sin(turn)) * w + Math.abs(Math.cos(turn)) * d) / 2
      claims.push({ id, x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd })
    }
    const vehicle = (v: Vehicle, x: number, z: number, turn = 0, still = true, size: [number, number] = [2.6, 7]) => {
      v.root.position.set(x, 0, z); v.root.rotation.y = turn; group.add(v.root)
      if (still) claim(`vehicle ${claims.length}`, x, z, size[0], size[1], turn)
      return v
    }
    const cast = (who: Who, motion: Motion, x: number, z: number, turn = 0, opts: Parameters<typeof person>[2] = {}, then?: (p: Person) => void, solid = true) => {
      if (solid) claim(`${who} ${claims.length}`, x, z, 0.8, 0.8)
      const offset = random() * 3 // (drawn now, so the scene comes out the same whenever the person arrives)
      casting.push(() => person(who, motion, { offset, lights: sink, ...opts }).then((p) => {
        if (!alive) return
        p.root.position.set(x, 0, z); p.root.rotation.y = turn
        group.add(p.root); people.push(p); then?.(p)
      }))
    }
    const carry = (p: Person, count: number) => {
      for (let n = 0; n < count; n++) jobs.push(put(p.root, 'cardboard_box_01', 0, 0.98 + n * 0.27, 0.34, n * 0.12, 0.95))
    }
    /** Walks to and fro between two points, turning at each end; its whole lane is kept clear. */
    const pace = (who: Who, a: [number, number], b: [number, number], boxes: number, delay = 0) => {
      claim(`${who} lane ${claims.length}`, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(a[0] - b[0]) + 0.8, Math.abs(a[1] - b[1]) + 0.8)
      cast(who, 'm_walk_neutral_01', a[0], a[1], 0, boxes ? { arms: 'm_hold_bag_idle' } : {}, (p) => {
        if (boxes) carry(p, boxes)
        const far = Math.hypot(b[0] - a[0], b[1] - a[1])
        updates.push((t) => {
          const along = ((t + delay) * 1.15) % (far * 2)
          const back = along > far
          const u = (back ? far * 2 - along : along) / far
          p.root.position.set(a[0] + (b[0] - a[0]) * u, 0, a[1] + (b[1] - a[1]) * u)
          p.root.rotation.y = Math.atan2(b[0] - a[0], b[1] - a[1]) + (back ? Math.PI : 0)
        })
      }, false)
    }
    const stack = (x: number, z: number) => {
      claim(`parcels ${claims.length}`, x + 0.5, z, 1.6, 0.8)
      for (const [dx, dy] of [[0, 0], [0.5, 0], [1, 0], [0.25, 0.27], [0.75, 0.27], [0.5, 0.54]]) jobs.push(put(group, 'cardboard_box_01', x + dx, dy, z, dx * 0.2, 1))
    }
    const thing = (name: string, x: number, z: number, turn = 0, size = 0.9, y = 0) => { claim(`${name} ${claims.length}`, x, z, size, size); jobs.push(put(group, name, x, y, z, turn)) }
    const wall = (w: number, h: number, x: number, z: number, material: MeshStandardMaterial = brick) => {
      const m = new Mesh(unit, material); m.scale.set(w, h, 0.5); m.position.set(x, h / 2, z); m.receiveShadow = true; group.add(m); return m
    }
    /** A sodium street lamp on the pavement, lit, its head turned to the road. */
    const post = (x: number, z: number, turn: number) => {
      claim(`lamp post ${claims.length}`, x, z, 0.5, 0.5); jobs.push(put(group, 'street_lamp_01', x, 0, z, turn, 1.5))
      const head: [number, number, number] = [x + Math.sin(turn) * 0.4, 4.6, z + Math.cos(turn) * 0.4]
      glow('#ffab4a', 1.8, head, group, 0.5); lamp('#ffab4a', 2.2, head[0], head[1] - 0.3, head[2])
      return head
    }
    /** A loose flock of birds crossing the sky, wings beating. */
    const birds = (count: number, from: [number, number, number], heading: number) => {
      const wing = new MeshBasicMaterial({ color: '#1a1414', side: DoubleSide, fog: false })
      const flock = Array.from({ length: count }, (_, k) => {
        const b = new Group(), l = new Mesh(new PlaneGeometry(0.34, 0.07), wing), r = l.clone()
        l.position.x = -0.17; r.position.x = 0.17; b.add(l, r); group.add(b)
        return { b, l, r, dx: (k % 4) * 0.9 - 1.2 + random() * 0.5, dy: Math.floor(k / 4) * 0.55 + random() * 0.3, phase: random() * 6 }
      })
      updates.push((t, _dt, _move, active) => flock.forEach(({ b, l, r, dx, dy, phase }) => {
        b.visible = active
        const u = (t * 2.2 + phase * 3) % 60
        b.position.set(from[0] + Math.cos(heading) * u + dx, from[1] + dy + Math.sin(t * 0.7 + phase) * 0.15, from[2] - Math.sin(heading) * u)
        const flap = Math.sin(t * 9 + phase) * 0.6; l.rotation.z = flap; r.rotation.z = -flap
      }))
    }
    const specs: LightSpec[] = []
    const sink: LightSink = (s) => specs.push(s)
    const spot = (colour: string, power: number, x: number, y: number, z: number, aimAt: [number, number, number], angle = 0.5) => sink({ kind: 'spot', colour, power, distance: 18, angle, parent: group, pos: [x, y, z], target: aimAt })
    const lamp = (colour: string, power: number, x: number, y: number, z: number) => sink({ kind: 'point', colour, power, distance: 9, parent: group, pos: [x, y, z] })
    const name = SHOTS[i].name
    // dry, lit scenes carry floating dust in the light: it gives the empty air depth and life. One point cloud a scene, half as many on phones, moved only through `updates`
    const dust: Record<string, [[number, number, number], [number, number, number], string]> = {
      boss: [[0, 1.7, 0.8], [3.2, 2.6, 3], '#ffd9a0'], coin: [[0, 1.8, 1.6], [4, 3, 4], '#ffe3b0'], sunset: [[0, 1.8, 3], [6, 3, 6], '#ffb98a'],
      sunrise: [[0, 2, 4], [8, 4, 10], '#ffc890'], handover: [[0, 1.6, 5], [5, 3, 8], '#ffd9a0'], thanks: [[0.5, 1.7, 3], [6, 3, 5], '#ffd9a0'], end: [[0, 1.9, 3], [9, 3.6, 7], '#ffd9a0'],
    }
    if (dust[name]) {
      const [at, span, colour] = dust[name], n = phone ? 30 : 64
      const base = Float32Array.from({ length: n * 3 }, (_, k) => at[k % 3] + (random() - 0.5) * span[k % 3])
      const pos = new BufferAttribute(base.slice(), 3), motes = new Points(new BufferGeometry().setAttribute('position', pos), new PointsMaterial({ color: colour, size: 0.04, transparent: true, opacity: 0.7, depthWrite: false, blending: AdditiveBlending, fog: false }))
      motes.frustumCulled = false; group.add(motes)
      updates.push((t, _dt, _move, active) => {
        motes.visible = active
        if (!active) return
        for (let k = 0; k < n; k++) pos.setXYZ(k, base[k * 3] + Math.sin(t * 0.3 + k) * 0.3, base[k * 3 + 1] + Math.sin(t * 0.4 + k * 1.7) * 0.25, base[k * 3 + 2] + Math.cos(t * 0.25 + k * 0.6) * 0.3)
        pos.needsUpdate = true
      })
    }

    if (name === 'depot') {
      // symmetry: the open lorry in the middle with its load facing us, a porter on each side
      vehicle(lorry({ lights: sink, open: true, beam: false }), 0, -3.4, Math.PI)
      wall(26, 7.5, 0, -9.2)
      const clock = canvasPlane(1.6, 1.6, [512, 512], (c) => {
        c.fillStyle = '#f3e6bd'; c.beginPath(); c.arc(256, 256, 250, 0, 7); c.fill()
        c.strokeStyle = '#2a1d10'; c.lineWidth = 12
        for (let h = 0; h < 12; h++) { const a = h * Math.PI / 6; c.beginPath(); c.moveTo(256 + 200 * Math.sin(a), 256 - 200 * Math.cos(a)); c.lineTo(256 + 232 * Math.sin(a), 256 - 232 * Math.cos(a)); c.stroke() }
        const hand = (turn: number, len: number, width: number) => { c.lineWidth = width; c.beginPath(); c.moveTo(256, 256); c.lineTo(256 + len * Math.sin(turn), 256 - len * Math.cos(turn)); c.stroke() }
        hand((11 + 57 / 60) * Math.PI / 6, 130, 18); hand(57 * Math.PI / 30, 190, 10) // three minutes to midnight
      })
      clock.position.set(0, 6.4, -8.9); group.add(clock); glow('#ffe2a0', 3.4, [0, 6.4, -8.8], group, 0.4)
      // the second hand sweeps: the last minutes are really running out
      const sweep = new Group(), secondHand = new Mesh(unit, new MeshStandardMaterial({ color: '#c0231c', emissive: '#6a0f0b', emissiveIntensity: 0.6 }))
      secondHand.scale.set(0.014, 0.6, 0.006); secondHand.position.y = 0.2; sweep.add(secondHand); sweep.position.set(0, 6.4, -8.86); group.add(sweep)
      updates.push((t) => { sweep.rotation.z = -((t + 20) % 60) * Math.PI / 30 })
      // the day's tally and the last departure, chalked up either side
      for (const [x, lines] of [[-10.6, ['LOADED TODAY', '1,199 / 1,200']], [10.6, ['LAST LORRY OUT', 'BY 12:00 MIDNIGHT']]] as const) {
        const tally = canvasPlane(3.4, 1.15, [680, 230], (c) => {
          c.fillStyle = '#15191d'; c.fillRect(0, 0, 680, 230); c.strokeStyle = '#6b4a2a'; c.lineWidth = 14; c.strokeRect(7, 7, 666, 216)
          c.fillStyle = '#e8e4d4'; c.textAlign = 'center'; c.font = '700 54px "Arial Narrow", Arial'; c.fillText(lines[0], 340, 92, 600)
          c.fillStyle = '#ffd36a'; c.font = '800 70px "Arial Narrow", Arial'; c.fillText(lines[1], 340, 178, 620)
        })
        tally.position.set(x, 5.6, -8.9); group.add(tally)
      }
      pace('porter', [-5.4, 1.8], [-2.6, 1.8], 2); pace('builder', [5.4, 1.8], [2.6, 1.8], 2, 1.4)
      stack(-6.6, -3.6); stack(5.4, -3.6); thing('Barrel_01', 6.8, -1.6); thing('wooden_crate_01', -6.6, -1.4, 0.3)
      // roller shutters, a painted sign, chalk lines on the floor and two hanging lamps either side of the lorry
      for (const x of [-9.2, -5.2, 5.2, 9.2]) {
        const frame = new Mesh(unit, new MeshStandardMaterial({ color: '#17181c', roughness: 0.8 })); frame.scale.set(3.9, 4.5, 0.12); frame.position.set(x, 2.25, -8.92); group.add(frame)
        const roller = new Mesh(unit, shutter); roller.scale.set(3.6, 4.2, 0.1); roller.position.set(x, 2.2, -8.84); group.add(roller)
      }
      const sign = canvasPlane(7, 0.8, [1400, 160], (c) => { c.fillStyle = '#d9d2c0'; c.font = '800 96px "Arial Narrow", Arial'; c.textAlign = 'center'; c.fillText('CITY DEPOT  ·  BAY 3', 700, 118) })
      sign.position.set(0, 5.05, -8.9); group.add(sign)
      for (const x of [-2, 2]) { const m = new Mesh(unit, new MeshStandardMaterial({ color: '#d6a419', roughness: 0.6 })); m.scale.set(0.12, 0.01, 6.2); m.position.set(x, 0.012, -3.4); group.add(m) }
      for (const x of [-7, 7]) {
        const chain = new Mesh(new CylinderGeometry(0.02, 0.02, 2.2, 8), new MeshStandardMaterial({ color: '#222', metalness: 0.8 })); chain.position.set(x, 6.4, -4.4); group.add(chain)
        const shade = new Mesh(new ConeGeometry(0.55, 0.42, 24, 1, true), new MeshStandardMaterial({ color: '#2a2c31', metalness: 0.7, roughness: 0.5, side: DoubleSide })); shade.position.set(x, 5.2, -4.4); group.add(shade)
        const bulb = new Mesh(new SphereGeometry(0.13, 14, 10), new MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffb457', emissiveIntensity: 4 })); bulb.position.set(x, 5.0, -4.4); group.add(bulb)
        glow('#ffb457', 1.1, [x, 4.95, -4.4], group, 0.55); spot('#ffb457', 38, x, 5.0, -4.4, [x * 0.4, 0, -2], 0.75)
      }
    } else if (name === 'boss') {
      cast('boss', 'm_idle_neutral_01', 0, 0, 0.1, { speed: 0.8, offset: 0 })
      const own = lamp
      own('#ffd2a6', 1.1, 1.1, 2.1, 1.1); own('#3fd2dc', 5, -1.2, 2.2, -1.1); own('#ff8a30', 5, 1.3, 1.5, -1); own('#cfe2ff', 0.8, -0.7, 1.6, 1.5)
      vehicle(lorry({ lights: sink, cab: '#2d5fa8', body: '#cfd2d6' }), -4, -10.4, 0.08); vehicle(lorry({ lights: sink, cab: '#2f7a4c', body: '#a8332c' }), 4, -10.8, -0.1) // lorry headlights behind him
      // the tea glass he has thrown into the air, turning slowly, with a few drops falling from it
      const glassOfTea = new Mesh(new CylinderGeometry(0.036, 0.03, 0.09, 16), new MeshPhysicalMaterial({ color: '#e0962e', roughness: 0.08, transmission: 0.5, transparent: true, opacity: 0.85, emissive: '#7a4306', emissiveIntensity: 0.6 }))
      group.add(glassOfTea)
      const drops = Array.from({ length: 6 }, () => glow('#ffc66a', 0.06, [0, 0, 0], group, 0.7))
      updates.push((t) => {
        const u = (t * 0.45) % 1, y = 1.85 + Math.sin(u * Math.PI) * 0.7
        glassOfTea.position.set(0.42, y, 0.3); glassOfTea.rotation.set(t * 2.4, 0, t * 1.7)
        drops.forEach((d, k) => { const v = Math.max(0, u - 0.05 - k * 0.035); d.position.set(0.42 + Math.sin(k * 2.1) * 0.08, 1.85 + Math.sin(v * Math.PI) * 0.7 - k * 0.04, 0.3); d.material.opacity = 0.55 * (1 - k / 7) })
      })
      // the last parcel waits at his feet, its gold seal catching the light: what the night is for
      claim('last parcel', 0.95, 0.25, 0.6, 0.6); jobs.push(put(group, 'cardboard_box_01', 0.95, 0, 0.25, 0.4, 1))
      const lastSeal = new Mesh(unit, new MeshStandardMaterial({ color: '#f1b53a', metalness: 1, roughness: 0.25, emissive: '#7a4a00', emissiveIntensity: 0.7 })); lastSeal.scale.set(0.13, 0.006, 0.13); lastSeal.position.set(0.95, 0.5, 0.25); lastSeal.rotation.y = Math.PI / 4 + 0.4; group.add(lastSeal)
      glow('#ffd27a', 0.8, [0.95, 0.55, 0.25], group, 0.35)
      pace('porter', [-6, -3.2], [6, -3.2], 3); thing('Barrel_01', -2.4, 0.6); thing('wooden_crate_01', 2.5, 0.5, 0.5)
    } else if (name === 'lorry') {
      const truck = vehicle(lorry({ lights: sink }), -1.2, -22, 0, false), rick = vehicle(lorry({ lights: sink, cab: '#2d5fa8', body: '#cfd2d6' }), 3, -30, 0, false) // a second lorry in the oncoming lane
      // spray thrown up by the lorry's wheels on the wet road
      const spray = Array.from({ length: 22 }, () => glow('#cfd8e6', 0.5, [0, 0, 0], truck.root, 0.14))
      updates.push((t) => spray.forEach((w, k) => {
        const u = (t * 1.6 + k / spray.length) % 1, side = k % 2 ? 1 : -1, row = [-2.65, -1.55, 2.15][k % 3]
        w.position.set(side * (1.35 + u * 0.7), 0.2 + u * 0.9, row - u * 0.8); w.scale.setScalar(0.35 + u * 1.1); w.material.opacity = 0.2 * (1 - u)
      }))
      vehicle(lorry({ lights: sink, beam: false }), 6.6, -12, 0.06) // one parked up the street, lights on
      updates.push((t, dt) => {
        truck.root.position.z = -34 + ((t * 7.5) % 40)
        rick.root.position.z = -36 + ((t * 5.2 + 14) % 40)
        for (const w of truck.wheels) w.rotation.x += dt * 13
        for (const w of rick.wheels) w.rotation.x += dt * 11
      })
      spot('#ffb457', 25, 4.5, 6, 2, [0, 0, -6], 0.8)
      // the city watches it go by: a shopkeeper and a night watchman at the kerbs, turned to the road
      cast('manA', 'm_idle_neutral_03', -8.4, -2.2, Math.PI / 2 - 0.3); cast('manB', 'm_idle_neutral_01', 8.3, -4.5, -Math.PI / 2 + 0.3)
    } else if (name === 'tea') {
      thing('CoffeeCart_01', 4.7, -0.8, -Math.PI / 2 - 0.2, 1.3); jobs.push(put(group, 'brass_pot_01', 4.3, 1.02, -0.5, 0, 0.8))
      thing('chinese_stool', 2.2, 0.3, 0, 0.5); thing('chinese_stool', 2.2, 1.4, 0.5, 0.5)
      cast('manA', 'm_gestic_talk_relaxed_01', 6.2, -0.9, -Math.PI / 2)
      cast('manB', 'm_drink_drinking', 3.2, -0.3, Math.PI / 2 - 0.25)
      cast('builder', 'm_gestic_talk_cool', 3.4, 1.1, 2.48)
      // the stall: striped canopy on four poles, a hanging bulb, a steaming kettle, glasses of tea and a sign
      const stripes = (() => { const c = makeCanvas(); c.width = 128; c.height = 32; const x = c.getContext('2d')!; for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#e9ddc2' : '#b3262c'; x.fillRect(k * 16, 0, 16, 32) } const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t })()
      const canopy = new Mesh(new PlaneGeometry(3.4, 2.4), new MeshStandardMaterial({ map: stripes, side: DoubleSide, roughness: 0.9 }))
      canopy.rotation.set(-Math.PI / 2 + 0.18, 0, 0); canopy.position.set(4.7, 2.7, -0.7); group.add(canopy)
      const pole = new MeshStandardMaterial({ color: '#3a2a1e', roughness: 0.8 })
      for (const [x, z] of [[3.1, 0.4], [6.3, 0.4], [3.1, -1.8], [6.3, -1.8]]) { const m = new Mesh(new BoxGeometry(0.07, 2.7, 0.07), pole); m.position.set(x, 1.35, z); group.add(m) }
      const bulb = new Mesh(new SphereGeometry(0.1, 14, 10), new MeshStandardMaterial({ color: '#ffd9a0', emissive: '#ffb457', emissiveIntensity: 4 })); bulb.position.set(4.4, 2.35, -0.4); group.add(bulb)
      glow('#ffb457', 1.3, [4.4, 2.35, -0.4], group, 0.6); spot('#ffb457', 20, 4.4, 2.35, -0.4, [4.2, 0, -0.2], 0.9)
      const sign = canvasPlane(1.6, 0.5, [512, 160], (c) => { c.fillStyle = '#16120d'; c.fillRect(0, 0, 512, 160); c.fillStyle = '#ffce55'; c.font = '800 110px "Arial Narrow", Arial'; c.textAlign = 'center'; c.fillText('TEA · CHAI', 256, 122) })
      sign.position.set(4.7, 2.45, 0.5); group.add(sign)
      const glassMat = new MeshPhysicalMaterial({ color: '#d98a2b', roughness: 0.1, transmission: 0.6, transparent: true, opacity: 0.85, emissive: '#6b3a05', emissiveIntensity: 0.4 })
      for (let k = 0; k < 5; k++) { const g2 = new Mesh(new CylinderGeometry(0.035, 0.03, 0.08, 14), glassMat); g2.position.set(3.95 + k * 0.1, 1.07, -0.2); group.add(g2) }
      const steam = Array.from({ length: 9 }, () => glow('#e8edf5', 0.2, [0, 0, 0], group, 0.1))
      updates.push((t) => steam.forEach((w, k) => { const u = (t * 0.3 + k / steam.length) % 1; w.position.set(4.2 + Math.sin(u * 6 + k) * 0.06, 1.18 + u * 0.9, -0.5); w.scale.setScalar(0.1 + u * 0.35); w.material.opacity = 0.2 * (1 - u) })) // kettle steam
      // a late walker crosses the wet road under an umbrella, and crates wait by the kerb on the far side
      claim('walker lane', 3.7, -9.4, 1.2, 9)
      cast('porter', 'm_walk_neutral_01', 3.7, -13.4, 0, {}, (p) => {
        const brolly = new Group(), dome = new Mesh(new ConeGeometry(0.62, 0.26, 18, 1, true), new MeshStandardMaterial({ color: '#1d3a5c', roughness: 0.8, side: DoubleSide }))
        const stick = new Mesh(new CylinderGeometry(0.012, 0.012, 0.9, 6), new MeshStandardMaterial({ color: '#15110d', metalness: 0.6 }))
        dome.position.y = 0.45; stick.position.y = 0; brolly.add(dome, stick); brolly.position.set(0.12, 1.62, 0.1); p.root.add(brolly)
        updates.push((t) => { const along = ((t + 3) * 1.1) % 16, back = along > 8, u = (back ? 16 - along : along) / 8; p.root.position.set(3.7, 0, -13.4 + 8 * u); p.root.rotation.y = back ? 0 : Math.PI })
      }, false)
      stack(1.0, -6.4); thing('plastic_crate_01', 2.4, -4.4, 0.4, 0.7)
      const fast = vehicle(lorry({ lights: sink }), -2.6, -40, 0, false) // streaks past the stall
      updates.push((t, dt) => { fast.root.position.z = -45 + ((t * 20) % 70); for (const w of fast.wheels) w.rotation.x += dt * 30 })
    } else if (name === 'specs') {
      // a dark, lightly raining highway seen through the specs: hoardings stand still on the verges, a convoy of lorries drives past in a single line
      const V = 11 // m/s
      const PALETTE: [string, string][] = [['#d8620f', '#8e1620'], ['#2d5fa8', '#cfd2d6'], ['#2f7a4c', '#a8332c'], ['#c8941a', '#444a52'], ['#7a2d6b', '#d6d2c4']]
      const convoy = Array.from({ length: 5 }, (_, k) => vehicle(lorry({ lights: sink, cab: PALETTE[k % 5][0], body: PALETTE[k % 5][1], beam: k < 2 }), 0.4, 40, Math.PI, false))
      const mist = convoy.map((c) => Array.from({ length: 6 }, () => glow('#cfd8e6', 0.5, [0, 0, 0], c.root, 0.1))) // spray thrown up behind each lorry
      const steel = new MeshStandardMaterial({ color: '#2b2e34', metalness: 0.7, roughness: 0.5 })
      // hoardings on both verges: fixed, naming districts; repainted at once when the visitor picks a state
      let cursor = 0
      const nextBoard = () => { const s = boardSequence(region); return s[cursor++ % s.length] }
      const SPOTS: [number, number][] = [[-8.8, -2], [8.6, -6], [-8.8, -10], [8.6, -22], [-8.8, -23.5], [8.6, -28], [-8.8, -30], [8.6, -34]] // a long road of boards; none beyond -34, where the men's scene would see them // none further on: the men's scene begins 46 m ahead
      const paints = SPOTS.map(([x, z]) => {
        const side = x > 0 ? 1 : -1
        const c = makeCanvas(); c.width = 1024; c.height = 640
        const tex = new CanvasTexture(c); tex.colorSpace = SRGBColorSpace; tex.anisotropy = 4
        const g = new Group(), face = new Mesh(front, new MeshBasicMaterial({ map: tex, color: '#b9c3bb' }))
        face.scale.set(5.6, 3.5, 1); face.position.set(0, 4.1, 0.06) // up on tall posts, above the lorries
        const back = new Mesh(unit, steel); back.scale.set(5.7, 3.6, 0.08); back.position.set(0, 4.1, 0)
        g.add(face, back)
        for (const dx of [-2.4, 2.4]) { const leg = new Mesh(unit, steel); leg.scale.set(0.12, 4.3, 0.12); leg.position.set(dx, 2.15, -0.06); g.add(leg) }
        g.position.set(x, 0, z); g.rotation.y = -side * 0.42; group.add(g) // turned to the road, readable through the lens
        return (b: HighwayBoard) => { paintBoard(c.getContext('2d')!, b); tex.needsUpdate = true }
      })
      // between the boards, the work of the night: at each town a lorry stands at the kerb, porters loading and unloading cartons
      stack(-6.1, -20.6); stack(-6.1, -27) // on the left verge, beyond the lorries' lane, porters carry cartons from one stack to the other
      pace('porter', [-5.1, -21.6], [-5.1, -26.2], 1); pace('builder', [-4.3, -26], [-4.3, -21.8], 1, 2.1)
      stack(4.6, -19.6) // and on the right verge, a little further on, a man carrying cartons to the stack
      pace('manA', [5.0, -14.6], [5.0, -18.8], 1, 0.8)
      lamp('#ffd9a0', 1.6, -4.2, 3.2, -26); lamp('#ffd9a0', 1.6, 4.6, 3.2, -14)
      const repaint = () => { cursor = 0; for (const p of paints) p(nextBoard()) }
      repaint()
      regionWatch.push(repaint)
      updates.push((t, dt, _move, active) => {
        convoy.forEach((c, k) => {
          const z = 40 - ((t * V + k * 27.2) % 136) // spaced out, so both lenses keep their boards in view
          c.root.visible = active || (z > -26 && z < 22) // beside the next scenes the convoy stays out of their ground
          c.root.position.set(-2.5 + Math.sin(t * 0.3 + k * 1.7) * 0.08, Math.sin(t * 5 + k) * 0.008, z) // keep left: the lorries run in the left lane
          for (const w of c.wheels) w.rotation.x += dt * V / 0.52
          mist[k].forEach((m, n) => {
            const u = (t * 1.4 + n / 6) % 1, side = n % 2 ? 1 : -1
            m.position.set(side * (1.15 + u * 0.7), 0.25 + u * 1.0, -3.4 - u * 2.4 - (n % 3) * 0.3); m.scale.setScalar(0.4 + u * 1.5); m.material.opacity = 0.11 * (1 - u)
          })
        })
      })
    } else if (name === 'men') {
      const pole = new Mesh(new BoxGeometry(0.16, 4.4, 0.16), new MeshStandardMaterial({ color: '#16181d', metalness: 0.6, roughness: 0.5 }))
      pole.position.set(-6.3, 2.2, -1.4); group.add(pole); claim('clock post', -6.3, -1.4, 0.4, 0.4)
      const face = canvasPlane(1.1, 1.1, [512, 512], (c) => {
        c.fillStyle = '#f1e4b8'; c.beginPath(); c.arc(256, 256, 250, 0, 7); c.fill(); c.strokeStyle = '#2a1d10'; c.lineWidth = 12
        for (let h = 0; h < 12; h++) { const a = h * Math.PI / 6; c.beginPath(); c.moveTo(256 + 200 * Math.sin(a), 256 - 200 * Math.cos(a)); c.lineTo(256 + 232 * Math.sin(a), 256 - 232 * Math.cos(a)); c.stroke() }
        const hand = (turn: number, len: number, width: number) => { c.lineWidth = width; c.beginPath(); c.moveTo(256, 256); c.lineTo(256 + len * Math.sin(turn), 256 - len * Math.cos(turn)); c.stroke() }
        hand((4 + 55 / 60) * Math.PI / 6, 130, 18); hand(55 * Math.PI / 30, 190, 10) // five minutes to five
      })
      face.position.set(-6.3, 4.6, -1.3); group.add(face); glow('#ffe2a0', 2.4, [-6.3, 4.6, -1.3], group, 0.4)
      cast('porter', 'm_idle_neutral_03', -4.6, 0.6, Math.PI) // a man's back
      cast('boss', 'm_idle_neutral_01', 0, 0.9, 0); cast('manA', 'm_idle_neutral_03', -1.7, -0.3, 0.2); cast('manB', 'm_gestic_talk_cool', 1.7, -0.4, -0.35)
      cast('builder', 'm_idle_neutral_01', -3.1, -1.5, 0.3); cast('porter', 'm_idle_neutral_03', 3.1, -1.6, -0.3)
      vehicle(lorry({ lights: sink, cab: '#2d5fa8', body: '#cfd2d6' }), -5, -11, 0.1); vehicle(lorry({ lights: sink }), 0, -12, 0); vehicle(lorry({ lights: sink, cab: '#2f7a4c', body: '#a8332c' }), 5, -11.4, -0.1) // lorries behind, headlights on
    } else if (name === 'flip') {
      // the hero beat: low angle against the night sky. The glasses are in his right hand; he lifts them to his face and slides them on
      const flying = glassesProp(false, false, true); flying.visible = true; group.add(flying)
      sink({ kind: 'point', colour: '#ffd9a0', power: 0.4, distance: 2, parent: flying, pos: [0, 0, 0] })
      let lifted = 0, slid = 0
      const ease = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u) }
      cast('boss', 'm_idle_neutral_01', 0, 0, 0.12, { speed: 0.55, offset: 0 }, (p) => {
        const hand = new Vector3(), faceAt = new Vector3(), other = new Vector3()
        const left = p.root.getObjectByName('Bip01_L_Hand')
        reach(p, () => { // the right hand comes up in front of the face; the left stays where it is
          left?.getWorldPosition(other); p.head?.getWorldPosition(faceAt)
          return [other.clone(), faceAt.clone().add(new Vector3(0.05, -0.05, 0.34 - 0.2 * slid))]
        }, () => lifted)
        updates.push((_t, _dt, move) => {
          lifted = ease(0.15, 0.55, move); slid = ease(0.55, 0.75, move)
          const wear = move > 0.75
          if (p.glasses) p.glasses.visible = wear
          flying.visible = !wear
          if (wear || !p.hand || !p.head) return
          p.hand.getWorldPosition(hand); group.worldToLocal(hand)
          flying.position.set(hand.x - 0.06, hand.y + 0.03, hand.z + 0.04) // pinched at the temple, lenses facing out
          flying.rotation.set(0, 0.12, 0); flying.scale.setScalar(1)
          if (p.glasses && slid > 0) { p.glasses.getWorldPosition(faceAt); group.worldToLocal(faceAt); flying.position.lerp(faceAt, slid) }
        })
      })
      // an open night sky for the low angle: a pale moon and a dome of stars
      glow('#cfe0ff', 4.5, [-7, 12, -16], group, 0.5)
      const dome = new BufferGeometry()
      dome.setAttribute('position', new BufferAttribute(Float32Array.from({ length: 360 * 3 }, (_, k) => { const a = random() * 6.283, h = 0.25 + random() * 0.7, r = 34; return k % 3 === 0 ? Math.cos(a) * r * (1 - h * 0.4) : k % 3 === 1 ? 6 + h * 26 : Math.sin(a) * r * (1 - h * 0.4) - 8 }), 3))
      group.add(new Points(dome, new PointsMaterial({ color: '#dbe6ff', size: 0.22, transparent: true, opacity: 0.85, fog: false })))
      vehicle(lorry({ lights: sink, cab: '#d9a31c', body: '#444a52' }), 4.4, -8.5, -0.3) // a yellow-cabbed lorry in the corner of the frame
      vehicle(lorry({ lights: sink, cab: '#2d5fa8', body: '#cfd2d6' }), -4.6, -9.5, 0.18)
      // the low angle looks up past two lit lamp posts, with the street's wires sagging across the stars between them
      const a = post(-3.2, -2.4, Math.PI / 2 - 0.3), b = post(2.6, -3.6, -Math.PI / 2 + 0.3)
      const wire = new LineBasicMaterial({ color: '#0d0f14' })
      for (const dy of [0.35, 0.7, 1.05]) {
        const curve = new CatmullRomCurve3([new Vector3(a[0] - 0.4, a[1] + dy, a[2]), new Vector3((a[0] + b[0]) / 2, a[1] + dy - 0.55, (a[2] + b[2]) / 2), new Vector3(b[0] + 0.4, b[1] + dy, b[2])])
        group.add(new LineSegments(new BufferGeometry().setFromPoints(curve.getPoints(24).flatMap((v, k, all) => (k ? [all[k - 1], v] : []))), wire))
      }
      spot('#ffb457', 24, -3, 4.5, 3, [0, 1.6, 0], 0.5); spot('#4fc7d6', 18, 2.6, 4, -3.5, [0, 1.8, 0], 0.5)
      // the sky is not bare: tall flats climb both edges of the frame with a few windows still lit (one texture, shared),
      // a second layer of fine stars, soft cloud drifting under the moon and a plane blinking across the top
      const flats = canvasPlane(7, 24, [224, 768], (c) => {
        c.fillStyle = '#0b0d13'; c.fillRect(0, 0, 224, 768)
        for (let y = 12; y < 760; y += 24) for (let x = 10; x < 214; x += 28) if (random() < 0.22) { c.globalAlpha = 0.55 + random() * 0.45; c.fillStyle = random() < 0.7 ? '#ffc874' : '#9fd8e6'; c.fillRect(x, y, 14, 12) }
      })
      flats.position.set(-11, 12, -18); flats.rotation.y = 0.3; group.add(flats)
      const flatsRight = flats.clone(); flatsRight.position.set(11.5, 12, -19); flatsRight.rotation.y = -0.3; flatsRight.scale.x = -1; group.add(flatsRight)
      const fine = new BufferGeometry()
      fine.setAttribute('position', new BufferAttribute(Float32Array.from({ length: (phone ? 140 : 320) * 3 }, (_, k) => { const a = random() * 6.283, h = 0.2 + random() * 0.75, r = 30; return k % 3 === 0 ? Math.cos(a) * r * (1 - h * 0.4) : k % 3 === 1 ? 5 + h * 24 : Math.sin(a) * r * (1 - h * 0.4) - 6 }), 3))
      group.add(new Points(fine, new PointsMaterial({ color: '#f3f6ff', size: 0.07, transparent: true, opacity: 0.9, fog: false })))
      const wisps = ([[-9, 9, -22, 14, 0.9], [8, 12, -24, 18, 1.2], [0, 15, -26, 16, 0.7]] as const).map(([x, y, z, size, drift]) => ({ s: glow('#2c3a66', size, [x, y, z], group, 0.26), x, drift }))
      const plane = glow('#ff5a44', 0.7, [0, 17, -20], group, 0.9)
      updates.push((t, _dt, _move, active) => {
        wisps.forEach(({ s, x, drift }) => { s.position.x = ((x + t * drift * 0.35 + 30) % 60) - 30 })
        plane.visible = active; plane.position.x = ((t * 1.1) % 50) - 25; plane.material.opacity = Math.sin(t * 6) > 0.4 ? 0.95 : 0.12
      })
    } else if (name === 'eyes') {
      cast('boss', 'm_idle_neutral_01', 0, 0, 0, { reflect: true, reflection: rearView.texture, speed: 0.6, offset: 0 })
      // the three lorries behind the camera whose lights are in his glasses
      const behind = [-3.2, 0, 3.2].map((x) => vehicle(lorry({ lights: sink, cab: x ? '#2d5fa8' : '#d8620f', body: x ? '#cfd2d6' : '#8e1620' }), x, 13, Math.PI, false))
      updates.push((t, dt) => behind.forEach((c, k) => { c.root.position.z = 13 - ((t * 0.9 + k * 0.6) % 3); for (const w of c.wheels) w.rotation.x -= dt * 2 })) // closing slowly
      for (const x of [-3.2, 0, 3.2]) { spot('#ffe8c0', 5, x * 0.6, 1.1, 6, [0, 1.65, 0], 0.22) }
    } else if (name === 'touch') {
      // a side arc: he adjusts his glasses; a lorry waits behind him in the rain
      cast('boss', 'm_idle_touch_face_01', 0, 0, 0, { speed: 0.7, offset: 0 })
      vehicle(lorry({ lights: sink, beam: false }), 0.6, -9, 0.08); vehicle(lorry({ lights: sink, cab: '#2f7a4c', body: '#a8332c' }), -4.6, -8.6, 0.2)
      spot('#ffe8c0', 20, -2.5, 1.7, 3.2, [0, 1.65, 0], 0.3); spot('#ff9a4a', 14, 3, 2.2, -1.5, [0, 1.65, 0], 0.4)
    } else if (name === 'coin') {
      // luck turns: he flicks a gold coin off his thumb, it climbs into the light, falls, and he snatches it out of the air, then laughs
      const coin = goldCoin(); coin.scale.multiplyScalar(0.32) // a real coin's size, if a big one
      group.add(coin)
      const flash = glow('#ffd27a', 0.5, [0, 0, 0], coin, 0) // the star on the coin catches the light as it lands
      const sparks = new Points(new BufferGeometry().setAttribute('position', new BufferAttribute(Float32Array.from({ length: 40 * 3 }, () => (random() - 0.5) * 0.9), 3)), new PointsMaterial({ color: '#ffe6a8', size: 0.03, transparent: true, opacity: 0, depthWrite: false, blending: AdditiveBlending }))
      group.add(sparks); spot('#ffe3ac', 40, 0, 7, 0.4, [0, 1.6, 0], 0.3)
      let tossed = -1, laugh = 0
      const palm = new Vector3(), other = new Vector3()
      cast('boss', 'm_idle_neutral_01', 0, 0, 0, { bare: true, offset: 0 }, (p) => {
        const left = p.root.getObjectByName('Bip01_L_Hand')
        // the right hand stays out in front of his chest, palm up: it throws from there and catches there, then lifts the coin to his eyes
        reach(p, () => { left?.getWorldPosition(other); return [other.clone(), p.root.localToWorld(new Vector3(-0.16, 1.18 + 0.3 * laugh, 0.36 - 0.12 * laugh))] }, () => 1)
        smile(p, () => 0.15 + 0.85 * laugh)
        updates.push((t, _dt, move, active) => {
          if (!active) { tossed = -1; laugh = 0 }
          else if (tossed < 0 && move > 0.12) tossed = t
          const air = tossed < 0 ? 0 : t - tossed, up = 1.25 // seconds in the air
          if (p.hand) { p.hand.getWorldPosition(palm); group.worldToLocal(palm) }
          const u = Math.min(1, air / up)
          coin.position.set(palm.x + 0.02, palm.y + 0.06 + Math.sin(Math.PI * u) * 1.5, palm.z + 0.03)
          if (air > 0 && air < up) coin.rotation.set(air * 26, 0.4, 0) // spinning only while it flies
          else coin.rotation.set(Math.PI / 2 - 0.3, 0, 0) // flat on the thumb, then face up in his palm: heads
          const caught = air >= up ? Math.min(1, (air - up) / 0.6) : 0
          laugh = caught
          flash.material.opacity = air >= up ? 0.9 * Math.max(0, 1 - (air - up) / 1.2) : 0
          flash.scale.setScalar(0.3 + caught * 0.5)
          ;(sparks.material as PointsMaterial).opacity = flash.material.opacity
          sparks.position.copy(coin.position)
        })
      })
      vehicle(lorry({ lights: sink, cab: '#2d5fa8', body: '#cfd2d6' }), -4.2, -10, 0.1); vehicle(lorry({ lights: sink, cab: '#2f7a4c', body: '#a8332c' }), 4.2, -10, -0.1)
      cast('builder', 'm_cheer_01', 3.4, -2.6, -0.4); cast('manA', 'm_cheer_01', -3.4, -2.6, 0.4)
    } else if (name === 'sunset') {
      cast('boss', 'm_drink_drinking', 0, 0, 0.12, { speed: 0.75, offset: 0 })
      cast('manB', 'm_idle_neutral_03', -1.9, -0.7, 0.4); cast('manA', 'm_idle_neutral_01', 2.0, -1.0, -0.45) // close enough to stand in the frame with him
      vehicle(lorry({ lights: sink, beam: false }), 4.6, -10, -0.2)
      // the storm has passed: the red lorry rests on the road, the tea cart is open again, and birds cross the pink sky
      vehicle(lorry({ lights: sink, beam: false, cab: '#d8620f', body: '#8e1620' }), -4.4, -12.5, 0.22)
      thing('CoffeeCart_01', -5.6, -3.6, Math.PI / 2 + 0.3, 1.3); jobs.push(put(group, 'brass_pot_01', -5.3, 1.02, -3.4, 0, 0.8))
      glow('#ffb457', 0.9, [-5.4, 2.0, -3.4], group, 0.5); lamp('#ffb457', 2, -5.4, 2, -3.4)
      post(6.8, -5.5, -Math.PI / 2)
      birds(9, [-14, 6.5, -24], -0.12)
      const sun = [glow('#ffb070', 26, [-4, 3.2, -40], group, 0.85), glow('#ff7a8a', 46, [-4, 3.4, -42], group, 0.35)] // a low sun behind the hills
      updates.push((_t, _dt, _move, active) => sun.forEach((g) => { g.visible = active })) // 40 m of road ahead is only 6 m in front of the next scene's camera
      for (const [x, z, s] of [[-30, -14, 9], [32, -18, 11], [-44, -24, 13]]) { const hill = new Mesh(new ConeGeometry(s, s * 0.6, 7), new MeshStandardMaterial({ color: '#2a1f26', roughness: 1 })); hill.position.set(x, s * 0.2, z); group.add(hill) }
    } else if (name === 'sunrise') {
      wall(15, 5.4, 0, -7.4); const door = new Mesh(unit, shutter); door.scale.set(5.4, 3.8, 0.14); door.position.set(1.6, 1.9, -7.08); group.add(door)
      glow('#ffd27a', 7, [-3, 5.5, -9], group, 0.4)
      const truck = vehicle(lorry({ lights: sink, beam: false }), 11, -4.4, -Math.PI / 2, false)
      claim('lorry arrives', 5.2, -4.4, 7, 2.6)
      // the shop wakes: the shutter rolls up as the lorry pulls in and warm light from inside spills across the pavement
      const within = new Mesh(new PlaneGeometry(5.4, 3.8), new MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0, depthWrite: false })); within.position.set(1.6, 1.9, -7.16); group.add(within)
      spot('#ffd9a0', 22, 1.6, 2.4, -5.9, [1.6, 0, -2.2], 0.7)
      updates.push((_t, _dt, move) => {
        const u = Math.min(1, Math.max(0, (move - 0.15) / 0.65)), e = u * u * (3 - 2 * u)
        door.scale.y = 3.8 * (1 - 0.62 * e); door.position.y = 3.8 - door.scale.y / 2
        ;(within.material as MeshBasicMaterial).opacity = 0.8 * e
      })
      updates.push((_t, _dt, move) => {
        const x = 11 - 5.8 * Math.min(1, move * 1.4) // arrives as the camera comes down
        for (const w of truck.wheels) w.rotation.x += (truck.root.position.x - x) / 0.52
        truck.root.position.x = x
      })
      cast('porter', 'm_idle_neutral_01', -1.1, 0.2, Math.PI / 2, { arms: 'm_hold_bag_idle' }); cast('builder', 'm_idle_neutral_01', 1.1, 0.2, -Math.PI / 2, { arms: 'm_hold_bag_idle' })
      jobs.push(put(group, 'cardboard_box_01', 0, 1.1, 0.2, 0).then(() => {})) // the parcel between their hands
      stack(-4.6, -2.4); thing('Barrel_01', 7.5, -1.2)
      // the rest of the street wakes: a second stack by the wall, a porter carrying cartons to it, the shop's board, birds overhead
      stack(-7.4, -5.6); thing('plastic_crate_01', -6.2, -1.2, 0.3, 0.7); thing('wooden_crate_01', -8.4, -2.4, -0.4)
      pace('manA', [-2.6, -4.6], [-6.4, -4.6], 1, 0.6)
      const board = canvasPlane(5.2, 0.9, [1300, 225], (c) => { c.fillStyle = '#0f2f3a'; c.fillRect(0, 0, 1300, 225); c.strokeStyle = '#e3a11c'; c.lineWidth = 12; c.strokeRect(6, 6, 1288, 213); c.fillStyle = '#ffce55'; c.textAlign = 'center'; c.font = '800 120px "Arial Narrow", Arial'; c.fillText('DELIVERY POINT · OPEN 5 AM', 650, 156, 1240) })
      board.position.set(-3.4, 4.5, -7.1); group.add(board); glow('#ffce55', 2.6, [-3.4, 4.5, -7.0], group, 0.18)
      post(-9.4, -3.2, Math.PI / 2)
      birds(7, [-16, 7, -18], 0.08)
    } else if (name === 'handover') {
      // the promise kept: the hero gives the parcel to the customer, who has waited for it all night, and she smiles
      let given = 0
      const parcel = new Group()
      const side = (sign: number): [Vector3, Vector3] => { parcel.updateWorldMatrix(true, false); parcel.getWorldPosition(held); return [new Vector3(held.x + sign * 0.23, held.y - 0.02, held.z - 0.12), new Vector3(held.x + sign * 0.23, held.y - 0.02, held.z + 0.12)] }
      const held = new Vector3(), smooth = (a: number, b: number, x: number) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u) }
      cast('boss', 'm_idle_neutral_01', -0.55, 0.1, Math.PI / 2 - 0.45, { smoke: false }, (p) => { reach(p, () => side(-1), () => 1); smile(p, () => 0.3 + 0.7 * given) }) // he holds it from his side and smiles as she takes it; no cigar at a customer's door
      cast('mother', 'f_idle_neutral_01', 0.55, 0.1, -Math.PI / 2 + 0.45, {}, (p) => {
        reach(p, () => side(1), () => smooth(0.1, 0.55, given)) // and she reaches out and takes it
        smile(p, () => 0.5 + 0.8 * given) // the smile and the soft, creased eyes grow as the parcel reaches her
        const bone = p.root.getObjectByName('Bip01_Spine2'); if (!bone) return // the film's yellow and teal sari: a teal drape across the shoulder
        group.updateMatrixWorld(true)
        const c = p.root.worldToLocal(bone.getWorldPosition(new Vector3()))
        const path = new CatmullRomCurve3([[0.13, 0.12, 0.0], [0.09, 0.03, 0.115], [0.0, -0.07, 0.14], [-0.09, -0.18, 0.115], [-0.12, -0.27, 0.04]].map(([x, y, z]) => new Vector3(c.x + x, c.y + y, c.z + z)))
        const drape = new Mesh(new TubeGeometry(path, 24, 0.017, 8), new MeshStandardMaterial({ color: '#0f6b66', roughness: 0.85 }))
        const trim = new Mesh(new TubeGeometry(path, 24, 0.0065, 6), new MeshStandardMaterial({ color: '#e3a11c', metalness: 0.8, roughness: 0.35 }))
        trim.position.z += 0.012
        p.root.add(drape, trim); bone.attach(drape); bone.attach(trim)
      })
      // the parcel between their hands: brown carton, gold tape and the gold diamond seal, sliding from his hands to hers
      const carton = new Mesh(unit, new MeshStandardMaterial({ color: '#a67a4b', roughness: 0.85 })); carton.scale.set(0.44, 0.3, 0.36)
      const goldTape = new MeshStandardMaterial({ color: '#f1b53a', metalness: 1, roughness: 0.25, emissive: '#7a4a00', emissiveIntensity: 0.5 })
      const tape = new Mesh(unit, goldTape); tape.scale.set(0.06, 0.304, 0.364)
      const seal = new Mesh(unit, goldTape); seal.scale.set(0.1, 0.1, 0.012); seal.position.set(0, 0.04, 0.186); seal.rotation.z = Math.PI / 4
      parcel.add(carton, tape, seal); group.add(parcel)
      updates.push((_t, _dt, move) => { given = move; parcel.position.set(-0.07 + 0.14 * move, 1.05 + Math.sin(move * Math.PI) * 0.04, 0.25) })
      lamp('#ffd9a0', 2.2, 0, 1.7, 1.4)
      cast('elder', 'm_gestic_laugh_loud', -2.0, -0.6, 0.5)
      cast('porter', 'm_cheer_01', -3.2, -1.9, 0.3); cast('builder', 'm_gestic_laugh_loud', 3.2, -1.9, -0.35)
      vehicle(lorry({ lights: sink, beam: false }), 0, -7.8, Math.PI / 2)
      stack(3.4, -4.2); glow('#ffc27a', 6, [-2, 3.6, -10], group, 0.3)
    } else if (name === 'thanks') {
      // at her door: she hugs the parcel to her chest, smiling, and thanks him; he waves from the lorry's step and goes on to the next town
      cast('mother', 'f_idle_neutral_01', 0.6, 0.4, -0.35, {}, (p) => {
        const box = new Group()
        const carton = new Mesh(unit, new MeshStandardMaterial({ color: '#a67a4b', roughness: 0.85 })); carton.scale.set(0.44, 0.3, 0.36)
        const band = new MeshStandardMaterial({ color: '#f1b53a', metalness: 1, roughness: 0.25, emissive: '#7a4a00', emissiveIntensity: 0.5 })
        const tape = new Mesh(unit, band); tape.scale.set(0.06, 0.304, 0.364)
        const seal = new Mesh(unit, band); seal.scale.set(0.1, 0.1, 0.012); seal.position.set(0, 0.04, 0.186); seal.rotation.z = Math.PI / 4
        box.add(carton, tape, seal); p.root.add(box); box.position.set(0, 1.12, 0.3) // held against her, in front of the chest
        const at = new Vector3()
        reach(p, () => { box.getWorldPosition(at); const r = new Vector3(0.24, 0, 0).applyQuaternion(p.root.quaternion); return [at.clone().add(r), at.clone().sub(r)] }, () => 1)
        smile(p, () => 1)
      })
      // her doorway: a lit door, a step and a lamp
      wall(6, 3.6, 1.2, -1.4); const doorway = new Mesh(unit, new MeshStandardMaterial({ color: '#7a5330', emissive: '#c9822f', emissiveIntensity: 0.35 })); doorway.scale.set(1.1, 2.2, 0.05); doorway.position.set(1.2, 1.1, -1.12); group.add(doorway)
      lamp('#ffd9a0', 2.4, 1.2, 2.4, -0.4)
      // her home at dawn: lit windows with grilles either side of the door, a nameplate, a pot of tulsi, and the morning's kolam on the ground
      const pane = new MeshStandardMaterial({ color: '#ffcf8a', emissive: '#ffae4a', emissiveIntensity: 0.9 }), bar = new MeshStandardMaterial({ color: '#1b1d22', metalness: 0.6, roughness: 0.5 })
      for (const x of [-0.9, 3.3]) {
        const w = new Mesh(unit, pane); w.scale.set(1.1, 1.0, 0.04); w.position.set(x, 1.85, -1.12); group.add(w)
        for (let k = -2; k <= 2; k++) { const r = new Mesh(unit, bar); r.scale.set(0.03, 1.0, 0.05); r.position.set(x + k * 0.22, 1.85, -1.08); group.add(r) }
        glow('#ffb457', 1.4, [x, 1.85, -1.0], group, 0.25)
      }
      const plate = canvasPlane(0.55, 0.18, [280, 92], (c) => { c.fillStyle = '#e9dcc0'; c.fillRect(0, 0, 280, 92); c.fillStyle = '#3a2412'; c.textAlign = 'center'; c.font = '700 46px Georgia, serif'; c.fillText('No. 12', 140, 62) })
      plate.position.set(2.0, 1.85, -1.12); group.add(plate)
      thing('brass_pot_01', 2.25, -0.75, 0, 0.45)
      const kolam = canvasPlane(1.6, 1.6, [512, 512], (c) => {
        c.strokeStyle = '#f4efe6'; c.fillStyle = '#f4efe6'; c.lineWidth = 7; c.lineCap = 'round'
        for (let gx = 0; gx < 5; gx++) for (let gy = 0; gy < 5; gy++) { c.beginPath(); c.arc(96 + gx * 80, 96 + gy * 80, 6, 0, 7); c.fill() }
        for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(256, 256, 60 + k * 42, 0, 7); c.stroke() }
        for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; c.beginPath(); c.ellipse(256 + Math.cos(a) * 140, 256 + Math.sin(a) * 140, 44, 20, a, 0, 7); c.stroke() }
        c.strokeStyle = '#e3a11c'; c.beginPath(); c.arc(256, 256, 30, 0, 7); c.stroke(); c.strokeStyle = '#c0231c'; c.beginPath(); c.arc(256, 256, 12, 0, 7); c.stroke()
      })
      kolam.rotation.x = -Math.PI / 2; kolam.position.set(1.6, 0.014, 1.5); group.add(kolam)
      cast('boss', 'm_wave_01', -2.3, 1.6, 0.6, { smoke: false }, (p) => smile(p, () => 1)) // turning back to wave as he goes
      vehicle(lorry({ lights: sink, beam: false }), -4.6, -2.6, Math.PI / 2)
      cast('elder', 'm_claphands_01', 3.0, -0.8, -0.5); cast('builder', 'm_wave_01', 3.8, 0.6, -0.8)
      // the street she lives on: a lit lamp post in the left foreground
      post(-3.9, 4.6, Math.PI / 2)
    } else {
      const row: [Who, Motion][] = [['manA', 'm_wave_01'], ['elder', 'm_gestic_laugh_loud'], ['porter', 'm_wave_01'], ['boss', 'm_idle_neutral_01'], ['builder', 'm_cheer_01'], ['mother', 'f_claphands_01'], ['manB', 'm_wave_01']]
      row.forEach(([who, motion], k) => cast(who, motion, (k - 3) * 1.25, -Math.abs(k - 3) * 0.4, -(k - 3) * 0.08))
      const words = canvasPlane(10, 2.6, [2000, 520], (c) => {
        c.textAlign = 'center'; c.textBaseline = 'middle'
        c.fillStyle = '#ffce55'; c.font = '800 250px "Arial Narrow", "Helvetica Neue", sans-serif'; c.fillText('KADAISI PARCEL', 1000, 190, 1920)
        c.fillStyle = '#fff3dc'; c.font = '700 74px "Helvetica Neue", sans-serif'; c.fillText('T H E   L A S T   P A R C E L', 1000, 420, 1700)
      })
      words.position.set(0, 3.35, -2.4); group.add(words)
      if (!phone) { // behind the cast, two lorries with their lamps lit, as the night ends
        vehicle(lorry({ lights: sink, beam: false, cab: '#2d5fa8', body: '#cfd2d6' }), -7.4, -8.6, 0.12); vehicle(lorry({ lights: sink, beam: false, cab: '#2f7a4c', body: '#a8332c' }), 7.4, -8.8, -0.12)
      }
      const crown = goldCoin(); crown.scale.setScalar(1.6); crown.position.set(0, 5.15, -2.4); group.add(crown) // the coin over the name
      glow('#ffd27a', 3.2, [0, 5.15, -2.3], group, 0.5)
      updates.push((t) => { crown.rotation.set(Math.PI / 2, t * 0.9, 0); crown.position.y = 5.15 + Math.sin(t * 1.3) * 0.08 })
      thing('cardboard_box_01', 0, 1.9, 0.3, 1.0, 0); // the last parcel
      const mark = new Mesh(new BoxGeometry(0.2, 0.2, 0.02), new MeshStandardMaterial({ color: '#f1b53a', metalness: 1, roughness: 0.25, emissive: '#7a4a00', emissiveIntensity: 0.6 }))
      mark.position.set(0, 0.62, 2.42); mark.rotation.z = Math.PI / 4; group.add(mark); lamp('#ffd9a0', 3, 0, 1.6, 3.2)
    }
    // every scene is lit like a set: a warm key on the faces, a teal edge from behind, a soft catch light
    if (name !== 'boss' && name !== 'eyes') { lamp('#ffc896', 2.6, 2.2, 2.6, 2.6); lamp('#46cfda', 3.6, -3, 3.4, -2.4); lamp('#cfe0ff', 1.1, -2, 1.8, 3) }
    updates.push((t, dt) => { for (const p of people) { p.mixer.update(dt); p.tick?.(t) } })
    scene.add(group)
    const problems = () => claims.flatMap((a, k) => claims.slice(k + 1).filter((b) => a.x0 < b.x1 - 0.02 && b.x0 < a.x1 - 0.02 && a.z0 < b.z1 - 0.02 && b.z0 < a.z1 - 0.02).map((b) => `${name}: ${a.id} overlaps ${b.id}`))
    const animate = (t: number, dt: number, move: number, active: boolean) => { for (const u of updates) u(t, dt, move, active) }
    // a phone joins the parts that never move into a few meshes once everything has arrived (see merge.ts)
    // the first scene does not wait for its people (their models are half of what had to be downloaded): the road appears
    // with the set, then they are fetched and step in, so they take no bandwidth from it. Later scenes are built ahead,
    // so they wait for everything.
    const arrive = () => Promise.all(casting.map((call) => call()))
    if (i === 0) void Promise.all([skyReady, ...jobs]).then(() => (alive ? arrive() : undefined)).catch((error) => console.warn('a person did not arrive', error))
    const ready = Promise.all(i === 0 ? jobs : [...jobs, arrive()]).then(() => phone ? new Promise<void>((done) => atRest(() => {
      if (alive) { lighten(group, true); group.userData.joined = mergeStill(group, animate, new Set(specs.map((s) => s.parent))) }
      done()
    })) : undefined)
    return { group, ready, specs, problems, animate }
  }

  // a dusk sky: deep indigo overhead, plum, then pink and amber at the horizon
  const dusk = (() => {
    const c = makeCanvas(); c.width = 4; c.height = 256
    const x = c.getContext('2d')!, g = x.createLinearGradient(0, 0, 0, 256)
    for (const [at, colour] of [[0, '#0b0e24'], [0.35, '#2a1a4a'], [0.58, '#7a3a68'], [0.76, '#e0647a'], [0.9, '#ff9a6a'], [1, '#ffc27a']] as const) g.addColorStop(at, colour)
    x.fillStyle = g; x.fillRect(0, 0, 4, 256)
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace
    return t
  })()
  const stages: (Stage | undefined)[] = []
  const open = (i: number) => stages[i] ??= stage(i)
  const ready = Promise.all([skyReady, open(0).ready]).then(() => {
    if (!alive) return
    up = true
    // draw one frame with every effect on, so none of them compiles in the middle of a scroll
    const keep = [lensBlur.enabled, specs.holder.visible, rain.visible, ripples.visible]
    lensBlur.enabled = specs.holder.visible = rain.visible = ripples.visible = true
    try { composer.render(0) } catch { /* the first real frame will show any problem */ }
    renderer.setRenderTarget(rearView); renderer.render(scene, rearCamera); renderer.setRenderTarget(null)
    ;[lensBlur.enabled, specs.holder.visible, rain.visible, ripples.visible] = keep
    open(1); warm()
    if (phone) {
      dawnSky()
      Promise.all(lamps).then(() => { for (const block of blocks.values()) atRest(() => { if (alive) mergeStill(block, () => {}, new Set(), true) }) })
    }
  })
  const warmTarget = new WebGLRenderTarget(96, 96), warmCamera = new PerspectiveCamera(80, 1, 0.1, 160)
  // the rest of the story is built in idle moments, one scene at a time, with its textures and shaders prepared,
  // so reaching a scene never makes the page stop
  let warming = false, ahead = 99 // a phone builds only the scenes up to two ahead of the one in view
  const keepWarm = () => { if (!warming) warm() }
  function warm() {
    warming = false
    if (!alive) return
    const next = SHOTS.findIndex((_, n) => !stages[n])
    if (next < 0 || (phone && next > ahead)) return
    warming = true
    ;(phone ? atRest : idle)(() => {
      if (!alive) return
      const built = open(next)
      built.ready.then(() => {
        if (!alive) return
        built.group.traverse((o) => { const m = (o as Mesh).material as MeshStandardMaterial | undefined; if (m?.map) renderer.initTexture(m.map) })
        // draw the scene once into a tiny target from a camera that sees it: its shaders, textures and geometry are
        // sent to the graphics chip now, not when the visitor arrives
        // everything in it is drawn once, including what is out of this camera's view or hidden until its moment, so that
        // no shader is compiled and no part is sent to the graphics chip when the camera reaches it
        const parts: { o: Object3D; visible: boolean; culled: boolean }[] = []
        built.group.traverse((o) => { parts.push({ o, visible: o.visible, culled: o.frustumCulled }); o.visible = true; o.frustumCulled = false })
        built.group.visible = true; scene.add(built.group) // (the next frame takes it away again if it is out of reach)
        warmCamera.position.set(0, 3, gateZ(next) + 12); warmCamera.lookAt(0, 1.5, gateZ(next) - 6)
        const finish = () => {
          try { renderer.setRenderTarget(warmTarget); renderer.render(scene, warmCamera) } finally { renderer.setRenderTarget(null) }
          for (const { o, visible, culled } of parts) { o.visible = visible; o.frustumCulled = culled }
          built.group.visible = false
          setTimeout(warm, env.worker ? 150 : 400)
        }
        // (the shaders compile on the graphics driver's own threads where it can, so the frames in between are not held up)
        if (env.worker) renderer.compileAsync(scene, warmCamera).then(finish, finish); else finish()
      }).catch(() => {})
    })
  }

  // dust in the lamp light, and rain
  const motes = new BufferGeometry()
  motes.setAttribute('position', new BufferAttribute(Float32Array.from({ length: 240 * 3 }, (_, k) => (k % 3 === 0 ? random() * 18 - 9 : k % 3 === 1 ? random() * 6 : random() * -40 + 8)), 3))
  const dust = new Points(motes, new PointsMaterial({ color: '#ffd9a0', size: 0.03, transparent: true, opacity: 0.55, depthWrite: false, blending: AdditiveBlending }))
  dust.frustumCulled = false; scene.add(dust)
  const DROPS = 2600
  const seeds = Float32Array.from({ length: DROPS * 3 }, random)
  const drops = new Float32Array(DROPS * 6)
  const rainGeometry = new BufferGeometry()
  rainGeometry.setAttribute('position', new BufferAttribute(drops, 3))
  const rain = new LineSegments(rainGeometry, new LineBasicMaterial({ color: '#b8d0f5', transparent: true, opacity: 0.15, blending: AdditiveBlending, depthWrite: false }))
  rain.frustumCulled = false; scene.add(rain)

  // rings spreading on the wet road, flattened to the ground: the rain is felt, not just seen
  const RIPPLES = 260
  const rippleSeed = Float32Array.from({ length: RIPPLES * 3 }, random)
  const ripplePos = new Float32Array(RIPPLES * 3)
  const rippleGeometry = new BufferGeometry()
  rippleGeometry.setAttribute('position', new BufferAttribute(ripplePos, 3))
  rippleGeometry.setAttribute('seed', new BufferAttribute(Float32Array.from({ length: RIPPLES }, random), 1))
  const rippleMaterial = new ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { time: { value: 0 }, k: { value: 800 } },
    vertexShader: 'attribute float seed; uniform float time; uniform float k; varying float v; void main() { float u = fract(time * 0.8 + seed); v = 1.0 - u; vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_PointSize = (0.04 + u * 0.2) * 2.0 * k / max(0.5, -mv.z); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'varying float v; void main() { vec2 c = (gl_PointCoord - 0.5) * vec2(2.0, 6.5); float d = length(c); float ring = smoothstep(0.62, 0.86, d) * (1.0 - smoothstep(0.86, 1.0, d)); gl_FragColor = vec4(0.78, 0.84, 0.96, ring * v * 0.3); }',
  })
  const ripples = new Points(rippleGeometry, rippleMaterial)
  ripples.frustumCulled = false; scene.add(ripples)

  // what is behind him, drawn live for the glasses
  const rearView = new WebGLRenderTarget(phone ? 256 : 512, phone ? 128 : 256, { type: HalfFloatType, samples: 2 })
  const rearCamera = new PerspectiveCamera(58, 2, 0.1, 140)

  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: phone ? 2 : 4 }) // smooth edges
  const composer = new EffectComposer(renderer, target)
  composer.addPass(new RenderPass(scene, camera))
  const lensBlur = new BokehPass(scene, camera, { focus: 2, aperture: 0.004, maxblur: 0.009 }) // soft background for the close-up
  lensBlur.enabled = false
  let blurred = true
  // on a phone the soft-focus depth is drawn from a camera that sees 40 m (past that everything is fully blurred anyway), so the
  // second drawing of the scene skips the distant street
  const depthCamera = new PerspectiveCamera()
  composer.addPass(lensBlur)
  // a phone gets the leaner glow (see bloom.ts)
  const bloom = phone ? new LiteBloomPass(0.28, 0.96) : new UnrealBloomPass(new Vector2(1, 1), 0.28, 0.45, 0.96)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())
  const grade = new ShaderPass(GRADE)
  composer.addPass(grade)

  const face = new Vector3()
  // the specs shot: the film's glasses, worn. The road is seen through smoked lenses with beads of rain on them, the heavy frame soft in front
  const specs = (() => {
    const g = glassesProp(false, false, true) // clear lenses, held up at arm's length
    g.rotation.y = Math.PI // he looks through them: the front faces the road, the temples come back towards him (the hand below is set out for this turn)
    // his hand and sleeve come in from the top left and pinch the temple at the hinge, thumb in front, as in the reference shot
    const skin = new MeshStandardMaterial({ color: '#6a412c', roughness: 0.66 }), sleeve = new MeshStandardMaterial({ color: '#1b2234', roughness: 0.85 })
    const limb = (a: [number, number, number], b: [number, number, number], r: number, mat: MeshStandardMaterial) => {
      const from = new Vector3(...a), to = new Vector3(...b), dir = to.clone().sub(from)
      const m = new Mesh(new CapsuleGeometry(r, Math.max(0.001, dir.length() - 2 * r), 6, 14), mat)
      m.position.copy(from).add(to).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize()); g.add(m)
    }
    limb([0.0745, 0.012, -0.007], [0.108, 0.034, -0.034], 0.0062, skin)   // thumb across the front of the hinge
    limb([0.0735, 0.002, 0.02], [0.1, 0.03, 0.012], 0.0058, skin)     // forefinger behind it
    limb([0.092, 0.012, 0.03], [0.118, 0.036, 0.02], 0.0056, skin)    // the other fingers curled behind the temple
    limb([0.1, 0.03, -0.01], [0.138, 0.05, -0.03], 0.0125, skin)         // the back of the hand
    limb([0.098, 0.016, 0.004], [0.128, 0.04, -0.012], 0.0095, skin)   // the heel of the palm
    limb([0.138, 0.05, -0.03], [0.185, 0.072, -0.06], 0.0088, skin)      // wrist
    limb([0.17, 0.065, -0.05], [0.5, 0.2, -0.3], 0.02, sleeve)           // the sleeve with its cuff, out of the frame
    Object.assign(g.userData.lensMaterial as MeshPhysicalMaterial, { envMapIntensity: 0.15, clearcoat: 0, specularIntensity: 0.12, roughness: 0.05 }) // glass you can see straight through
    const panes = g.userData.panes as Mesh[]
    let s = 11
    const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647 // its own sequence: the world's stays as it was
    const bead = new MeshPhysicalMaterial({ color: '#e4eef8', roughness: 0.04, clearcoat: 1, transparent: true, opacity: 0.2, depthWrite: false })
    const round = new SphereGeometry(1, 14, 10)
    const beads = [-1, 1].flatMap((side) => Array.from({ length: 7 }, () => {
      const m = new Mesh(round, bead), r = 0.0004 + rnd() ** 2 * 0.0007
      m.scale.set(r, r * 1.3, r * 0.45); m.renderOrder = 3
      const b = { m, x: side * 0.0395 + (rnd() - 0.5) * 0.047, y: (rnd() - 0.5) * 0.03, speed: 0.0004 + rnd() * rnd() * 0.004 }
      g.add(m)
      return b
    }))
    const holder = new Group(); holder.add(g); holder.visible = false
    camera.add(holder); scene.add(camera)
    return { holder, panes, beads }
  })()
  // the glass is not part of the depth the blur reads, or the whole view through it would be blurred as if it were an inch away
  const blurRender = lensBlur.render.bind(lensBlur)
  lensBlur.render = (...args: Parameters<typeof blurRender>) => { for (const p of specs.panes) p.visible = false; blurRender(...args); for (const p of specs.panes) p.visible = true }
  const probePixel = new Uint8Array(4)
  const eye = new Vector3(), towards = new Vector3(), colour = new Color(), other = new Color(), aimAt = new Vector3()
  const lent: { spec: LightSpec; at: Vector3; far: number }[] = [], spare: Vector3[] = [] // reused every frame: no garbage for the collector to stall on
  let last = 0, frames = 0
  return {
    ready,
    problems: () => stages.flatMap((st) => st?.problems() ?? []),
    setRegion(next) { region = next; for (const f of regionWatch) f() },
    probe() {
      const gl = renderer.getContext(), at = performance.now()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, probePixel)
      return performance.now() - at
    },
    without(part) {
      key.castShadow = part !== 'shadows'
      for (const l of [...pointPool, ...spotPool, ...fill]) l.visible = part !== 'lights'
      bloom.enabled = part !== 'glow'
      grade.enabled = part !== 'grade'
      blurred = part !== 'blur'
      const samples = part === 'smoothing' ? 0 : phone ? 2 : 4
      for (const t of [composer.renderTarget1, composer.renderTarget2]) if (t.samples !== samples) { t.samples = samples; t.dispose() }
    },
    busy: () => later.length > 0,
    stats: () => ({ calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures }),
    resize(width, height, ratio) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(width, height, false)
      composer.setPixelRatio(ratio)
      composer.setSize(width, height)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    },
    render({ progress, time, rain: asked, aim }) {
      renderer.info.reset() // (counted over the whole frame, shadows and glow passes included)
      if (progress !== lastProgress) { lastProgress = progress; movedAt = time }
      // Queued work runs on frames where the view rests. Apart from the page (a worker) it may also run while the view moves:
      // at once while nothing is shown yet (else a visitor who scrolls from the start waits for ever), and afterwards
      // one job at most every quarter second, so scenes are still built ahead without long stalls in the picture.
      if (later.length && (time - movedAt > restAfter || (env.worker && (!up || time - lastJob > 0.25)))) { later.shift()!(); lastJob = time }
      renderer.shadowMap.needsUpdate = frames++ % (phone ? 3 : 2) === 0
      const dt = Math.min(0.06, last ? time - last : 0.016)
      last = time
      const q = shotPosition(progress)
      const f = flightAt(q)
      eye.set(...f.eye)
      // narrower windows (a phone held upright) keep the staging in view without bending it: the lens widens a little
      // and the camera stands back along its line of sight, so the picture is as wide as it was but without the stretch
      let fov = f.fov
      if (camera.aspect < 1.7) {
        const wide = Math.min(f.fov * (1.7 / camera.aspect) ** 0.2, 60)
        const back = Math.max(0, ((PORTRAIT_REACH[SHOTS[f.gate].name] ?? 0.7) * Math.tan(f.fov * Math.PI / 360) * 1.7) / (Math.tan(wide * Math.PI / 360) * camera.aspect) - 1)
        const away = Math.min(eye.distanceTo(towards.set(...f.look)), 8) * back
        eye.add(towards.sub(eye).normalize().multiplyScalar(-away))
        fov = wide
      }
      // a hand-held breath, and the mouse leans the camera a little
      camera.position.set(eye.x + Math.sin(time * 0.53) * 0.04 + aim.x * 0.6, eye.y + Math.sin(time * 0.71) * 0.025 - aim.y * 0.3, eye.z)
      if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix() }
      camera.lookAt(...f.look)

      const i = f.gate
      for (const k of [i - 1, i, i + 1]) if (k >= 0 && k < SHOTS.length) open(k)
      if (phone && i + 2 > ahead) { ahead = i + 2; keepWarm() }
      stages.forEach((s, k) => {
        if (!s) return
        // a phone draws a scene only while the camera is close enough to see it through the mist
        const near = phone ? Math.abs(camera.position.z - gateZ(k)) < 50 : Math.abs(k - i) <= 1
        // scenes out of reach leave the scene graph, so a frame walks only the three that can be seen
        if (near !== (s.group.parent === scene)) { if (near) scene.add(s.group); else scene.remove(s.group) }
        s.group.visible = near
        if (!s.group.visible) return
        // a phone moves the scenes either side (far off, in the mist) at a third of the rate, catching up in one step
        const owed = (s.group.userData.owed ?? 0) + dt
        if (phone && k !== i && frames % 3 !== k % 3) { s.group.userData.owed = owed; return }
        s.group.userData.owed = 0
        s.animate(time, phone ? Math.min(owed, 0.2) : dt, k === i ? f.move : k < i ? 1 : 0, k === i)
      })

      const n = Math.min(SHOTS.length - 1, Math.floor(q))
      const here = SHOTS[n], next = SHOTS[Math.min(SHOTS.length - 1, n + 1)]
      const day = here.day + (next.day - here.day) * f.travel // always a night film: dawn stays low and golden
      colour.set('#070b18').lerp(other.set('#d9825e'), day * 0.6)
      scene.fog!.color.copy(colour)
      const dawn = day > 0.25 ? skies.dawn : undefined
      scene.environment = (dawn ?? skies.night) ?? null
      scene.background = dawn ? dusk : colour
      scene.environmentIntensity = dawn ? 0.05 + day * 0.1 : 0.26
      scene.backgroundIntensity = 1
      renderer.toneMappingExposure = 0.74 - day * 0.22
      wet.color.copy(nightRoad).lerp(dawnRoad, day)
      sky.intensity = 0.28 + day * 0.3
      sky.color.set('#6f86c9').lerp(other.set('#ffd9b5'), day)

      const wanted = lent; let used = 0
      for (let k = i - 1; k <= i + 1; k++) for (const spec of stages[k]?.group.visible ? stages[k]!.specs : []) {
        spec.parent.updateWorldMatrix(true, false)
        const at = (spare[used] ??= new Vector3()).set(spec.pos[0], spec.pos[1], spec.pos[2])
        spec.parent.localToWorld(at)
        const far = at.distanceTo(camera.position) + (k === i ? 0 : 40)
        if (wanted[used]) { wanted[used].spec = spec; wanted[used].at = at; wanted[used].far = far } else wanted.push({ spec, at, far })
        used++
      }
      wanted.length = used
      wanted.sort((a, b) => a.far - b.far)
      let nPoint = 0, nSpot = 0
      for (const { spec, at } of wanted) {
        const light = spec.kind === 'spot' ? spotPool[nSpot++] : pointPool[nPoint++]
        if (!light) continue
        light.position.copy(at); light.color.set(spec.colour); light.intensity = spec.power; light.distance = spec.distance
        if (spec.kind === 'spot' && spec.target) { const s = light as SpotLight; s.angle = spec.angle ?? 0.5; s.target.position.copy(spec.parent.localToWorld(aimAt.set(spec.target[0], spec.target[1], spec.target[2]))) }
      }
      for (let k = nPoint; k < pointPool.length; k++) pointPool[k].intensity = 0
      for (let k = nSpot; k < spotPool.length; k++) spotPool[k].intensity = 0
      const z = gateZ(i)
      key.position.set(-5 - day * 3, 8, z + 7); key.target.position.set(0, 1, z - 1)
      key.color.set('#ffd9ae').lerp(other.set('#ffb069'), day); key.intensity = 0.75 + day * 0.7
      rim.position.set(5, 5, z - 9); rim.target.position.set(0, 1, z)
      rim.color.set('#4fc7d6').lerp(other.set('#ff9a55'), day)
      const warm: [number, number, number, number][] = [[-3.6, 3.4, 1.5, 9], [3.8, 2.8, -0.5, 7], [0, 3.8, -4.5, 12]]
      fill.forEach((l, k) => { const [x, y, dz, power] = warm[k]; l.position.set(x, y, z + dz); l.intensity = power * 0.6 * (1 - day * 0.6) })

      dust.position.z = z
      rain.visible = asked || here.rain
      ripples.visible = rain.visible
      if (ripples.visible) {
        for (let k = 0; k < RIPPLES; k++) {
          const base = camera.position.z + 1, z = base - ((((base - rippleSeed[k * 3 + 2] * 34) % 34) + 34) % 34)
          ripplePos[k * 3] = camera.position.x + (rippleSeed[k * 3] - 0.5) * 15; ripplePos[k * 3 + 1] = 0.03; ripplePos[k * 3 + 2] = z
        }
        ;(rippleGeometry.attributes.position as BufferAttribute).needsUpdate = true
        const u = rippleMaterial.uniforms; u.time.value = time; u.k.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360))
      }
      if (rain.visible) {
        const shown = (SHOTS[i].name === 'specs' ? 700 : 1500) / (phone ? 2 : 1) // a light rain; lighter still on the highway
        rainGeometry.setDrawRange(0, shown * 2)
        for (let k = 0; k < shown; k++) {
          const x = (seeds[k * 3] - 0.5) * 22 + camera.position.x, dz = camera.position.z - seeds[k * 3 + 2] * 26 + 1
          const y = (((seeds[k * 3 + 1] * 9 - time * 10) % 9) + 9) % 9
          const len = 0.16 + seeds[k * 3 + 1] * 0.34
          const at = k * 6 // written in place: no new arrays each frame for the collector to stall on
          drops[at] = x; drops[at + 1] = y; drops[at + 2] = dz; drops[at + 3] = x - 0.025; drops[at + 4] = y - len; drops[at + 5] = dz
        }
        rainGeometry.attributes.position.needsUpdate = true
      }
      bloom.strength = 0.2 - day * 0.14
      // the lens opens for the close-ups; in the glasses shot focus racks from the lens to the road
      const where = (x: number, y: number, dz: number) => camera.position.distanceTo(face.set(x, y, gateZ(i) + dz))
      const shot = SHOTS[i].name
      let aperture = 0, focus = 5
      if (f.travel < 0.1) {
        if (shot === 'boss' && f.move > 0.35) { focus = where(0.02, 1.7, 0.1); aperture = 0.006 * (f.move - 0.35) }
        else if (shot === 'flip') { focus = where(0, 1.75, 0); aperture = 0.004 }
        else if (shot === 'eyes' || shot === 'touch') { focus = where(0, 1.7, 0); aperture = shot === 'eyes' ? 0.008 : 0.007 }
        else if (shot === 'sunset' && f.move > 0.3) { focus = where(0, 1.7, 0.1); aperture = 0.004 * (f.move - 0.3) }
      }
      const held = shot === 'specs'
      if (held) { // held up as we arrive, lowered as we leave
        const ease3 = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
        const lift = n < i ? 1 - ease3((f.travel - 0.4) / 0.6) : ease3(f.travel / 0.38)
        const d = 0.5, halfHeight = d * Math.tan(camera.fov * Math.PI / 360), halfWidth = halfHeight * camera.aspect
        // held up at arm's length and kept still: the hand rises in from the top left, then the specs stay put while the road moves through them
        if (shot === 'specs') { // held up high, top centre and still: the lorries, the road and the boards on both verges stay in clear view below and beside them
          specs.holder.position.set(-lift * 0.3, halfHeight * 0.06 + lift * 0.4, -d) // the whole frame in view, level with the road's horizon
          specs.holder.rotation.set(0.03, -0.03, -0.015)
          specs.holder.scale.setScalar(Math.min(0.93 * halfWidth / 0.0725, 1.05 * halfHeight / 0.047)) // nearly the screen's width: the left lens holds the left verge's boards, the right lens the right's
        } else { // the lens shot: in the middle, the road ahead seen through the glass
          specs.holder.position.set(-lift * 0.3, -0.008 + lift * 0.4, -d)
          specs.holder.rotation.set(0.06, -0.1, -0.05)
          specs.holder.scale.setScalar(0.6 * halfWidth / 0.0725)
        }
        for (const b of specs.beads) { b.y -= b.speed * dt; if (b.y < -0.0185) b.y = 0.0185; b.m.position.set(b.x, b.y, 0.0016) }
        if (shot === 'specs') aperture = 0 // everything is sharp: the frame, the lorries, the boards (in the lens shot the focus pulls to the road)
      }
      specs.holder.visible = held
      lensBlur.enabled = blurred && aperture > 0
      if (aperture > 0) {
        const uniforms = lensBlur.uniforms as Record<string, { value: number }>; uniforms.focus.value = focus; uniforms.aperture.value = aperture
        if (phone) {
          depthCamera.position.copy(camera.position); depthCamera.quaternion.copy(camera.quaternion)
          depthCamera.fov = camera.fov; depthCamera.aspect = camera.aspect; depthCamera.near = camera.near; depthCamera.far = 40
          depthCamera.updateProjectionMatrix(); depthCamera.updateMatrixWorld()
          lensBlur.camera = depthCamera; uniforms.farClip.value = 40
        }
      }
      // the glasses mirror the lorries closing behind him (a phone refreshes the reflection every fourth frame)
      if (shot === 'eyes' && f.travel < 0.2 && (!phone || frames % 4 === 0)) {
        rearCamera.position.set(0, 1.69, gateZ(i) + 0.16); rearCamera.lookAt(0, 1.5, gateZ(i) + 30)
        renderer.setRenderTarget(rearView); renderer.render(scene, rearCamera); renderer.setRenderTarget(null)
      }
      if (shot === 'sunset') { key.color.set('#ff8fae'); rim.color.set('#ffb36b') }
      grade.uniforms.time.value = time
      grade.uniforms.day.value = day
      composer.render(dt)
    },
    dispose() {
      alive = false
      for (const st of stages) if (st && !st.group.parent) scene.add(st.group)
      scene.traverse((o) => {
        const m = o as Mesh
        m.geometry?.dispose()
        for (const material of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) material.dispose()
      })
      skies.night?.dispose(); skies.dawn?.dispose(); rearView.dispose(); warmTarget.dispose(); rippleMaterial.dispose()
      composer.dispose(); target.dispose()
      renderer.dispose()
      // visitors come and go from home: release the graphics context, but only once the canvas is gone
      // (in development React sets everything up twice on the same canvas)
      setTimeout(() => { if (!('isConnected' in canvas) || !canvas.isConnected) renderer.forceContextLoss() }, 0)
    },
  }
}
