import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import arch, { archStations, keystoneRise, windCourse } from '../src/world/prefabs/island/definitions/mountain/rock-window/windbogen'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the wind arch leaves the opening under the keystone clear', () => {
  const spans = new Set<number>()
  const kinds = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 80; seed++) {
    const p = new IslandPrefab(arch, [4, 70, 8], seedHash(`Windbogen ${seed}`),
      prefabPalette('klippen', arch, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = Number(p.configuration.get('Hoflänge'))
    const kind = String(p.configuration.get('Bogen')) as 'Niedrig' | 'Hoch' | 'Doppelt'
    const stoneName = p.configuration.get('Stein')
    const stone = stoneName === 'Schiefer' ? Block.SlateAshlar : stoneName === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
    spans.add(span)
    kinds.add(kind)
    stones.add(stoneName)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const course = windCourse(span, () => 0)
    const stations = archStations(span, kind)
    const key = keystoneRise(kind)
    expect(Number(p.configuration.get('Räume'))).toBe(stations.length)
    expect(stations.every(z => z < span)).toBe(true)
    for (const step of course) {
      if (step.z === span && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
      expect(at(0, step.deck + 2, step.z)).toBe(Block.Air)
    }
    for (const z of stations) {
      const deck = course.find(step => step.z === z)!.deck
      expect(at(2, deck + 1, z)).toBe(stone)
      expect(at(-2, deck + 1, z)).toBe(stone)
      expect(at(0, deck + 3, z)).toBe(Block.Air)
      expect(at(0, deck + key, z)).toBe(stone)
      expect(at(0, deck + key + 1, z)).toBe(Block.CobaltVane)
      expect(at(-1, deck + (kind === 'Hoch' ? 5 : 3), z)).toBe(stone)
    }
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Windgrain }))
    expect(at(-4, course[course.length - 1].deck + 1, 1)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([4, 6, 8]))
  expect(kinds.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
