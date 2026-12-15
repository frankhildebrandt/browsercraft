import type { Texture, Vector2 } from 'three/webgpu'
import { renderGroup, texture, uniform, uv } from 'three/tsl'

/** Read live values when Three packs the shared pass buffer. Update callbacks are checked on every draw. */
export function renderFloat(read: () => number) {
  return Object.defineProperty(uniform(0).setGroup(renderGroup), 'value', { get: read })
}

/** Coast data can replace the vector itself when a new island arrives. */
export function renderVector(read: () => Vector2) {
  return Object.defineProperty(uniform(read()).setGroup(renderGroup), 'value', { get: read })
}

/** WGSL supplies its own coordinates. Explicit UVs keep Three from tracking a texture matrix per mesh. */
export function dataTexture(source: Texture) {
  return texture(source, uv())
}
