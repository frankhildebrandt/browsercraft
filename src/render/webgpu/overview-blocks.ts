import type { Node, Texture } from 'three/webgpu'
import { attribute, bool, normalGeometry, positionGeometry, vec4, wgslFn } from 'three/tsl'
import { atlasTilesWgsl } from 'slop3.js/webgpu/atlas-tiles'
import { ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION } from '../../world/atlas-layout'
import type { DistantTerrain } from '../distant-terrain'
import { rockColor } from './ground'
import { dataTexture, renderFloat } from 'slop3.js/three/render-uniforms'

const sample = wgslFn<Node[]>(atlasTilesWgsl({
  columns: ATLAS_TILES, tile: TILE_RESOLUTION, gutter: TILE_GUTTER,
}), [rockColor])

export function overviewBlocks(atlas: Texture, world: Pick<DistantTerrain, 'showBlockTextures' | 'rockPalette'>, transition: boolean) {
  const axis = normalGeometry.abs()
  const p = positionGeometry
  const uv = axis.y.greaterThanEqual(.5).select(p.xz, axis.x.greaterThanEqual(.5).select(p.zy, p.xy)).toVarying()
  const weight = transition ? attribute('textureWeight', 'float') : renderFloat(() => Number(world.showBlockTextures))
  const map = dataTexture(atlas)
  const { alpineRockActive, alpineRockLookup } = world.rockPalette
  return vec4(sample(attribute('color', 'vec3'), uv, attribute('constructionTile', 'float'),
    attribute('constructionShade', 'float'), weight, bool(!transition), map, map,
    renderFloat(() => Number(alpineRockActive.value)), dataTexture(alpineRockLookup.value)))
}
