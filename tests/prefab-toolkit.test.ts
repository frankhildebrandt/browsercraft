import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { raycast } from '../src/world/raycast'
import { solidOverlapsCell } from '../src/world/collision-shape'
import { PrefabBuilder } from '../src/world/prefabs/island/prefab-builder'
import { beamBridge, counter, floorPanel, houseRoof, lodgeFloor, lodgeRoof, lodgeWalls, partition, stairFlight, violetFacade, wallPanel } from '../src/world/prefabs/island/parts/toolkit'
import farm from '../src/world/prefabs/island/definitions/expeditions/wayfarer-farm'
import { prefabPalette } from '../src/world/prefabs/island/palette'

function fixture(turn = 0) {
  const cells = new Map<string, number>()
  const builder = new PrefabBuilder([0, 10, 0], turn, prefabPalette('hafermark', farm, 0), () => 2,
    (a, b, block) => {
      for (let x = Math.min(a[0], b[0]); x <= Math.max(a[0], b[0]); x++)
        for (let y = Math.min(a[1], b[1]); y <= Math.max(a[1], b[1]); y++)
          for (let z = Math.min(a[2], b[2]); z <= Math.max(a[2], b[2]); z++)
            cells.set([x, y, z].join(), block)
    })
  return { builder, read: (x: number, y: number, z: number) => cells.get(builder.world(x, y, z).join()) }
}

test.each([0, 1, 2, 3])('bridge connects to matching stairs at rotation %i', turn => {
  const { builder, read } = fixture(turn)
  beamBridge(builder, { width: 3, length: 7, finish: 'vault' })
  stairFlight(builder, { width: 3, rise: 3, finish: 'vault' })
  for (let lane = 0; lane < 3; lane++) {
    for (let z = 0; z < 7; z++) expect(read(lane, 0, z)).toBe(Block.RunePavement)
    for (let n = 1; n <= 3; n++) expect(read(lane, n, -n)).toBe(Block.CryptStairs + (turn + 2) % 4)
  }
  expect(read(-1, -8, 6)).toBe(Block.CryptMasonry)
})

test('parapet encloses the flat roof above the floor and patched wall', () => {
  const { builder, read } = fixture()
  builder.place(floorPanel, [-3, 0, -3], { width: 7, length: 7, finish: 'mosaic' })
  builder.place(wallPanel, [0, 1, -3], { height: 4, halfSpan: 3, finish: 'adobe', condition: 'patched' })
  builder.place(houseRoof, [0, 5, 0], { halfWidth: 3, halfLength: 3, form: 'parapet', covering: 'earth' })
  expect(read(0, 0, 0)).toBe(Block.TideMosaic)
  expect(read(-2, 2, -3)).toBe(Block.RedClay)
  expect(read(4, 6, 0)).toBe(Block.AmberClay)
  expect(read(0, 6, 0)).toBeUndefined()
})

test.each([0, 1, 2, 3])('rounded ridge has the same crown for picking and collision at rotation %i', turn => {
  const id = Block.MarbleRidge + turn
  const read = (x: number, y: number, z: number) => x || y || z ? Block.Air : id
  for (const [t, height] of [[.25, .19], [.5, .25], [.875, .095]]) {
    const x = turn % 2 ? t : .5, z = turn % 2 ? .5 : t
    expect(raycast([x, 2, z], [0, -1, 0], read)?.distance).toBeCloseTo(2 - height)
    const overlaps = (feet: number) => solidOverlapsCell(id, [0, 0, 0],
      [x - .001, feet, z - .001], [x + .001, feet + .1, z + .001], read)
    expect(overlaps(height - .01)).toBe(true)
    expect(overlaps(height + .01)).toBe(false)
  }
})

test.each([0, 1, 2, 3])('lodge shell, facade glass and furnished partition rotate together at %i', turn => {
  const { builder, read } = fixture(turn)
  const shape = { radius: 5, ridge: 2 }
  builder.place(lodgeFloor, [0, 0, 0], { ...shape, border: Block.PaintedCedar })
  builder.place(lodgeWalls, [0, 1, 0], { ...shape, skin: 'teal' })
  builder.place(lodgeRoof, [0, 4, 0], { ...shape, skin: 'natural', accent: 'teal', smokeFlap: true })
  expect(read(0, 0, 0)).toBe(Block.CedarBoards)
  expect(read(0, 0, 5)).toBe(Block.PaintedCedar)
  expect(read(0, 1, 5)).toBeUndefined()
  expect(read(3, 1, 2)).toBe(Block.CedarLog)
  expect(read(3, 1, 0)).toBe(Block.TealHide)
  expect(read(0, 10, 0)).toBe(Block.Air)

  builder.place(partition, [-2, 1, 0], { width: 5, height: 3, finish: Block.WoodPaneling,
    passage: { start: 2, width: 1, height: 2 } })
  expect(read(0, 2, 0)).toBe(Block.Air)
  expect(read(0, 3, 0)).toBe(Block.WoodPaneling)
  builder.place(counter, [-2, 1, 1], { length: 4, finish: 'market', object: 'scale' })
  expect(read(-1, 2, 1)).toBe(Block.MarketScale)
  builder.place(violetFacade, [-3, 1, -2], { width: 7, height: 6 })
  expect(read(-2, 2, -2)).toBe(Block.VioletAbbeyWindow + turn % 2)
})
