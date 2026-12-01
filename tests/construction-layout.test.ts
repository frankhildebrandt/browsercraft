import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { ConstructionLayout, packConstructions } from '../src/world/construction-layout'
import { ConstructionTiles } from '../src/world/construction-tiles'
import { cellIndex, type Vec3 } from '../src/world/grid'

test('packed tiles preserve overlapping writes, lights and all six mesh seams through edits', () => {
  function* source(): IterableIterator<[Vec3, number]> {
    for (let y = -1; y <= 32; y++) for (let z = -33; z <= 0; z++) for (let x = -1; x <= 32; x++)
      yield [[x, y, z], Block.Marble]
    yield [[0, 0, -32], Block.HangingLantern]
    yield [[3, 5, -12], Block.Water]
  }
  const layout = new ConstructionLayout(structuredClone(packConstructions(source()).data))
  const lamp = cellIndex(0, 0, -32)
  expect(layout.get(lamp)).toBe(Block.HangingLantern)
  expect([...layout.cells(id => id === Block.HangingLantern)]).toEqual([[lamp, Block.HangingLantern]])
  expect(layout.data.reduce((sum, tile) => sum + tile.runs.byteLength, 0)).toBeLessThan(32768)
  const packed = new ConstructionTiles(layout), individual = new ConstructionTiles()
  for (const [at, id] of source()) individual.set(cellIndex(...at), id)
  const payload = (tiles: ConstructionTiles) => {
    const cells = tiles.payload(tiles.get('0,0,-1')!)
    const pairs = new Map<number, number>()
    for (let i = 0; i < cells.length; i += 2) pairs.set(cells[i], cells[i + 1])
    expect(pairs.size * 2).toBe(cells.length)
    return pairs
  }
  for (const state of [Block.Air, Block.Marble, Block.HangingLantern]) {
    expect(packed.set(lamp, state)).toEqual(individual.set(lamp, state))
    expect(payload(packed)).toEqual(payload(individual))
  }
})
