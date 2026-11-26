import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import adit, { aditHalf, aditLength, frameBlock, veinBlock, veinItem } from '../src/world/prefabs/island/definitions/mountain/mine/verlassener-stolleneingang'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the abandoned adit leaves the gallery open up to the vein', () => {
  const widths = new Set<string | number | undefined>()
  const depths = new Set<string | number | undefined>()
  const frames = new Set<string | number | undefined>()
  const veins = new Set<string | number | undefined>()
  const spoils = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 144; seed++) {
    const p = new IslandPrefab(adit, [4, 70, 8], seedHash(`Stolleneingang ${seed}`),
      prefabPalette('klippen', adit, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const span = String(p.configuration.get('Breite')) as 'Schmal' | 'Breit'
    const depth = String(p.configuration.get('Tiefe')) as 'Kurz' | 'Mittel' | 'Lang'
    const frame = String(p.configuration.get('Joch')) as 'Holz' | 'Bruchstein' | 'Granit'
    const vein = String(p.configuration.get('Ader')) as 'Eisen' | 'Kupfer' | 'Zinn'
    const spoil = String(p.configuration.get('Halde'))
    const w = aditHalf(span)
    const l = aditLength(depth)
    const joch = frameBlock(frame, p.palette.stone, p.palette.beam)
    const ore = veinBlock(vein)
    widths.add(span)
    depths.add(depth)
    frames.add(frame)
    veins.add(vein)
    spoils.add(spoil)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1 - l; z <= l; z++) {
      if (z === l && p.configuration.get('Verschluss') === 'Brettertor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 3, 0)).toBe(joch)
    expect(at(-2, 4, l + 1)).toBe(joch)
    expect(at(0, 2, -l)).toBe(ore)
    if (depth !== 'Lang') expect(at(0, 2, -5)).not.toBe(ore)
    expect(at(w, 2, 1)).toBe(p.palette.stone)
    if (span !== 'Breit') expect(at(3, 2, 1)).not.toBe(p.palette.stone)
    if (spoil === 'Keine') expect(at(w + 1, 1, l)).not.toBe(Block.MossCobble)
    else expect(at(w + 1, 1, l)).toBe(Block.MossCobble)
    if (spoil === 'Erz') expect(at(w + 1, 2, l)).toBe(ore)
    expect(at(w - 1, 2, 1)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: veinItem(vein) }))
  }
  expect(widths.size).toBe(2)
  expect(depths.size).toBe(3)
  expect(frames.size).toBe(3)
  expect(veins.size).toBe(3)
  expect(spoils.size).toBe(3)
  expect(seals.size).toBe(2)
})
