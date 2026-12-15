import { expect, test } from 'vitest'
import fackelgang from '../scenes/fackelgang'
import verdeckt from '../scenes/verdeckt'
import { blocks, lightEmissions } from '../src/blocks/catalog'
import { torchLight } from '../src/blocks/definitions/basic/torch'
import { campfireLight } from '../src/blocks/definitions/basic/campfire'
import windCollector from '../src/blocks/definitions/decoration/light/wind-collector'
import { TerrainLightField } from '../src/render/terrain-light-field'
import { lightFieldReader, lightFieldSource } from '../src/render/light-field-request'
import { columnKey } from '../src/world/grid'
import type { Vec3 } from '../src/world/grid'
import { Block } from '../src/world/block-ids'

function redAt(field: TerrainLightField, origin: Vec3, [x, y, z]: Vec3) {
  const { width, height } = field
  return field.pixels[(x - origin[0] + (y - origin[1]) * width + (z - origin[2]) * width * height) * 4]
}

test('the light worker resolves every emissive state, including switched and rotated variants', () => {
  blocks.forEach(block => {
    for (const light of [block.light, block.litLight]) {
      if (!light) continue
      const { tone } = lightFieldSource({ cell: [0, 0, 0], light })
      expect(lightEmissions[tone], block.name).toBe(light)
    }
  })
})

test('all four active grove guide states send their colour through the light worker palette', () => {
  const field = new TerrainLightField(3, 3)
  const cell: Vec3 = [1, 1, 1]
  for (let side = 0; side < 4; side++) {
    const light = blocks[Block.GroveGuide + 4 + side].light!
    const seed = structuredClone(lightFieldSource({ cell, light }))
    field.rebuildPacked(() => Block.Air, [0, 0, 0], [seed])
    const [r, g, b] = field.pixels.subarray(13 * 4, 14 * 4)
    expect(r).toBeGreaterThan(0)
    expect(g).toBeGreaterThan(b)
    expect(b).toBeGreaterThan(r)
  }
})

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

test('equal light levels choose the same color in either order and leave no light after removal', () => {
  const field = new TerrainLightField(16, 8)
  const origin: Vec3 = [0, 0, 0]
  const torch = { cell: [3, 3, 2] as Vec3, light: torchLight }
  const fire = { cell: [11, 3, 2] as Vec3, light: campfireLight }
  const middle = (4 + 3 * 16 + 2 * 16 * 8) * 4
  const read = () => Block.Air
  field.rebuild(read, origin, [torch])
  const torchColor = field.pixels.slice(middle, middle + 4)
  field.rebuild(read, origin, [fire, torch])
  expect(field.pixels.slice(middle, middle + 4)).toEqual(torchColor)
  const both = field.pixels.slice()
  field.rebuild(read, origin, [torch, fire])
  expect(field.pixels).toEqual(both)
  field.rebuild(read, origin, [])
  expect(field.pixels.every(value => value === 0)).toBe(true)
})

test.each([[128, 64], [93, 47]])('a %i-wide, %i-high field spreads light by the same rules as the cube', (width, height) => {
  const { scene } = verdeckt({ durchgang: 'offen' })
  const sources = scene.simulation.fire.sources()
  const cube = new TerrainLightField()
  const wide = new TerrainLightField(width, height)
  const cubeOrigin: Vec3 = [-12, 16, -12], wideOrigin: Vec3 = [-44, 16, -44]
  cube.rebuild(scene.world.voxelAt, cubeOrigin, sources)
  wide.rebuild(scene.world.voxelAt, wideOrigin, sources)
  for (const cell of [[5, 32, 2], [5, 32, 5], [0, 33, 0]] as Vec3[]) {
    expect(redAt(wide, wideOrigin, cell)).toBe(redAt(cube, cubeOrigin, cell))
  }
  expect(wide.contains(width - 1, height - 1, width - 1)).toBe(true)
  expect(wide.contains(0, height, 0)).toBe(false)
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
  const bytes = background.pixels
  const detached = structuredClone(bytes, { transfer: [bytes.buffer] })
  expect(background.pixels.length).toBe(0)
  background.pixels = detached
  const read = lightFieldReader(request.snapshots, origin, background.width, world.width, world.depth)
  background.rebuildPacked(read, origin, request.sources)
  expect(background.pixels).toBe(detached)
  expect(background.pixels).toEqual(live.pixels)
})
