// The people and vehicles of the home page's world. People are Microsoft Rocketbox avatars (MIT) moved by
// that library's motion capture; vehicles are built here.
import {
  AnimationClip, AnimationMixer, BoxGeometry, CanvasTexture, CircleGeometry, NormalBlending, RepeatWrapping, SRGBColorSpace, CylinderGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Object3D,
  PointLight, SphereGeometry, SpotLight, TorusGeometry, ConeGeometry, MeshBasicMaterial, CapsuleGeometry, AdditiveBlending, DoubleSide, Vector3, type KeyframeTrack, type SkinnedMesh,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { glow } from './models'

export type Who = 'boss' | 'porter' | 'builder' | 'manA' | 'manB' | 'elder' | 'mother'
const FILE: Record<Who, string> = {
  boss: 'Male_Adult_04', porter: 'Delivery_Male_01', builder: 'Construction_Male_01', manA: 'Male_Adult_10', manB: 'Male_Adult_12', elder: 'Male_Adult_05', mother: 'Female_Adult_02',
}
export type Motion =
  | 'm_idle_neutral_01' | 'm_idle_neutral_03' | 'm_walk_neutral_01' | 'm_walk_slow_01' | 'm_drink_drinking' | 'm_gestic_talk_cool' | 'm_gestic_talk_relaxed_01'
  | 'm_idle_touch_face_01' | 'm_gestic_laugh_loud' | 'm_cheer_01' | 'm_claphands_01' | 'm_wave_01' | 'm_hold_bag_idle' | 'f_idle_neutral_01' | 'f_claphands_01'

const loader = new GLTFLoader()
const cache = new Map<string, Promise<Awaited<ReturnType<GLTFLoader['loadAsync']>>>>()
const load = (name: string) => {
  let hit = cache.get(name)
  if (!hit) cache.set(name, hit = loader.loadAsync(`/real/people/${name}.glb`))
  return hit
}

const ARM = /Clavicle|UpperArm|Forearm|Hand|Finger/
/** Walk cycles were recorded travelling: take the travel out, the world moves the person instead. */
function inPlace(track: KeyframeTrack) {
  const t = track.clone()
  const n = t.times.length, span = t.times[n - 1] - t.times[0] || 1
  for (let axis = 0; axis < 3; axis++) {
    const drift = t.values[(n - 1) * 3 + axis] - t.values[axis]
    if (Math.abs(drift) > 20) for (let k = 0; k < n; k++) t.values[k * 3 + axis] -= drift * (t.times[k] - t.times[0]) / span
  }
  return t
}
function pick(clips: AnimationClip[], name: Motion, part: 'all' | 'arms' | 'body') {
  const clip = clips.find((c) => c.name === name)
  if (!clip) throw new Error(`missing motion ${name}`)
  const tracks = clip.tracks
    .filter((t) => /^Bip01_?[^.]+\./.test(t.name) && !/^Bip01\./.test(t.name))
    .filter((t) => part === 'all' || ARM.test(t.name) === (part === 'arms'))
    .map((t) => (t.name.endsWith('.position') ? inPlace(t) : t))
  return new AnimationClip(`${name}:${part}`, -1, tracks)
}

export type Person = { root: Group; mixer: AnimationMixer; head: Object3D | undefined; tick?: (t: number) => void }

/** One person doing one motion; `arms` plays a second motion on the arms alone (walking while holding). */
export async function person(who: Who, motion: Motion, { arms, offset = 0, speed = 1, bare = false, reflect = false }: { arms?: Motion; offset?: number; speed?: number; bare?: boolean; reflect?: boolean } = {}): Promise<Person> {
  const [body, motions] = await Promise.all([load(FILE[who]), load('motions')])
  const model = clone(body.scene) as Group
  model.traverse((o) => {
    const m = o as SkinnedMesh
    if (!m.isMesh) return
    m.castShadow = true
    m.frustumCulled = false // the bones move the mesh away from its resting bounds
  })
  const root = new Group()
  root.add(model)
  const head = model.getObjectByName('Bip01_Head')
  const tick = who === 'boss' && head ? dress(root, head, model.getObjectByName('Bip01_Neck'), bare, reflect) : undefined
  const mixer = new AnimationMixer(model)
  const main = mixer.clipAction(pick(motions.animations, motion, arms ? 'body' : 'all'))
  main.play()
  main.time = offset
  if (arms) { const a = mixer.clipAction(pick(motions.animations, arms, 'arms')); a.play() }
  mixer.timeScale = speed
  mixer.update(0)
  return { root, mixer, head, tick }
}

/** The film's boss: gold-framed dark glasses, teal scarf, cigar. */
const SHOW_CIGAR = true // tobacco imagery in promotion is restricted in India: set false to remove it
/** The film's gold-framed dark glasses (real size). `reflect` puts three lit headlights in the lenses. */
export function glassesProp(reflect = false, held = false) {
  const gold = new MeshStandardMaterial({ color: '#e3b04b', metalness: 1, roughness: 0.18 })
  const lens = new MeshPhysicalMaterial({ color: '#050608', roughness: 0.05, metalness: 0.3, clearcoat: 1, transparent: true, opacity: 0.88 })
  const g = new Group()
  for (const side of [-1, 1]) {
    // wide, slightly squared lenses in a gold rim, as in the film
    const rim = new Mesh(new TorusGeometry(0.0235, 0.0019, 12, 48), gold); rim.scale.set(1.25, 0.95, 1); rim.position.x = side * 0.0335; g.add(rim)
    const glass = new Mesh(new CircleGeometry(0.0232, 48), lens); glass.scale.set(1.25, 0.95, 1); glass.position.x = side * 0.0335; g.add(glass)
    const temple = new Mesh(new BoxGeometry(0.0022, 0.003, 0.1), gold); temple.position.set(side * 0.0655, 0.006, -0.05); temple.rotation.y = side * 0.1; g.add(temple)
    if (reflect) for (const [dx, dy] of [[-0.011, -0.004], [0.001, 0.007], [0.012, -0.003]]) { // three pairs of headlights, mirrored
      const light = new Mesh(new CircleGeometry(0.0034, 16), new MeshBasicMaterial({ color: '#fff1cf' })); light.position.set(side * 0.0335 + dx, dy, 0.0006); g.add(light)
    }
  }
  const bridge = new Mesh(new TorusGeometry(0.0085, 0.0015, 8, 24, Math.PI), gold); bridge.position.y = 0.006; g.add(bridge)
  if (held) { // pinched between finger and thumb, the hand coming up from below
    const skin = new MeshStandardMaterial({ color: '#8c5a3a', roughness: 0.62 })
    const part = (r: number, len: number, x: number, y: number, z: number, rx: number, rz: number) => {
      const m = new Mesh(new CapsuleGeometry(r, len, 6, 14), skin); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m)
    }
    part(0.0042, 0.034, 0.0045, -0.003, -0.006, 0.2, -0.22)      // thumb, in front
    part(0.0046, 0.046, -0.0045, -0.006, -0.012, -0.15, 0.2)     // forefinger, behind
    part(0.0105, 0.07, -0.002, -0.056, -0.012, 0.05, 0.05)       // the hand below
    part(0.0044, 0.03, 0.008, -0.026, -0.012, 0.1, -0.3)         // second finger
  }
  const brow = new Mesh(new BoxGeometry(0.1, 0.0022, 0.002), gold); brow.position.y = 0.0215; g.add(brow)
  return g
}

