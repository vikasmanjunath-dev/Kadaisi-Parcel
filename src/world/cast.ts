// The people and vehicles of the home page's world. People are Microsoft Rocketbox avatars (MIT) moved by
// that library's motion capture; vehicles are built here.
import {
  DoubleSide, AnimationClip, AnimationMixer, Color, BoxGeometry, CanvasTexture, CircleGeometry, NormalBlending, RepeatWrapping, SRGBColorSpace, CylinderGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Object3D,
  SphereGeometry, TorusGeometry, Quaternion, ExtrudeGeometry, ShapeGeometry, Shape, Path, MeshBasicMaterial, CapsuleGeometry, PlaneGeometry, Vector3, type KeyframeTrack, type Texture, type SkinnedMesh,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { canvasPlane, glow } from './models'

/** A light a scene wants. Scenes never add lights themselves: adding or removing one makes three.js rebuild every
 * material's shader. The world lends a fixed pool of lights to the nearest requests instead. */
export type LightSpec = { kind: 'point' | 'spot'; colour: string; power: number; distance: number; angle?: number; parent: Object3D; pos: [number, number, number]; target?: [number, number, number] }
export type LightSink = (spec: LightSpec) => void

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

const HEIGHT: Record<Who, number> = { boss: 1.02, porter: 1, builder: 1.03, manA: 1, manB: 1.04, elder: 0.97, mother: 0.95 } // people are not all one height
let soft: MeshBasicMaterial | undefined
/** A soft dark patch on the ground under a person, so feet sit on the road. */
function contactShadow() {
  if (!soft) {
    const c = document.createElement('canvas'); c.width = c.height = 64
    const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 2, 32, 32, 31)
    g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(0.6, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)')
    x.fillStyle = g; x.fillRect(0, 0, 64, 64)
    soft = new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false })
  }
  const m = new Mesh(new PlaneGeometry(1.15, 1.15), soft)
  m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.renderOrder = -1
  return m
}

export type Person = { root: Group; mixer: AnimationMixer; head: Object3D | undefined; hand: Object3D | undefined; glasses?: Group; tick?: (t: number) => void }

/** One person doing one motion; `arms` plays a second motion on the arms alone (walking while holding). */
export async function person(who: Who, motion: Motion, { arms, offset = 0, speed = 1, bare = false, smoke = true, reflect = false, reflection, lights }: { arms?: Motion; offset?: number; speed?: number; bare?: boolean; smoke?: boolean; reflect?: boolean; reflection?: Texture; lights?: LightSink } = {}): Promise<Person> {
  const [body, motions] = await Promise.all([load(FILE[who]), load('motions')])
  const model = clone(body.scene) as Group
  model.traverse((o) => {
    const m = o as SkinnedMesh
    if (!m.isMesh) return
    m.castShadow = true
    m.receiveShadow = true // the chin, nose and arms shade the body
    m.frustumCulled = false // the bones move the mesh away from its resting bounds
  })
  const root = new Group()
  root.add(model, contactShadow())
  model.scale.setScalar(HEIGHT[who])
  const head = model.getObjectByName('Bip01_Head')
  const dressed = who === 'boss' && head ? dress(root, head, model.getObjectByName('Bip01_Neck'), bare, smoke, reflect, reflection, lights) : undefined
  const mixer = new AnimationMixer(model)
  const main = mixer.clipAction(pick(motions.animations, motion, arms ? 'body' : 'all'))
  main.play()
  main.time = offset
  if (arms) { const a = mixer.clipAction(pick(motions.animations, arms, 'arms')); a.play() }
  mixer.timeScale = speed
  mixer.update(0)
  return { root, mixer, head, hand: model.getObjectByName('Bip01_R_Hand'), glasses: dressed?.glasses, tick: dressed?.tick }
}

/** The film's boss: gold-framed dark glasses, teal scarf, cigar. */
const SHOW_CIGAR = true // tobacco imagery in promotion is restricted in India: set false to remove it
const rounded = (w: number, h: number, r: number) => {
  const s = new Shape(), x = w / 2, y = h / 2
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y)
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y)
  return s
}
/** Thick black acetate frames with rounded-square lenses and a gold hinge pin (real size).
 * `reflect`: three lit headlights in the lenses; `held`: pinched by a hand; `clear`: untinted lenses. */
