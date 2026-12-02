// Builds the nine stations of the story and draws them from the visitor's point on the journey.
import {
  ACESFilmicToneMapping, AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight, Fog,
  Group, HemisphereLight, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PointLight,
  Points, PointsMaterial, Scene, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderer, type Object3D,
} from 'three'
import { SPACING, STATIONS, between, cameraAt } from './path'
import { bird, box, canvasPlane, clock, elder, figure, glow, hero, lamp, mesh, paint, parcel, porter, shadowMan, truck, truckFront } from './models'

type Animate = (t: number) => void
type Built = { group: Group; animate: Animate }

let seed = 11
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647

function building(w: number, h: number, parent: Object3D, x: number, z: number) {
  box(w, h, 1.6, paint('#0c1230'), [x, h / 2, z], parent)
  const windows = canvasPlane(w * 0.88, h * 0.9, [128, 256], (c) => {
    const colours = ['#ffb23e', '#ffd27a', '#34d6cf', '#ff5f9a']
    for (let row = 0; row < 11; row++) for (let col = 0; col < 5; col++) {
      if (random() > 0.36) continue
      c.fillStyle = colours[random() > 0.82 ? 2 + Math.floor(random() * 2) : Math.floor(random() * 2)]
      c.fillRect(8 + col * 24, 8 + row * 22, 13, 11)
    }
  })
  windows.position.set(x, h / 2, z + 0.82)
  parent.add(windows)
}
function street(g: Group, z = -9) {
  for (let i = -4; i <= 4; i++) building(2.6 + random() * 1.6, 3 + random() * 5, g, i * 3.7 + random(), z - random() * 3)
}
function streetLamp(x: number, z: number, g: Group) {
  box(0.12, 5.4, 0.12, paint('#07090f'), [x, 2.7, z], g)
  box(0.9, 0.1, 0.1, paint('#07090f'), [x + 0.4, 5.4, z], g)
  mesh(new SphereGeometry(0.16, 12, 10), paint('#ffc873', 2), [x + 0.85, 5.28, z], g, false)
  glow('#ffab4a', 2.6, [x + 0.85, 5.28, z + 0.1], g)
}
function stack(g: Group, x: number, y: number, z: number, count: number, size: number) {
  for (let i = 0; i < count; i++) {
    const p = parcel(size)
    p.position.set(x + (i % 2 ? 0.06 : -0.04), y + i * size * 0.84, z)
    g.add(p)
  }
}
function coin() {
  const g = new Group()
  mesh(new CylinderGeometry(0.42, 0.42, 0.09, 36), paint('#f7b733', 0.55, 0.35), [0, 0, 0], g).rotation.x = Math.PI / 2
  const face = canvasPlane(0.72, 0.72, [128, 128], (c) => {
    c.fillStyle = '#ffd35a'; c.beginPath(); c.arc(64, 64, 60, 0, Math.PI * 2); c.fill()
    c.fillStyle = '#c9781c'; c.font = '700 84px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('★', 64, 70)
  })
  face.position.z = 0.052
  g.add(face)
  const back = face.clone(); back.position.z = -0.052; back.rotation.y = Math.PI; g.add(back)
  glow('#ffbf4a', 1.8, [0, 0, 0], g, 0.45)
  return g
}
function warehouse(g: Group, x: number, z: number) {
  box(9, 6.4, 1, paint('#5c2a2a', 0.08), [x, 3.2, z], g)
  box(10, 0.55, 1.6, paint('#12706f', 0.12), [x, 6.55, z + 0.2], g)
  box(6.4, 4.3, 0.1, paint('#ffd75a', 0.9), [x, 2.15, z + 0.52], g)
  const shutter = new Group()
  for (let i = 0; i < 12; i++) box(6.4, 0.3, 0.12, paint(i % 2 ? '#2d3350' : '#3b4266'), [0, i * 0.34, 0], shutter)
  shutter.position.set(x, 0.3, z + 0.62)
  g.add(shutter)
  return shutter
}

