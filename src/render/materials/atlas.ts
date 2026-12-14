import { writeAtlasTile, type Surface } from 'slop3.js/materials'
import { ATLAS_SIZE, ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE, Tile } from '../../world/tiles'
import { makeSurfaces } from './index'

export const CHANNEL_BYTES = ATLAS_SIZE ** 2 * 4
export const PALETTE_BYTES = ATLAS_TILES ** 2 * 3

function averageTile(surface: Surface, palette: Uint8Array, tile: number) {
  const sums = [0, 0, 0]
  let count = 0
  for (let y = 0; y < TILE_RESOLUTION; y += 4) {
    for (let x = 0; x < TILE_RESOLUTION; x += 4) {
      const index = (x + y * TILE_RESOLUTION) * 4
      if (surface.colors[index + 3] < 128) continue
      for (let channel = 0; channel < 3; channel++) {
        const srgb = surface.colors[index + channel] / 255
        sums[channel] += srgb <= .04045 ? srgb / 12.92 : ((srgb + .055) / 1.055) ** 2.4
      }
      count++
    }
  }
  for (let channel = 0; channel < 3; channel++) palette[tile * 3 + channel] = Math.round(255 * sums[channel] / Math.max(1, count))
}

/** Keep packed normal alpha above half strength to limit canvas premultiplication loss. */
export function atlasPixels() {
  const color = new Uint8ClampedArray(CHANNEL_BYTES)
  const normal = new Uint8ClampedArray(CHANNEL_BYTES)
  const emissive = new Uint8ClampedArray(CHANNEL_BYTES)
  const palette = new Uint8Array(PALETTE_BYTES)
  const target = { width: ATLAS_SIZE, color, normal, emissive }
  for (const [id, surface] of Object.entries(makeSurfaces())) {
    const tile = Number(id)
    averageTile(surface, palette, tile)
    writeAtlasTile(surface, target, {
      x: tile % ATLAS_TILES * TILE_STRIDE, y: Math.floor(tile / ATLAS_TILES) * TILE_STRIDE,
      gutter: TILE_GUTTER, normalStrength: tile === Tile.Bark ? 2.8 : tile === Tile.Sand ? .9 : 1.9,
      reliefFloor: 128, emissionTint: [255, 199, 110],
    })
  }
  return { color, normal, emissive, palette }
}

export type AtlasPixels = ReturnType<typeof atlasPixels>

function channel(bytes: Uint8ClampedArray<ArrayBuffer>) {
  const image = document.createElement('canvas')
  image.width = image.height = ATLAS_SIZE
  image.getContext('2d')!.putImageData(new ImageData(bytes, ATLAS_SIZE, ATLAS_SIZE), 0, 0)
  return image
}

export function makeAtlas({ color, normal, emissive, palette } = atlasPixels()) {
  return { image: channel(color), normal: channel(normal), light: channel(emissive), palette }
}

export type BlockAtlas = ReturnType<typeof makeAtlas>
