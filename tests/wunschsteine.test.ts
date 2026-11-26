import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import wishes, { wishCourse, wishSites } from '../src/world/prefabs/island/definitions/mountain/summit-marker/wunschsteine'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the wish stones leave the ridge path open', () => {
  const spans = new Set<number>()
  const counts = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(wishes, [4, 70, 8], seedHash(`Wunschsteine ${seed}`),
      prefabPalette('klippen', wishes, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = Number(p.configuration.get('Hoflänge'))
    const countName = String(p.configuration.get('Anzahl'))
    const count = countName === 'Sieben' ? 7 : countName === 'Fünf' ? 5 : 3
    const stone = p.configuration.get('Stein') === 'Schiefer' ? Block.SlateAshlar
      : p.configuration.get('Stein') === 'Bruchstein' ? Block.MossCobble : Block.GraniteAshlar
    spans.add(span)
    counts.add(countName)
    stones.add(p.configuration.get('Stein'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const course = wishCourse(span, () => 0)
    for (const step of course) {
      if (step.z === span && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
      expect(at(0, step.deck, step.z)).toBe(stone)
    }
    const sites = wishSites(span, count)
    expect(sites.length).toBe(Math.min(count, span))
    expect(new Set(sites).size).toBe(sites.length)
    expect(Math.max(...sites)).toBeLessThan(span)
    for (const z of sites) {
      const deck = course.find(step => step.z === z)!.deck
      expect(at(2, deck + 1, z)).toBe(stone)
      expect(at(2, deck + 2, z)).toBe(Block.SurveyStone)
      expect(at(0, deck + 1, z)).toBe(Block.Air)
    }
    expect(Number(p.configuration.get('Räume'))).toBe(sites.length)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Ruby }))
    expect(at(-4, course[course.length - 1].deck + 1, 1)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([4, 6, 8]))
  expect(counts.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
