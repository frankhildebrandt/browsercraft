import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import window, { eyeAt, eyeCourse } from '../src/world/prefabs/island/definitions/mountain/rock-window/felsenauge'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the rock eye leaves a walk through the opening', () => {
  const spans = new Set<number>()
  const eyes = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(window, [4, 70, 8], seedHash(`Felsenauge ${seed}`),
      prefabPalette('klippen', window, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = Number(p.configuration.get('Hoflänge'))
    const eye = p.configuration.get('Auge')
    const stone = p.configuration.get('Stein') === 'Schiefer' ? Block.SlateAshlar
      : p.configuration.get('Stein') === 'Basalt' ? Block.BasaltBricks : Block.GraniteAshlar
    spans.add(span)
    eyes.add(eye)
    stones.add(p.configuration.get('Stein'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const course = eyeCourse(span, () => 0)
    const station = eyeAt(span)
    expect(Number(p.configuration.get('AugeZ'))).toBe(station)
    expect(station).toBeLessThan(span)
    for (const step of course) {
      if (step.z === span && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
      expect(at(0, step.deck + 2, step.z)).toBe(Block.Air)
    }
    const deck = course.find(step => step.z === station)!.deck
    expect(at(2, deck + 1, station)).toBe(stone)
    expect(at(-2, deck + 1, station)).toBe(stone)
    if (eye === 'Rund') expect(at(0, deck + 3, station)).toBe(stone)
    if (eye === 'Oval') {
      expect(at(0, deck + 3, station)).toBe(Block.Air)
      expect(at(0, deck + 4, station)).toBe(stone)
    }
    if (eye === 'Schlitz') {
      expect(at(0, deck + 3, station)).toBe(stone)
      expect(at(1, deck + 3, station)).not.toBe(stone)
    }
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Diamond }))
    expect(at(-4, course[course.length - 1].deck + 1, 1)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([4, 6, 8]))
  expect(eyes.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
