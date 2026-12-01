// Draws the film in 3D from two surfaces per frame. The video holds, from the top: the picture
// (captions lifted off); a cut-out matte beside the background with those cut-outs filled in; the
// depth of the near surface, the depth of the background, and the caption corner as filmed.
// The near surface is drawn only inside the matte, so its outline is exactly the object's.
import { createAir } from './air3d'
import type { Air } from '../content/atmosphere'

/** Depth that stays put on screen; nearer and farther things move around it. */
export const PIVOT = 0.2
// shares of the video's height: picture; matte and filled background; the two depths and the corner
const PICTURE = 6 / 11
const MATTE_ROW = 3 / 11
const DEPTH_ROW = 2 / 11
const CORNER = 1 / 11

const SHARED = `
precision highp float;
uniform sampler2D film;
vec3 picture(vec2 s) { return texture2D(film, vec2(s.x, clamp(s.y, 0.001, 0.999) * ${PICTURE})).rgb; }
vec2 half_(float side, vec2 s) {
  s = clamp(s, 0.002, 0.998);
  return vec2((side + s.x) * 0.5, ${PICTURE} + s.y * ${MATTE_ROW});
}
float matte(vec2 s) { return texture2D(film, half_(0.0, s)).r; }
vec3 filledBackground(vec2 s) { return texture2D(film, half_(1.0, s)).rgb; }
float depthOf(float panel, vec2 s) {
  s = clamp(s, 0.003, 0.997);
  return texture2D(film, vec2((panel + s.x) / 3.0, ${PICTURE + MATTE_ROW} + s.y * ${DEPTH_ROW})).r;
}
`
const VERTEX = `
attribute vec2 s;       // position in the frame, 0..1
uniform float layer;    // 0: near surface, 1: background behind it, 2: caption lettering
uniform vec2 scale;     // screen to frame
uniform vec2 cam;       // sideways viewpoint
uniform float dolly;    // forward movement
uniform float zoom;     // just enough overscan to hide the frame edges
uniform float pan;      // which part of a side-cropped frame is shown, so a panel does not sit on a figure
uniform vec2 tilt;      // turns the whole frame in space (the flat end card)
${SHARED}
varying vec2 at;
varying float level;

void main() {
  at = s;
  if (layer > 1.5) {
    // the caption corner (left 40%, bottom sixth) sits where the film put it, or, when the sides of
    // the frame are cropped, is held at the screen's own corner so no lettering is lost
    at = vec2(s.x * 0.4, 5.0 / 6.0 + s.y / 6.0);
    level = 1.0;
    vec2 q = (at - 0.5) / scale;
    if (scale.x < 1.0 || scale.y < 1.0) {
      float k = min(1.0, scale.x / 0.6); // narrow screens also shrink it
      q = vec2(-0.5 + at.x * k / scale.x, 0.5 - (1.0 - at.y) * k / scale.y);
    }
    gl_Position = vec4((q.x - pan / scale.x) * 2.0, -q.y * 2.0, -0.95, 1.0);
    return;
  }
  level = depthOf(layer, s);
  float h = level - ${PIVOT};
  vec2 p = (s - 0.5 + cam * h) * (zoom + dolly * h);
  p.x -= pan;
  float w = 1.0 + dot(p, tilt);
  gl_Position = vec4(p.x / scale.x * 2.0, -p.y / scale.y * 2.0, (0.5 - level * 0.9 + layer * 0.05) * w, w);
}
`
const FRAGMENT = `
${SHARED}
uniform float layer;
uniform float dof;      // softening of the far background
uniform float still;    // 1 while a caption is on screen
uniform float grade;    // 1: the daylight grade used by the light theme
// Relight rather than veil: open the shadows, keep black points and colour, warm slightly. Nothing is
// washed with white, so edges and contrast survive.
vec3 lit(vec3 c) {
  if (grade < 0.5) return c;
  vec3 g = pow(c, vec3(0.68));
  g = mix(g, g * g * (3.0 - 2.0 * g), 0.22);          // gentle film contrast
  float l = dot(g, vec3(0.2126, 0.7152, 0.0722));
  g = mix(vec3(l), g, 1.14);                          // keep the colour rich
  return clamp(g * vec3(1.05, 1.01, 0.96), 0.0, 1.0); // warm key light
}
varying vec2 at;
varying float level;
void main() {
  if (layer > 1.5) {
    // wherever the filmed corner is pale and differs from the cleaned picture, that is the lettering
    vec2 corner = vec2((2.0 + at.x / 0.4) / 3.0, ${PICTURE + MATTE_ROW} + (at.y - 5.0 / 6.0) * 6.0 * ${CORNER});
    vec3 filmed = texture2D(film, corner).rgb;
    vec3 change = abs(filmed - picture(at));
    float a = still * smoothstep(0.045, 0.11, max(change.r, max(change.g, change.b))) * smoothstep(0.34, 0.55, min(filmed.r, min(filmed.g, filmed.b)));
    if (a < 0.02) discard;
    gl_FragColor = vec4(filmed, a);
    return;
  }
  if (layer < 0.5) {
    // the near surface: exactly the cut-out, with a soft one-pixel edge
    float alpha = smoothstep(0.3, 0.7, matte(at));
    if (alpha < 0.02) discard;
    gl_FragColor = vec4(lit(picture(at)), alpha);
    return;
  }
  // the background: the filled version wherever a cut-out (or its edge) was lifted off
  float cover = matte(at);
  for (int i = 0; i < 8; i++) {
    float turn = float(i) * 0.7853982;
    cover = max(cover, matte(at + vec2(cos(turn) * 0.0058, sin(turn) * 0.0139)));
  }
  vec3 colour = picture(at);
  float soft = dof * max(0.0, 0.34 - level) * 0.0025;
  if (soft > 0.0002) {
    vec2 a = vec2(soft, soft * 2.39), b = vec2(soft, -soft * 2.39);
    colour = (colour * 2.0 + picture(at + a) + picture(at - a) + picture(at + b) + picture(at - b)) / 6.0;
  }
  gl_FragColor = vec4(lit(mix(colour, filledBackground(at), smoothstep(0.03, 0.2, cover))), 1.0);
}
`