export function build(k: number): Built {
  seed = 11 + k * 977 // the same street whatever order the scenes are built in
  const g = new Group()
  g.position.x = k * SPACING
  let animate: Animate = () => {}
  const id = STATIONS[k].id
  if (id === 'depot') {
    box(26, 11, 0.4, paint('#141b31'), [0, 5.5, -3.6], g)
    for (let i = -5; i <= 5; i++) if (i) box(0.09, 7, 0.09, paint('#33415f'), [i * 1.5, 8, -3.3], g).rotation.z = i * 0.17
    box(26, 0.16, 0.16, paint('#2a3553'), [0, 6.9, -3.2], g)
    g.add(truck(true))
    const face = clock(11, 57); face.position.set(0, 5.7, -2.6); g.add(face)
    glow('#ffd98a', 3.6, [0, 5.7, -2.5], g, 0.35)
    lamp([-6.2, 5.9, 0.4], g, 5.9); lamp([6.2, 5.9, 0.4], g, 5.9)
    const left = porter(), right = porter()
    left.position.set(-6, 0, 2.6); right.position.set(6, 0, 2.6)
    g.add(left, right)
    animate = (t) => {
      const walk = (Math.sin(t * 0.35) + 1) / 2
      left.position.x = -6.4 + walk * 2.2; right.position.x = 6.4 - walk * 2.2
      left.position.y = right.position.y = Math.abs(Math.sin(t * 3)) * 0.06
    }
  } else if (id === 'loading') {
    box(24, 10, 0.4, paint('#15131b'), [0, 5, -3], g)
    for (let i = -12; i <= 12; i += 1.1) box(0.08, 10, 0.05, paint('#0c0b11'), [i, 5, -2.75], g)
    lamp([0, 6.2, 0.3], g, 6.2)
    const carrier = figure({ armL: -1.15, armR: 0.95 }); carrier.position.set(-3.3, 0, -0.3); g.add(carrier)
    stack(g, -3.15, 1.1, 0.35, 4, 1.25)
    const man = figure({ armL: -0.25, armR: 1.75 }); man.position.set(2.9, 0, 0); g.add(man)
    const cup = mesh(new CylinderGeometry(0.17, 0.13, 0.42, 20), paint('#eef3f6', 0.7), [4.45, 2.1, 0], g)
    const steam = glow('#cfd8e6', 0.8, [4.45, 2.7, 0], g, 0.25)
    const flying = parcel(1.15); g.add(flying)
    animate = (t) => {
      const u = (t * 0.45) % 1
      flying.position.set(-2.9 + u * 0.35, 4.5 + Math.sin(u * Math.PI) * 1.2, 0.4)
      flying.rotation.z = Math.sin(u * Math.PI * 2) * 0.18
      steam.position.y = 2.65 + ((t * 0.5) % 1) * 0.6
      steam.material.opacity = 0.3 * (1 - ((t * 0.5) % 1))
      cup.rotation.z = Math.sin(t) * 0.03
    }
  } else if (id === 'road') {
    street(g)
    streetLamp(-8, -3, g); streetLamp(1, -5, g); streetLamp(8, -3, g)
    const lorry = truck(); lorry.position.set(-1, 0, -0.5); g.add(lorry)
    const second = truck(); second.position.set(2, 0, 3.6); g.add(second)
    const dashes: Mesh[] = []
    for (let i = -8; i < 8; i++) dashes.push(box(1.1, 0.02, 0.14, paint('#e8c36a', 0.4), [i * 2.2, 0.02, 1.7], g))
    animate = (t) => {
      lorry.position.x = -1.4 + Math.sin(t * 0.4) * 1.4
      second.position.x = -16 + ((t * 5) % 34)
      for (const w of second.wheels) w.rotation.y = -t * 5
      for (const w of lorry.wheels) w.rotation.y = -t * 5
      dashes.forEach((d, i) => { d.position.x = (((i - 8) * 2.2 - t * 5) % 35.2 + 52.8) % 35.2 - 17.6 })
    }
  } else if (id === 'tea') {
    street(g, -11)
    const passing = truck(); passing.position.set(-1, 0, -4.5); g.add(passing)
    box(5.2, 1.45, 1.4, paint('#241318'), [-3.8, 0.72, 2], g)
    box(5.4, 0.12, 1.55, paint('#4a2a22'), [-3.8, 1.5, 2], g)
    mesh(new CylinderGeometry(0.34, 0.26, 0.72, 24), paint('#cfdbe0', 0.35, 0.25), [-4.8, 1.92, 2.2], g)
    const steam = glow('#c9d2e0', 1, [-4.8, 2.7, 2.2], g, 0.3)
    box(0.14, 5.2, 0.14, paint('#06070c'), [-6.2, 2.6, 1.6], g); box(0.14, 5.2, 0.14, paint('#06070c'), [-0.7, 2.6, 1.6], g)
    box(6.8, 0.22, 2.6, paint('#7d2a1e', 0.1), [-3.4, 5.15, 1.6], g).rotation.z = 0.07
    lamp([-3.6, 4.5, 1.7], g, 3.2)
    const one = figure({ armL: -0.3, armR: 1.35 }), two = figure({ armL: -0.45, armR: 1.5 })
    one.position.set(2.1, 0, 2); two.position.set(4.5, 0, 2.2)
    one.rotation.z = -0.05; two.rotation.z = -0.07
    g.add(one, two)
    mesh(new CylinderGeometry(0.13, 0.1, 0.3, 16), paint('#f2f5f7', 0.8), [3.62, 1.65, 2.15], g)
    animate = (t) => {
      passing.position.x = ((t * 1.6 + 8) % 30) - 15
      for (const w of passing.wheels) w.rotation.y = -t * 4
      steam.position.y = 2.5 + ((t * 0.4) % 1) * 0.8
      steam.material.opacity = 0.35 * (1 - ((t * 0.4) % 1))
      one.rotation.y = Math.sin(t * 0.8) * 0.12
    }
  } else if (id === 'chase') {
    for (let i = -5; i <= 5; i++) box(0.18, 0.02, 1.4, paint('#c9a65a', 0.35), [0, 0.02, i * 2.6], g)
    const convoy: Group[] = []
    for (const [x, z] of [[-5.2, -3], [5.2, -3], [0, -8]]) { const c = truck(); c.rotation.y = -Math.PI / 2; c.position.set(x * 1.3, 0, z - 2); c.scale.setScalar(0.85); g.add(c); convoy.push(c) }
    const leader = figure({ armL: -0.28, armR: 1.4 }); leader.position.set(0, 0, 2.4); leader.scale.setScalar(1.2); g.add(leader)
    for (const [x, z] of [[-6.4, 0], [-2.9, -0.6], [2.9, -0.6], [6.4, 0]]) { const m = shadowMan(); m.position.set(x, 0, z); g.add(m) }
    animate = (t) => convoy.forEach((c, i) => { c.position.y = Math.sin(t * 9 + i * 2) * 0.012 })
  } else if (id === 'hero') {
    const h = hero(); g.add(h)
    const medal = coin(); medal.position.set(2.5, 3.5, 0.8); g.add(medal)
    const lorry = truckFront(); lorry.position.set(0, -0.4, -5.5); g.add(lorry)
    animate = (t) => {
      medal.rotation.y = t * 3
      medal.position.y = 3.5 + Math.abs(Math.sin(t * 1.4)) * 0.8
      h.rotation.y = Math.sin(t * 0.5) * 0.07
    }
  } else if (id === 'sunrise') {
    mesh(new CircleGeometry(3.2, 48), new MeshBasicMaterial({ color: '#ffd873', fog: false, toneMapped: false }), [-5.5, 4.4, -12], g, false)
    glow('#ff9a3d', 17, [-5.5, 4.4, -11.5], g, 0.42)
    const shutter = warehouse(g, 4.6, -3)
    stack(g, 3, 0.45, -2, 2, 1.1); stack(g, 4.2, 0.45, -2, 2, 1.1); stack(g, 5.4, 0.45, -2, 1, 1.1); stack(g, 6.6, 0.45, -2, 1, 1.1)
    const lorry = truck(); lorry.position.set(-6.2, 0, 0.5); lorry.scale.setScalar(0.95); g.add(lorry)
    const a = porter(), b = porter(); a.position.set(0.4, 0, 2); b.position.set(2.6, 0, 2)
    a.arms[0].rotation.z = -0.55; a.arms[1].rotation.z = 0.55; b.arms[0].rotation.z = -0.55; b.arms[1].rotation.z = 0.55
    g.add(a, b)
    const flock = [[-1, 7.4], [0.6, 8], [2, 7.1], [-2.6, 8.4]].map(([x, y]) => bird([x, y, -5], g))
    animate = (t) => {
      shutter.scale.y = 0.18 + 0.82 * (1 - Math.min(1, Math.max(0, Math.sin(t * 0.45) * 1.6 + 0.5)))
      shutter.position.y = 0.3 + (1 - shutter.scale.y) * 4
      flock.forEach((f, i) => { f.position.x += Math.sin(t + i) * 0.004; f.scale.y = 0.5 + Math.abs(Math.sin(t * 4 + i)) })
    }
  } else if (id === 'handover') {
    warehouse(g, 4, -7).visible = false
    const lorry = truck(); lorry.position.set(-7, 0, -6); g.add(lorry)
    stack(g, 7.4, 0.45, -3, 3, 1)
    const h = hero(); h.position.set(-2.5, -0.05, 0); h.scale.setScalar(0.94); h.rotation.y = 0.3; g.add(h)
    const man = elder('man'), woman = elder('woman')
    man.position.set(1.4, 0, 0.3); woman.position.set(3.3, 0, 0.1); man.rotation.y = -0.2; woman.rotation.y = -0.3
    g.add(man, woman)
    const gift = parcel(1.05); g.add(gift)
    const heart = canvasPlane(0.4, 0.4, [64, 64], (c) => { c.fillStyle = '#ff5c78'; c.font = '56px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♥', 32, 36) })
    const hearts = Array.from({ length: 9 }, () => { const m = heart.clone(); g.add(m); return m })
    animate = (t) => {
      const reach = (Math.sin(t * 0.8) + 1) / 2
      gift.position.set(-0.7 + reach * 1.15, 1.6 + Math.sin(t * 1.6) * 0.04, 1)
      man.position.y = Math.abs(Math.sin(t * 2.2)) * 0.05
      woman.position.y = Math.abs(Math.sin(t * 2.2 + 1)) * 0.05
      hearts.forEach((m, i) => {
        const u = (t * 0.18 + i / hearts.length) % 1
        m.position.set(-4 + ((i * 2.7) % 9) + Math.sin(t + i) * 0.2, 1.8 + u * 4.6, -1 + (i % 3) * 0.8)
        m.scale.setScalar(0.5 + Math.sin(u * Math.PI) * 0.9)
      })
    }
  } else {
    const medal = coin(); medal.position.set(0, 5.5, 0); medal.scale.setScalar(1.5); g.add(medal)
    const words = canvasPlane(11, 3.4, [1408, 436], (c) => {
      c.textAlign = 'center'; c.textBaseline = 'middle'
      c.fillStyle = '#ffce55'; c.font = '800 180px "Arial Narrow", "Helvetica Neue", sans-serif'; c.fillText('KADAISI PARCEL', 704, 150, 1360)
      c.fillStyle = '#2bb8ac'; c.fillRect(454, 268, 500, 6)
      c.fillStyle = '#fff3dc'; c.font = '700 56px "Helvetica Neue", sans-serif'; c.fillText('T H E   L A S T   P A R C E L', 704, 350, 1200)
    })
    words.position.set(0, 2.9, 0); g.add(words)
    glow('#ff9f2e', 12, [0, 3.6, -1], g, 0.28)
    animate = (t) => { medal.rotation.y = Math.sin(t * 1.2) * 0.8; words.rotation.y = Math.sin(t * 0.5) * 0.06 }
  }
  return { group: g, animate }
}

