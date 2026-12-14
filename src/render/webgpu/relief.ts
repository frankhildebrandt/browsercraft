import type { Node, TextureNode } from 'three/webgpu'
import { cameraPosition, normalWorldGeometry, positionWorld, uv, vec2, wgslFn } from 'three/tsl'
import { surfaceGrainWgsl } from 'slop3.js/webgpu/surface-detail'
import { parallaxWgsl } from 'slop3.js/webgpu/parallax'
import { ATLAS_SIZE, ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION } from '../../world/atlas-layout'
import { HIRES_GRID, HIRES_PADDING } from '../materials/hires-layout'

export const marchWgsl = parallaxWgsl({ size: ATLAS_SIZE, tile: TILE_RESOLUTION, gutter: TILE_GUTTER })
const march = wgslFn<Node[]>(marchWgsl)

export function reliefUv(atlas: TextureNode, enabled: Node<'float'>) {
  return vec2(march(uv(), positionWorld.sub(cameraPosition), normalWorldGeometry, enabled, atlas, atlas))
}

export const grainWgsl = surfaceGrainWgsl({
  columns: ATLAS_TILES, tile: TILE_RESOLUTION, gutter: TILE_GUTTER, slots: HIRES_GRID, padding: HIRES_PADDING,
})
export const grain = wgslFn<Node[]>(grainWgsl)
