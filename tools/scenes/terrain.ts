import type { Renderer } from '../../src/render/renderer'

/** Never publish a fallback image or a timing as a successful native terrain run. */
export function checkTerrain(renderer: Pick<Renderer, 'nativeTerrain' | 'engine'>, requested = false) {
  const active = renderer.engine === 'webgpu' && renderer.nativeTerrain
  if (requested && !active) throw new Error('Der native WebGPU-Geländepfad ist nicht aktiv.')
  return active
}