function dress(root: Group, head: Object3D, neck: Object3D | undefined, bare: boolean, reflect: boolean) {
  root.updateMatrixWorld(true)
  const where = (bone: string, or: [number, number, number]) => {
    const b = head.getObjectByName(bone)
    return b ? b.getWorldPosition(new Vector3()) : head.getWorldPosition(new Vector3()).add(new Vector3(...or))
  }
  // placed from the face's own bones, so they sit on the eyes and lips
  const eyes = where('Bip01_LEye', [0.03, 0.07, 0.07]).add(where('Bip01_REye', [-0.03, 0.07, 0.07])).multiplyScalar(0.5)
  const lips = where('Bip01_MBottomLip', [0, 0.01, 0.1])
  const gold = new MeshStandardMaterial({ color: '#e3b04b', metalness: 1, roughness: 0.18 })
  const g = glassesProp(reflect)
  g.position.set(eyes.x, eyes.y - 0.003, eyes.z + 0.03)
  if (!bare) { root.add(g); head.attach(g) }
  if (neck) {
    const n = neck.getWorldPosition(new Vector3())
    const cloth = new MeshStandardMaterial({ map: checks(), roughness: 0.95 })
    const loop = new Mesh(new TorusGeometry(0.068, 0.009, 14, 48), cloth)
    loop.position.set(n.x, n.y - 0.015, n.z + 0.012); loop.rotation.x = Math.PI / 2 - 0.3; loop.scale.z = 2.4
    const tail = new Mesh(new BoxGeometry(0.05, 0.27, 0.01), cloth)
    tail.position.set(n.x + 0.05, n.y - 0.17, n.z + 0.125); tail.rotation.set(-0.12, 0, 0.1)
    root.add(loop, tail); neck.attach(loop); neck.attach(tail)
  }
  if (!SHOW_CIGAR) return undefined
  const cigar = new Group()
  const roll = new Mesh(new CylinderGeometry(0.0082, 0.0095, 0.1, 20), new MeshStandardMaterial({ color: '#5d3018', roughness: 0.75 }))
  roll.rotation.x = Math.PI / 2; cigar.add(roll)
  const band = new Mesh(new CylinderGeometry(0.0098, 0.0098, 0.012, 20), gold); band.rotation.x = Math.PI / 2; band.position.z = -0.018; cigar.add(band)
  const ember = new Mesh(new SphereGeometry(0.0088, 14, 10), new MeshStandardMaterial({ color: '#ff6a1a', emissive: '#ff4a08', emissiveIntensity: 3 }))
  ember.scale.z = 0.5; ember.position.z = 0.05; cigar.add(ember)
  cigar.position.set(lips.x + 0.024, lips.y + 0.002, lips.z + 0.05); cigar.rotation.set(0.12, 0.55, 0)
  root.add(cigar); head.attach(cigar)
  const emberLight = new PointLight('#ff7a2a', 0.1, 1.2, 2) // the ember lights his face
  emberLight.position.set(0, 0, 0.05); cigar.add(emberLight)
  // smoke curling up from the tip
  const wisps = Array.from({ length: 14 }, () => glow('#c9ccd4', 0.05, [0, 0, 0], root, 0.1))
  for (const w of wisps) w.material.blending = NormalBlending
  const tip = new Vector3()
  return (t: number) => {
    ember.getWorldPosition(tip); root.worldToLocal(tip)
    wisps.forEach((w, k) => {
      const u = (t * 0.22 + k / wisps.length) % 1
      w.position.set(tip.x + Math.sin(u * 7 + t) * 0.03 * u, tip.y + u * 0.34, tip.z + Math.cos(u * 5 + t * 0.7) * 0.02 * u)
      w.scale.setScalar(0.018 + u * 0.09)
      w.material.opacity = 0.17 * (1 - u) * Math.min(1, u * 8)
    })
    emberLight.intensity = 0.1 + Math.sin(t * 2.3) * 0.03 + Math.sin(t * 7.1) * 0.015
    ember.scale.z = 0.5 + Math.sin(t * 2.3) * 0.08
  }
}

