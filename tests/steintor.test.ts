import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import gate, { gateAt, gateCourse, passageReach } from '../src/world/prefabs/island/definitions/mountain/rock-window/steintor-im-hochland'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the highland gate leaves the passage clear', () => {
  const spans = new Set<number>()
  const depths = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 80; seed++) {
    const p = new IslandPrefab(gate, [4, 70, 8], seedHash(`Steintor im Hochland ${seed}`),
      prefabPalette('klippen', gate, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = Number(p.configuration.get('Hoflänge'))
    const depth = String(p.configuration.get('Tiefe')) as 'Flach' | 'Durchgang' | 'Torhaus'
    const stoneName = p.configuration.get('Stein')
    const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
    spans.add(span)
    depths.add(depth)
    stones.add(stoneName)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const course = gateCourse(span, () => 0)
    const station = gateAt(span)
    const deck = course.find(step => step.z === station)!.deck
    const reach = passageReach(depth)
    expect(station + reach).toBeLessThan(span)
    expect(Number(p.configuration.get('Räume'))).toBe(reach + 1)
    for (const step of course) {
      if (step.z === span && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
      expect(at(0, step.deck + 2, step.z)).toBe(Block.Air)
    }
    expect(at(2, deck + 1, station)).toBe(stone)
    expect(at(0, deck + 3, station)).toBe(Block.Air)
    expect(at(0, deck + 4, station)).toBe(stone)
    if (depth === 'Flach') expect(at(0, deck + 4, station + 1)).not.toBe(stone)
    if (depth === 'Durchgang') {
      expect(at(0, deck + 4, station + 1)).toBe(stone)
      expect(at(0, deck + 4, station + 2)).not.toBe(stone)
    }
    if (depth === 'Torhaus') {
      expect(at(0, deck + 4, station + 2)).toBe(stone)
      expect(at(3, deck + 1, station)).toBe(stone)
      expect(at(2, deck + 5, station)).toBe(stone)
    }
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.SilverIngot }))
    expect(at(-4, course[course.length - 1].deck + 1, 1)).toBe(Block.GlowMoss)
    expect(at(4, deck + 1, station)).toBe(Block.SurveyStone)
  }
  expect(spans).toEqual(new Set([6, 8, 10]))
  expect(depths.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