export const FRAME_ASPECT = 1920 / 804
export type View = { x: number; y: number; dolly: number; still: boolean; dof: number; pan?: number; frame?: { amount: number; share: number }; travel?: number; tilt?: [number, number]; grade?: boolean; air?: Air & { time: number }; fit: 'cover' | 'contain' }
export type Film3D = { upload: () => boolean; draw: (view: View) => void; cost: () => number; limit: (maxWidth: number) => void; dispose: () => void }

/** The least magnification that keeps the frame edges off screen for this viewpoint. */
export function overscan({ x, y, dolly, tilt = [0, 0] }: Pick<View, 'x' | 'y' | 'dolly' | 'tilt'>) {
  const side = Math.max(Math.abs(x), Math.abs(y))
  const lean = (Math.abs(tilt[0]) + Math.abs(tilt[1])) * 0.55
  if (!side && !dolly && !lean) return 1
  const need = (depth: number) => 0.5 / (0.5 - side * Math.abs(depth - PIVOT)) - dolly * (depth - PIVOT)
  return Math.max(1, need(0), need(1)) + lean + 0.004
}

export function supports3D() {
  try { return !!document.createElement('canvas').getContext('webgl')?.getExtension('OES_element_index_uint') } catch { return false }
}

/** True when there is no graphics chip doing the drawing (virtual machines, very old or blocked drivers). */
export function softwareGraphics() {
  try {
    const gl = document.createElement('canvas').getContext('webgl')
    const info = gl?.getExtension('WEBGL_debug_renderer_info')
    return !!gl && /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)))
  } catch { return false }
}