/** The scarf's teal check. */
function checks() {
  const c = document.createElement('canvas'); c.width = c.height = 128
  const x = c.getContext('2d')!
  x.fillStyle = '#0f5f5c'; x.fillRect(0, 0, 128, 128)
  x.fillStyle = 'rgba(210,240,230,.35)'
  for (let i = 0; i < 128; i += 32) { x.fillRect(i, 0, 5, 128); x.fillRect(0, i, 128, 5) }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; t.repeat.set(4, 2)
  return t
}

const paint = (color: string) => new MeshPhysicalMaterial({ color, metalness: 0.35, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.18 })
const rubber = new MeshStandardMaterial({ color: '#0b0b0d', roughness: 0.92 })
const chrome = new MeshStandardMaterial({ color: '#cfd3d8', metalness: 1, roughness: 0.22 })
const glass = new MeshPhysicalMaterial({ color: '#10161f', metalness: 0.2, roughness: 0.04, clearcoat: 1 })
const lit = (color: string, strength: number) => new MeshStandardMaterial({ color, emissive: color, emissiveIntensity: strength })

function block(parent: Object3D, w: number, h: number, d: number, material: MeshStandardMaterial, x: number, y: number, z: number) {
  const m = new Mesh(new BoxGeometry(w, h, d), material)
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true
  parent.add(m)
  return m
}
export type Vehicle = { root: Group; wheels: Object3D[] }
function wheel(parent: Object3D, r: number, width: number, x: number, z: number) {
  const g = new Group()
  const tyre = new Mesh(new CylinderGeometry(r, r, width, 28), rubber); tyre.rotation.z = Math.PI / 2; tyre.castShadow = true
  const hub = new Mesh(new CylinderGeometry(r * 0.55, r * 0.55, width + 0.02, 18), chrome); hub.rotation.z = Math.PI / 2
  const cap = new Mesh(new CylinderGeometry(r * 0.16, r * 0.16, width + 0.07, 12), chrome); cap.rotation.z = Math.PI / 2
  g.add(tyre, hub, cap)
  for (let n = 0; n < 6; n++) { // wheel nuts, so the turning shows
    const nut = new Mesh(new CylinderGeometry(r * 0.05, r * 0.05, width + 0.05, 8), rubber)
    nut.rotation.z = Math.PI / 2; nut.position.set(0, Math.sin(n * Math.PI / 3) * r * 0.36, Math.cos(n * Math.PI / 3) * r * 0.36); g.add(nut)
  }; g.position.set(x, r, z); parent.add(g)
  return g
}
function headlight(parent: Object3D, x: number, y: number, z: number, beam: boolean) {
  const lamp = new Mesh(new SphereGeometry(0.11, 14, 10), lit('#fff1cf', 5)); lamp.scale.z = 0.4; lamp.position.set(x, y, z); parent.add(lamp)
  glow('#ffe3a8', 0.9, [x, y, z + 0.12], parent, 0.55)
  // a cone of lit haze in front of every headlight, so lamps that are on look on
  const cone = new Mesh(new ConeGeometry(1.1, 7, 40, 1, true), new MeshBasicMaterial({ color: '#ffe6b8', transparent: true, opacity: 0.022, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }))
  cone.rotation.x = -Math.PI / 2; cone.position.set(x, y - 0.12, z + 4); parent.add(cone)
  if (beam) {
    const s = new SpotLight('#ffe8bc', 14, 22, 0.5, 0.7, 1.4)
    s.position.set(x, y, z); s.target.position.set(x, 0, z + 9); parent.add(s, s.target)
  }
}
function tail(parent: Object3D, x: number, y: number, z: number) {
  const lamp = new Mesh(new BoxGeometry(0.3, 0.12, 0.04), lit('#ff2418', 4)); lamp.position.set(x, y, z); parent.add(lamp)
  glow('#ff3020', 0.7, [x, y, z - 0.08], parent, 0.5)
}

