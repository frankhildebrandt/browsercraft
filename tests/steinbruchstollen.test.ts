import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import quarry, { quarryBlock, quarryHalf, quarryLength } from '../src/world/prefabs/island/definitions/mountain/mine/steinbruchstollen'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the quarry gallery leaves the dressing floor open', () => {
  const widths = new Set<string | number | undefined>()
  const depths = new Set<string | number | undefined>()
  const stones = new Set<string | number | undefined>()
  const cuts = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(quarry, [4, 70, 8], seedHash(`Steinbruch ${seed}`),
      prefabPalette('klippen', quarry, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = String(p.configuration.get('Breite')) as 'Schmal' | 'Breit'
    const depth = String(p.configuration.get('Tiefe')) as 'Kurz' | 'Mittel'
    const rock = String(p.configuration.get('Stein')) as 'Granit' | 'Basalt' | 'Schiefer'
    const cut = String(p.configuration.get('Schnitt')) as 'Grob' | 'Glatt' | 'Quader'
    const w = quarryHalf(span)
    const l = quarryLength(depth)
    const dressed = quarryBlock(rock)
    widths.add(span)
    depths.add(depth)
    stones.add(rock)
    cuts.add(cut)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1 - l; z <= l; z++) {
      if (z === l && p.configuration.get('Verschluss') === 'Brettertor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 2, -l)).toBe(cut === 'Grob' ? p.palette.stone : dressed)
    if (cut === 'Quader') expect(at(0, 1, -l)).toBe(dressed)
    else expect(at(0, 1, -l)).toBe(p.palette.stone)
    expect(at(w + 1, 1, l)).toBe(dressed)
    if (cut === 'Quader') expect(at(w + 1, 2, l)).toBe(dressed)
    else expect(at(w + 1, 2, l)).not.toBe(dressed)
    expect(at(w, 2, 1)).toBe(p.palette.stone)
    if (span !== 'Breit') expect(at(3, 2, 1)).not.toBe(p.palette.stone)
    expect(at(w - 1, 2, 1)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.IronPick }))
  }
  expect(widths.size).toBe(2)
  expect(depths.size).toBe(2)
  expect(stones.size).toBe(3)
  expect(cuts.size).toBe(3)
  expect(seals.size).toBe(2)
})
