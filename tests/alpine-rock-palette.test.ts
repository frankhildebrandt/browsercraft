import { expect, test } from 'vitest'
import { AlpineRockPalette } from '../src/render/alpine-rock-palette'
import { alpineRockColors } from '../src/world/alpine-rock-colors'
import { Block } from '../src/world/block-ids'
import { ATLAS_TILES, faceTile } from '../src/world/tiles'

test('alpine stone uses the same muted albedo in textures and distant meshes', () => {
  const atlas = new Uint8Array(ATLAS_TILES ** 2 * 3).fill(30)
  const colors = new AlpineRockPalette(atlas)
  const muted = colors.forBiome('alpen')
  const lookup = colors.uniforms.alpineRockLookup.value.image.data!
  expect(colors.forBiome('grauweite')).toBe(atlas)
  const luminances = []
  for (const block of alpineRockColors.keys()) {
    const tile = faceTile(block, 0)
    const color = muted.slice(tile * 3, tile * 3 + 3)
    expect(Math.max(...color) - Math.min(...color)).toBeLessThan(12)
    expect(lookup.slice(tile * 4, tile * 4 + 3)).toEqual(color)
    expect(lookup[tile * 4 + 3]).toBe(30)
    luminances.push(color[1])
  }
  const range = Math.max(...luminances) - Math.min(...luminances)
  expect(range).toBeGreaterThan(7)
  expect(range).toBeLessThan(28)
  for (const block of [Block.Snow, Block.Ice, Block.AlpineTurf, Block.CopperOre]) {
    const tile = faceTile(block, 1)
    expect(muted.slice(tile * 3, tile * 3 + 3)).toEqual(atlas.slice(tile * 3, tile * 3 + 3))
    expect(lookup[tile * 4 + 3]).toBe(0)
  }
})
