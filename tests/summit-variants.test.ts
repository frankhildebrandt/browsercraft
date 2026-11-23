import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { MOUNTAIN_TRAILS_GENERATOR_VERSION, SUMMIT_VARIANTS_GENERATOR_VERSION, chunkOf, columnIndex, columnKey, localOf, type Vec3 } from '../src/world/grid'
import { Terrain } from '../src/world/terrain'

test.each([
  [4, 'Schieferwacht', Block.BasaltColumn, Block.Witchglass],
  [8, 'Glockenrast', Block.TarredTimber, Block.MourningBell],
  [10, 'Frostmal', Block.TarredTimber, Block.QuartzLantern],
])('seed %i gives %s a low crossbeam and supported decorations away from the trail', (index, theme, beam, accent) => {
  const seed = `alpen:Graubünden-${index}~reich`
  const terrain = new Terrain(seed, SUMMIT_VARIANTS_GENERATOR_VERSION, 768, 'oval')
  const trail = terrain.hikingTrails.find(({ cross }) => cross.configuration.get('Fundort') === theme)!
  expect(trail).toBeDefined()
  const { cross, ascent } = trail
  expect(terrain.prefabs).toContain(cross)

  const columns = new Map<string, Uint16Array>()
  const read = ([x, y, z]: Vec3) => {
    const cx = chunkOf(x), cz = chunkOf(z), key = columnKey(cx, cz)
    if (!columns.has(key)) columns.set(key, terrain.generate(cx, cz))
    return columns.get(key)![columnIndex(localOf(x), y, localOf(z))]
  }
  const beamY = Math.floor((cross.height - 1) / 2)
  expect(read(cross.world(0, cross.height, 0))).toBe(beam)
  expect(read(cross.world(-1, beamY, 0))).toBe(beam)
  expect(read(cross.world(1, beamY, 0))).toBe(beam)
  expect(read(cross.world(1, cross.height - 1, 0))).toBe(Block.Air)

  const decorations = [...cross.overview()].filter(([, block]) => block === accent)
  expect(decorations.length).toBeGreaterThan(0)
  for (const [at] of decorations) {
    expect(read(at)).toBe(accent)
    expect(read([at[0], at[1] - 1, at[2]])).not.toBe(Block.Air)
  }
  for (const [x, y, z] of ascent.slice(-10, -1)) {
    expect(read([x, y, z])).toBe(Block.GardenPaving)
    expect(read([x, y + 2, z])).toBe(Block.Air)
    expect(read([x, y + 3, z])).toBe(Block.Air)
  }

  const copy = new Terrain(seed, SUMMIT_VARIANTS_GENERATOR_VERSION, 768, 'oval').prefabAt([cross.x, cross.y + 1, cross.z])!
  expect([...copy.overview()]).toEqual([...cross.overview()])
  const older = new Terrain(seed, MOUNTAIN_TRAILS_GENERATOR_VERSION, 768, 'oval')
  expect(older.hikingTrails.map(trail => trail.cross.design.id)).toContain('gipfelkreuz')
  expect(older.hikingTrails.every(trail => trail.cross.design.id === 'gipfelkreuz')).toBe(true)
})