export function createFilm3D(canvas: HTMLCanvasElement, video: HTMLVideoElement, { columns = 720, maxWidth = 1920, particles = {} as { rain?: number; dust?: number } } = {}): Film3D | null {
  const gl = canvas.getContext('webgl', { antialias: true, premultipliedAlpha: false, powerPreference: 'high-performance' })
  if (!gl || !gl.getExtension('OES_element_index_uint')) return null
  const program = gl.createProgram()!
  for (const [type, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)

  // one grid of points, drawn twice: background first, near surface over it
  const rows = Math.round(columns / FRAME_ASPECT)
  const points = new Float32Array(columns * rows * 2)
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) points.set([c / (columns - 1), r / (rows - 1)], (r * columns + c) * 2)
  const triangles = new Uint32Array((columns - 1) * (rows - 1) * 6)
  for (let r = 0, i = 0; r < rows - 1; r++) for (let c = 0; c < columns - 1; c++, i += 6) {
    const a = r * columns + c
    triangles.set([a, a + 1, a + columns, a + 1, a + columns + 1, a + columns], i)
  }
  const grid = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, grid)
  gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW)
  const position = gl.getAttribLocation(program, 's')
  gl.enableVertexAttribArray(position)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)

  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  for (const [key, value] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) {
    gl.texParameteri(gl.TEXTURE_2D, key, value)
  }
  const at = (name: string) => gl.getUniformLocation(program, name)
  const u = { layer: at('layer'), scale: at('scale'), cam: at('cam'), dolly: at('dolly'), zoom: at('zoom'), pan: at('pan'), still: at('still'), grade: at('grade'), dof: at('dof'), tilt: at('tilt') }
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE) // the canvas itself stays opaque
  gl.enable(gl.DEPTH_TEST)
  gl.clearColor(0, 0, 0, 1)
  const air = createAir(gl, PIVOT, particles)
  let ready = false
  let cap = maxWidth

  return {
    upload() {
      if (video.readyState < 2) return ready
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video)
      return (ready = true)
    },
    draw(view) {
      if (!ready) return
      const ratio = Math.min(devicePixelRatio || 1, 2)
      const width = Math.min(cap, Math.round(canvas.clientWidth * ratio) || canvas.width)
      const height = Math.round(width * (canvas.clientHeight / canvas.clientWidth)) || canvas.height
      if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
      gl.viewport(0, 0, width, height)
      const a = width / height / FRAME_ASPECT
      const pick = view.fit === 'cover' ? Math.min : Math.max
      let sx = pick(1, a), sy = pick(1, 1 / a)
      // framed: the whole picture sits in the left `share` of the screen, eased in by `amount`
      const framed = view.frame?.amount ?? 0
      let aside = 0
      if (framed > 0) {
        const share = view.frame!.share
        const wide = 1 / share, tall = wide / a
        sx += (wide - sx) * framed
        sy += (tall - sy) * framed
        aside = ((1 - share) / (2 * share)) * framed
      }
      gl.disable(gl.SCISSOR_TEST)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      // nothing may spill outside the film frame when the whole frame is shown
      gl.enable(gl.SCISSOR_TEST)
      const w = Math.min(width, Math.round(width / sx)), h = Math.min(height, Math.round(height / sy))
      if (framed > 0) gl.disable(gl.SCISSOR_TEST)
      gl.scissor(Math.round((width - w) / 2), Math.round((height - h) / 2), w, h)
      const zoom = overscan(view) * (1 + (view.travel ?? 0))
      gl.useProgram(program)
      gl.uniform2f(u.scale, sx, sy)
      gl.uniform2f(u.cam, view.x, view.y)
      gl.uniform1f(u.dolly, view.dolly)
      gl.uniform1f(u.zoom, zoom)
      // never so far that the edge of the picture shows
      const room = Math.max(0, (zoom - sx) / 2 - Math.abs(view.x) - 0.004)
      gl.uniform1f(u.pan, framed > 0 ? aside + (view.pan ?? 0) * (1 - framed) : Math.max(-room, Math.min(room, view.pan ?? 0)))
      gl.uniform1f(u.still, view.still ? 1 : 0)
      gl.uniform1f(u.dof, view.dof)
      gl.uniform1f(u.grade, view.grade ? 1 : 0)
      gl.uniform2f(u.tilt, view.tilt?.[0] ?? 0, view.tilt?.[1] ?? 0)
      gl.useProgram(program)
      gl.bindBuffer(gl.ARRAY_BUFFER, grid)
      gl.enableVertexAttribArray(position)
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE)
      for (const layer of view.still ? [1, 0, 2] : [1, 0]) {
        if (layer === 1) gl.disable(gl.BLEND); else gl.enable(gl.BLEND)
        gl.uniform1f(u.layer, layer)
        gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_INT, 0)
      }
      // rain, dust and glow go last, tested against the depth of what was just drawn
      if (view.air) air?.draw(view.air, { scale: [sx, sy], cam: [view.x, view.y], dolly: view.dolly, zoom, tilt: view.tilt ?? [0, 0] })
    },
    // time for the graphics chip to finish what was just drawn: reading one pixel waits for it
    cost() {
      const start = performance.now()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
      return performance.now() - start
    },
    limit(width) { cap = width },
    dispose() { air?.dispose(); gl.deleteTexture(texture); gl.deleteProgram(program) },
  }
}
