import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import chamber, { chamberHalf, chamberStone, stepMark, stepZs } from '../src/world/prefabs/island/definitions/reef/submerged-ruin/versunkene-treppenkammer'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the stair chamber keeps a flat aisle beside a rising flight and a diamond cache', () => {
  const counts = new Set<number>()
  const stones = new Set<string>()
  const marks = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(chamber, [4, 70, 8], seedHash(`Treppe ${seed}`),
      prefabPalette('suedsee', chamber, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const count = Number(p.configuration.get('Stufen')) as 3 | 4 | 5
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Travertin' | 'Basalt'
    const mark = String(p.configuration.get('Mal')) as 'Moos' | 'Laterne' | 'Muschel'
    const stone = chamberStone(rock)
    const half = chamberHalf(count)
    const zs = stepZs(count)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    counts.add(count)
    stones.add(rock)
    marks.add(mark)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -half; z <= half; z++) {
      if (z === -half && sealed) continue
      expect(at(0, 1, z)).toBe(Block.Water)
      expect(at(0, 2, z)).toBe(Block.Water)
    }
    expect(at(-1, 1, zs[0])).toBe(stone)
    expect(at(-1, 2, zs[0])).toBeUndefined()
    expect(at(-1, 2, zs[1])).toBe(stone)
    expect(at(-1, count, zs[count - 1])).toBe(stone)
    expect(at(-1, count + 1, zs[count - 1])).toBe(stepMark(mark))
    expect(at(0, 4, 0)).toBe(Block.SlateRoof)
    expect(at(2, 2, 0)).toBe(stone)
    expect(at(2, 4, 0)).toBe(Block.GlowMoss)
    expect(at(3, 1, 0)).toBe(Block.Water)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Diamond }))
  }
  expect(counts.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(marks.size).toBe(3)
  expect(seals.size).toBe(2)
})
