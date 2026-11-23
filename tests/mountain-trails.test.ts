import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { Block } from '../src/world/block-ids'
import { ALPINE_RANGES_GENERATOR_VERSION, SUMMIT_VARIANTS_GENERATOR_VERSION, chunkOf, columnIndex, columnKey, localOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'

const seed = 'alpen:Graubünden-1~reich'

test('a dry trail crosses chunks and reaches both the hut entrance and the summit cross', () => {
  const terrain = new Terrain(seed, SUMMIT_VARIANTS_GENERATOR_VERSION, 256, 'oval')
  const [trail] = terrain.hikingTrails
  expect(trail).toBeDefined()
  expect(terrain.prefabs).toEqual(expect.arrayContaining([trail.hut, trail.cross]))
  const columns = new Map<string, Uint16Array>()
  const blockAt = ([x, y, z]: Vec3) => {
    const cx = chunkOf(x), cz = chunkOf(z), key = columnKey(cx, cz)
    if (!columns.has(key)) columns.set(key, terrain.generate(cx, cz))
    return columns.get(key)![columnIndex(localOf(x), y, localOf(z))]
  }
  for (const path of [trail.ascent, trail.hutApproach]) {
    for (const [i, [x, y, z]] of path.entries()) {
      if (i > 0) {
        const [px, py, pz] = path[i - 1]
        expect(Math.abs(x - px) + Math.abs(z - pz)).toBe(1)
        expect(Math.abs(y - py)).toBeLessThanOrEqual(1)
      }
      expect(y).toBeGreaterThan(terrain.waterlineAt(x, z))
      if (i === path.length - 1) continue
      expect(blockAt([x, y, z])).toBe(Block.GardenPaving)
      expect(blockAt([x, y + 2, z])).toBe(Block.Air)
      expect(blockAt([x, y + 3, z])).toBe(Block.Air)
      const above = blockAt([x, y + 1, z])
      expect(above === Block.Air || (above >= Block.StoneStairs && above < Block.StoneStairs + 4)).toBe(true)
    }
  }
  expect(columns.size).toBeGreaterThan(3)
  expect(trail.ascent).toContainEqual(trail.hutApproach[0])
  expect(trail.hutApproach.at(-1)).toEqual(trail.hut.world(0, 0, 3))
  for (const z of [1, 2, 3]) {
    expect(blocks[blockAt(trail.hut.world(0, 0, z))].solid).toBe(true)
    expect(blockAt(trail.hut.world(0, 1, z))).toBe(Block.Air)
    expect(blockAt(trail.hut.world(0, 2, z))).toBe(Block.Air)
  }
  const summit = trail.ascent.at(-1)!
  for (let z = -12; z <= 12; z++) for (let x = -12; x <= 12; x++) {
    expect(terrain.surface(summit[0] + x, summit[2] + z)).toBeLessThanOrEqual(summit[1] + 4)
  }
  expect(terrain.mountainAscents.some(route => {
    const [x, z] = route.points.at(-1)!
    return Math.round(x) === summit[0] && Math.round(z) === summit[2]
  })).toBe(true)
  expect(trail.cross.world(0, 0, 0)).toEqual(summit)
  expect(blockAt(trail.cross.world(0, 1, 0))).toBe(Block.LarchLog)
  const [startX, , startZ] = trail.ascent[0]
  expect(terrain.sampleSurface(startX, startZ)[1]).toBe(Block.GardenPaving)
})

test('trail placement is seed stable across chunk order and enabled only for new developed islands', () => {
  const first = new Terrain(seed, SUMMIT_VARIANTS_GENERATOR_VERSION, 256, 'oval')
  const second = new Terrain(seed, SUMMIT_VARIANTS_GENERATOR_VERSION, 256, 'oval')
  const east = first.generate(1, -3)
  const west = second.generate(-4, -2)
  expect(first.generate(-4, -2)).toEqual(west)
  expect(second.generate(1, -3)).toEqual(east)
  expect(second.hikingTrails.map(trail => trail.ascent)).toEqual(first.hikingTrails.map(trail => trail.ascent))
  expect(new Terrain(seed, ALPINE_RANGES_GENERATOR_VERSION, 256, 'oval').hikingTrails).toHaveLength(0)
  expect(new Terrain(seed.replace('~reich', '~wild'), undefined, 256, 'oval').hikingTrails).toHaveLength(0)
})
