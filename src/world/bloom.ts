import { HalfFloatType, LinearFilter, ShaderMaterial, Vector2, WebGLRenderTarget, type WebGLRenderer } from 'three'
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js'

const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'
const BRIGHT = `uniform sampler2D tex; uniform float threshold; varying vec2 vUv;
  void main() { vec4 c = texture2D(tex, vUv); float l = dot(c.rgb, vec3(0.299, 0.587, 0.114)); gl_FragColor = vec4(c.rgb * smoothstep(threshold, threshold + 0.01, l), 1.0); }`
const BLUR = `uniform sampler2D tex; uniform vec2 step; varying vec2 vUv;
  void main() { vec3 s = texture2D(tex, vUv).rgb * 0.2270270270;
    s += (texture2D(tex, vUv + step * 1.3846153846).rgb + texture2D(tex, vUv - step * 1.3846153846).rgb) * 0.3162162162;
    s += (texture2D(tex, vUv + step * 3.2307692308).rgb + texture2D(tex, vUv - step * 3.2307692308).rgb) * 0.0702702703;
    gl_FragColor = vec4(s, 1.0); }`
const ADD = `uniform sampler2D base; uniform sampler2D near; uniform sampler2D far; uniform float strength; varying vec2 vUv;
  void main() { vec4 c = texture2D(base, vUv); c.rgb += (texture2D(near, vUv).rgb * 0.55 + texture2D(far, vUv).rgb * 0.75) * strength; gl_FragColor = c; }`

/** The glow around bright lights, drawn cheaply for a phone: the bright parts are picked out and blurred at a quarter and
 * an eighth of the size (about six small passes, where the usual glow takes thirteen), then added back. */
export class LiteBloomPass extends Pass {
  private near = [0, 1].map(() => new WebGLRenderTarget(1, 1, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false }))
  private far = [0, 1].map(() => new WebGLRenderTarget(1, 1, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false }))
  private quad = new FullScreenQuad()
  private bright = new ShaderMaterial({ uniforms: { tex: { value: null }, threshold: { value: 0.96 } }, vertexShader: VERTEX, fragmentShader: BRIGHT })
  private blur = new ShaderMaterial({ uniforms: { tex: { value: null }, step: { value: new Vector2() } }, vertexShader: VERTEX, fragmentShader: BLUR })
  private add = new ShaderMaterial({ uniforms: { base: { value: null }, near: { value: null }, far: { value: null }, strength: { value: 0 } }, vertexShader: VERTEX, fragmentShader: ADD })
  constructor(strength: number, threshold: number) {
    super()
    this.strength = strength
    this.bright.uniforms.threshold.value = threshold
  }
  /** (the usual glow spreads its strength over five sizes, so this one is scaled up to match) */
  set strength(value: number) { this.add.uniforms.strength.value = value * 2.2 }
  get strength() { return this.add.uniforms.strength.value / 2.2 }
  setSize(width: number, height: number) {
    const w = Math.max(2, Math.round(width / 4)), h = Math.max(2, Math.round(height / 4))
    this.near.forEach((t) => t.setSize(w, h)); this.far.forEach((t) => t.setSize(Math.max(2, w >> 1), Math.max(2, h >> 1)))
  }
  private pass(renderer: WebGLRenderer, material: ShaderMaterial, target: WebGLRenderTarget | null) {
    this.quad.material = material; renderer.setRenderTarget(target); this.quad.render(renderer)
  }
  render(renderer: WebGLRenderer, writeBuffer: WebGLRenderTarget, readBuffer: WebGLRenderTarget) {
    const [a, b] = this.near, [c, d] = this.far
    this.bright.uniforms.tex.value = readBuffer.texture; this.pass(renderer, this.bright, a)
    this.blur.uniforms.tex.value = a.texture; this.blur.uniforms.step.value.set(1 / a.width, 0); this.pass(renderer, this.blur, b)
    this.blur.uniforms.tex.value = b.texture; this.blur.uniforms.step.value.set(0, 1 / a.height); this.pass(renderer, this.blur, a)
    this.blur.uniforms.tex.value = a.texture; this.blur.uniforms.step.value.set(1 / c.width, 0); this.pass(renderer, this.blur, c)
    this.blur.uniforms.tex.value = c.texture; this.blur.uniforms.step.value.set(0, 1 / c.height); this.pass(renderer, this.blur, d)
    this.blur.uniforms.tex.value = d.texture; this.blur.uniforms.step.value.set(1 / d.width, 0); this.pass(renderer, this.blur, c)
    this.blur.uniforms.tex.value = c.texture; this.blur.uniforms.step.value.set(0, 1 / d.height); this.pass(renderer, this.blur, d)
    this.add.uniforms.base.value = readBuffer.texture; this.add.uniforms.near.value = a.texture; this.add.uniforms.far.value = d.texture
    this.pass(renderer, this.add, this.renderToScreen ? null : writeBuffer)
  }
  dispose() { [...this.near, ...this.far].forEach((t) => t.dispose()); this.bright.dispose(); this.blur.dispose(); this.add.dispose(); this.quad.dispose() }
}
