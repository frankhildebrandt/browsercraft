import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import arcade, { arcadeStone, pierXs } from '../src/world/prefabs/island/definitions/shore/shore-arch/gezeitenarkade'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the tide arcade keeps a walk under the lintel and a salt cache', () => {
  const halls = new Set<number>()
  const tides = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(arcade, [4, 70, 8], seedHash(`Gezeitenarkade ${seed}`),
      prefabPalette('suedsee', arcade, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const count = Number(p.configuration.get('Hallen')) as 3 | 4 | 5
    const tide = String(p.configuration.get('Flut')) as 'Trocken' | 'Nass' | 'Moosig'
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Basalt' | 'Granit'
    const stone = arcadeStone(rock)
    halls.add(count)
    tides.add(tide)
    stones.add(rock)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const x of pierXs(count)) {
      if (x === -count && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(x, 1, 1)).toBe(Block.Air)
      expect(at(x, 2, 1)).toBe(Block.Air)
      expect(at(x, 2, 0)).toBe(stone)
    }
    expect(at(0, 4, 1)).toBe(Block.SlateRoof)
    if (tide === 'Nass') expect(at(0, 0, 3)).toBe(Block.Water)
    if (tide === 'Moosig') expect(at(-count, 5, 0)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Saltbeans }))
  }
  expect(halls.size).toBe(3)
  expect(tides.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
