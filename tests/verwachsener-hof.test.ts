import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import court, { courtBeds } from '../src/world/prefabs/island/definitions/forest/woodland-ruin/verwachsener-hof'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the overgrown court keeps the aisle clear', () => {
  const lengths = new Set<number>()
  const beds = new Set<string | number | undefined>()
  const walls = new Set<string | number | undefined>()
  const growths = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 120; seed++) {
    const p = new IslandPrefab(court, [4, 70, 8], seedHash(`Hof ${seed}`),
      prefabPalette('temperate', court, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const l = Number(p.configuration.get('Hoflänge'))
    const bed = String(p.configuration.get('Beete')) as 'Eine Seite' | 'Beide' | 'Ecken'
    const wall = String(p.configuration.get('Einfassung'))
    const high = wall === 'Hoch' ? 2 : wall === 'Niedrig' ? 1 : 0
    lengths.add(l)
    beds.add(bed)
    walls.add(wall)
    growths.add(p.configuration.get('Bewuchs'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -l; z <= l; z++) {
      if (z === l && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    const cells = courtBeds(l, bed)
    expect(cells.every(cell => Math.abs(cell.x) >= 2)).toBe(true)
    const coat = p.configuration.get('Bewuchs') === 'Farn' ? Block.BogFern
      : p.configuration.get('Bewuchs') === 'Wurzel' ? Block.RootWicker : Block.GlowMoss
    for (const cell of cells) {
      if (high) expect(at(cell.x, high, cell.z)).toBe(Block.MossCobble)
      expect(at(cell.x, high + 1, cell.z)).toBe(coat)
    }
    if (bed === 'Eine Seite') expect(at(-2, 1, 0)).not.toBe(Block.MossCobble)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Dewcaps }))
    expect(at(4, 1, 1)).toBe(Block.GlowMoss)
  }
  expect(lengths).toEqual(new Set([2, 3, 4]))
  expect(beds.size).toBe(3)
  expect(walls.size).toBe(3)
  expect(growths.size).toBe(3)
  expect(seals.size).toBe(2)
})
