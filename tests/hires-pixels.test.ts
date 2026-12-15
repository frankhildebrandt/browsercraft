import { bakeMaterial } from 'slop3.js/materials'
import { sand } from 'slop3.js/materials/presets'
import { expect, test } from 'vitest'
import { hiresFamilies } from '../src/render/materials/hires-families'
import { HIRES_GRID, hiresGutter, hiresSide, hiresStride } from '../src/render/materials/hires-layout'
import { hiresPixels } from '../src/render/materials/hires-pixels'
import { Hires } from '../src/render/materials/hires-slots'
import { Block } from '../src/world/block-ids'
import { ATLAS_TILES, faceTile } from '../src/world/tiles'
import { woods, woodVariant } from '../src/world/wood-species'

const families = hiresFamilies()
const family = (id: number, dy = 0) => families[faceTile(id, dy)]

test('HiRes slots follow the actual block face, including covered terrain and timber species', () => {
  expect(families).toHaveLength(ATLAS_TILES ** 2)
  expect(new Set(families)).toEqual(new Set([0, ...Object.values(Hires)]))
  expect(family(Block.Meadow, 1)).toBe(Hires.Moss)
  expect(family(Block.Meadow, -1)).toBe(Hires.Soil)
  expect(family(Block.SnowyGranite, 1)).toBe(Hires.Snow)
  expect(family(Block.SnowyGranite)).toBe(Hires.Granite)
  expect(family(Block.DuneSand)).toBe(Hires.Sand)
  expect(family(Block.BlueSlate)).toBe(Hires.Slate)
  expect(family(Block.MarbleTiles)).toBe(Hires.Marble)
  expect(family(Block.StonePlanter)).toBe(Hires.Granite)
  expect(family(Block.StonePlanter, 1)).toBe(Hires.Soil)
  expect(family(Block.CopperPanel)).toBe(Hires.Copper)
  expect(family(Block.IronCasement)).toBe(Hires.Steel)
  expect(family(Block.CanvasLinen)).toBe(Hires.Linen)
  expect(family(Block.Rawhide)).toBe(Hires.Leather)
  expect(family(Block.Brick)).toBe(Hires.Brick)
  expect(family(Block.CutStone)).toBe(Hires.Slate)
  for (const wood of woods) {
    expect(family(wood.log)).toBe(Hires.Bark)
    expect(family(wood.log, 1)).toBe(Hires.Rings)
    expect(family(wood.log, -1)).toBe(Hires.Rings)
    expect(family(wood.boards)).toBe(Hires.Planks)
    expect(family(woodVariant(Block.Glow, wood))).toBe(0)
  }
})

test('transparent surfaces, water, lights and cutouts keep their original appearance', () => {
  for (const id of [Block.Leaves, Block.RedwoodLeaves, Block.Water, Block.Lava, Block.Ice, Block.Reeds,
    Block.Bamboo, Block.ElectricLamp, Block.CopperLantern, Block.MossTrellis, Block.WoodenSeat, Block.AnchorChain]) {
    expect(family(id), String(id)).toBe(0)
  }
})

test('the top-left lookup and all fifteen detail maps bake deterministically without shifting base colors', () => {
  const size = 32
  const side = hiresSide(size)
  const pixels = hiresPixels(size, ATLAS_TILES, families)
  const second = hiresPixels(size, ATLAS_TILES, families)
  expect(pixels).toHaveLength(side * side * 4)
  expect(pixels.every((value, i) => value === second[i])).toBe(true)
  const lookup = families.map((_, i) => pixels[(Math.floor(i / ATLAS_TILES) * side + i % ATLAS_TILES) * 4 + 3])
  expect(lookup).toEqual(families)
  for (let slot = 1; slot < HIRES_GRID ** 2; slot++) {
    const left = slot % HIRES_GRID * hiresStride(size) + hiresGutter(size)
    const top = Math.floor(slot / HIRES_GRID) * hiresStride(size) + hiresGutter(size)
    const luma = Array.from({ length: size ** 2 }, (_, i) =>
      pixels[((top + Math.floor(i / size)) * side + left + i % size) * 4])
    expect(Math.abs(luma.reduce((a, b) => a + b) / luma.length - 128)).toBeLessThan(2)
    expect(luma.every(v => v >= 70 && v <= 192)).toBe(true)
    expect(Math.max(...luma) - Math.min(...luma)).toBeGreaterThan(20)
  }
})

test('normal XY and roughness match a whole bake across strip boundaries and the entire wrapped gutter', () => {
  const size = 80
  const side = hiresSide(size)
  const stride = hiresStride(size)
  const pixels = hiresPixels(size, ATLAS_TILES, families)
  const expected = bakeMaterial(sand(), { width: size, maps: ['normal', 'roughness'] })
  const left = Hires.Sand % HIRES_GRID * stride
  const top = Math.floor(Hires.Sand / HIRES_GRID) * stride
  const wrap = (n: number) => (n - hiresGutter(size) + size) % size
  for (let y = 0; y < stride; y++) {
    for (let x = 0; x < stride; x++) {
      const offset = ((top + y) * side + left + x) * 4
      const index = wrap(y) * size + wrap(x)
      const center = ((top + hiresGutter(size) + wrap(y)) * side + left + hiresGutter(size) + wrap(x)) * 4
      expect(pixels[offset]).toBe(pixels[center])
      expect(pixels[offset + 1]).toBe(expected.normal[index * 4])
      expect(pixels[offset + 2]).toBe(expected.normal[index * 4 + 1])
      expect(pixels[offset + 3]).toBe(expected.roughness[index])
    }
  }
})