/** The film's goods lorry: orange cab, red body with gold diamonds, amber roof lamps. Faces +z. */
export function lorry({ open = false, beam = true } = {}): Vehicle {
  const root = new Group()
  const red = paint('#8e1620'), orange = paint('#d8620f'), gold = paint('#e3a11c')
  block(root, 2.3, 0.28, 6.2, rubber, 0, 0.95, -0.3)
  block(root, 2.4, 1.5, 1.7, orange, 0, 1.95, 2.1) // cab
  block(root, 2.2, 0.55, 1.55, orange, 0, 2.95, 2.05)
  block(root, 2.0, 0.62, 0.04, glass, 0, 2.55, 2.97)
  for (const x of [-1.21, 1.21]) block(root, 0.03, 0.6, 0.8, glass, x, 2.5, 2.25)
  block(root, 1.3, 0.5, 0.05, chrome, 0, 1.55, 2.97)
  const cab = lit('#ffb02e', 3)
  for (const x of [-0.5, 0.5]) block(root, 0.3, 0.08, 0.05, cab, x, 2.2, 2.97) // lit sidelights
  for (let i = 0; i < 4; i++) block(root, 1.2, 0.03, 0.06, rubber, 0, 1.38 + i * 0.11, 2.99)
  block(root, 2.5, 0.24, 0.2, chrome, 0, 1.02, 3.02)
  for (let i = -2; i <= 2; i++) block(root, 0.14, 0.09, 0.12, lit('#ffb02e', 3), i * 0.45, 3.27, 2.75)
  // load body
  const wall = (w: number, h: number, d: number, x: number, y: number, z: number) => block(root, w, h, d, red, x, y, z)
  wall(2.45, 0.12, 4.1, 0, 1.17, -1.15); wall(0.1, 1.9, 4.1, -1.18, 2.15, -1.15); wall(0.1, 1.9, 4.1, 1.18, 2.15, -1.15); wall(2.45, 1.9, 0.1, 0, 2.15, 0.85); wall(2.45, 0.12, 4.1, 0, 3.12, -1.15)
  if (!open) wall(2.45, 1.9, 0.08, 0, 2.15, -3.18)
  else {
    const tape = lit('#e3a11c', 0.15), card = new MeshStandardMaterial({ color: '#a67a4b', roughness: 0.85 })
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) for (let depth = 0; depth < 4; depth++) {
      if (row === 2 && col === 1) continue
      const x = (col - 1) * 0.72, y = 1.55 + row * 0.62, z = -2.8 + depth * 0.95
      block(root, 0.66, 0.58, 0.88, card, x, y, z); block(root, 0.1, 0.59, 0.89, tape, x, y, z)
    }
  }
  for (const side of [-1, 1]) {
    block(root, 0.03, 0.09, 4, gold, side * 1.25, 3.0, -1.15); block(root, 0.03, 0.09, 4, gold, side * 1.25, 1.36, -1.15)
    for (let i = 0; i < 4; i++) { const d = block(root, 0.03, 0.34, 0.34, gold, side * 1.25, 2.2, -2.65 + i); d.rotation.x = Math.PI / 4 }
    tail(root, side * 1.05, 1.1, -3.38)
  }
  const wheels = [-2.5, -1.4, 2.2].flatMap((z) => [-1.08, 1.08].map((x) => wheel(root, 0.52, 0.34, x, z)))
  for (const x of [-0.85, 0.85]) headlight(root, x, 1.35, 3.0, beam && x > 0)
  return { root, wheels }
}

