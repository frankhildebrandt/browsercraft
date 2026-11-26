import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import needles, { needleAt, needleCourse } from '../src/world/prefabs/island/definitions/mountain/rock-window/felsnadelpaar'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the rock needles leave the gap between them open', () => {
  const spans = new Set<number>()
  const heights = new Set<string | number | undefined>()
  const stands = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 80; seed++) {
    const p = new IslandPrefab(needles, [4, 70, 8], seedHash(`Felsnadelpaar ${seed}`),
      prefabPalette('klippen', needles, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = Number(p.configuration.get('Hoflänge'))
    const height = Number(p.configuration.get('Höhe'))
    const stand = p.configuration.get('Stand')
    const stoneName = p.configuration.get('Stein')
    const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
    spans.add(span)
    heights.add(height)
    stands.add(stand)
    stones.add(stoneName)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const course = needleCourse(span, () => 0)
    const station = needleAt(span)
    const deck = course.find(step => step.z === station)!.deck
    const left = stand === 'Links höher' ? height + 2 : height
    const right = stand === 'Rechts höher' ? height + 2 : height
    for (const step of course) {
      if (step.z === span && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
      expect(at(0, step.deck + 2, step.z)).toBe(Block.Air)
    }
    expect(at(-3, deck + left, station)).toBe(stone)
    expect(at(3, deck + right, station)).toBe(stone)
    expect(at(-3, deck + left + 1, station)).toBe(Block.GlowMoss)
    expect(at(-3, deck + 1, station - 1)).toBe(stone)
    expect(at(3, deck + 1, station + 1)).toBe(stone)
    if (stand === 'Gleich') expect(at(-3, deck + height + 2, station)).not.toBe(stone)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.SnowLichen }))
    expect(at(-4, course[course.length - 1].deck + 1, 1)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([4, 6, 8]))
  expect(heights).toEqual(new Set([5, 7, 9]))
  expect(stands.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
