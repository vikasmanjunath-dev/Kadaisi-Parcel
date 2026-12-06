// Makes a lighter copy (`<name>-phone.gltf`) of each heavy 3D prop for phones: the same look, far fewer triangles.
// The originals are Poly Haven scans with tens of thousands of triangles per prop; a phone draws hundreds of them.
// usage: node scripts/phone-props.mjs   (needs the `meshoptimizer` package; textures are shared with the originals)
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { MeshoptSimplifier } from 'meshoptimizer'

const DIR = fileURLToPath(new URL('../public/real/props/', import.meta.url))
/** triangles each prop keeps (all its meshes together) */
/** how much shape the simplifier may give up (1 = a lot) */
const ERROR = { plastic_crate_01: 0.6 }
const KEEP = { cardboard_box_01: 700, street_lamp_01: 1400, plastic_crate_01: 900, CoffeeCart_01: 2600, wooden_crate_01: 900, brass_pot_01: 900, Barrel_01: 800 }
await MeshoptSimplifier.ready
const TYPES = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array }
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }

for (const [name, keep] of Object.entries(KEEP)) {
  const src = `${DIR}${name}/${name}.gltf`
  if (!existsSync(src)) continue
  const g = JSON.parse(readFileSync(src, 'utf8')), bin = readFileSync(`${DIR}${name}/${g.buffers[0].uri}`)
  const read = (index) => {
    const a = g.accessors[index], v = g.bufferViews[a.bufferView], T = TYPES[a.componentType], n = WIDTH[a.type]
    const at = (v.byteOffset ?? 0) + (a.byteOffset ?? 0)
    return { type: a.type, T, n, count: a.count, data: new T(bin.buffer.slice(bin.byteOffset + at, bin.byteOffset + at + a.count * n * T.BYTES_PER_ELEMENT)) }
  }
  const total = g.meshes.flatMap((m) => m.primitives).reduce((t, p) => t + read(p.indices).count / 3, 0)
  const chunks = [], views = [], accessors = []
  const push = (T, data, type, count, target, extra = {}) => {
    const bytes = Buffer.from(data.buffer, data.byteOffset, data.byteLength), pad = (4 - (bytes.length % 4)) % 4
    const offset = chunks.reduce((t, c) => t + c.length, 0)
    chunks.push(bytes, Buffer.alloc(pad))
    views.push({ buffer: 0, byteOffset: offset, byteLength: bytes.length, target })
    accessors.push({ bufferView: views.length - 1, componentType: Object.keys(TYPES).find((k) => TYPES[k] === T) * 1, count, type, ...extra })
    return accessors.length - 1
  }
  let after = 0
  for (const mesh of g.meshes) for (const prim of mesh.primitives) {
    const idx = read(prim.indices), pos = read(prim.attributes.POSITION), nor = prim.attributes.NORMAL !== undefined ? read(prim.attributes.NORMAL) : null, uv = prim.attributes.TEXCOORD_0 !== undefined ? read(prim.attributes.TEXCOORD_0) : null
    const tris = idx.count / 3, target = Math.max(60, Math.round((tris / total) * keep)) * 3
    let indices = Uint32Array.from(idx.data)
    if (target < indices.length) {
      const attrs = new Float32Array(pos.count * 5)
      for (let k = 0; k < pos.count; k++) { if (nor) { attrs[k * 5] = nor.data[k * 3]; attrs[k * 5 + 1] = nor.data[k * 3 + 1]; attrs[k * 5 + 2] = nor.data[k * 3 + 2] } if (uv) { attrs[k * 5 + 3] = uv.data[k * 2]; attrs[k * 5 + 4] = uv.data[k * 2 + 1] } }
      indices = ERROR[name] ? MeshoptSimplifier.simplify(indices, pos.data, 3, target, ERROR[name], ['Permissive', 'Prune'])[0] : MeshoptSimplifier.simplifyWithAttributes(indices, pos.data, 3, attrs, 5, [0.5, 0.5, 0.5, 1, 1], null, target, ERROR[name] ?? 0.08, ['Prune'])[0]
    }
    // keep only the vertices still used
    const used = new Map(), order = []
    for (const i of indices) if (!used.has(i)) { used.set(i, order.length); order.push(i) }
    const take = (a) => { const out = new a.T(order.length * a.n); order.forEach((from, to) => { for (let c = 0; c < a.n; c++) out[to * a.n + c] = a.data[from * a.n + c] }); return out }
    const p = take(pos), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]
    for (let k = 0; k < order.length; k++) for (let c = 0; c < 3; c++) { min[c] = Math.min(min[c], p[k * 3 + c]); max[c] = Math.max(max[c], p[k * 3 + c]) }
    prim.attributes = { POSITION: push(Float32Array, p, 'VEC3', order.length, 34962, { min, max }) }
    if (nor) prim.attributes.NORMAL = push(Float32Array, take(nor), 'VEC3', order.length, 34962)
    if (uv) prim.attributes.TEXCOORD_0 = push(Float32Array, take(uv), 'VEC2', order.length, 34962)
    const remapped = Uint32Array.from(indices, (i) => used.get(i)), small = order.length < 65536
    prim.indices = push(small ? Uint16Array : Uint32Array, small ? Uint16Array.from(remapped) : remapped, 'SCALAR', remapped.length, 34963)
    after += remapped.length / 3
  }
  const out = Buffer.concat(chunks)
  g.bufferViews = views; g.accessors = accessors; g.buffers = [{ uri: `${name}-phone.bin`, byteLength: out.length }]
  writeFileSync(`${DIR}${name}/${name}-phone.bin`, out); writeFileSync(`${DIR}${name}/${name}-phone.gltf`, JSON.stringify(g))
  console.log(name, Math.round(total), '->', Math.round(after), 'triangles,', Math.round(out.length / 1024), 'KB')
}
