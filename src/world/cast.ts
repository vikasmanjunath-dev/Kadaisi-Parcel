// The people and vehicles of the home page's world. People are Microsoft Rocketbox avatars (MIT) moved by
// that library's motion capture; vehicles are built here.
import {
  AnimationClip, AnimationMixer, BoxGeometry, CylinderGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Object3D,
  SphereGeometry, SpotLight, TorusGeometry, Vector3, type KeyframeTrack, type SkinnedMesh,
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
  | 'm_gestic_laugh_loud' | 'm_cheer_01' | 'm_claphands_01' | 'm_wave_01' | 'm_hold_bag_idle' | 'f_idle_neutral_01' | 'f_claphands_01'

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

export type Person = { root: Group; mixer: AnimationMixer; head: Object3D | undefined }

/** One person doing one motion; `arms` plays a second motion on the arms alone (walking while holding). */
export async function person(who: Who, motion: Motion, { arms, offset = 0, speed = 1 }: { arms?: Motion; offset?: number; speed?: number } = {}): Promise<Person> {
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
  if (who === 'boss' && head) dress(root, head, model.getObjectByName('Bip01_Neck'))
  const mixer = new AnimationMixer(model)
  const main = mixer.clipAction(pick(motions.animations, motion, arms ? 'body' : 'all'))
  main.play()
  main.time = offset
  if (arms) { const a = mixer.clipAction(pick(motions.animations, arms, 'arms')); a.play() }
  mixer.timeScale = speed
  mixer.update(0)
  return { root, mixer, head }
}

/** The film's boss: gold-framed dark glasses, teal scarf, cigar. */
const SHOW_CIGAR = true // tobacco imagery in promotion is restricted in India: set false to remove it
function dress(root: Group, head: Object3D, neck: Object3D | undefined) {
  root.updateMatrixWorld(true)
  const where = (bone: string, or: [number, number, number]) => {
    const b = head.getObjectByName(bone)
    return b ? b.getWorldPosition(new Vector3()) : head.getWorldPosition(new Vector3()).add(new Vector3(...or))
  }
  // placed from the face's own bones, so they sit on the eyes and lips
  const eyes = where('Bip01_LEye', [0.03, 0.07, 0.07]).add(where('Bip01_REye', [-0.03, 0.07, 0.07])).multiplyScalar(0.5)
  const lips = where('Bip01_MBottomLip', [0, 0.01, 0.1])
  const gold = new MeshStandardMaterial({ color: '#d9a441', metalness: 1, roughness: 0.25 })
  const lens = new MeshPhysicalMaterial({ color: '#020305', roughness: 0.12, metalness: 0, clearcoat: 0.6 })
  const g = new Group()
  for (const side of [-1, 1]) {
    const rim = new Mesh(new TorusGeometry(0.022, 0.0016, 8, 28), gold); rim.position.x = side * 0.031; g.add(rim)
    const glass = new Mesh(new CylinderGeometry(0.021, 0.021, 0.002, 28), lens); glass.rotation.x = Math.PI / 2; glass.position.x = side * 0.031; g.add(glass)
    const temple = new Mesh(new BoxGeometry(0.003, 0.004, 0.11), gold); temple.position.set(side * 0.062, 0.004, -0.055); g.add(temple)
  }
  g.add(new Mesh(new BoxGeometry(0.016, 0.003, 0.003), gold))
  g.position.set(eyes.x, eyes.y, eyes.z + 0.028)
  root.add(g); head.attach(g)
  if (neck) {
    const n = neck.getWorldPosition(new Vector3())
    const scarf = new Mesh(new TorusGeometry(0.068, 0.013, 10, 40), new MeshStandardMaterial({ color: '#167a74', roughness: 0.9 }))
    scarf.position.set(n.x, n.y - 0.01, n.z + 0.01); scarf.rotation.x = Math.PI / 2 - 0.25; scarf.scale.z = 1.5
    root.add(scarf); neck.attach(scarf)
  }
  if (SHOW_CIGAR) {
    const cigar = new Group()
    const roll = new Mesh(new CylinderGeometry(0.007, 0.008, 0.09, 12), new MeshStandardMaterial({ color: '#6b3a1c', roughness: 0.8 }))
    roll.rotation.x = Math.PI / 2; cigar.add(roll)
    const ember = new Mesh(new SphereGeometry(0.0072, 10, 8), new MeshStandardMaterial({ color: '#ff6a1a', emissive: '#ff5a10', emissiveIntensity: 4 }))
    ember.position.z = 0.047; cigar.add(ember)
    cigar.position.set(lips.x + 0.02, lips.y + 0.004, lips.z + 0.055); cigar.rotation.y = 0.45
    root.add(cigar); head.attach(cigar)
  }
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
  const lamp = new Mesh(new SphereGeometry(0.11, 14, 10), lit('#fff1cf', 2.4)); lamp.scale.z = 0.4; lamp.position.set(x, y, z); parent.add(lamp)
  glow('#ffe3a8', 0.55, [x, y, z + 0.1], parent, 0.4)
  if (beam) {
    const s = new SpotLight('#ffe8bc', 12, 20, 0.45, 0.7, 1.4)
    s.position.set(x, y, z); s.target.position.set(x, 0, z + 9); parent.add(s, s.target)
  }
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
  for (let i = 0; i < 4; i++) block(root, 1.2, 0.03, 0.06, rubber, 0, 1.38 + i * 0.11, 2.99)
  block(root, 2.5, 0.24, 0.2, chrome, 0, 1.02, 3.02)
  for (let i = -2; i <= 2; i++) block(root, 0.14, 0.09, 0.12, lit('#ffb02e', 3), i * 0.45, 3.27, 2.75)
  // load body
  const wall = (w: number, h: number, d: number, x: number, y: number, z: number) => block(root, w, h, d, red, x, y, z)
  wall(2.45, 0.12, 4.1, 0, 1.17, -1.15); wall(0.1, 1.9, 4.1, -1.18, 2.15, -1.15); wall(0.1, 1.9, 4.1, 1.18, 2.15, -1.15); wall(2.45, 1.9, 0.1, 0, 2.15, 0.85); wall(2.45, 0.12, 4.1, 0, 3.12, -1.15)
  if (!open) wall(2.45, 1.9, 0.08, 0, 2.15, -3.18)
  for (const side of [-1, 1]) {
    block(root, 0.03, 0.09, 4, gold, side * 1.25, 3.0, -1.15); block(root, 0.03, 0.09, 4, gold, side * 1.25, 1.36, -1.15)
    for (let i = 0; i < 4; i++) { const d = block(root, 0.03, 0.34, 0.34, gold, side * 1.25, 2.2, -2.65 + i); d.rotation.x = Math.PI / 4 }
    block(root, 0.1, 0.14, 0.06, lit('#ff2a1a', 3), side * 1.05, 1.1, -3.38)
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
  for (const x of [-0.62, 0.62]) { headlight(root, x, 0.78, 2.07, beam && x > 0); block(root, 0.3, 0.12, 0.04, lit('#ff2418', 2.5), x, 0.8, -2.06) }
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
