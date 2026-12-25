import { expect, test } from 'vitest'
import { LavaGlow } from '../src/render/lava-glow'
import { TerrainLightField } from '../src/render/terrain-light-field'
import { Block } from '../src/world/block-ids'
import type { Vec3 } from '../src/world/grid'
import { flowingLava, LAVA_STRENGTH } from '../src/world/lava-level'
import { FLAT_FLOOR_Y, SceneWorld } from '../tools/scenes/scene-world'

const flatChunk = () => new SceneWorld({ x: [0, 0], z: [0, 0] }).world

test('a lava lake shines from a few cells of its surface and lights the air above it', () => {
  const world = flatChunk()
  const glow = new LavaGlow()
  expect(glow.sources(world)).toEqual([])
  for (let y = FLAT_FLOOR_Y - 2; y <= FLAT_FLOOR_Y; y++) for (let z = 2; z < 14; z++) for (let x = 2; x < 14; x++) world.set(x, y, z, Block.Lava)
  const sources = glow.sources(world)
  expect(sources).toHaveLength(16)
  expect(sources.every(({ cell }) => cell[1] === FLAT_FLOOR_Y)).toBe(true)
  const field = new TerrainLightField(16, 16), origin: Vec3 = [0, FLAT_FLOOR_Y - 4, 0]
  field.rebuild(world.read, origin, sources)
  const [red, green, blue] = field.pixels.subarray((8 + 7 * 16 + 8 * 256) * 4)
  expect(red).toBeGreaterThan(green)
  expect(green).toBeGreaterThan(blue)
})

test('a lava fall shines from its sides and goes dark once it is gone', () => {
  const world = flatChunk()
  const glow = new LavaGlow()
  for (let y = 1; y <= 12; y++) world.set(8, FLAT_FLOOR_Y + y, 8, flowingLava(LAVA_STRENGTH))
  expect(glow.sources(world)).toHaveLength(4)
  for (let y = 1; y <= 12; y++) world.set(8, FLAT_FLOOR_Y + y, 8, Block.Air)
  expect(glow.sources(world)).toEqual([])
})
