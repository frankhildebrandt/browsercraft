import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import window, { chalkCourse, windowStations } from '../src/world/prefabs/island/definitions/mountain/rock-window/kalkfenster'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the chalk windows leave their openings clear', () => {
  const spans = new Set<number>()
  const counts = new Set<string | number | undefined>()
  const crowns = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 80; seed++) {
    const p = new IslandPrefab(window, [4, 70, 8], seedHash(`Kalkfenster ${seed}`),
      prefabPalette('klippen', window, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = Number(p.configuration.get('Hoflänge'))
    const count = String(p.configuration.get('Fenster')) as 'Eins' | 'Zwei' | 'Drei'
    const crown = p.configuration.get('Krone')
    spans.add(span)
    counts.add(count)
    crowns.add(crown)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const course = chalkCourse(span, () => 0)
    const stations = windowStations(span, count)
    expect(Number(p.configuration.get('Räume'))).toBe(stations.length)
    expect(stations.every(z => z < span)).toBe(true)
    for (const step of course) {
      if (step.z === span && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
      expect(at(0, step.deck + 2, step.z)).toBe(Block.Air)
      expect(at(0, step.deck, step.z)).toBe(Block.LimestoneAshlar)
    }
    for (const z of stations) {
      const deck = course.find(step => step.z === z)!.deck
      expect(at(2, deck + 1, z)).toBe(Block.LimestoneAshlar)
      expect(at(-2, deck + 1, z)).toBe(Block.LimestoneAshlar)
      expect(at(0, deck + 3, z)).toBe(Block.LimestoneAshlar)
      if (crown === 'Sims') expect(at(3, deck + 2, z)).toBe(Block.LimestoneAshlar)
      if (crown === 'Glatt') expect(at(0, deck + 4, z)).not.toBe(Block.LimestoneAshlar)
      if (crown === 'Giebel') expect(at(0, deck + 5, z)).toBe(Block.LimestoneAshlar)
    }
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Glass }))
    expect(at(-4, course[course.length - 1].deck + 1, 1)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([4, 6, 8]))
  expect(counts.size).toBe(3)
  expect(crowns.size).toBe(3)
  expect(seals.size).toBe(2)
})
