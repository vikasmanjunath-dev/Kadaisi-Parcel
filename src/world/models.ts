// The film's cast and props, rebuilt as 3D models in its flat, rim-lit style.
import {
  AdditiveBlending, BoxGeometry, BufferGeometry, CanvasTexture, CapsuleGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry,
  DoubleSide, Float32BufferAttribute, Group, Line, LineBasicMaterial, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry, TubeGeometry, CatmullRomCurve3, Vector3, type Material, type Object3D,
} from 'three'

/** The film's hero smokes a cigar. Tobacco imagery in commercial promotion is restricted in India; set false to remove it. */
const SHOW_CIGAR = true

const cache = new Map<string, MeshStandardMaterial>()
export function paint(colour: string, glow = 0, rough = 0.92) {
  const key = `${colour}/${glow}/${rough}`
  let m = cache.get(key)
  if (!m) {
    m = new MeshStandardMaterial({ color: colour, roughness: rough, metalness: 0, emissive: new Color(colour), emissiveIntensity: glow })
    cache.set(key, m)
  }
  return m
}

/** Near-black silhouette with the film's orange edge light. */
function silhouette(rim = '#ff8426', strength = 1.25) {
  const m = new MeshStandardMaterial({ color: '#0a0e1c', roughness: 1 })
  const c = new Color(rim)
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      float rim = pow(1.0 - clamp(abs(dot(normalize(vNormal), normalize(vViewPosition))), 0.0, 1.0), 2.6);
      float side = smoothstep(-0.2, 0.6, normalize(vNormal).x);
      gl_FragColor.rgb += vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)}) * rim * (0.25 + side) * ${strength.toFixed(2)};`)
  }
  m.customProgramCacheKey = () => `rim-${rim}-${strength}`
  return m
}

type Vec = [number, number, number]
export function mesh(geometry: BufferGeometry, material: Material, position: Vec = [0, 0, 0], parent?: Object3D, shadow = true) {
  const m = new Mesh(geometry, material)
  m.position.set(...position)
  m.castShadow = m.receiveShadow = shadow
  parent?.add(m)
  return m
}
export const box = (w: number, h: number, d: number, material: Material, position: Vec, parent: Object3D) => mesh(new BoxGeometry(w, h, d), material, position, parent)
const ball = (r: number, material: Material, position: Vec, parent: Object3D) => mesh(new SphereGeometry(r, 28, 20), material, position, parent)
const capsule = (r: number, length: number, material: Material, position: Vec, parent: Object3D) => mesh(new CapsuleGeometry(r, length, 6, 16), material, position, parent)

/** A limb that swings from its top end. */
function limb(r: number, length: number, material: Material, joint: Vec, swing: number, parent: Object3D) {
  const g = new Group()
  g.position.set(...joint)
  g.rotation.z = swing
  capsule(r, length, material, [0, -length / 2, 0], g)
  parent.add(g)
  return g
}

export type Figure = Group & { arms: Group[] }
export function figure({ armL = -0.35, armR = 0.35, material = silhouette() }: { armL?: number; armR?: number; material?: Material } = {}): Figure {
  const g = new Group() as Figure
  ball(0.34, material, [0, 2.5, 0], g)
  capsule(0.1, 0.2, material, [0, 2.12, 0], g)
  capsule(0.4, 0.62, material, [0, 1.52, 0], g).scale.set(1, 1, 0.6)
  g.arms = [limb(0.12, 0.92, material, [-0.46, 1.88, 0], armL, g), limb(0.12, 0.92, material, [0.46, 1.88, 0], armR, g)]
  limb(0.15, 0.98, material, [-0.2, 1.14, 0], -0.06, g)
  limb(0.15, 0.98, material, [0.2, 1.14, 0], 0.06, g)
  return g
}
export const porter = () => figure()
export const shadowMan = () => figure({ material: silhouette('#9fb4d8', 0.6) })

function smile(radius: number, position: Vec, parent: Object3D) {
  const s = mesh(new TorusGeometry(radius, radius * 0.16, 8, 20, Math.PI * 0.8), paint('#5a1f1a'), position, parent, false)
  s.rotation.z = Math.PI + Math.PI * 0.1
  return s
}
function eyes(parent: Object3D, y: number, z: number, gap: number) {
  for (const x of [-gap, gap]) {
    ball(0.055, paint('#fdf4e6', 0.2), [x, y, z], parent).scale.set(1.25, 0.8, 0.4)
    ball(0.028, paint('#1b120e'), [x, y, z + 0.025], parent)
    box(0.2, 0.045, 0.04, paint('#14100f'), [x, y + 0.12, z + 0.01], parent).rotation.z = x < 0 ? 0.1 : -0.1
  }
}

/** The man the film follows: beard, gold glasses, blue jacket, teal scarf. */
export function hero() {
  const g = new Group()
  const skin = paint('#a8663f'), jacket = paint('#1d3b86'), gold = paint('#e9b448', 0.35, 0.35), dark = paint('#171018')
  capsule(0.6, 0.35, jacket, [0, 1.42, 0], g).scale.set(1.35, 1, 0.68)
  const trousers = paint('#141b36'), shoe = paint('#0b0b10', 0, 0.5)
  for (const side of [-1, 1]) {
    limb(0.19, 1.0, jacket, [side * 0.88, 1.85, 0], side * 0.16, g)
    capsule(0.22, 0.55, trousers, [side * 0.3, 0.55, 0], g)
    box(0.4, 0.18, 0.6, shoe, [side * 0.32, 0.09, 0.1], g)
    box(0.09, 0.7, 0.08, paint('#27b3a8', 0.15), [side * 0.2, 1.7, 0.43], g).rotation.z = side * 0.55 // collar
  }
  capsule(0.2, 0.25, skin, [0, 2.15, 0], g)
  const head = new Group()
  head.position.set(0, 2.95, 0)
  g.add(head)
  ball(0.68, skin, [0, 0, 0], head).scale.set(0.94, 1.12, 0.9)
  mesh(new SphereGeometry(0.7, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.34), paint('#241712'), [0, 0.03, -0.02], head).scale.set(0.95, 1.13, 0.92) // cropped hair
  mesh(new SphereGeometry(0.69, 32, 20, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), dark, [0, -0.02, 0.02], head).scale.set(0.97, 1.16, 0.95) // beard
  box(0.46, 0.1, 0.1, dark, [0, -0.25, 0.62], head) // moustache
  smile(0.14, [0, -0.34, 0.65], head)
  const nose = mesh(new ConeGeometry(0.11, 0.34, 12), skin, [0, -0.04, 0.66], head)
  nose.rotation.x = 0.12
  for (const x of [-0.27, 0.27]) {
    mesh(new TorusGeometry(0.2, 0.025, 10, 32), gold, [x, 0.1, 0.66], head, false).scale.set(1.15, 0.9, 1)
    mesh(new CircleGeometry(0.19, 28), new MeshStandardMaterial({ color: '#102a3c', roughness: 0.15, metalness: 0.5, transparent: true, opacity: 0.86 }), [x, 0.1, 0.655], head, false).scale.set(1.15, 0.9, 1)
    box(0.04, 0.04, 0.55, gold, [x * 1.85, 0.14, 0.4], head)
    ball(0.12, skin, [x * 2.35, -0.02, 0], head).scale.set(0.6, 1, 0.5)
  }
  box(0.12, 0.03, 0.03, gold, [0, 0.15, 0.68], head)
  for (const x of [-0.27, 0.27]) box(0.3, 0.07, 0.05, dark, [x, 0.4, 0.6], head).rotation.z = x < 0 ? 0.08 : -0.08
  if (SHOW_CIGAR) {
    const cigar = mesh(new CylinderGeometry(0.05, 0.05, 0.5, 12), paint('#9a5a26'), [-0.28, -0.4, 0.72], head)
    cigar.rotation.z = -1.2 // mouth end up, lit end meeting the ember
    ball(0.05, paint('#ff9d3a', 1), [-0.5, -0.48, 0.72], head)
  }
  const scarf = new CatmullRomCurve3([new Vector3(0.5, 1.9, 0.3), new Vector3(0, 1.74, 0.55), new Vector3(-0.6, 1.9, 0.35), new Vector3(-1.3, 1.65, 0), new Vector3(-2, 1.95, -0.1), new Vector3(-2.7, 1.7, -0.2)])
  mesh(new TubeGeometry(scarf, 40, 0.09, 10), paint('#1f9c93', 0.2), [0, 0, 0], g)
  return g
}

export function elder(kind: 'man' | 'woman') {
  const g = new Group()
  const skin = paint('#bd7a52')
  const cloth = paint(kind === 'man' ? '#c2531f' : '#e0a128')
  capsule(0.46, 0.45, cloth, [0, 1.15, 0], g).scale.set(1.12, 1, 0.7)
  if (kind === 'woman') {
    mesh(new CylinderGeometry(0.4, 0.55, 0.95, 28), cloth, [0, 0.48, 0], g).scale.z = 0.72
    box(0.3, 1.2, 0.08, paint('#1d8f8a'), [-0.12, 1.2, 0.34], g).rotation.z = -0.6
  } else {
    for (const side of [-1, 1]) {
      capsule(0.16, 0.45, paint('#2b1c1c'), [side * 0.21, 0.4, 0], g)
      box(0.28, 0.14, 0.44, paint('#160f0e'), [side * 0.22, 0.07, 0.08], g)
    }
    box(0.06, 0.65, 0.04, paint('#f0c25a', 0.2), [0, 1.3, 0.34], g)
  }
  for (const side of [-1, 1]) limb(0.13, 0.75, cloth, [side * 0.6, 1.4, 0.1], side * -0.5, g)
  capsule(0.13, 0.2, skin, [0, 1.75, 0], g)
  const head = new Group()
  head.position.set(0, 2.32, 0)
  g.add(head)
  ball(0.48, skin, [0, 0, 0], head).scale.set(0.95, 1.1, 0.92)
  const hair = paint('#191317')
  if (kind === 'woman') {
    mesh(new SphereGeometry(0.52, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.4), hair, [0, 0.03, -0.03], head).scale.set(0.98, 1.12, 0.95)
    ball(0.24, hair, [0.05, 0.5, -0.28], head)
    for (const side of [-1, 1]) {
      box(0.14, 0.66, 0.3, hair, [side * 0.44, -0.02, -0.08], head)
      ball(0.06, paint('#ffcf4d', 0.5), [side * 0.49, -0.2, 0.08], head)
    }
    ball(0.035, paint('#d3202b', 0.4), [0, 0.2, 0.45], head)
  } else {
    mesh(new SphereGeometry(0.5, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.28), hair, [0, 0.05, -0.02], head).scale.set(0.96, 1.1, 0.94)
    for (const side of [-1, 1]) ball(0.13, paint('#b8bcc4'), [side * 0.42, 0.12, 0], head).scale.set(0.5, 1.3, 1)
    box(0.3, 0.07, 0.07, hair, [0, -0.17, 0.43], head)
  }
  eyes(head, 0.05, 0.43, 0.17)
  ball(0.07, skin, [0, -0.06, 0.45], head)
  smile(0.13, [0, -0.25, 0.43], head)
  return g
}

export function parcel(size = 1) {
  const g = new Group()
  const gold = paint('#f2b83e', 0.55)
  box(size, size * 0.82, size * 0.8, paint('#a4632f', 0.08), [0, 0, 0], g)
  box(size * 0.09, size * 0.83, size * 0.81, paint('#d9a45a', 0.18), [0, 0, 0], g)
  box(size * 1.005, size * 0.07, size * 0.81, paint('#d9a45a', 0.18), [0, size * 0.18, 0], g)
  box(size * 0.2, size * 0.2, 0.02, gold, [0, 0, size * 0.41], g).rotation.z = Math.PI / 4
  return g
}

const glowTextures = new Map<string, CanvasTexture>()
function radial(colour: string) {
  let t = glowTextures.get(colour)
  if (!t) {
    const c = document.createElement('canvas'); c.width = c.height = 128
    const x = c.getContext('2d')!
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64)
    g.addColorStop(0, colour); g.addColorStop(0.25, `${colour}99`); g.addColorStop(1, `${colour}00`)
    x.fillStyle = g; x.fillRect(0, 0, 128, 128)
    t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace
    glowTextures.set(colour, t)
  }
  return t
}
export function glow(colour: string, size: number, position: Vec, parent: Object3D, opacity = 0.85) {
  const s = new Sprite(new SpriteMaterial({ map: radial(colour), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity }))
  s.scale.setScalar(size)
  s.position.set(...position)
  parent.add(s)
  return s
}

export function lamp(position: Vec, parent: Object3D, drop = 5) {
  const g = new Group()
  g.position.set(...position)
  ball(0.18, paint('#ffd27a', 1.6), [0, 0, 0], g)
  glow('#ffb454', 2.4, [0, 0, 0], g)
  const cone = new Mesh(new ConeGeometry(drop * 0.42, drop, 32, 1, true), new MeshBasicMaterial({ color: '#ffb95c', transparent: true, opacity: 0.07, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }))
  cone.position.y = -drop / 2
  g.add(cone)
  parent.add(g)
  return g
}

export type Truck = Group & { wheels: Mesh[] }
/** Faces +x. */
export function truck(open = false): Truck {
  const g = new Group() as Truck
  const maroon = paint('#8f2026', 0.06), orange = paint('#e4701f', 0.08), gold = paint('#f3a427', 0.6)
  if (open) {
    // seen from behind in the depot: a red frame around the stacked load
    for (const side of [-1, 1]) box(0.5, 3.8, 2.4, maroon, [side * 2.55, 2.3, 0], g)
    box(5.6, 0.5, 2.4, maroon, [0, 4.25, 0], g)
    box(4.6, 3.5, 0.2, paint('#150d14'), [0, 2.3, -1.1], g)
    box(5.2, 0.22, 2.6, paint('#ffb12e', 0.8), [0, 0.5, 0], g)
    for (let row = 0; row < 3; row++) for (let col = 0; col < 4; col++) {
      if (row === 2 && col === 3) continue
      const p = parcel(1.02); p.position.set(-1.6 + col * 1.07, 1.08 + row * 0.86, -0.2); g.add(p)
    }
    g.wheels = []
    return g
  }
  box(5.2, 2.3, 2.2, maroon, [-1, 2.25, 0], g)
  for (const z of [1.115, -1.115]) {
    for (const [y, colour] of [[3.25, '#ffb12e'], [1.42, '#ffb12e'], [1.65, '#1fa39a']] as const) box(5.0, 0.11, 0.02, paint(colour, 0.45), [-1, y, z], g)
    for (let i = 0; i < 5; i++) box(0.36, 0.36, 0.02, gold, [-2.8 + i * 0.9, 2.4, z], g).rotation.z = Math.PI / 4
  }
  box(1.7, 1.9, 2.1, orange, [2.55, 2.0, 0], g)
  for (const z of [1.06, -1.06]) box(0.85, 0.7, 0.02, paint('#15415c', 0.35, 0.3), [2.75, 2.4, z], g)
  box(0.04, 0.75, 1.7, paint('#15415c', 0.35, 0.3), [3.41, 2.4, 0], g)
  box(1.5, 0.35, 1.9, orange, [2.45, 3.12, 0], g)
  for (let i = 0; i < 5; i++) ball(0.07, paint('#ffd45c', 1.8), [1.85 + i * 0.3, 3.36, 1.0], g)
  box(7.1, 0.28, 1.9, paint('#10121a'), [-0.25, 0.92, 0], g)
  g.wheels = []
  for (const x of [-2.8, -1.7, 2.6]) for (const z of [1.0, -1.0]) {
    const w = mesh(new CylinderGeometry(0.55, 0.55, 0.34, 24), paint('#0c0d12'), [x, 0.55, z], g)
    w.rotation.x = Math.PI / 2
    mesh(new CylinderGeometry(0.2, 0.2, 0.36, 12), paint('#767c88'), [0, 0, 0], w)
    g.wheels.push(w)
  }
  for (const z of [0.7, -0.7]) {
    ball(0.17, paint('#fff1c4', 2), [3.45, 1.35, z], g)
    glow('#ffd98a', 2.2, [3.65, 1.35, z], g)
  }
  glow('#ff3b30', 0.9, [-3.7, 1.35, 0.9], g)
  return g
}

/** The lorry seen head-on, as it fills the frame behind the hero. Faces +z. */
export function truckFront() {
  const g = new Group()
  const maroon = paint('#8f2026', 0.18), orange = paint('#e4701f', 0.3), glass = paint('#17506e', 0.45, 0.3)
  box(5.6, 4.6, 1, maroon, [0, 3.2, 0], g)
  box(4.8, 0.8, 1.1, orange, [0, 5.85, 0], g)
  box(3.9, 0.45, 1.12, orange, [0, 6.4, 0], g)
  for (let i = 0; i < 6; i++) {
    ball(0.13, paint('#ffd45c', 2), [-2 + i * 0.8, 5.72, 0.62], g)
    glow('#ffb43a', 0.8, [-2 + i * 0.8, 5.72, 0.7], g, 0.6)
  }
  for (const x of [-1.3, 1.3]) box(2.35, 1.7, 0.05, glass, [x, 4.35, 0.53], g)
  for (let i = 0; i < 4; i++) box(1.7, 0.12, 0.05, paint('#ffe9c0', 0.9), [0, 2.75 - i * 0.28, 0.53], g)
  box(5.9, 0.34, 1.1, paint('#ffb12e', 0.7), [0, 1.0, 0], g)
  for (const x of [-1.95, 1.95]) {
    ball(0.38, paint('#fff1c4', 2.2), [x, 2.1, 0.5], g)
    glow('#ffd47a', 4.6, [x, 2.1, 0.75], g, 0.9)
    box(0.6, 0.9, 0.7, paint('#0b0c12'), [x * 1.2, 0.45, 0], g)
  }
  return g
}

/** Head-on, for the road behind. */
export function car() {
  const g = new Group()
  box(1.9, 0.62, 1.4, paint('#18213a'), [0, 0.72, 0], g)
  box(1.35, 0.55, 1.2, paint('#1d3350', 0.1, 0.3), [0, 1.28, -0.1], g)
  for (const x of [-0.62, 0.62]) {
    ball(0.13, paint('#fff3cf', 2.4), [x, 0.74, 0.72], g)
    glow('#ffe3a0', 1.7, [x, 0.74, 0.85], g)
    box(0.3, 0.45, 0.3, paint('#07080c'), [x * 1.3, 0.3, 0.45], g)
  }
  return g
}

export function auto() {
  const g = new Group()
  box(1.5, 0.9, 1.1, paint('#f0b021', 0.1), [0, 0.95, 0], g)
  box(1.25, 0.6, 1.05, paint('#f0b021', 0.1), [-0.08, 1.65, 0], g)
  box(0.9, 0.45, 0.02, paint('#14232f', 0.2), [-0.05, 1.65, 0.54], g)
  for (const x of [-0.5, 0.55]) mesh(new CylinderGeometry(0.3, 0.3, 0.2, 18), paint('#0b0c10'), [x, 0.32, 0.55], g).rotation.x = Math.PI / 2
  glow('#fff0b8', 1.1, [0.85, 0.95, 0.4], g)
  return g
}

export function canvasPlane(width: number, height: number, pixels: [number, number], draw: (c: CanvasRenderingContext2D) => void, lit = false) {
  const c = document.createElement('canvas'); [c.width, c.height] = pixels
  draw(c.getContext('2d')!)
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4
  return new Mesh(new PlaneGeometry(width, height), lit ? new MeshStandardMaterial({ map: t, transparent: true }) : new MeshBasicMaterial({ map: t, transparent: true }))
}

export const clock = (hour: number, minute: number) => canvasPlane(2, 2, [256, 256], (c) => {
  c.fillStyle = '#7a4a1e'; c.beginPath(); c.arc(128, 128, 126, 0, Math.PI * 2); c.fill()
  c.fillStyle = '#fbe9a0'; c.beginPath(); c.arc(128, 128, 112, 0, Math.PI * 2); c.fill()
  c.strokeStyle = '#22170e'; c.lineCap = 'round'
  const hand = (turn: number, length: number, width: number) => { const a = turn * Math.PI * 2 - Math.PI / 2; c.lineWidth = width; c.beginPath(); c.moveTo(128, 128); c.lineTo(128 + Math.cos(a) * length, 128 + Math.sin(a) * length); c.stroke() }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.lineWidth = 6; c.beginPath(); c.moveTo(128 + Math.cos(a) * 92, 128 + Math.sin(a) * 92); c.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106); c.stroke() }
  hand((hour % 12 + minute / 60) / 12, 54, 11); hand(minute / 60, 82, 8)
})

export function bird(position: Vec, parent: Object3D) {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute([-0.4, 0.18, 0, 0, 0, 0, 0.4, 0.18, 0], 3))
  const line = new Line(g, new LineBasicMaterial({ color: '#2a1420' }))
  line.position.set(...position)
  parent.add(line)
  return line
}
