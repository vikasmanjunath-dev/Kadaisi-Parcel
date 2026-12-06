import { Texture, TextureLoader, SRGBColorSpace } from 'three'

/** A drawing surface that works on the page and inside a worker (where there is no document). */
export const makeCanvas = (): HTMLCanvasElement => (typeof document !== 'undefined' ? document.createElement('canvas') : (new OffscreenCanvas(1, 1) as unknown as HTMLCanvasElement))

const loader = typeof document !== 'undefined' ? new TextureLoader() : undefined
/** A picture file as a texture, on the page or in a worker: the texture fills in when the file has arrived. */
export function loadTexture(url: string): Texture {
  if (loader) return loader.load(url)
  const t = new Texture()
  fetch(url).then((r) => r.blob()).then((b) => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none' })).then((bitmap) => {
    t.image = bitmap; t.flipY = false; t.needsUpdate = true
    if (t.colorSpace === SRGBColorSpace) t.needsUpdate = true
  }).catch(() => {})
  return t
}