export type World = {
  render: (progress: number, orbit: { yaw: number; pitch: number }, time: number) => void
  resize: (width: number, height: number, ratio: number) => void
  dispose: () => void
}

export function createWorld(canvas: HTMLCanvasElement, { shadows = true, drops = 900 } = {}): World {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.12
  renderer.shadowMap.enabled = shadows
  renderer.shadowMap.type = PCFShadowMap

  const scene = new Scene()
  scene.background = new Color(STATIONS[0].sky)
  scene.fog = new Fog(STATIONS[0].sky, 24, 62)
  const camera = new PerspectiveCamera(40, 1, 0.1, 160)

  const sky = new HemisphereLight('#6a7fc0', '#20140f', 0.9)
  const sun = new DirectionalLight('#9fb6ff', 0.8)
  sun.castShadow = shadows
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 12, bottom: -6, near: 1, far: 60 })
  sun.shadow.bias = -0.0008
  scene.add(sky, sun, sun.target)
  const lamps = [0, 1, 2].map(() => { const l = new PointLight('#ffb060', 0, 26, 1.8); scene.add(l); return l })

  const length = (STATIONS.length - 1) * SPACING
  const ground = new Mesh(new PlaneGeometry(length + 90, 90), paint('#141623', 0, 0.8))
  ground.rotation.x = -Math.PI / 2
  ground.position.set(length / 2, 0, -8)
  ground.receiveShadow = true
  scene.add(ground)
  for (let x = -20; x < length + 20; x += 2.4) {
    const edge = new Mesh(new BoxGeometry(1.2, 0.02, 0.1), paint('#c79a4c', 0.25))
    edge.position.set(x, 0.015, 5.2)
    scene.add(edge)
  }

  const stars = new BufferGeometry()
  stars.setAttribute('position', new BufferAttribute(Float32Array.from({ length: 900 }, (_, i) => (i % 3 === 0 ? random() * (length + 80) - 40 : i % 3 === 1 ? 9 + random() * 28 : -40 - random() * 15)), 3))
  const starMaterial = new PointsMaterial({ color: '#cfe0ff', size: 0.16, transparent: true, fog: false })
  scene.add(new Points(stars, starMaterial))

  const rainSeeds = Float32Array.from({ length: drops * 3 }, random)
  const rainGeometry = new BufferGeometry()
  const rainPoints = new Float32Array(drops * 6)
  rainGeometry.setAttribute('position', new BufferAttribute(rainPoints, 3))
  const rainMaterial = new LineBasicMaterial({ color: '#a9c4ee', transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false })
  const rain = new LineSegments(rainGeometry, rainMaterial)
  rain.frustumCulled = false
  scene.add(rain)

  // each scene is built when the visitor first gets near it, so the page opens quickly
  const stations: (Built | undefined)[] = []

  const colour = new Color(), other = new Color()
  const eye = new Vector3(), target = new Vector3(), arm = new Vector3()

  return {
    resize(width, height, ratio) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    },
    render(progress, orbit, time) {
      const { a, b, i, t } = between(progress)
      const here = i + t
      STATIONS.forEach((_, k) => {
        const near = Math.abs(k - here) < 1.45
        let s = stations[k]
        if (!s) {
          if (!near) return
          s = stations[k] = build(k)
          scene.add(s.group)
        }
        s.group.visible = near
        if (near) s.animate(time)
      })

      colour.set(a.sky).lerp(other.set(b.sky), t)
      ;(scene.background as Color).copy(colour)
      scene.fog!.color.copy(colour)
      const day = a.day + (b.day - a.day) * t
      sky.color.set('#6a7fc0').lerp(other.set('#ffd9b0'), day)
      sky.intensity = 0.85 + day * 0.9
      sun.color.set('#9fb6ff').lerp(other.set('#ffb36b'), day)
      sun.intensity = 0.75 + day * 1.3
      starMaterial.opacity = Math.max(0, 0.8 - day * 3)

      const centre = here * SPACING
      sun.position.set(centre - 7 + day * 2, 12, 9)
      sun.target.position.set(centre, 1, 0)
      lamps.forEach((light, k) => {
        const from = a.lamps[k], to = b.lamps[k]
        light.position.set(i * SPACING + from[0] + (SPACING + to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t)
        light.color.set(from[3]).lerp(other.set(to[3]), t)
        light.intensity = from[4] + (to[4] - from[4]) * t
      })

      const wet = (a.rain ? 1 - t : 0) + (b.rain ? t : 0)
      rain.visible = wet > 0.02
      if (rain.visible) {
        rainMaterial.opacity = 0.38 * wet
        for (let d = 0; d < drops; d++) {
          const speed = 11 + rainSeeds[d * 3 + 2] * 8
          const y = 11 - ((time * speed + rainSeeds[d * 3 + 1] * 11) % 11)
          const x = centre - 14 + rainSeeds[d * 3] * 28 - (11 - y) * 0.12
          const z = -8 + rainSeeds[d * 3 + 2] * 17
          rainPoints.set([x, y, z, x + 0.07, y + 0.55, z], d * 6)
        }
        rainGeometry.attributes.position.needsUpdate = true
      }

      const view = cameraAt(progress, camera.aspect)
      eye.set(...view.eye)
      target.set(...view.look)
      // let the visitor circle the scene
      arm.subVectors(eye, target)
      const radius = arm.length()
      const yaw = Math.atan2(arm.x, arm.z) + orbit.yaw
      const pitch = Math.min(1.1, Math.max(-0.05, Math.asin(arm.y / radius) + orbit.pitch))
      camera.position.set(target.x + radius * Math.cos(pitch) * Math.sin(yaw), Math.max(0.4, target.y + radius * Math.sin(pitch)), target.z + radius * Math.cos(pitch) * Math.cos(yaw))
      camera.lookAt(target)
      // haze begins beyond the scene, however far back this screen has to stand
      const fog = scene.fog as Fog
      fog.near = radius + 10
      fog.far = radius + 48
      renderer.render(scene, camera)
    },
    dispose() {
      // free everything on the graphics chip; shared materials are re-uploaded on the next visit
      scene.traverse((o) => {
        const { geometry, material } = o as Mesh
        geometry?.dispose()
        for (const m of [material].flat()) {
          if (!m) continue
          ;(m as MeshBasicMaterial).map?.dispose()
          m.dispose()
        }
      })
      renderer.dispose()
    },
  }
}