export function glassesProp(reflect = false, held = false, clear = false, reflection?: Texture) {
  const frame = new MeshPhysicalMaterial({ color: '#07080a', roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.3 })
  const gold = new MeshStandardMaterial({ color: '#e3b04b', metalness: 1, roughness: 0.2 })
  const lens = new MeshPhysicalMaterial({ color: clear ? '#cfe0ea' : '#040507', roughness: 0.04, metalness: clear ? 0 : 0.3, clearcoat: 1, transparent: true, opacity: clear ? 0.12 : 0.9 })
  const g = new Group()
  const outer = rounded(0.058, 0.044, 0.011)
  outer.holes.push(new Path(rounded(0.049, 0.035, 0.008).getPoints(12)))
  const ring = new ExtrudeGeometry(outer, { depth: 0.0045, bevelEnabled: true, bevelSize: 0.0006, bevelThickness: 0.0006, bevelSegments: 2, curveSegments: 10 })
  ring.translate(0, 0, -0.00225)
  const pane = new ShapeGeometry(rounded(0.0495, 0.0355, 0.008), 10)
  if (reflection) { // the lens shows what is behind him: the picture is mirrored and its middle fills the glass
    const at = pane.attributes.position, uv = pane.attributes.uv
    for (let k = 0; k < at.count; k++) uv.setXY(k, 0.5 - (at.getX(k) / 0.0495) * 0.5, 0.5 + (at.getY(k) / 0.0355) * 0.34 - 0.03)
  }
  const mirrored = reflection ? new MeshBasicMaterial({ map: reflection, color: new Color(1.5, 1.5, 1.6) }) : undefined
  for (const side of [-1, 1]) {
    const r = new Mesh(ring, frame); r.position.x = side * 0.0335; g.add(r)
    const l = new Mesh(pane, mirrored ?? lens); l.position.set(side * 0.0335, 0, 0.0004); g.add(l)
    const temple = new Mesh(new BoxGeometry(0.0046, 0.0056, 0.108), frame); temple.position.set(side * 0.0635, 0.009, -0.054); temple.rotation.y = side * 0.07; g.add(temple)
    const pin = new Mesh(new CylinderGeometry(0.0016, 0.0016, 0.0058, 12), gold); pin.position.set(side * 0.0618, 0.009, -0.0035); g.add(pin)
    if (reflect && !reflection) for (const [dx, dy] of [[-0.011, -0.004], [0.001, 0.007], [0.012, -0.003]]) { // three pairs of headlights, mirrored
      const light = new Mesh(new CircleGeometry(0.0034, 16), new MeshBasicMaterial({ color: '#fff1cf' })); light.position.set(side * 0.0335 + dx, dy, 0.0013); g.add(light)
    }
  }
  const bridge = new Mesh(new BoxGeometry(0.0125, 0.0058, 0.0046), frame); bridge.position.y = 0.0105; g.add(bridge)
  if (held) { // pinched by the temple, the hand coming in from the side
    const skin = new MeshStandardMaterial({ color: '#6f4630', roughness: 0.7 })
    const part = (r: number, len: number, x: number, y: number, z: number, rx: number, rz: number) => {
      const m = new Mesh(new CapsuleGeometry(r, len, 6, 14), skin); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m)
    }
    part(0.0046, 0.034, -0.0665, 0.0035, -0.04, 1.2, 0.5)       // thumb on the outside
    part(0.0048, 0.044, -0.0605, 0.0115, -0.046, 1.35, -0.4)    // forefinger on the inside
    part(0.0105, 0.07, -0.082, -0.002, -0.07, 1.3, 1.0)         // the hand, from the side
  }
  return g
}

