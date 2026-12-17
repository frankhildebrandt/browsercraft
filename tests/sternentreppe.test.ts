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
      expect(at(0, i + 1, z)).toBe(steps)
      expect(at(0, i + 2, z)).toBe(Block.Air)
      expect(at(-1, i + 2, z)).toBe(star)
    }
    expect(at(0, count, 0)).toBe(stairStone(rock))
    expect(at(0, count + 1, 0)).toBe(Block.Air)
    expect(at(0, count + 1, -1)).toBe(star)
    expect(p.configuration.get('Steigung')).toBe(count)
    expect(p.workspots[0].at[1]).toBe(p.y + count + 1)
    expect(p.chests[0].at).toEqual(p.world(1, count + 1, 0))
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Crystal }))
  }
  expect(counts.size).toBe(3)
  expect(marks.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
