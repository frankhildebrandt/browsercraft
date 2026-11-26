import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import mine, { buryLength } from '../src/world/prefabs/island/definitions/mountain/mine/verschuettete-silbergrube'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the buried silver mine keeps a lane through the collapse', () => {
  const depths = new Set<string | number | undefined>()
  const burials = new Set<string | number | undefined>()
  const veins = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(mine, [4, 70, 8], seedHash(`Silbergrube ${seed}`),
      prefabPalette('klippen', mine, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const depth = String(p.configuration.get('Tiefe')) as 'Kurz' | 'Mittel'
    const burial = String(p.configuration.get('Verschüttung')) as 'Rand' | 'Halb' | 'Stirn'
    const vein = String(p.configuration.get('Silber')) as 'Ader' | 'Nest' | 'Spiegel'
    const l = buryLength(depth)
    depths.add(depth)
    burials.add(burial)
    veins.add(vein)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1 - l; z <= l; z++) {
      if (z === l && p.configuration.get('Verschluss') === 'Brettertor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 3, 0)).toBe(p.palette.stone)
    expect(at(0, 2, -l)).toBe(Block.SilverOre)
    if (vein === 'Ader') expect(at(-1, 2, -l)).not.toBe(Block.SilverOre)
    else expect(at(-1, 2, -l)).toBe(Block.SilverOre)
    if (vein === 'Spiegel') expect(at(1, 2, -l)).toBe(Block.SilverOre)
    if (depth !== 'Mittel') expect(at(0, 2, -4)).not.toBe(Block.SilverOre)
    expect(at(3, 1, l)).toBe(Block.MossCobble)
    expect(at(4, 1, l)).toBe(Block.SilverOre)
    if (vein === 'Spiegel') expect(at(4, 2, l)).toBe(Block.SilverOre)
    if (burial === 'Rand') expect(at(-1, 1, 0)).toBe(Block.Air)
    else expect(at(-1, 1, 0)).toBe(Block.StoneHalf)
    if (burial === 'Stirn') {
      expect(at(3, 2, l)).toBe(Block.MossCobble)
      if (vein === 'Ader') expect(at(1, 1, -l)).toBe(Block.MossCobble)
    } else expect(at(3, 2, l)).not.toBe(Block.MossCobble)
    expect(at(1, 2, 1)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.SilverIngot }))
  }
  expect(depths.size).toBe(2)
  expect(burials.size).toBe(3)
  expect(veins.size).toBe(3)
  expect(seals.size).toBe(2)
})
