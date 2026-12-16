# Stores the walking animations' rotations as normalised 16-bit integers (core glTF; error under 0.01 degrees) instead
# of floats, about half the bytes. Usage: python3 scripts/quantize-motions.py public/real/people/motions.glb
import json, struct, sys, gzip

path = sys.argv[1]
data = open(path, 'rb').read()
n = struct.unpack('<I', data[12:16])[0]
doc = json.loads(data[20:20 + n])
blob = data[20 + n + 8:]
acc, views = doc['accessors'], doc['bufferViews']
rotations = {a['samplers'][c['sampler']]['output'] for a in doc['animations'] for c in a['channels'] if c['target']['path'] == 'rotation'}
size = {5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4}
parts = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

out, new_views = bytearray(), []
for i, a in enumerate(acc):
    view = views[a['bufferView']]
    width = size[a['componentType']] * parts[a['type']]
    stride = view.get('byteStride', width)
    start = view.get('byteOffset', 0) + a.get('byteOffset', 0)
    raw = b''.join(blob[start + k * stride:start + k * stride + width] for k in range(a['count']))
    if i in rotations and a['componentType'] == 5126:
        values = struct.unpack(f"<{a['count'] * 4}f", raw)
        raw = struct.pack(f"<{len(values)}h", *[max(-32767, min(32767, round(v * 32767))) for v in values])
        a.update(componentType=5122, normalized=True)
        a.pop('min', None), a.pop('max', None)
    out += b'\0' * (-len(out) % 4)
    new_views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(raw)})
    out += raw
    a['bufferView'] = i
    a.pop('byteOffset', None)
assert not doc.get('images') and not doc.get('meshes'), 'only for files that hold animations alone'
doc['bufferViews'] = new_views
out += b'\0' * (-len(out) % 4)
doc['buffers'] = [{'byteLength': len(out)}]
head = json.dumps(doc, separators=(',', ':')).encode()
head += b' ' * (-len(head) % 4)
glb = struct.pack('<4sII', b'glTF', 2, 28 + len(head) + len(out)) + struct.pack('<I4s', len(head), b'JSON') + head + struct.pack('<I4s', len(out), b'BIN\0') + bytes(out)
print(f'{len(data)} -> {len(glb)} bytes, gzip {len(gzip.compress(data))} -> {len(gzip.compress(glb))}')
open(path, 'wb').write(glb)
