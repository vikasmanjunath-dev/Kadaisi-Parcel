import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, Matrix4, Mesh, MeshStandardMaterial, Object3D, ShaderMaterial, Sphere, UniformsLib, UniformsUtils, Vector3,
  type Group, type Material, type MeshPhysicalMaterial, type Sprite, type Texture,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

type Animate = (t: number, dt: number, move: number, active: boolean) => void

/**
 * A scene is built from many small parts (a lorry alone is hundreds of boxes), and each part costs a phone a draw call,
 * twice over with the shadow. Once a scene has loaded, parts that never move against each other are joined into one
 * mesh per material: a lorry that drives off becomes a few meshes that drive off together.
 * What moves is found by playing the scene at a few moments (without advancing time) and seeing which parts change
 * place or show and hide. Those stay as they are and carry their joined parts with them. People, see-through parts
 * (unless `seeThrough`: flat panels on a wall, which never overlap), and the objects `keep` names (lights hang from them)
 * are left alone. Everything found still then stops having its position worked out again every frame.
 */
export function mergeStill(group: Group, animate: Animate, keep: Set<Object3D>, seeThrough = false): number {
  const snap = () => {
    group.updateMatrixWorld(true)
    const seen = new Map<Object3D, string>()
    group.traverse((o) => seen.set(o, `${o.visible ? 1 : 0}${o.matrix.elements.join()}${(o as Mesh).material ? (o as Mesh).material instanceof Array ? '' : ((o as Mesh).material as Material).opacity : ''}`))
    return seen
  }
  const before = snap()
  const moving = new Set<Object3D>([group])
  for (let k = 0; k <= 8; k++) {
    animate(0.4 + k * 1.37, 0, k / 8, k % 2 === 1)
    for (const [o, now] of snap()) if (before.get(o) !== now) moving.add(o)
  }
  group.updateMatrixWorld(true)

  /** what a part rides with: the nearest thing above it that moves (or the scene), or nothing if it must stay itself */
  const carrier = (m: Object3D) => {
    if (moving.has(m) || keep.has(m)) return undefined
    for (let o: Object3D | null = m; o; o = o.parent) {
      // (the scene itself may be hidden while it waits its turn: that is not a part hiding)
      if ((!o.visible && o !== group) || (o as { isSkinnedMesh?: boolean }).isSkinnedMesh) return undefined
      if (o !== m && moving.has(o)) return o
    }
    return undefined
  }
  const plain = Object3D.prototype.onBeforeRender
  const sets = new Map<string, { to: Object3D; parts: Mesh[] }>()
  group.traverse((o) => {
    const m = o as Mesh
    if (!m.isMesh || (m as { isSkinnedMesh?: boolean }).isSkinnedMesh || (m as { isInstancedMesh?: boolean }).isInstancedMesh || m.children.length) return
    const material = m.material as Material
    if (Array.isArray(m.material) || (material.transparent && !seeThrough) || m.onBeforeRender !== plain || Object.keys(m.geometry.morphAttributes).length) return
    const to = carrier(m)
    if (!to) return
    const g = m.geometry, attributes = Object.entries(g.attributes)
    if (attributes.some(([, a]) => (a as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute)) return
    // parts join only with parts whose data has the same shape
    const shape = attributes.sort(([a], [b]) => (a < b ? -1 : 1)).map(([n, a]) => `${n}:${a.itemSize}:${a.normalized}:${a.array.constructor.name}`).join()
    const key = [to.uuid, material.uuid, m.castShadow, m.receiveShadow, m.renderOrder, m.frustumCulled, g.index ? 1 : 0, shape].join('|')
    let set = sets.get(key)
    if (!set) sets.set(key, (set = { to, parts: [] }))
    set.parts.push(m)
  })

  const into = new Matrix4(), local = new Matrix4()
  let joined = 0
  for (const { to, parts } of sets.values()) {
    if (parts.length < 2) continue
    into.copy(to.matrixWorld).invert()
    const pieces: BufferGeometry[] = parts.map((m) => m.geometry.clone().applyMatrix4(local.multiplyMatrices(into, m.matrixWorld)))
    const geometry = mergeGeometries(pieces)
    for (const g of pieces) g.dispose()
    if (!geometry) continue
    const first = parts[0], mesh = new Mesh(geometry, first.material)
    Object.assign(mesh, { castShadow: first.castShadow, receiveShadow: first.receiveShadow, renderOrder: first.renderOrder, frustumCulled: first.frustumCulled })
    to.add(mesh)
    for (const m of parts) m.removeFromParent()
    joined += parts.length
  }
  batchGlows(group, carrier)
  // the empty frames the parts hung in go too, so each frame walks less
  for (let pruned = 1; pruned;) {
    const empty: Object3D[] = []
    group.traverse((o) => { if (o !== group && !o.children.length && o.type === 'Group' && !keep.has(o) && !moving.has(o)) empty.push(o) })
    for (const o of empty) o.removeFromParent()
    pruned = empty.length
  }
  group.traverse((o) => { if (!moving.has(o) || o === group) { o.updateMatrix(); o.matrixAutoUpdate = false } })
  return joined
}

const lighter = new Map<Material, Material>()
/** A phone gets plain materials: the lacquer and glass layers (and the extra pass that see-through glass needs) cost
 * every pixel they touch. Colour, texture, roughness, metal and glow are kept. */
export function lighten(root: Object3D, glassOnly = false) {
  root.traverse((o) => {
    const m = o as Mesh
    if (!m.isMesh) return
    const swap = (material: Material) => {
      const p = material as MeshPhysicalMaterial
      if (!p.isMeshPhysicalMaterial || p.envMap || (glassOnly && !(p.transmission > 0))) return material
      let plain = lighter.get(material)
      if (!plain) {
        const glass = p.transmission > 0
        plain = new MeshStandardMaterial({
          color: p.color, map: p.map, normalMap: p.normalMap, roughness: p.roughness, metalness: p.metalness, emissive: p.emissive, emissiveIntensity: p.emissiveIntensity,
          emissiveMap: p.emissiveMap, envMapIntensity: p.envMapIntensity, side: p.side, alphaTest: p.alphaTest,
          transparent: p.transparent || glass, opacity: glass ? Math.min(p.opacity, 0.55) : p.opacity, depthWrite: glass ? false : p.depthWrite,
        })
        lighter.set(material, plain)
      }
      return plain
    }
    m.material = Array.isArray(m.material) ? m.material.map(swap) : swap(m.material)
  })
}

const glowMaterials = new Map<string, ShaderMaterial>()
/** A glow as a quad that always faces the camera, like a sprite: one for every glow of a kind in the scene. */
function glowMaterial(map: Texture, opacity: number, colour: Color) {
  const key = `${map.uuid}|${opacity}|${colour.getHex()}`
  let m = glowMaterials.get(key)
  if (!m) {
    m = new ShaderMaterial({
      uniforms: UniformsUtils.merge([UniformsLib.fog, { map: { value: map }, opacity: { value: opacity }, tint: { value: colour } }]),
      vertexShader: `attribute vec2 corner; attribute float size; varying vec2 vUv;
        #include <fog_pars_vertex>
        void main() { vUv = corner * 0.5 + 0.5; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); mvPosition.xy += corner * size * 0.5; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D map; uniform float opacity; uniform vec3 tint; varying vec2 vUv;
        #include <fog_pars_fragment>
        void main() { gl_FragColor = texture2D(map, vUv) * vec4(tint, opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
        }`,
      transparent: true, depthWrite: false, blending: AdditiveBlending, fog: true,
    })
    glowMaterials.set(key, m)
  }
  return m
}

/** Glows (additive sprites) that stay put against what carries them join into one draw per kind. */
function batchGlows(group: Group, carrier: (o: Object3D) => Object3D | undefined) {
  const kinds = new Map<string, { to: Object3D; list: Sprite[] }>()
  group.traverse((o) => {
    const sprite = o as Sprite
    if (!sprite.isSprite || sprite.material.blending !== AdditiveBlending || !sprite.material.map || sprite.material.rotation) return
    const to = carrier(sprite)
    if (!to) return
    const key = `${to.uuid}|${sprite.material.map.uuid}|${sprite.material.opacity}|${sprite.material.color.getHex()}`
    let kind = kinds.get(key)
    if (!kind) kinds.set(key, (kind = { to, list: [] }))
    kind.list.push(sprite)
  })
  const into = new Matrix4(), at = new Vector3(), scale = new Vector3()
  for (const { to, list } of kinds.values()) {
    if (list.length < 2) continue
    into.copy(to.matrixWorld).invert()
    const n = list.length, position = new Float32Array(n * 12), corner = new Float32Array(n * 8), size = new Float32Array(n * 4), index = new Uint16Array(n * 6)
    let widest = 0
    list.forEach((sprite, k) => {
      at.setFromMatrixPosition(sprite.matrixWorld).applyMatrix4(into)
      const w = scale.setFromMatrixScale(sprite.matrixWorld).x
      widest = Math.max(widest, w)
      ;[[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([cx, cy], v) => {
        position.set([at.x, at.y, at.z], (k * 4 + v) * 3); corner.set([cx, cy], (k * 4 + v) * 2); size[k * 4 + v] = w
      })
      index.set([k * 4, k * 4 + 1, k * 4 + 2, k * 4, k * 4 + 2, k * 4 + 3], k * 6)
    })
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(position, 3)); geometry.setAttribute('corner', new BufferAttribute(corner, 2)); geometry.setAttribute('size', new BufferAttribute(size, 1))
    geometry.setIndex(new BufferAttribute(index, 1))
    geometry.computeBoundingSphere()
    geometry.boundingSphere = new Sphere(geometry.boundingSphere!.center, geometry.boundingSphere!.radius + widest)
    const first = list[0].material, mesh = new Mesh(geometry, glowMaterial(first.map!, first.opacity, first.color))
    mesh.renderOrder = list[0].renderOrder
    to.add(mesh)
    for (const sprite of list) sprite.removeFromParent()
  }
}
