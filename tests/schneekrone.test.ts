import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import crown, { crownCells, crownCourse } from '../src/world/prefabs/island/definitions/mountain/summit-marker/schneekrone'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the snow crown leaves the ridge path open', () => {
  const spans = new Set<number>()
  const forms = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(crown, [4, 70, 8], seedHash(`Schneekrone ${seed}`),
      prefabPalette('klippen', crown, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = Number(p.configuration.get('Hoflänge'))
    const form = String(p.configuration.get('Form')) as 'Ring' | 'Halbmond' | 'Spitze'
    const stone = p.configuration.get('Stein') === 'Schiefer' ? Block.SlateAshlar
      : p.configuration.get('Stein') === 'Bruchstein' ? Block.MossCobble : Block.GraniteAshlar
    spans.add(span)
    forms.add(form)
    stones.add(p.configuration.get('Stein'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    const course = crownCourse(span, () => 0)
    for (const step of course) {
      if (step.z === span && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, step.deck + 1, step.z)).toBe(Block.Air)
      expect(at(0, step.deck, step.z)).toBe(stone)
    }
    const deck = course[course.length - 1].deck
    const cells = crownCells(form)
    expect(cells.every(cell => cell.z < 0 || Math.abs(cell.x) >= 2)).toBe(true)
    for (const cell of cells) {
      expect(at(cell.x, deck + cell.high, cell.z)).toBe(stone)
      expect(at(cell.x, deck + cell.high + 1, cell.z)).toBe(Block.Snow)
    }
    if (form === 'Halbmond') expect(at(0, deck + 1, -1)).not.toBe(stone)
    if (form === 'Spitze') expect(at(2, deck + 4, 0)).toBe(stone)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.FrostSloes }))
    expect(at(-4, deck + 1, 1)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([4, 6, 8]))
  expect(forms.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(seals.size).toBe(2)
})
