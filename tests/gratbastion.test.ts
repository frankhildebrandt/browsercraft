import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import bastion, { bastionHalf, bastionStone } from '../src/world/prefabs/island/definitions/mountain/refuge/gratbastion'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the ridge bastion leaves the door and the room open', () => {
  const widths = new Set<number>()
  const lengths = new Set<number>()
  const stones = new Set<string | number | undefined>()
  const merlons = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(bastion, [4, 70, 8], seedHash(`Gratbastion ${seed}`),
      prefabPalette('klippen', bastion, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const w = bastionHalf(Number(p.configuration.get('Breite')))
    const l = bastionHalf(Number(p.configuration.get('Länge')))
    const stoneName = String(p.configuration.get('Mauer')) as 'Granit' | 'Basalt' | 'Schiefer'
    const merlon = p.configuration.get('Zinnen')
    const stone = bastionStone(stoneName)
    widths.add(w)
    lengths.add(l)
    stones.add(stoneName)
    merlons.add(merlon)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1 - l; z <= l; z++) {
      if (z === l && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    if (merlon === 'Keine') expect(at(w, 6, l + 1)).not.toBe(stone)
    if (merlon === 'Niedrig') {
      expect(at(w, 6, l + 1)).toBe(stone)
      expect(at(w, 7, l + 1)).not.toBe(stone)
    }
    if (merlon === 'Hoch') expect(at(w, 7, l + 1)).toBe(stone)
    expect(at(1 - w, 1, 0)).toBe(Block.StoneFence)
    expect(at(w - 1, 2, 1)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.IronIngot }))
  }
  expect(widths).toEqual(new Set([2, 3]))
  expect(lengths).toEqual(new Set([2, 3]))
  expect(stones.size).toBe(3)
  expect(merlons.size).toBe(3)
  expect(seals.size).toBe(2)
})