export function car(color = '#14161c', beam = false): Vehicle {
  const root = new Group(), body = paint(color)
  block(root, 1.75, 0.55, 4.1, body, 0, 0.72, 0)
  block(root, 1.62, 0.5, 2.1, glass, 0, 1.22, -0.25)
  block(root, 1.66, 0.09, 1.7, body, 0, 1.5, -0.3)
  block(root, 1.8, 0.2, 0.2, chrome, 0, 0.55, 2.04)
  const wheels = [-1.35, 1.35].flatMap((z) => [-0.82, 0.82].map((x) => wheel(root, 0.34, 0.24, x, z)))
  for (const x of [-0.62, 0.62]) { headlight(root, x, 0.78, 2.07, beam && x > 0); tail(root, x, 0.8, -2.06) }
  return { root, wheels }
}

/** Chennai's yellow auto-rickshaw. */
export function auto(): Vehicle {
  const root = new Group(), yellow = paint('#f2b705'), black = paint('#111317')
  block(root, 1.3, 0.6, 2.1, yellow, 0, 0.75, -0.2)
  block(root, 0.8, 0.8, 0.5, yellow, 0, 0.9, 1.05)
  block(root, 0.7, 0.45, 0.03, glass, 0, 1.52, 1.18)
  block(root, 1.36, 0.14, 2.0, black, 0, 1.92, -0.2)
  for (const x of [-0.62, 0.62]) { block(root, 0.05, 0.9, 0.05, black, x, 1.45, 0.75); block(root, 0.05, 0.9, 0.9, black, x, 1.45, -0.75) }
  const wheels = [wheel(root, 0.28, 0.16, 0, 1.15), wheel(root, 0.3, 0.2, -0.66, -0.9), wheel(root, 0.3, 0.2, 0.66, -0.9)]
  headlight(root, 0, 0.95, 1.33, false)
  return { root, wheels }
}
