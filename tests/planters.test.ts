import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { blockShapes, solidOverlapsCell } from '../src/world/collision-shape'
import { constructionMesh } from '../src/world/construction-overview'
import { ConstructionTiles } from '../src/world/construction-tiles'
import { AREA, SIZE, cellIndex, columnIndex } from '../src/world/grid'
import type { BlockReader } from '../src/world/grid'
import { meshColumn, miningSurfaces } from '../src/world/mesher'
import { raycast } from '../src/world/raycast'
import { World } from '../src/world/world'

const heights = (positions: Float32Array) => positions.filter((_, index) => index % 3 === 1)

test.each([Block.StonePlanter, Block.ClayPlanter])('plant geometry, picking and LOD reach the soil in planter %i', pot => {
  const data = new Uint16Array(AREA * SIZE * 3)
  const read: BlockReader = (x, y, z) => x === 2 && z === 2 ? data[columnIndex(x, y, z)] : Block.Air
  data[columnIndex(2, 31, 2)] = pot
  data[columnIndex(2, 32, 2)] = Block.Moonbell

  const [, stem] = blockShapes(Block.Moonbell, [2, 32, 2], read)![0]
  expect(stem[1]).toBeCloseTo(.24)
  const plant = meshColumn(data, []).find(section => section.y === 32)!.land!
  expect(Math.min(...heights(plant.positions))).toBeCloseTo(-.4)
  const cracks = miningSurfaces(Block.Moonbell, [2, 32, 2], read).land!
  expect(Math.min(...heights(cracks.positions))).toBeCloseTo(-.4)

  const tiles = new ConstructionTiles()
  tiles.set(cellIndex(2, 31, 2), pot)
  tiles.set(cellIndex(2, 32, 2), Block.Moonbell)
  const upper = tiles.get('0,1,0')!
  const distant = constructionMesh(upper.coord, tiles.payload(upper), new Uint8Array(65536))
  expect(Math.min(...heights(distant.positions))).toBeCloseTo(-.4)

  expect(raycast([2.5, 31.8, 4], [0, 0, -1], read)).toMatchObject({ block: Block.Moonbell, cell: [2, 32, 2] })
  expect(raycast([2.5, 31.5, 4], [0, 0, -1], read)).toMatchObject({ block: pot, cell: [2, 31, 2] })
  expect(raycast([2.5, 34, 2.5], [0, -1, 0], read)?.block).toBe(Block.Moonbell)

  data[columnIndex(2, 31, 2)] = Block.Stone
  expect(Math.min(...heights(meshColumn(data, []).find(section => section.y === 32)!.land!.positions))).toBe(0)
  expect(raycast([2.5, 31.8, 4], [0, 0, -1], read)?.block).toBe(Block.Stone)
})

test('a potted shrub collides in its visible bounds above the rim', () => {
  const read: BlockReader = (x, y, z) => x === 2 && z === 2
    ? y === 8 ? Block.StonePlanter : y === 9 ? Block.Leaves : Block.Air : Block.Air
  expect(solidOverlapsCell(Block.StonePlanter, [2, 8, 2], [2.2, 8.7, 2.2], [2.4, 8.9, 2.4], read)).toBe(true)
  expect(solidOverlapsCell(Block.StonePlanter, [2, 8, 2], [2, 8.7, 2], [2.1, 8.9, 2.1], read)).toBe(false)
})

test('a moved planter updates near and distant light heights without moving the plant voxel', () => {
  const world = new World('planter', 'Kiesel')
  const data = new Uint16Array(AREA * SIZE)
  world.acceptData(0, 0, world.request(0, 0).revision, data, null)
  world.set(2, 6, 2, Block.Moonbell)
  const revision = world.lightRevision
  world.set(2, 5, 2, Block.ClayPlanter)
  expect(world.lightRevision).toBeGreaterThan(revision)
  expect([...world.loadedLightBlocks()].find(source => source.kind === 'spore')?.height).toBeCloseTo(.58)
  const distant = new World('planter', 'Kiesel', world.snapshot())
  expect([...distant.islandLightBlocks()].find(source => source.kind === 'spore')?.height).toBeCloseTo(.58)
  world.set(2, 5, 2, Block.Air)
  expect(world.read(2, 6, 2)).toBe(Block.Moonbell)
  expect([...world.loadedLightBlocks()].find(source => source.kind === 'spore')?.height).toBeCloseTo(.98)
})
