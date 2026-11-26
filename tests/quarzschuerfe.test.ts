import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import cut, { cutHalf, cutLength, propBlock } from '../src/world/prefabs/island/definitions/mountain/mine/quarzschuerfe'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the quartz working stays open to the sky up to the vein', () => {
  const widths = new Set<string | number | undefined>()
  const depths = new Set<string | number | undefined>()
  const veins = new Set<string | number | undefined>()
  const props = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 144; seed++) {
    const p = new IslandPrefab(cut, [4, 70, 8], seedHash(`Quarzschürfe ${seed}`),
      prefabPalette('klippen', cut, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = String(p.configuration.get('Breite')) as 'Schmal' | 'Breit'
    const depth = String(p.configuration.get('Tiefe')) as 'Kurz' | 'Mittel' | 'Lang'
    const vein = String(p.configuration.get('Ader')) as 'Wenig' | 'Band' | 'Wand'
    const prop = String(p.configuration.get('Stütze')) as 'Keine' | 'Holz' | 'Stein'
    const w = cutHalf(span)
    const l = cutLength(depth)
    widths.add(span)
    depths.add(depth)
    veins.add(vein)
    props.add(prop)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1 - l; z <= l; z++) {
      if (z === l && p.configuration.get('Verschluss') === 'Brettertor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
      expect(at(0, 4, z)).not.toBe(p.palette.stone)
    }
    expect(at(0, 2, -l)).toBe(Block.Quartz)
    if (vein === 'Wenig') expect(at(-1, 2, -l)).toBe(p.palette.stone)
    else expect(at(-1, 2, -l)).toBe(Block.Quartz)
    if (vein === 'Wand') expect(at(0, 1, -l)).toBe(Block.Quartz)
    else expect(at(0, 1, -l)).toBe(p.palette.stone)
    if (depth !== 'Lang') expect(at(0, 2, -5)).not.toBe(Block.Quartz)
    expect(at(w, 2, 1)).toBe(p.palette.stone)
    if (span !== 'Breit') expect(at(3, 2, 1)).not.toBe(p.palette.stone)
    expect(at(1 - w, 1, 0)).toBe(propBlock(prop, p.palette.stone, p.palette.beam))
    if (vein === 'Wenig') expect(at(w + 1, 1, l)).not.toBe(Block.Quartz)
    else expect(at(w + 1, 1, l)).toBe(Block.Quartz)
    expect(at(w - 1, 2, 1)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Crystal }))
  }
  expect(widths.size).toBe(2)
  expect(depths.size).toBe(3)
  expect(veins.size).toBe(3)
  expect(props.size).toBe(3)
  expect(seals.size).toBe(2)
})
