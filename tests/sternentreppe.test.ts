import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import flight, { starBlock, stairCount, stairSteps, stairStone } from '../src/world/prefabs/island/definitions/mountain/observatory/sternentreppe'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the star stair climbs one tread at a time and keeps the path open', () => {
  const counts = new Set<number>()
  const marks = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(flight, [4, 70, 8], seedHash(`Sternentreppe ${seed}`),
      prefabPalette('klippen', flight, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const name = Number(p.configuration.get('Stufen')) as 4 | 5 | 6
    const markName = String(p.configuration.get('Stern')) as 'Amethyst' | 'Glut' | 'Linse'
    const rock = String(p.configuration.get('Stein')) as 'Granit' | 'Schiefer' | 'Marmor'
    const count = stairCount(name)
    const steps = stairSteps(rock) + (p.rotation + 2) % 4
    const star = starBlock(markName)
    counts.add(count)
    marks.add(markName)
    stones.add(rock)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let i = 0; i < count; i++) {
      const z = count - i
      if (z === count && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 0, z)).toBe(steps)
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(-1, 2 + i, z)).toBe(star)
    }
    expect(at(0, 0, 0)).toBe(stairStone(rock))
    expect(at(0, 1, 0)).toBe(Block.Air)
    expect(at(0, 1, -1)).toBe(star)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Crystal }))
  }
  expect(counts.size).toBe(3)
  expect(marks.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
