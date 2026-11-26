import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import remnant, { remnantCells } from '../src/world/prefabs/island/definitions/forest/woodland-ruin/mauerrest-im-unterholz'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the wall remnant leaves the undergrowth path open', () => {
  const lengths = new Set<number>()
  const rests = new Set<string | number | undefined>()
  const heights = new Set<string | number | undefined>()
  const growths = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(remnant, [4, 70, 8], seedHash(`Mauerrest ${seed}`),
      prefabPalette('temperate', remnant, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const l = Number(p.configuration.get('Hoflänge'))
    const rest = String(p.configuration.get('Rest')) as 'Stück' | 'Beidseitig' | 'Winkel'
    const high = p.configuration.get('Höhe') === 'Hoch'
    lengths.add(l)
    rests.add(rest)
    heights.add(p.configuration.get('Höhe'))
    growths.add(p.configuration.get('Bewuchs'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -l; z <= l; z++) {
      if (z === l && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    const cells = remnantCells(l, rest, high)
    expect(cells.every(cell => Math.abs(cell.x) >= 2)).toBe(true)
    expect(at(2, 1, 0)).toBe(Block.MossCobble)
    if (high) expect(at(2, 2, 0)).toBe(Block.MossCobble)
    else expect(at(2, 2, 0)).not.toBe(Block.MossCobble)
    if (rest === 'Beidseitig' || rest === 'Winkel') expect(at(-2, 1, 0)).toBe(Block.MossCobble)
    if (rest === 'Stück') expect(at(-2, 1, 0)).not.toBe(Block.MossCobble)
    if (rest === 'Winkel') expect(at(3, 1, 0)).toBe(Block.MossCobble)
    const coat = p.configuration.get('Bewuchs') === 'Farn' ? Block.BogFern
      : p.configuration.get('Bewuchs') === 'Wurzel' ? Block.RootWicker : Block.GlowMoss
    expect(at(2, high ? 3 : 2, 0)).toBe(coat)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.ThornPear }))
    expect(at(4, 1, 1)).toBe(Block.GlowMoss)
  }
  expect(lengths).toEqual(new Set([2, 3, 4]))
  expect(rests.size).toBe(3)
  expect(heights.size).toBe(2)
  expect(growths.size).toBe(3)
  expect(seals.size).toBe(2)
})
