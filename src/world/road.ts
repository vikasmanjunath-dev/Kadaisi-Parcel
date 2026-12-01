// The home page's road, drawn with three.js: a night street the camera flies down, a gate for each part
// of the story with a screen playing the film, the story's own scenery beside it and floating lights.
import {
  ACESFilmicToneMapping, AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, ConeGeometry, DirectionalLight, Fog,
  HemisphereLight, LinearFilter, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PlaneGeometry,
  PointLight, Points, PointsMaterial, Scene, SphereGeometry, SRGBColorSpace, TextureLoader, Vector3, VideoTexture, WebGLRenderer, type Texture,
} from 'three'
import { FOV, GAP, GATES, SCREEN, flightAt, gateZ, screenOpacity } from './flight'
import { STATIONS } from './path'
import { build } from './scene'
import { box, canvasPlane, glow, mesh, paint } from './models'

export type RoadView = { progress: number; time: number; light: boolean; rain: boolean; aim: { x: number; y: number } }
export type Road = {
  render: (view: RoadView) => void
  /** Show this video on one gate's screen (once it has a picture); the others show their still. */
  play: (gate: number, video: HTMLVideoElement | null) => void
  resize: (width: number, height: number, ratio: number) => void
  dispose: () => void
}

let seed = 5
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const SIDE = 11 // how far the story scenery stands from the middle of the road

