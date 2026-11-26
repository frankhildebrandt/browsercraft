import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import lock, { basinFloor, lockStone } from '../src/world/prefabs/island/definitions/shore/shore-arch/salztor'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the salt gate keeps a quay beside the basin and a salt cache', () => {
  const chambers = new Set<number>()
  const stones = new Set<string>()
  const basins = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 72; seed++) {
    const p = new IslandPrefab(lock, [4, 70, 8], seedHash(`Salztor ${seed}`),
      prefabPalette('suedsee', lock, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const count = Number(p.configuration.get('Kammern')) as 1 | 2
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Sandstein' | 'Basalt'
    const basin = String(p.configuration.get('Becken')) as 'Trocken' | 'Salz' | 'Nass'
    const stone = lockStone(rock)
    chambers.add(count)
    stones.add(rock)
    basins.add(basin)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const z of [0, 1, 2, 3, 4]) {
      expect(at(2, 1, z)).toBe(Block.Air)
      expect(at(2, 2, z)).toBe(Block.Air)
    }
    if (p.configuration.get('Verschluss') !== 'Eichentor') expect(at(2, 1, -1)).toBe(Block.Air)
    expect(at(1, 2, 2)).toBe(stone)
    expect(at(0, 4, 2)).toBe(stone)
    if (count === 2) expect(at(0, 4, 0)).toBe(stone)
    else expect(at(0, 4, 0)).toBeUndefined()
    expect(at(0, 0, 1)).toBe(basinFloor(basin))
    expect(at(-2, 2, 1)).toBe(Block.SaltCrust)
    expect(at(1, 1, 1)).toBe(Block.SalternValve)
    expect(at(-2, 5, 2)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Saltbeans }))
  }
  expect(chambers.size).toBe(2)
  expect(stones.size).toBe(3)
  expect(basins.size).toBe(3)
  expect(seals.size).toBe(2)
})
