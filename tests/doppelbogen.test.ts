import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import pair, { pairCourse, pairRise, pairStations } from '../src/world/prefabs/island/definitions/mountain/rock-window/doppelbogen-am-grat'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('both ridge arches leave the opening under the keystone clear', () => {
  const spans = new Set<number>()
  const gaps = new Set<string | number | undefined>()
  const orders = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(pair, [4, 70, 8], seedHash(`Doppelbogen am Grat ${seed}`),
      prefabPalette('klippen', pair, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = Number(p.configuration.get('Hoflänge'))
    const gap = String(p.configuration.get('Abstand')) as 'Eng' | 'Mittel' | 'Weit'
    const order = String(p.configuration.get('Höhen')) as 'Gleich' | 'Vorderer höher' | 'Hinterer höher'
    const stoneName = p.configuration.get('Stein')
    const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
    spans.add(span)
    gaps.add(gap)
    orders.add(order)
    stones.add(stoneName)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const course = pairCourse(span, () => 0)
    const stations = pairStations(span, gap)
    const nearZ = Math.max(...stations)
    expect(Number(p.configuration.get('Räume'))).toBe(2)
    expect(stations[0]).not.toBe(stations[1])
    expect(stations.every(z => z < span)).toBe(true)
    for (const step of course) {
      if (step.z === span && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
      expect(at(0, step.deck + 2, step.z)).toBe(Block.Air)
    }
    for (const z of stations) {
      const deck = course.find(step => step.z === z)!.deck
      const key = pairRise(order, z === nearZ)
      expect(at(2, deck + 1, z)).toBe(stone)
      expect(at(-2, deck + 1, z)).toBe(stone)
      expect(at(0, deck + 3, z)).toBe(Block.Air)
      expect(at(0, deck + key, z)).toBe(stone)
      expect(at(0, deck + key + 1, z)).toBe(Block.CarvedKeystone)
    }
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.GoldIngot }))
    expect(at(-4, course[course.length - 1].deck + 1, 1)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([8, 10, 12]))
  expect(gaps.size).toBe(3)
  expect(orders.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
