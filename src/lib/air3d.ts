// Rain, dust and glow drawn with depth over the 3D film. Each particle has its own depth and is
// hidden where the film has something nearer, so it passes behind characters as well as in front.
import type { Air } from '../content/atmosphere'

export type Lens = { scale: [number, number]; cam: [number, number]; dolly: number; zoom: number; tilt: [number, number] }

const VERTEX = (pivot: number) => `
precision highp float;
attribute vec4 seed;
attribute vec2 corner;
uniform float kind;     // 0 rain, 1 dust, 2 glow
uniform float time;
uniform vec3 spot;      // glow: x, y, depth
uniform float radius;
uniform float strength;
uniform vec2 scale;
uniform vec2 cam;
uniform float dolly;
uniform float zoom;
uniform vec2 tilt;
varying vec2 uv;
varying float alpha;
void main() {
  vec2 pos;
  float level;
  uv = corner;
  if (kind < 0.5) {
    level = 0.25 + seed.z * 0.7;
    float speed = 0.9 + seed.w * 0.7;
    vec2 at = vec2(fract(seed.x - time * speed * 0.18) * 1.1 - 0.05, fract(seed.y + time * speed) * 1.2 - 0.1);
    float len = 0.032 * (0.6 + level);
    pos = at + vec2(corner.x * 0.00055 * (0.6 + level) - corner.y * 0.006, corner.y * len);
    alpha = strength * (0.1 + 0.26 * level);
  } else if (kind < 1.5) {
    level = 0.3 + seed.z * 0.65;
    vec2 at = vec2(fract(seed.x + 0.012 * sin(time * 0.35 + seed.w * 6.28) + time * 0.003), fract(seed.y - time * (0.004 + seed.w * 0.007)));
    float r = 0.0011 + 0.0028 * seed.w * level;
    pos = at + corner * vec2(r, r * 2.39);
    alpha = strength * 0.55 * (0.55 + 0.45 * sin(time * (0.6 + seed.w) + seed.x * 20.0));
  } else {
    level = spot.z;
    pos = spot.xy + corner * vec2(radius, radius * 2.39);
    alpha = strength * (0.93 + 0.07 * sin(time * 7.0 + spot.x * 31.0));
  }
  float h = level - ${pivot};
  vec2 p = (pos - 0.5 + cam * h) * (zoom + dolly * h);
  float w = 1.0 + dot(p, tilt);
  gl_Position = vec4(p.x / scale.x * 2.0, -p.y / scale.y * 2.0, (0.5 - level * 0.9) * w, w);
}
`
const FRAGMENT = `
precision highp float; // must match the vertex shader: they share the uniform kind
uniform float kind;
varying vec2 uv;
varying float alpha;
void main() {
  vec3 colour;
  float a;
  if (kind < 0.5) { colour = vec3(0.76, 0.84, 0.98); a = (1.0 - abs(uv.x)) * smoothstep(1.0, 0.35, abs(uv.y)); }
  else if (kind < 1.5) { colour = vec3(1.0, 0.82, 0.54); a = smoothstep(1.0, 0.1, length(uv)); }
  else { colour = vec3(1.0, 0.7, 0.36); float d = max(0.0, 1.0 - length(uv)); a = d * d; }
  gl_FragColor = vec4(colour, a * alpha);
}
`

export function createAir(gl: WebGLRenderingContext, pivot: number, { rain = 620, dust = 240 } = {}) {
  const program = gl.createProgram()!
  for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX(pivot)], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Weather effects unavailable:', gl.getProgramInfoLog(program))
    return null
  }

  // six corners (two triangles) per particle; a fixed random seed keeps every visit the same
  let state = 7
  const random = () => (state = (state * 16807) % 2147483647) / 2147483647
  const corners = [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]
  const count = rain + dust + 1
  const data = new Float32Array(count * 6 * 6)
  for (let i = 0; i < count; i++) {
    const seed = [random(), random(), random(), random()]
    corners.forEach((c, k) => data.set([...seed, ...c], (i * 6 + k) * 6))
  }
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
  const seedAt = gl.getAttribLocation(program, 'seed'), cornerAt = gl.getAttribLocation(program, 'corner')
  const at = (name: string) => gl.getUniformLocation(program, name)
  const u = { kind: at('kind'), time: at('time'), spot: at('spot'), radius: at('radius'), strength: at('strength'), scale: at('scale'), cam: at('cam'), dolly: at('dolly'), zoom: at('zoom'), tilt: at('tilt') }

  return {
    draw(air: Air & { time: number }, lens: Lens) {
      gl.useProgram(program)
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.enableVertexAttribArray(seedAt); gl.enableVertexAttribArray(cornerAt)
      gl.vertexAttribPointer(seedAt, 4, gl.FLOAT, false, 24, 0)
      gl.vertexAttribPointer(cornerAt, 2, gl.FLOAT, false, 24, 16)
      gl.uniform2f(u.scale, ...lens.scale); gl.uniform2f(u.cam, ...lens.cam); gl.uniform1f(u.dolly, lens.dolly)
      gl.uniform1f(u.zoom, lens.zoom); gl.uniform2f(u.tilt, ...lens.tilt)
      gl.uniform1f(u.time, air.time % 600)
      gl.enable(gl.BLEND)
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ZERO, gl.ONE) // light adds; the canvas stays opaque
      gl.depthMask(false)
      if (air.rain > 0) { gl.uniform1f(u.kind, 0); gl.uniform1f(u.strength, air.rain); gl.drawArrays(gl.TRIANGLES, 0, rain * 6) }
      if (air.dust > 0) { gl.uniform1f(u.kind, 1); gl.uniform1f(u.strength, air.dust); gl.drawArrays(gl.TRIANGLES, rain * 6, dust * 6) }
      for (const glow of air.glows) {
        gl.uniform1f(u.kind, 2); gl.uniform3f(u.spot, glow.x, glow.y, glow.level); gl.uniform1f(u.radius, glow.size); gl.uniform1f(u.strength, glow.power)
        gl.drawArrays(gl.TRIANGLES, (rain + dust) * 6, 6)
      }
      gl.depthMask(true)
      gl.disableVertexAttribArray(cornerAt)
      if (seedAt !== 0) gl.disableVertexAttribArray(seedAt)
    },
    dispose() { gl.deleteBuffer(buffer); gl.deleteProgram(program) },
  }
}
