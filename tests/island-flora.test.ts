import { expect, test } from 'vitest'
import wasserlicht from '../scenes/wasserlicht'
import { blocks } from '../src/blocks/catalog'
import { decorationSurfaces } from '../src/render/materials/decorations'
import { paintAll } from '../src/render/materials/surface'
import { LIGHT_FIELD_SIDE, TerrainLightField } from '../src/render/terrain-light-field'
import { Block } from '../src/world/block-ids'
import { islandBiome } from '../src/world/biomes'
import { FLORA_GENERATOR_VERSION, MOUNTAIN_GENERATOR_VERSION, GENERATOR_VERSION, chunkOf } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'
import { faceTile } from '../src/world/tiles'
import { World } from '../src/world/world'

test('the new biomes have explicit seeds while old biome assignments remain available for migration', () => {
  for (const id of ['mondseen', 'leuchtmoor', 'kelpkueste', 'perlenlagune']) {
    expect(islandBiome(id + ':Wasserlicht', GENERATOR_VERSION)).toBe(id)
    expect(islandBiome(id + ':Wasserlicht', FLORA_GENERATOR_VERSION - 1)).not.toBe(id)
  }
  expect(() => new Terrain('Wasserlicht', MOUNTAIN_GENERATOR_VERSION - 1)).toThrow()
})

test('a generated moon lake has submerged architecture and persistent blue plant light', () => {
  const { scene, report } = wasserlicht()
  const { world } = scene
  expect(report.differences).toEqual([])
  const [lake] = world.terrain.lakes
  const temple = world.terrain.prefabs.find(building => building.design.family === 'sunken-sanctuary')!
  expect(temple.topY).toBeLessThan(lake.level)
  const source = [...world.loadedLightBlocks()].find(({ cell: [x, , z], kind }) => kind === 'bloom' && lake.covers(x, z))!
  const [x, y, z] = source.cell
  expect(world.submerged(x + .5, y + .5, z + .5)).toBe(true)

  const field = new TerrainLightField()
  const origin: Vec3 = [x - 8, y - 8, z - 8]
  field.rebuild(world.voxelAt, origin, [source])
  const side = LIGHT_FIELD_SIDE
  const sample = (8 + 9 * side + 8 * side ** 2) * 4
  expect(field.pixels[sample + 1]).toBeGreaterThan(field.pixels[sample])

  expect(world.set(x, y, z, Block.Air)).toBe(true)
  const copy = new World('test', world.seed, world.snapshot(), GENERATOR_VERSION, true, undefined,
    world.width, world.terrain.shape, world.terrain.biome)
  const cx = chunkOf(x), cz = chunkOf(z)
  copy.acceptData(cx, cz, copy.request(cx, cz).revision, copy.terrain.generate(cx, cz))
  expect(copy.baseAt(x, y, z)).toBe(Block.Air)
  expect([...copy.loadedLightBlocks()].some(light => light.cell.every((value, axis) => value === source.cell[axis]))).toBe(false)
})

test('botanical emission is colored, and the light plants can be picked without a tool', () => {
  const surfaces = paintAll(decorationSurfaces())
  for (const id of [Block.Lanternweed, Block.Starwort, Block.Moonbell, Block.VeilMushroom, Block.GlowMoss]) {
    const block = blocks[id]
    const surface = surfaces[faceTile(id, 0)]
    expect(block).toMatchObject({ light: { tintSurface: true }, solid: false, target: true, drop: id, tier: 0 })
    expect(surface.emissionTint?.[1]).toBeGreaterThan(90)
    expect(surface.emission.some(value => value > 0)).toBe(true)
  }
  expect(blocks[Block.RibbonKelp]).toMatchObject({ aquatic: true })
  expect(blocks[Block.RibbonKelp].light).toBeUndefined()
  expect(surfaces[faceTile(Block.RibbonKelp, 0)].emission.every(value => value === 0)).toBe(true)
})
