import { expect, test } from 'vitest'
import fackelgang from '../scenes/fackelgang'
import verdeckt from '../scenes/verdeckt'
import windCollector from '../src/blocks/definitions/decoration/light/wind-collector'
import { LIGHT_FIELD_SIDE, TerrainLightField } from '../src/render/terrain-light-field'
import { fieldSource, lightFieldSource, snapshotReader } from '../src/render/light-field-request'
import { columnKey } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { Block } from '../src/world/block-ids'

function redAt(field: TerrainLightField, origin: Vec3, [x, y, z]: Vec3) {
  const side = LIGHT_FIELD_SIDE
  return field.pixels[(x - origin[0] + (y - origin[1]) * side + (z - origin[2]) * side ** 2) * 4]
}

test('voxel lighting reaches the open corner and leaves the chamber dark once it is sealed', () => {
  const field = new TerrainLightField()
  const origin: Vec3 = [-12, 16, -12]
  const floor: Vec3 = [5, 32, 2]
  for (const durchgang of ['offen', 'zu']) {
    const { scene } = verdeckt({ durchgang })
    field.rebuild(scene.world.voxelAt, origin, scene.simulation.fire.sources())
    expect(redAt(field, origin, floor) > 0).toBe(durchgang === 'offen')
    expect(redAt(field, origin, [5, 32, 5])).toBe(0)
  }
})

test('each end of a torchlit corridor keeps its lighting when the volume origin moves', () => {
  const { scene } = fackelgang()
  const sources = scene.simulation.fire.sources()
  const field = new TerrainLightField()
  const front: Vec3 = [3, 33, 2], back: Vec3 = [4, 33, 9]
  const origin: Vec3 = [-16, 16, -16]
  field.rebuild(scene.world.voxelAt, origin, sources)
  const near = redAt(field, origin, front), far = redAt(field, origin, back)
  expect(Math.min(near, far)).toBeGreaterThan(50)

  const shifted: Vec3 = [-8, 16, -24]
  field.rebuild(scene.world.voxelAt, shifted, [...sources].reverse())
  expect([redAt(field, shifted, front), redAt(field, shifted, back)]).toEqual([near, far])

  field.rebuild(scene.world.voxelAt, shifted, sources.filter(source => source.cell[2] !== 8))
  expect(redAt(field, shifted, front)).toBe(near)
  expect(redAt(field, shifted, back)).toBeLessThan(far)
})

test('the volume texture carries the wind contribution of the light reaching each voxel', () => {
  const field = new TerrainLightField()
  const origin: Vec3 = [0, 0, 0]
  const read = (x: number) => x === 12 ? Block.Stone : Block.Air
  field.rebuild(read, origin, [{ cell: [4, 0, 0], light: windCollector.light! }])
  expect(field.pixels[5 * 4 + 3]).toBeGreaterThan(0)
  expect(field.pixels[12 * 4 + 3]).toBe(0)
  expect(field.pixels[13 * 4 + 3]).toBe(0)
})

test('a wide, flat field spreads light by the same rules as the classic cube', () => {
  const { scene } = verdeckt({ durchgang: 'offen' })
  const sources = scene.simulation.fire.sources()
  const cube = new TerrainLightField()
  const wide = new TerrainLightField(128, 64)
  const cubeOrigin: Vec3 = [-12, 16, -12], wideOrigin: Vec3 = [-44, 16, -44]
  cube.rebuild(scene.world.voxelAt, cubeOrigin, sources)
  wide.rebuild(scene.world.voxelAt, wideOrigin, sources)
  const wideRed = ([x, y, z]: Vec3) => wide.pixels[(x - wideOrigin[0] + (y - wideOrigin[1]) * 128 + (z - wideOrigin[2]) * 128 * 64) * 4]
  for (const cell of [[5, 32, 2], [5, 32, 5], [0, 33, 0]] as Vec3[]) expect(wideRed(cell)).toBe(redAt(cube, cubeOrigin, cell))
  expect(wide.contains(127, 63, 127)).toBe(true)
  expect(wide.contains(0, 64, 0)).toBe(false)
})

test('a field built in the background from column snapshots matches the one built from the live world', () => {
  const { scene } = fackelgang()
  const { world } = scene
  const sources = scene.simulation.fire.sources()
  const origin: Vec3 = [-16, 16, -16]
  const live = new TerrainLightField()
  live.rebuild(world.voxelAt, origin, sources)
  const snapshots = new Map(Array.from(world.columns.values(), ({ x, z }) => [columnKey(x, z), world.meshData(x, z)!]))
  const request = structuredClone({ sources: sources.map(lightFieldSource), snapshots })
  const background = new TerrainLightField()
  background.rebuild(snapshotReader(request.snapshots, world.width, world.depth), origin, request.sources.map(fieldSource))
  expect(background.pixels).toEqual(live.pixels)
})
