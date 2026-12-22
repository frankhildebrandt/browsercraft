import { writeAtlasTile, type Surface } from 'slop3.js/materials'
import { ATLAS_SIZE, ATLAS_TILES, TILE_GUTTER, TILE_RESOLUTION, TILE_STRIDE, Tile } from '../../world/tiles'
import { surfaceRecipes } from './index'

const ROW_BYTES = ATLAS_SIZE * TILE_STRIDE * 4
const ROW_PALETTE_BYTES = ATLAS_TILES * 3
/** Workers that share the atlas. Fixed, because a saved part only fits the same division. */
export const ATLAS_PARTS = 4

/** The tile rows of one part. Taking every nth row spreads the costly block families evenly. */
function partRows(part: number, parts: number) {
  return Array.from({ length: ATLAS_TILES }, (_, row) => row).filter(row => row % parts === part)
}

export function partBytes(part: number, parts: number) {
  const rows = partRows(part, parts).length
  return { channel: rows * ROW_BYTES, palette: rows * ROW_PALETTE_BYTES }
}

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

/**
 * Paint the tile rows of one part, stacked without gaps. Packed normal alpha stays above half strength to limit canvas
 * premultiplication loss.
 */
export function atlasPixels(part = 0, parts = 1) {
  const bytes = partBytes(part, parts)
  const color = new Uint8ClampedArray(bytes.channel)
  const normal = new Uint8ClampedArray(bytes.channel)
  const emissive = new Uint8ClampedArray(bytes.channel)
  const palette = new Uint8Array(bytes.palette)
  const target = { width: ATLAS_SIZE, color, normal, emissive }
  const recipes = surfaceRecipes()
  partRows(part, parts).forEach((row, stacked) => {
    for (let column = 0; column < ATLAS_TILES; column++) {
      const tile = row * ATLAS_TILES + column
      const surface = recipes[tile]?.()
      if (!surface) continue
      averageTile(surface, palette, stacked * ATLAS_TILES + column)
      writeAtlasTile(surface, target, {
        x: column * TILE_STRIDE, y: stacked * TILE_STRIDE,
        gutter: TILE_GUTTER, normalStrength: tile === Tile.Bark ? 2.8 : tile === Tile.Sand ? .9 : 1.9,
        reliefFloor: 128, emissionTint: [255, 199, 110],
      })
    }
  })
  return { color, normal, emissive, palette }
}

export type AtlasPixels = ReturnType<typeof atlasPixels>
type Channel = Exclude<keyof AtlasPixels, 'palette'>

/** Put the stacked rows of every part back at their place in the full image. */
function channel(parts: readonly AtlasPixels[], name: Channel) {
  const image = document.createElement('canvas')
  image.width = image.height = ATLAS_SIZE
  const context = image.getContext('2d')!
  parts.forEach((pixels, part) => partRows(part, parts.length).forEach((row, stacked) => {
    const bytes = pixels[name].subarray(stacked * ROW_BYTES, (stacked + 1) * ROW_BYTES)
    context.putImageData(new ImageData(bytes, ATLAS_SIZE, TILE_STRIDE), 0, row * TILE_STRIDE)
  }))
  return image
}

function joinPalettes(parts: readonly AtlasPixels[]) {
  const palette = new Uint8Array(ATLAS_TILES * ROW_PALETTE_BYTES)
  parts.forEach((pixels, part) => partRows(part, parts.length).forEach((row, stacked) => palette.set(
    pixels.palette.subarray(stacked * ROW_PALETTE_BYTES, (stacked + 1) * ROW_PALETTE_BYTES), row * ROW_PALETTE_BYTES)))
  return palette
}

export function makeAtlas(parts: readonly AtlasPixels[] = [atlasPixels()]) {
  return { image: channel(parts, 'color'), normal: channel(parts, 'normal'), light: channel(parts, 'emissive'),
    palette: joinPalettes(parts) }
}

export type BlockAtlas = ReturnType<typeof makeAtlas>