export function createRoad(canvas: HTMLCanvasElement): Road {
  seed = 5
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.outputColorSpace = SRGBColorSpace
  renderer.toneMapping = ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.15

  const scene = new Scene()
  scene.background = new Color(STATIONS[0].sky)
  scene.fog = new Fog(STATIONS[0].sky, 34, 150)
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 320)
  const sky = new HemisphereLight('#8093d0', '#2a1c14', 1.1)
  const sun = new DirectionalLight('#a9bcff', 0.9)
  sun.position.set(6, 14, 8)
  scene.add(sky, sun)
  const lamps = [0, 1, 2].map(() => { const l = new PointLight('#ffb060', 0, 30, 1.7); scene.add(l); return l })

  const end = gateZ(GATES.length - 1) - 40
  const length = 60 - end
  const middle = (60 + end) / 2
  const flat = (w: number, d: number, material: MeshStandardMaterial, x: number, y: number) => {
    const m = new Mesh(new PlaneGeometry(w, d), material)
    m.rotation.x = -Math.PI / 2
    m.position.set(x, y, middle)
    scene.add(m)
    return m
  }
  // materials of the street itself are its own, so the light theme can change them
  const earth = new MeshStandardMaterial({ color: '#10131f', roughness: 0.95 })
  const asphalt = new MeshStandardMaterial({ color: '#1b1e2b', roughness: 0.7 })
  const walls = new MeshStandardMaterial({ color: '#0e1534', roughness: 0.9 })
  flat(120, length, earth, 0, -0.02)
  flat(9, length, asphalt, 0, 0)
  const dash = new BoxGeometry(0.16, 0.02, 1.5)
  for (let z = 58; z > end; z -= 3.4) mesh(dash, paint('#d9c9a0', 0.35), [0, 0.02, z], scene, false)
  for (const x of [-4.6, 4.6]) mesh(new BoxGeometry(0.14, 0.1, length), paint('#f3a427', 0.7), [x, 0.05, middle], scene, false)

  // street lamps, alternating sides
  const pole = new BoxGeometry(0.12, 5.6, 0.12), arm = new BoxGeometry(1, 0.1, 0.1), bulb = new SphereGeometry(0.17, 12, 10)
  for (let z = 40, n = 0; z > end; z -= 11.5, n++) {
    const side = n % 2 ? 1 : -1
    if (Math.abs((z % GAP + GAP) % GAP) < 2) continue // never in front of a screen
    mesh(pole, paint('#07090f'), [side * 5.8, 2.8, z], scene, false)
    mesh(arm, paint('#07090f'), [side * 5.35, 5.6, z], scene, false)
    mesh(bulb, paint('#ffc873', 2), [side * 4.9, 5.48, z], scene, false)
    glow('#ffab4a', 2.8, [side * 4.9, 5.48, z], scene)
  }

  // buildings share a few lit-window pictures
  const windows = Array.from({ length: 6 }, () => canvasPlane(1, 1, [128, 256], (c) => {
    const colours = ['#ffb23e', '#ffd27a', '#34d6cf', '#ff5f9a']
    for (let row = 0; row < 11; row++) for (let col = 0; col < 5; col++) {
      if (random() > 0.34) continue
      c.fillStyle = colours[random() > 0.82 ? 2 + Math.floor(random() * 2) : Math.floor(random() * 2)]
      c.fillRect(8 + col * 24, 8 + row * 22, 13, 11)
    }
  }).material)
  const block = new BoxGeometry(1, 1, 1), face = new PlaneGeometry(0.9, 0.92)
  for (let z = 50; z > end; z -= 6.5) for (const side of [-1, 1]) {
    const w = 3.5 + random() * 3, h = 3.5 + random() * 9, x = side * (23 + random() * 9)
    const body = mesh(block, walls, [x, h / 2, z - random() * 2], scene, false)
    body.scale.set(2, h, w)
    const lit = new Mesh(face, windows[Math.floor(random() * windows.length)])
    lit.position.set(x - side * 1.02, h / 2, body.position.z)
    lit.rotation.y = -side * Math.PI / 2
    lit.scale.set(w, h, 1)
    scene.add(lit)
  }
  const cone = new ConeGeometry(1.1, 2.2, 9)
  const leaves = new MeshStandardMaterial({ color: '#123a33', roughness: 1, flatShading: true })
  for (let z = 36; z > end; z -= 7.7) {
    const side = random() > 0.5 ? 1 : -1, x = side * (7 + random() * 1.6)
    for (let tier = 0; tier < 3; tier++) {
      const t = mesh(cone, leaves, [x, 1.4 + tier * 0.95, z], scene, false)
      t.scale.setScalar(1 - tier * 0.22)
    }
    mesh(new BoxGeometry(0.22, 0.7, 0.22), paint('#2a1a12'), [x, 0.35, z], scene, false)
  }

  // a gate and its screen for each part of the story
  const loader = new TextureLoader()
  const sharpen = <T extends Texture>(t: T) => { t.colorSpace = SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t }
  const screenGeometry = new PlaneGeometry(SCREEN.w, SCREEN.h)
  const screens = GATES.map((g, i) => {
    const z = gateZ(i)
    const still = sharpen(loader.load(`/media/stills/${g.still}.webp`))
    const material = new MeshBasicMaterial({ map: still, toneMapped: false, fog: false, transparent: true })
    const screen = new Mesh(screenGeometry, material)
    screen.position.set(0, SCREEN.y, z)
    scene.add(screen)
    const frame = paint('#7d1f26', 0.12), trim = paint('#f3a427', 1.1)
    const top = SCREEN.y + SCREEN.h / 2, bottom = SCREEN.y - SCREEN.h / 2, wide = SCREEN.w / 2
    for (const side of [-1, 1]) {
      box(0.55, top + 0.9, 0.55, frame, [side * (wide + 0.42), (top + 0.9) / 2, z - 0.1], scene)
      box(0.09, SCREEN.h + 0.18, 0.09, trim, [side * (wide + 0.07), SCREEN.y, z + 0.02], scene)
      glow('#ffb454', 3.4, [side * (wide + 0.45), top + 1.1, z], scene, 0.7)
    }
    box(SCREEN.w + 1.4, 0.55, 0.55, frame, [0, top + 0.6, z - 0.1], scene)
    box(SCREEN.w + 0.18, 0.09, 0.09, trim, [0, top + 0.07, z + 0.02], scene)
    box(SCREEN.w + 0.18, 0.09, 0.09, trim, [0, bottom - 0.07, z + 0.02], scene)
    return { screen, material, still }
  })

  // floating lights that stream past as the camera moves
  const dot = document.createElement('canvas'); dot.width = dot.height = 64
  const pen = dot.getContext('2d')!
  const soft = pen.createRadialGradient(32, 32, 2, 32, 32, 31)
  soft.addColorStop(0, 'rgba(255,255,255,1)'); soft.addColorStop(0.35, 'rgba(255,255,255,.65)'); soft.addColorStop(1, 'rgba(255,255,255,0)')
  pen.fillStyle = soft; pen.fillRect(0, 0, 64, 64)
  const sprite = new CanvasTexture(dot)
  const COUNT = 340, DEEP = 70
  const seeds = Float32Array.from({ length: COUNT * 3 }, random)
  const lightsAt = new Float32Array(COUNT * 3)
  const tint = new Float32Array(COUNT * 3)
  for (let i = 0; i < COUNT; i++) new Color(i % 5 === 0 ? '#59e0d2' : i % 3 === 0 ? '#ff8f5a' : '#ffd27a').toArray(tint, i * 3)
  const lightGeometry = new BufferGeometry()
  lightGeometry.setAttribute('position', new BufferAttribute(lightsAt, 3))
  lightGeometry.setAttribute('color', new BufferAttribute(tint, 3))
  const lightMaterial = new PointsMaterial({ map: sprite, size: 0.32, vertexColors: true, transparent: true, depthWrite: false, blending: AdditiveBlending })
  const floating = new Points(lightGeometry, lightMaterial)
  floating.frustumCulled = false
  scene.add(floating)

  const stars = new BufferGeometry()
  stars.setAttribute('position', new BufferAttribute(Float32Array.from({ length: 700 * 3 }, (_, i) => (i % 3 === 0 ? random() * 240 - 120 : i % 3 === 1 ? 14 + random() * 60 : -random() * 40)), 3))
  const starMaterial = new PointsMaterial({ color: '#cfe0ff', size: 0.28, transparent: true, fog: false })
  const starField = new Points(stars, starMaterial)
  scene.add(starField)

  const DROPS = 700
  const rainSeeds = Float32Array.from({ length: DROPS * 3 }, random)
  const rainAt = new Float32Array(DROPS * 6)
  const rainGeometry = new BufferGeometry()
  rainGeometry.setAttribute('position', new BufferAttribute(rainAt, 3))
  const rain = new LineSegments(rainGeometry, new LineBasicMaterial({ color: '#a9c4ee', transparent: true, opacity: 0.32, blending: AdditiveBlending, depthWrite: false }))
  rain.frustumCulled = false
  scene.add(rain)

  // the story's scenery is built when the camera first comes near, so the road opens quickly
  const scenery = new Map<string, ReturnType<typeof build>>()
  const sceneryFor = (i: number) => ([['left', -1], ['right', 1]] as const).flatMap(([key, side]) => {
    const station = GATES[i]?.[key]
    if (station === undefined) return []
    let built = scenery.get(`${i}${key}`)
    if (!built) {
      built = build(station)
      built.group.position.set(side * SIDE, 0, gateZ(i) + 15)
      built.group.rotation.y = -side * Math.PI / 2 // facing the road
      built.group.updateMatrixWorld(true)
      scenery.set(`${i}${key}`, built)
      scene.add(built.group)
    }
    return [{ ...built, station }]
  })

  let video: { gate: number; element: HTMLVideoElement; texture: VideoTexture } | null = null
  // video and still pictures need different shaders (video is decoded in the shader): swapping one for
  // the other without rebuilding it would brighten the film twice
  const show = (material: MeshBasicMaterial, map: Texture) => {
    if (material.map === map) return
    material.map = map
    material.needsUpdate = true
  }
  const dropVideo = () => {
    if (!video) return
    const s = screens[video.gate]
    show(s.material, s.still)
    video.texture.dispose()
    video = null
  }
  const colour = new Color(), other = new Color(), spot = new Vector3()

  return {
    resize(width, height, ratio) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    },
    play(gate, element) {
      if (video?.gate === gate && video.element === element) return
      dropVideo()
      if (!element) return
      const texture = sharpen(new VideoTexture(element))
      texture.minFilter = texture.magFilter = LinearFilter
      texture.generateMipmaps = false
      video = { gate, element, texture }
    },
    render({ progress, time, light, rain: raining, aim }) {
      const at = flightAt(progress, camera.aspect)
      const loose = 1 - at.into // the camera settles dead centre as the screen fills the window
      camera.position.set((Math.sin(time * 0.37) * 0.18 + aim.x * 1.1) * loose, at.y + (Math.sin(time * 0.53) * 0.08 - aim.y * 0.6) * loose, at.z)
      camera.lookAt(camera.position.x * (1 - at.into) * 0.4, at.y + (SCREEN.y - at.y) * 0.6, at.z - 20)
      if (at.into >= 1) camera.lookAt(0, SCREEN.y, at.z - 20)

      // the still stays up until the video has a picture of its own, so a screen never turns black
      if (video && video.element.readyState >= 2 && !video.element.seeking) show(screens[video.gate].material, video.texture)
      screens.forEach((s, i) => {
        s.material.opacity = screenOpacity(at.z, i)
        s.screen.visible = s.material.opacity > 0
      })

      // night into dawn at the handover, night again for the end card
      const i = Math.min(GATES.length - 1, Math.floor(progress)), u = Math.min(1, Math.max(0, progress - i))
      const skyOf = (k: number) => STATIONS[GATES[k]?.left ?? GATES[k]?.right ?? STATIONS.length - 1]
      const a = skyOf(i), b = skyOf(Math.min(GATES.length - 1, i + 1))
      // each gate keeps its own sky; it changes on the way to the next one
      const k = Math.min(1, Math.max(0, (u - 0.62) / 0.38))
      const turn = k * k * (3 - 2 * k)
      const day = a.day + (b.day - a.day) * turn
      colour.set(a.sky).lerp(other.set(b.sky), turn)
      if (light) colour.set('#9dbbe8').lerp(other.set('#f6c79c'), 0.25 + day * 0.75)
      ;(scene.background as Color).copy(colour)
      scene.fog!.color.copy(colour)
      sky.color.set(light ? '#eaf1ff' : '#8093d0').lerp(other.set('#ffd9b0'), day)
      sky.intensity = (light ? 2.1 : 1.05) + day * 0.8
      sun.color.set(light ? '#fff2da' : '#a9bcff').lerp(other.set('#ffb36b'), day)
      sun.intensity = (light ? 2.2 : 0.85) + day
      earth.color.set(light ? '#8c8f86' : '#10131f')
      asphalt.color.set(light ? '#5d6270' : '#1b1e2b')
      walls.color.set(light ? '#8a93b8' : '#0e1534')
      leaves.color.set(light ? '#2f7a55' : '#123a33')
      starMaterial.opacity = light ? 0 : Math.max(0, 1 - day * 1.4)
      starField.position.z = at.z - 120
      lightMaterial.opacity = light ? 0.55 : 0.95

      const near = new Set<ReturnType<typeof build>['group']>()
      const lit: { x: number; y: number; z: number; colour: string; strength: number }[] = []
      for (const k of [i - 1, i, i + 1, i + 2]) {
        for (const s of sceneryFor(k)) {
          near.add(s.group)
          s.animate(time)
          if (k === i || k === i + 1) {
            const [x, y, z, hue, strength] = STATIONS[s.station].lamps[0]
            s.group.localToWorld(spot.set(x, y, z))
            lit.push({ x: spot.x, y: spot.y, z: spot.z, colour: hue, strength })
          }
        }
      }
      scenery.forEach((s) => { s.group.visible = near.has(s.group) })
      lamps.forEach((l, k) => {
        const from = lit[k]
        l.intensity = from ? from.strength * (light ? 0.3 : 0.9) : 0
        if (from) { l.position.set(from.x, from.y, from.z); l.color.set(from.colour) }
      })

      for (let k = 0; k < COUNT; k++) {
        const base = at.z + 6
        const z = base - ((((base - seeds[k * 3 + 2] * DEEP) % DEEP) + DEEP) % DEEP)
        lightsAt[k * 3] = (seeds[k * 3] - 0.5) * 22 + Math.sin(time * 0.4 + k) * 0.3
        lightsAt[k * 3 + 1] = 0.4 + seeds[k * 3 + 1] * 9 + Math.sin(time * 0.6 + k * 1.7) * 0.25
        lightsAt[k * 3 + 2] = z
        // keep them off the screen while the film fills the window
        if (at.into > 0.6 && Math.abs(lightsAt[k * 3]) < SCREEN.w / 2 && z < gateZ(i) + 8 && z > gateZ(i)) lightsAt[k * 3 + 1] = -5
      }
      lightGeometry.attributes.position.needsUpdate = true

      rain.visible = raining
      if (raining) {
        for (let k = 0; k < DROPS; k++) {
          const x = (rainSeeds[k * 3] - 0.5) * 26, z = at.z - rainSeeds[k * 3 + 2] * 34 + 2
          const y = ((((rainSeeds[k * 3 + 1] * 12 - time * 11) % 12) + 12) % 12)
          rainAt.set([x, y, z, x - 0.04, y - 0.5, z], k * 6)
        }
        rainGeometry.attributes.position.needsUpdate = true
      }
      renderer.render(scene, camera)
    },
    dispose() {
      dropVideo()
      screens.forEach((s) => { s.still.dispose(); s.material.dispose() })
      sprite.dispose()
      scene.traverse((o) => {
        const m = o as Mesh
        m.geometry?.dispose()
        for (const material of Array.isArray(m.material) ? m.material : m.material ? [m.material] : []) {
          (material as MeshBasicMaterial).map?.dispose()
          material.dispose()
        }
      })
      renderer.dispose()
      // visitors come and go from home: release the graphics context, but only once the canvas is gone
      // (in development React sets everything up twice on the same canvas)
      setTimeout(() => { if (!canvas.isConnected) renderer.forceContextLoss() }, 0)
    },
  }
}
