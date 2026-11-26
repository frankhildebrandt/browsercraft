import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import obelisk, { obeliskCourse, obeliskRise } from '../src/world/prefabs/island/definitions/mountain/summit-marker/wolkenobelisk'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the cloud obelisk stands beside an open ridge path', () => {
  const spans = new Set<number>()
  const tips = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(obelisk, [4, 70, 8], seedHash(`Wolkenobelisk ${seed}`),
      prefabPalette('klippen', obelisk, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = Number(p.configuration.get('Hoflänge'))
    const tip = String(p.configuration.get('Spitze')) as 'Stumpf' | 'Nadel' | 'Wolke'
    const stone = p.configuration.get('Stein') === 'Schiefer' ? Block.SlateAshlar
      : p.configuration.get('Stein') === 'Granit' ? Block.GraniteAshlar : Block.MarbleTiles
    const rise = obeliskRise(tip)
    spans.add(span)
    tips.add(tip)
    stones.add(p.configuration.get('Stein'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    expect(Number(p.configuration.get('Schaft'))).toBe(rise)
    const course = obeliskCourse(span, () => 0)
    for (const step of course) {
      if (step.z === span && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
      expect(at(0, step.deck, step.z)).toBe(stone)
    }
    const deck = course[course.length - 1].deck
    expect(at(0, deck + 1, 0)).toBe(Block.Air)
    expect(at(2, deck + 1, 0)).toBe(stone)
    expect(at(3, deck + 1, 0)).toBe(stone)
    expect(at(2, deck + rise, 0)).toBe(stone)
    expect(at(3, deck + rise, 0)).not.toBe(stone)
    if (tip === 'Wolke') expect(at(2, deck + rise + 1, 0)).toBe(Block.Snow)
    if (tip === 'Nadel') expect(at(2, deck + rise + 1, 0)).toBe(stone)
    if (tip === 'Stumpf') expect(at(2, deck + rise + 1, 0)).toBe(Block.SurveyStone)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Sunprism }))
    expect(at(-4, deck + 1, 1)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([4, 6, 8]))
  expect(tips.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
