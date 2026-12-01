// The home page's world: a night road in 3D with the film's story acted along it by people moved by motion
// capture. Real skies light it, the road is wet asphalt, and the picture is graded like a night film.
import {
  ACESFilmicToneMapping, AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, Color, DirectionalLight, EquirectangularReflectionMapping,
  Fog, Group, HalfFloatType, HemisphereLight, LineBasicMaterial, LineSegments, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PCFShadowMap,
  PerspectiveCamera, PlaneGeometry, PointLight, Points, PointsMaterial, RepeatWrapping, Scene, SRGBColorSpace, TextureLoader, Vector2, Vector3,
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
import { GAP, SHOTS, flightAt, gateZ } from './flight'
import { auto, car, lorry, person, type Motion, type Person, type Vehicle, type Who } from './cast'
import { canvasPlane, glow } from './models'

export type RoadView = { progress: number; time: number; light: boolean; rain: boolean; aim: { x: number; y: number } }
export type Road = {
  render: (view: RoadView) => void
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

type Stage = { group: Group; ready: Promise<unknown>; animate: (t: number, dt: number, move: number) => void }

export function createRoad(canvas: HTMLCanvasElement): Road {
  seed = 5
  let alive = true
  const renderer = new WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' })
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap

  const scene = new Scene()
  const night = new Color('#070b18')
  scene.background = night.clone()
  scene.fog = new Fog(night, 22, 105)
  const camera = new PerspectiveCamera(36, 1, 0.1, 300)

  const textures = new TextureLoader()
  const surface = (name: string, rx: number, ry: number) => {
    const map = (kind: string, colour = false) => {
      const t = textures.load(`/real/tex/${name}_${kind}.jpg`)
      t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = renderer.capabilities.getMaxAnisotropy()
      if (colour) t.colorSpace = SRGBColorSpace
      return t
    }
    return { map: map('diff', true), normalMap: map('nor'), roughnessMap: map('rough') }
  }

  const sky = new HemisphereLight('#6f86c9', '#241912', 0.5)
  const key = new DirectionalLight('#ffd9ae', 1.6)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -11, right: 11, top: 9, bottom: -5, near: 1, far: 50 })
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.02
  const rim = new DirectionalLight('#4fc7d6', 1.5) // backlight that separates people from the night
  scene.add(sky, key, key.target, rim, rim.target)
  const fill = [0, 1, 2].map(() => { const l = new PointLight('#ff9d4a', 0, 24, 1.6); scene.add(l); return l })

  // skies: they light every surface and reflect in paint and wet road
  const hdr = new HDRLoader()
  const skies: { night?: Texture; dawn?: Texture } = {}
  const skyReady = hdr.loadAsync('/real/sky/satara_night.hdr').then((t) => { t.mapping = EquirectangularReflectionMapping; skies.night = t })
  hdr.loadAsync('/real/sky/qwantani_sunrise_puresky.hdr').then((t) => { t.mapping = EquirectangularReflectionMapping; skies.dawn = t }).catch(() => {})

  const length = GAP * SHOTS.length + 80, middle = -length / 2 + 40
  const wet = new MeshPhysicalMaterial({ ...surface('asphalt_02', 3, length / 5), color: '#5d626c', roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.2 })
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

  // the street: brick buildings with shutters and lit windows
  const brick = new MeshStandardMaterial({ ...surface('brick_wall_09', 3, 3), color: '#8d8178' })
  const shutter = new MeshStandardMaterial({ ...surface('corrugated_iron_02', 2, 1), metalness: 0.65, color: '#8b9096' })
  const unit = new BoxGeometry(1, 1, 1)
  const panes = Array.from({ length: 5 }, () => {
    const m = canvasPlane(1, 1, [256, 256], (c) => {
      for (let row = 0; row < 4; row++) for (let col = 0; col < 5; col++) {
        const x = 14 + col * 48, y = 16 + row * 60, on = random() < 0.38
        c.fillStyle = '#120f10'; c.fillRect(x - 3, y - 3, 36, 44)
        c.fillStyle = on ? ['#ffb85a', '#ffd9a0', '#7fd7d0'][Math.floor(random() * 3)] : '#1a2130'; c.fillRect(x, y, 30, 38)
        c.fillStyle = '#120f10'; c.fillRect(x + 14, y, 2, 38)
      }
    }).material
    m.fog = true
    return m
  })
  const front = new PlaneGeometry(1, 1)
  for (let z = 30; z > middle - length / 2; z -= 8.4) for (const side of [-1, 1]) {
    const h = 5 + random() * 6, w = 7.6, x = side * (15.5 + random() * 2.5)
    const body = new Mesh(unit, brick); body.scale.set(4, h, w); body.position.set(x, h / 2, z); body.receiveShadow = true
    const door = new Mesh(unit, shutter); door.scale.set(0.1, 2.5, w * 0.55); door.position.set(x - side * 2.02, 1.25, z)
    const windows = new Mesh(front, panes[Math.floor(random() * panes.length)])
    windows.scale.set(w * 0.9, h - 3.2, 1); windows.position.set(x - side * 2.03, 3 + (h - 3.2) / 2, z); windows.rotation.y = -side * Math.PI / 2
    scene.add(body, door, windows)
  }

  const gltf = new GLTFLoader()
  const props = new Map<string, Promise<Group>>()
  const put = (parent: Object3D, name: string, x: number, y: number, z: number, turn = 0, size = 1) => {
    let hit = props.get(name)
    if (!hit) props.set(name, hit = gltf.loadAsync(`/real/props/${name}/${name}.gltf`).then((g) => {
      g.scene.traverse((o) => { if ((o as Mesh).isMesh) o.castShadow = o.receiveShadow = true })
      return g.scene
    }))
    return hit.then((source) => {
      if (!alive) return
      const o = source.clone(true)
      o.position.set(x, y, z); o.rotation.y = turn; o.scale.setScalar(size); parent.add(o)
    })
  }
  for (let z = 20, n = 0; z > middle - length / 2; z -= 15, n++) {
    const side = n % 2 ? 1 : -1
    put(scene, 'street_lamp_01', side * 8.2, 0, z, -side * Math.PI / 2, 1.5)
    glow('#ffab4a', 2.4, [side * 7.8, 4.6, z], scene, 0.75)
  }

  // ───────── the scenes ─────────
  function stage(i: number): Stage {
    const group = new Group()
    group.position.z = gateZ(i)
    const jobs: Promise<unknown>[] = []
    const people: Person[] = []
    const updates: ((t: number, dt: number, move: number) => void)[] = []
    const vehicle = (v: Vehicle, x: number, z: number, turn = 0) => { v.root.position.set(x, 0, z); v.root.rotation.y = turn; group.add(v.root); return v }
    const cast = (who: Who, motion: Motion, x: number, z: number, turn = 0, opts: Parameters<typeof person>[2] = {}, then?: (p: Person) => void) =>
      jobs.push(person(who, motion, { offset: random() * 3, ...opts }).then((p) => {
        if (!alive) return
        p.root.position.set(x, 0, z); p.root.rotation.y = turn
        group.add(p.root); people.push(p); then?.(p)
      }))
    const carry = (p: Person, count: number) => {
      for (let n = 0; n < count; n++) jobs.push(put(p.root, 'cardboard_box_01', 0, 0.98 + n * 0.27, 0.34, n * 0.12, 0.95))
    }
    /** Walks to and fro between two points, turning at each end. */
    const pace = (who: Who, a: [number, number], b: [number, number], boxes: number, delay = 0) =>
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
      })
    const stack = (x: number, z: number) => {
      for (const [dx, dy] of [[0, 0], [0.5, 0], [1, 0], [0.25, 0.27], [0.75, 0.27], [0.5, 0.54]]) jobs.push(put(group, 'cardboard_box_01', x + dx, dy, z, dx * 0.2, 1))
    }
    const name = SHOTS[i].name

    if (name === 'depot') {
      vehicle(lorry({ open: true, beam: false }), -4.9, -4.2, Math.PI - 0.55)
      stack(2.4, -1.4); jobs.push(put(group, 'wooden_crate_01', 4.2, 0, -0.4, 0.4), put(group, 'plastic_crate_01', -1.9, 0, -3.4), put(group, 'Barrel_01', 4.6, 0, -2.4))
      pace('porter', [-2.6, 0.2], [2.4, 0.2], 2); pace('builder', [3.2, -2.8], [-2.2, -2.4], 1, 2.2)
      cast('manA', 'm_idle_neutral_03', 3.4, 0.9, -0.9)
      const clock = canvasPlane(1.5, 1.5, [512, 512], (c) => {
        c.fillStyle = '#f3e6bd'; c.beginPath(); c.arc(256, 256, 250, 0, 7); c.fill()
        c.strokeStyle = '#2a1d10'; c.lineWidth = 12
        for (let h = 0; h < 12; h++) { const a = h * Math.PI / 6; c.beginPath(); c.moveTo(256 + 200 * Math.sin(a), 256 - 200 * Math.cos(a)); c.lineTo(256 + 232 * Math.sin(a), 256 - 232 * Math.cos(a)); c.stroke() }
        const hand = (turn: number, len: number, width: number) => { c.lineWidth = width; c.beginPath(); c.moveTo(256, 256); c.lineTo(256 + len * Math.sin(turn), 256 - len * Math.cos(turn)); c.stroke() }
        hand((11 + 57 / 60) * Math.PI / 6, 130, 18); hand(57 * Math.PI / 30, 190, 10) // three minutes to midnight
      })
      clock.position.set(0, 4.4, -5); group.add(clock); glow('#ffe2a0', 3, [0, 4.4, -5.1], group, 0.35)
    } else if (name === 'boss') {
      cast('boss', 'm_idle_neutral_01', 0, 0, 0.1, { speed: 0.8, offset: 0 })
      // his own lights: warm key, teal edge from behind, a small catch light for the glasses
      const own = (colour: string, power: number, x: number, y: number, z: number) => { const l = new PointLight(colour, power, 7, 1.8); l.position.set(x, y, z); group.add(l) }
      own('#ffd2a6', 1.1, 1.1, 2.1, 1.1); own('#3fd2dc', 5, -1.2, 2.2, -1.1); own('#ff8a30', 5, 1.3, 1.5, -1); own('#cfe2ff', 0.8, -0.7, 1.6, 1.5)
      vehicle(car('#0d0f14', true), -2.7, -6.5, 0.12); vehicle(car('#101218'), 2.9, -7.5, -0.15)
      pace('porter', [-5.5, -3.4], [5.5, -3.4], 3); jobs.push(put(group, 'Barrel_01', -2.2, 0, -1.2), put(group, 'wooden_crate_01', 2.1, 0, -1.4, 0.5))
    } else if (name === 'road') {
      const truck = vehicle(lorry(), -3.2, -20), rick = vehicle(auto(), -9, -9, Math.PI / 2)
      updates.push((t, dt) => {
        truck.root.position.z = -30 + ((t * 6.5) % 34)
        rick.root.position.x = -8 + ((t * 3.2) % 17)
        for (const w of truck.wheels) w.rotation.x += dt * 12
        for (const w of rick.wheels) w.rotation.x += dt * 11
      })
      // tea stall
      jobs.push(put(group, 'CoffeeCart_01', 4.6, 0, -0.8, -Math.PI / 2 - 0.2), put(group, 'brass_pot_01', 4.2, 1.02, -0.5, 0, 0.8), put(group, 'chinese_stool', 2.6, 0, 0.7), put(group, 'chinese_stool', 3.3, 0, 1.6))
      cast('manA', 'm_gestic_talk_relaxed_01', 5.5, -0.8, -Math.PI / 2)
      cast('manB', 'm_drink_drinking', 3.1, -0.2, Math.PI / 2 - 0.3)
      cast('builder', 'm_gestic_talk_cool', 3.3, 0.9, 2.4)
    } else if (name === 'men') {
      cast('boss', 'm_idle_neutral_01', 0, 0.8, 0)
      cast('manA', 'm_idle_neutral_03', -1.5, -0.3, 0.2); cast('manB', 'm_gestic_talk_cool', 1.5, -0.4, -0.35)
      cast('builder', 'm_idle_neutral_01', -2.8, -1.4, 0.3); cast('porter', 'm_idle_neutral_03', 2.8, -1.5, -0.3)
      vehicle(car('#0b0d12'), -3.4, -6.5, 0.1); vehicle(car('#15171d'), 0.4, -8.5); vehicle(car('#0b0d12'), 4, -6.7, -0.1)
    } else if (name === 'sunrise') {
      const hall = new Mesh(unit, brick); hall.scale.set(15, 5.4, 0.6); hall.position.set(0, 2.7, -7.2)
      const door = new Mesh(unit, shutter); door.scale.set(5.4, 3.8, 0.12); door.position.set(1.6, 1.9, -6.85)
      group.add(hall, door); glow('#ffd27a', 14, [-3, 5.5, -9], group, 0.7)
      const truck = vehicle(lorry({ beam: false }), 11, -3.8, -Math.PI / 2)
      updates.push((_t, _dt, move) => {
        const x = 11 - 14 * move // the lorry arrives as the camera comes down
        for (const w of truck.wheels) w.rotation.x += (truck.root.position.x - x) / 0.52
        truck.root.position.x = x
      })
      stack(-3.2, -1.6); pace('porter', [-4, 0.6], [1.5, 0.2], 2); pace('builder', [3.5, 1], [-1, -1.2], 1, 1.7); cast('manA', 'm_wave_01', 3, -1.2, -0.6)
    } else if (name === 'handover') {
      cast('boss', 'm_idle_neutral_01', 0, 0.1, 0.1, { arms: 'm_hold_bag_idle' }, (p) => carry(p, 1))
      cast('elder', 'm_claphands_01', -1.15, -0.25, 0.4); cast('mother', 'f_claphands_01', 1.1, -0.3, -0.42)
      cast('porter', 'm_cheer_01', -2.7, -1.7, 0.3); cast('builder', 'm_gestic_laugh_loud', 2.7, -1.8, -0.35)
      const truck = vehicle(lorry({ beam: false }), 0.5, -7.5, Math.PI / 2); truck.root.scale.setScalar(0.95)
      stack(3.2, -3); glow('#ffc27a', 9, [-2, 3.6, -10], group, 0.45)
    } else {
      const row: [Who, Motion][] = [['manA', 'm_wave_01'], ['elder', 'm_claphands_01'], ['porter', 'm_wave_01'], ['boss', 'm_idle_neutral_01'], ['builder', 'm_cheer_01'], ['mother', 'f_claphands_01'], ['manB', 'm_wave_01']]
      row.forEach(([who, motion], k) => cast(who, motion, (k - 3) * 1.15, -Math.abs(k - 3) * 0.35, -(k - 3) * 0.08))
      const words = canvasPlane(10, 2.6, [2000, 520], (c) => {
        c.textAlign = 'center'; c.textBaseline = 'middle'
        c.fillStyle = '#ffce55'; c.font = '800 250px "Arial Narrow", "Helvetica Neue", sans-serif'; c.fillText('KADAISI PARCEL', 1000, 190, 1920)
        c.fillStyle = '#fff3dc'; c.font = '700 74px "Helvetica Neue", sans-serif'; c.fillText('T H E   L A S T   P A R C E L', 1000, 420, 1700)
      })
      words.position.set(0, 3.35, -1.8); group.add(words)
    }
    // every scene is lit like a set: a warm key on the faces, a teal edge from behind, a soft catch light
    const lamp = (colour: string, power: number, x: number, y: number, z: number) => { const l = new PointLight(colour, power, 9, 1.8); l.position.set(x, y, z); group.add(l) }
    if (name !== 'boss') { lamp('#ffc896', 3, 2.2, 2.6, 2.6); lamp('#46cfda', 7, -3, 2.8, -2.4); lamp('#cfe0ff', 1.2, -2, 1.8, 3) }
    updates.push((t, dt) => { for (const p of people) { p.mixer.update(dt); p.tick?.(t) } })
    scene.add(group)
    return { group, ready: Promise.all(jobs), animate: (t, dt, move) => { for (const u of updates) u(t, dt, move) } }
  }

  const stages: (Stage | undefined)[] = []
  const open = (i: number) => stages[i] ??= stage(i)
  const ready = Promise.all([skyReady, open(0).ready]).then(() => { if (alive) open(1) })

  // dust in the lamp light, and rain
  const motes = new BufferGeometry()
  motes.setAttribute('position', new BufferAttribute(Float32Array.from({ length: 240 * 3 }, (_, k) => (k % 3 === 0 ? random() * 18 - 9 : k % 3 === 1 ? random() * 6 : random() * -40 + 8)), 3))
  const dust = new Points(motes, new PointsMaterial({ color: '#ffd9a0', size: 0.03, transparent: true, opacity: 0.55, depthWrite: false, blending: AdditiveBlending }))
  dust.frustumCulled = false; scene.add(dust)
  const DROPS = 900
  const seeds = Float32Array.from({ length: DROPS * 3 }, random)
  const drops = new Float32Array(DROPS * 6)
  const rainGeometry = new BufferGeometry()
  rainGeometry.setAttribute('position', new BufferAttribute(drops, 3))
  const rain = new LineSegments(rainGeometry, new LineBasicMaterial({ color: '#b8d0f5', transparent: true, opacity: 0.14, blending: AdditiveBlending, depthWrite: false }))
  rain.frustumCulled = false; scene.add(rain)

  const target = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: 4 }) // smooth edges
  const composer = new EffectComposer(renderer, target)
  composer.addPass(new RenderPass(scene, camera))
  const lensBlur = new BokehPass(scene, camera, { focus: 2, aperture: 0.004, maxblur: 0.009 }) // soft background for the close-up
  lensBlur.enabled = false
  composer.addPass(lensBlur)
  const bloom = new UnrealBloomPass(new Vector2(1, 1), 0.28, 0.45, 0.96)
  composer.addPass(bloom)
  composer.addPass(new OutputPass())
  const grade = new ShaderPass(GRADE)
  composer.addPass(grade)

  const face = new Vector3()
  const eye = new Vector3(), colour = new Color(), other = new Color()
  let last = 0
  return {
    ready,
    resize(width, height, ratio) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(width, height, false)
      composer.setPixelRatio(ratio)
      composer.setSize(width, height)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    },
    render({ progress, time, rain: asked, aim }) {
      const dt = Math.min(0.06, last ? time - last : 0.016)
      last = time
      const f = flightAt(progress)
      eye.set(...f.eye)
      // a hand-held breath, and the mouse leans the camera a little
      camera.position.set(eye.x + Math.sin(time * 0.53) * 0.04 + aim.x * 0.6, eye.y + Math.sin(time * 0.71) * 0.025 - aim.y * 0.3, eye.z)
      // narrower windows stand wider so the staging still fits
      const fov = camera.aspect < 1.7 ? f.fov * (1.7 / camera.aspect) ** 0.6 : f.fov
      if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix() }
      camera.lookAt(...f.look)

      const i = f.gate
      for (const k of [i - 1, i, i + 1]) if (k >= 0 && k < SHOTS.length) open(k)
      stages.forEach((s, k) => {
        if (!s) return
        s.group.visible = Math.abs(k - i) <= 1
        if (s.group.visible) s.animate(time, dt, k === i ? f.move : k < i ? 1 : 0)
      })

      const n = Math.min(SHOTS.length - 1, Math.floor(progress))
      const here = SHOTS[n], next = SHOTS[Math.min(SHOTS.length - 1, n + 1)]
      const day = here.day + (next.day - here.day) * f.travel // always a night film: dawn stays low and golden
      colour.set('#070b18').lerp(other.set('#e9a678'), day)
      scene.fog!.color.copy(colour)
      const dawn = day > 0.25 ? skies.dawn : undefined
      scene.environment = (dawn ?? skies.night) ?? null
      scene.background = dawn ?? colour
      scene.environmentIntensity = dawn ? 0.18 + day * 0.35 : 0.4
      scene.backgroundIntensity = dawn ? 0.12 + day * 0.25 : 1
      renderer.toneMappingExposure = 0.9 - day * 0.18
      wet.color.copy(nightRoad).lerp(dawnRoad, day)
      sky.intensity = 0.45 + day * 0.3
      sky.color.set('#6f86c9').lerp(other.set('#ffd9b5'), day)

      const z = gateZ(i)
      key.position.set(-5 - day * 3, 8, z + 7); key.target.position.set(0, 1, z - 1)
      key.color.set('#ffd9ae').lerp(other.set('#ffb069'), day); key.intensity = 1.1 + day * 0.7
      rim.position.set(5, 5, z - 9); rim.target.position.set(0, 1, z)
      rim.color.set('#4fc7d6').lerp(other.set('#ff9a55'), day)
      const warm: [number, number, number, number][] = [[-3.6, 3.4, 1.5, 9], [3.8, 2.8, -0.5, 7], [0, 3.8, -4.5, 12]]
      fill.forEach((l, k) => { const [x, y, dz, power] = warm[k]; l.position.set(x, y, z + dz); l.intensity = power * (1 - day * 0.6) })

      dust.position.z = z
      rain.visible = asked || here.rain
      if (rain.visible) {
        for (let k = 0; k < DROPS; k++) {
          const x = (seeds[k * 3] - 0.5) * 22 + camera.position.x, dz = camera.position.z - seeds[k * 3 + 2] * 26 + 1
          const y = (((seeds[k * 3 + 1] * 9 - time * 10) % 9) + 9) % 9
          drops.set([x, y, dz, x - 0.02, y - 0.26, dz], k * 6)
        }
        rainGeometry.attributes.position.needsUpdate = true
      }
      bloom.strength = 0.28 - day * 0.14
      // the lens opens only for the boss's close-up
      const closeUp = SHOTS[i].name === 'boss' && f.travel < 0.1 && f.move > 0.35
      lensBlur.enabled = closeUp
      if (closeUp) {
        const uniforms = lensBlur.uniforms as Record<string, { value: number }>
        uniforms.focus.value = camera.position.distanceTo(face.set(0.02, 1.7, gateZ(i) + 0.1))
        uniforms.aperture.value = 0.006 * (f.move - 0.35)
      }
      grade.uniforms.time.value = time
      grade.uniforms.day.value = day
      composer.render(dt)
    },
    dispose() {
      alive = false
      scene.traverse((o) => {
        const m = o as Mesh
        m.geometry?.dispose()
        for (const material of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) material.dispose()
      })
      skies.night?.dispose(); skies.dawn?.dispose()
      composer.dispose(); target.dispose()
      renderer.dispose()
      // visitors come and go from home: release the graphics context, but only once the canvas is gone
      // (in development React sets everything up twice on the same canvas)
      setTimeout(() => { if (!canvas.isConnected) renderer.forceContextLoss() }, 0)
    },
  }
}