function dress(root: Group, head: Object3D, neck: Object3D | undefined, bare: boolean, reflect: boolean, reflection?: Texture, lights?: LightSink): { glasses: Group; tick?: (t: number) => void } {
  root.updateMatrixWorld(true)
  const where = (bone: string, or: [number, number, number]) => {
    const b = head.getObjectByName(bone)
    return b ? b.getWorldPosition(new Vector3()) : head.getWorldPosition(new Vector3()).add(new Vector3(...or))
  }
  // placed from the face's own bones, so they sit on the eyes and lips
  const eyes = where('Bip01_LEye', [0.03, 0.07, 0.07]).add(where('Bip01_REye', [-0.03, 0.07, 0.07])).multiplyScalar(0.5)
  const lips = where('Bip01_MBottomLip', [0, 0.01, 0.1])
  const gold = new MeshStandardMaterial({ color: '#e3b04b', metalness: 1, roughness: 0.18 })
  const g = glassesProp(reflect, false, false, reflection)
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
  if (!SHOW_CIGAR) return { glasses: g }
  // a thick tan cigar clamped in the teeth at the corner of the mouth, tilted up, a band, grey ash, glowing ember
  const cigar = new Group()
  const wrapper = new MeshStandardMaterial({ color: '#9b6a37', roughness: 0.85 })
  const roll = new Mesh(new CylinderGeometry(0.0105, 0.0112, 0.13, 24), wrapper)
  roll.rotation.x = Math.PI / 2; roll.position.z = 0.02; cigar.add(roll)
  const band = new Mesh(new CylinderGeometry(0.0117, 0.0117, 0.013, 24), new MeshStandardMaterial({ color: '#b3202a', roughness: 0.5, metalness: 0.2 })); band.rotation.x = Math.PI / 2; band.position.z = 0.0; cigar.add(band)
  const bandGold = new Mesh(new CylinderGeometry(0.0119, 0.0119, 0.003, 24), gold); bandGold.rotation.x = Math.PI / 2; bandGold.position.z = 0.0; cigar.add(bandGold)
  const ash = new Mesh(new CylinderGeometry(0.0112, 0.0108, 0.016, 24), new MeshStandardMaterial({ color: '#b9b4ac', roughness: 1 })); ash.rotation.x = Math.PI / 2; ash.position.z = 0.092; cigar.add(ash)
  const ember = new Mesh(new SphereGeometry(0.0098, 14, 10), new MeshStandardMaterial({ color: '#ff6a1a', emissive: '#ff4a08', emissiveIntensity: 3 }))
  ember.scale.z = 0.35; ember.position.z = 0.1; cigar.add(ember)
  cigar.position.set(lips.x + 0.016, lips.y + 0.003, lips.z + 0.035); cigar.rotation.set(0.2, 0.42, 0)
  root.add(cigar); head.attach(cigar)
  const emberLight: LightSpec = { kind: 'point', colour: '#ff7a2a', power: 0.1, distance: 1.2, parent: cigar, pos: [0, 0, 0.1] } // the ember lights his face
  lights?.(emberLight)
  // smoke curling up from the tip
  const wisps = Array.from({ length: 14 }, () => glow('#c9ccd4', 0.05, [0, 0, 0], root, 0.1))
  for (const w of wisps) w.material.blending = NormalBlending
  const tip = new Vector3()
  const tick = (t: number) => {
    ember.getWorldPosition(tip); root.worldToLocal(tip)
    wisps.forEach((w, k) => {
      const u = (t * 0.22 + k / wisps.length) % 1
      w.position.set(tip.x + Math.sin(u * 7 + t) * 0.03 * u, tip.y + u * 0.34, tip.z + Math.cos(u * 5 + t * 0.7) * 0.02 * u)
      w.scale.setScalar(0.018 + u * 0.09)
      w.material.opacity = 0.17 * (1 - u) * Math.min(1, u * 8)
    })
    emberLight.power = 0.1 + Math.sin(t * 2.3) * 0.03 + Math.sin(t * 7.1) * 0.015
    ember.scale.z = 0.35 + Math.sin(t * 2.3) * 0.06
  }
  return { glasses: g, tick }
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
function headlight(parent: Object3D, x: number, y: number, z: number, beam: boolean, lights?: LightSink) {
  const lamp = new Mesh(new SphereGeometry(0.11, 14, 10), lit('#fff1cf', 5)); lamp.scale.z = 0.4; lamp.position.set(x, y, z); parent.add(lamp)
  glow('#ffe3a8', 0.8, [x, y, z + 0.12], parent, 0.38)
  if (beam) lights?.({ kind: 'spot', colour: '#ffe8bc', power: 9, distance: 22, angle: 0.5, parent, pos: [x, y, z], target: [x, 0, z + 9] })
}
function tail(parent: Object3D, x: number, y: number, z: number) {
  const lamp = new Mesh(new BoxGeometry(0.3, 0.12, 0.04), lit('#ff2418', 4)); lamp.position.set(x, y, z); parent.add(lamp)
  glow('#ff3020', 0.7, [x, y, z - 0.08], parent, 0.5)
}

/** The film's goods lorry: orange cab, red planked body with gold diamonds and painted lettering, amber roof lamps. Faces +z. */
export function lorry({ open = false, beam = true, cab = '#d8620f', body = '#8e1620', lights }: { open?: boolean; beam?: boolean; cab?: string; body?: string; lights?: LightSink } = {}): Vehicle {
  const root = new Group()
  const hero = cab === '#d8620f' && body === '#8e1620' // only the film's own lorry carries the painted name
  const red = paint(body), orange = paint(cab), gold = paint('#e3a11c'), dark = new MeshStandardMaterial({ color: '#15161a', roughness: 0.8, metalness: 0.4 })
  const wood = new MeshStandardMaterial({ color: '#6b3a22', roughness: 0.85 })
  // chassis, axles and the tank slung underneath
  for (const x of [-0.55, 0.55]) block(root, 0.16, 0.2, 6.5, dark, x, 0.98, -0.2)
  for (const z of [2.15, -1.55, -2.65]) block(root, 2.3, 0.1, 0.12, dark, 0, 0.52, z)
  const tank = new Mesh(new CylinderGeometry(0.28, 0.28, 1.1, 20), new MeshStandardMaterial({ color: '#9aa0a8', metalness: 0.9, roughness: 0.35 })); tank.rotation.z = Math.PI / 2; tank.position.set(1.0, 0.8, 0.6); root.add(tank)
  // cab: lower body, upper body, windscreen, side windows, roof visor and amber lamps
  block(root, 2.36, 1.1, 1.85, orange, 0, 1.6, 2.05)
  block(root, 2.28, 0.95, 1.6, orange, 0, 2.62, 1.95)
  block(root, 2.0, 0.78, 0.05, glass, 0, 2.62, 2.78).rotation.x = -0.1
  for (const x of [-1.15, 1.15]) block(root, 0.04, 0.7, 0.95, glass, x, 2.62, 2.15)
  block(root, 2.42, 0.07, 0.55, orange, 0, 3.17, 2.72)
  for (let i = -2; i <= 2; i++) { block(root, 0.15, 0.1, 0.13, lit('#ffb02e', 3), i * 0.45, 3.28, 2.9); glow('#ffb02e', 0.55, [i * 0.45, 3.28, 3.0], root, 0.55) } // roof lamps flare
  // front: grille with chrome slats, bumper, plate, mirrors, wipers, exhaust, steps
  block(root, 1.4, 0.62, 0.05, dark, 0, 1.55, 3.0)
  for (let i = 0; i < 5; i++) block(root, 1.38, 0.035, 0.07, chrome, 0, 1.33 + i * 0.12, 3.03)
  block(root, 2.55, 0.26, 0.28, chrome, 0, 0.95, 3.1)
  const plate = canvasPlane(0.52, 0.13, [256, 64], (c) => { c.fillStyle = '#f2c230'; c.fillRect(0, 0, 256, 64); c.fillStyle = '#111'; c.font = '700 40px Arial'; c.textAlign = 'center'; c.fillText('TN 09 AX 4821', 128, 46) })
  plate.position.set(0, 0.95, 3.26); root.add(plate)
  for (const x of [-1.32, 1.32]) { block(root, 0.34, 0.03, 0.03, dark, x * 0.93, 2.7, 2.95); block(root, 0.1, 0.34, 0.07, dark, x, 2.62, 2.95) }
  for (const x of [-0.55, 0.55]) { block(root, 0.03, 0.4, 0.03, chrome, x, 2.45, 2.82).rotation.z = 0.5; block(root, 0.2, 0.12, 0.06, lit('#ffb02e', 2.4), x * 1.9, 1.08, 3.2) }
  const stack = new Mesh(new CylinderGeometry(0.05, 0.05, 1.5, 12), chrome); stack.position.set(1.3, 2.7, 1.2); root.add(stack)
  for (const x of [-1.3, 1.3]) block(root, 0.3, 0.05, 0.4, dark, x, 1.0, 2.1)
  const sidelight = lit('#ffb02e', 2.4)
  for (const x of [-1.2, 1.2]) block(root, 0.04, 0.09, 0.2, sidelight, x, 1.95, 3.0) // lit sidelights
  // load body: floor, planked sides with gold diamond panels, headboard, tailboard with the painted rear
  block(root, 2.5, 0.12, 4.4, wood, 0, 1.17, -1.25)
  for (const side of [-1, 1]) {
    for (let k = 0; k < 4; k++) block(root, 0.06, 0.4, 4.4, k % 2 ? red : paint(`#${new Color(body).multiplyScalar(0.82).getHexString()}`), side * 1.24, 1.5 + k * 0.42, -1.25)
    for (let i = 0; i < 5; i++) block(root, 0.03, 0.34, 0.34, gold, side * 1.28, 2.1, -3.0 + i * 0.85).rotation.x = Math.PI / 4
    for (let i = 0; i < 6; i++) block(root, 0.1, 1.7, 0.1, dark, side * 1.27, 2.0, -3.4 + i * 0.88)
    block(root, 0.04, 0.05, 4.4, lit('#ffffff', 0.6), side * 1.3, 1.25, -1.25) // reflective tape
  }
  block(root, 2.5, 1.7, 0.1, red, 0, 2.05, 0.95)
  const tailboard = canvasPlane(2.3, 0.9, [1024, 400], (c) => {
    c.fillStyle = body; c.fillRect(0, 0, 1024, 400)
    if (!hero) { c.fillStyle = '#e8e0c8'; c.textAlign = 'center'; c.font = '700 90px Arial'; c.fillText('HORN OK PLEASE', 512, 240); return }
    c.strokeStyle = '#e3a11c'; c.lineWidth = 10; c.strokeRect(14, 14, 996, 372)
    c.fillStyle = '#e3a11c'; c.textAlign = 'center'; c.font = '800 130px "Arial Narrow", Arial'; c.fillText('KADAISI PARCEL', 512, 170)
    c.font = '700 80px Arial'; c.fillStyle = '#f3d27a'; c.fillText('HORN OK PLEASE', 512, 290)
    for (const x of [90, 934]) { c.save(); c.translate(x, 200); c.rotate(Math.PI / 4); c.fillStyle = '#e3a11c'; c.fillRect(-26, -26, 52, 52); c.restore() }
  })
  if (!open) { tailboard.position.set(0, 1.9, -3.4); tailboard.rotation.y = Math.PI; root.add(tailboard); block(root, 2.5, 1.3, 0.06, red, 0, 1.95, -3.37) }
  else {
    tailboard.position.set(0, 1.45, -3.43); tailboard.rotation.y = Math.PI; tailboard.scale.y = 0.55; root.add(tailboard) // the dropped tailboard
    block(root, 2.5, 0.6, 0.05, red, 0, 1.45, -3.4)
    const tape = lit('#e3a11c', 0.15), card = new MeshStandardMaterial({ color: '#a67a4b', roughness: 0.85 })
    for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) for (let depth = 0; depth < 4; depth++) {
      if (row === 2 && col === 1) continue
      const x = (col - 1) * 0.72, y = 1.55 + row * 0.62, z = -2.8 + depth * 0.95
      block(root, 0.66, 0.58, 0.88, card, x, y, z); block(root, 0.1, 0.59, 0.89, tape, x, y, z)
    }
  }
  for (const x of [-1.05, 1.05]) { tail(root, x, 1.1, -3.42); block(root, 0.34, 0.3, 0.04, dark, x, 0.75, -3.1) } // rear lights, mud flaps
  block(root, 2.5, 0.16, 0.2, dark, 0, 0.9, -3.45)
  // wheels: single at the front, doubled on the two rear axles, with arches over them
  const wheels = [-1.08, 1.08].map((x) => wheel(root, 0.52, 0.34, x, 2.15))
  for (const z of [-1.55, -2.65]) for (const x of [-1.25, -0.88, 0.88, 1.25]) wheels.push(wheel(root, 0.52, 0.3, x, z))
  for (const z of [2.15, -1.55, -2.65]) for (const x of [-1.15, 1.15]) block(root, 0.5, 0.06, 1.2, dark, x, 1.12, z)
  for (const x of [-0.88, 0.88]) headlight(root, x, 1.45, 3.04, beam && x > 0, lights)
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
