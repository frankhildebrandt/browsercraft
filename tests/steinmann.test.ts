import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import cairns, { cairnCourse, cairnHeights, cairnSites } from '../src/world/prefabs/island/definitions/mountain/summit-marker/dreifacher-steinmann'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('three cairns stand beside an open ridge path', () => {
  const spans = new Set<number>()
  const orders = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(cairns, [4, 70, 8], seedHash(`Steinmann ${seed}`),
      prefabPalette('klippen', cairns, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = Number(p.configuration.get('Hoflänge'))
    const order = String(p.configuration.get('Folge')) as 'Absteigend' | 'Aufsteigend' | 'Mitte hoch'
    const stone = p.configuration.get('Stein') === 'Schiefer' ? Block.SlateAshlar
      : p.configuration.get('Stein') === 'Bruchstein' ? Block.MossCobble : Block.GraniteAshlar
    spans.add(span)
    orders.add(order)
    stones.add(p.configuration.get('Stein'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const course = cairnCourse(span, () => 0)
    for (const step of course) {
      if (step.z === span && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
      expect(at(0, step.deck, step.z)).toBe(stone)
    }
    const sites = cairnSites(span)
    const heights = cairnHeights(order)
    expect(sites).toHaveLength(3)
    expect(Math.max(...sites)).toBeLessThan(span)
    sites.forEach((z, index) => {
      const deck = course.find(step => step.z === z)!.deck
      expect(at(2, deck + 1, z)).toBe(stone)
      expect(at(2, deck + heights[index] + 1, z)).toBe(Block.SurveyStone)
      expect(at(0, deck + 1, z)).toBe(Block.Air)
    })
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Garnet }))
    expect(at(-4, course[course.length - 1].deck + 1, 1)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([4, 6, 8]))
  expect(orders.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
