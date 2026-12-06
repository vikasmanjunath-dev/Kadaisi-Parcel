import { Matrix4, Mesh, Object3D, type BufferGeometry, type Group, type Material } from 'three'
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
    group.traverse((o) => seen.set(o, `${o.visible ? 1 : 0}${o.matrix.elements.join()}`))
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
  const carrier = (m: Mesh) => {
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
