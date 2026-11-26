import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import watch, { signalBlock, watchHalf, watchRise } from '../src/world/prefabs/island/definitions/mountain/refuge/hochwacht'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the high watch leaves the door and the room open', () => {
  const widths = new Set<number>()
  const lengths = new Set<number>()
  const masts = new Set<string | number | undefined>()
  const signals = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(watch, [4, 70, 8], seedHash(`Hochwacht ${seed}`),
      prefabPalette('klippen', watch, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const w = watchHalf(Number(p.configuration.get('Breite')))
    const l = watchHalf(Number(p.configuration.get('Länge')))
    const mast = String(p.configuration.get('Mast')) as 'Niedrig' | 'Mittel' | 'Hoch'
    const signalName = String(p.configuration.get('Signal')) as 'Fahne' | 'Feuer' | 'Linse'
    const signal = signalBlock(signalName)
    const rise = watchRise(mast)
    widths.add(w)
    lengths.add(l)
    masts.add(mast)
    signals.add(signalName)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1 - l; z <= l; z++) {
      if (z === l && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(w, rise, l + 1)).toBe(Block.GraniteAshlar)
    expect(at(w, rise + 1, l + 1)).toBe(signal)
    if (mast !== 'Hoch') expect(at(w, 9, l + 1)).not.toBe(signal)
    expect(at(1 - w, 1, 0)).toBe(Block.SurveyStone)
    expect(at(w - 1, 2, 1)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.TitaniumIngot }))
  }
  expect(widths).toEqual(new Set([2, 3]))
  expect(lengths).toEqual(new Set([2, 3]))
  expect(masts.size).toBe(3)
  expect(signals.size).toBe(3)
  expect(seals.size).toBe(2)
})
