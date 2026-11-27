import { ATLAS_SIZE, ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE } from '../world/tiles'

/** Texture coordinates of an atlas tile without its gutter: left, bottom, right and top in WebGL orientation. */
export function atlasRect(tile: number): [u0: number, v0: number, u1: number, v1: number] {
  const left = (tile % ATLAS_TILES * TILE_STRIDE + TILE_GUTTER) / ATLAS_SIZE
  const top = 1 - (Math.floor(tile / ATLAS_TILES) * TILE_STRIDE + TILE_GUTTER) / ATLAS_SIZE
  const size = TILE_RESOLUTION / ATLAS_SIZE
  return [left, top - size, left + size, top]
}
