import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import shelter, { shelterHalf } from '../src/world/prefabs/island/definitions/mountain/refuge/schieferunterstand'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the slate shelter leaves the door and the room open', () => {
  const widths = new Set<number>()
  const lengths = new Set<number>()
  const roofs = new Set<string | number | undefined>()
  const screens = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 80; seed++) {
    const p = new IslandPrefab(shelter, [4, 70, 8], seedHash(`Schieferunterstand ${seed}`),
      prefabPalette('klippen', shelter, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const w = shelterHalf(Number(p.configuration.get('Breite')))
    const l = shelterHalf(Number(p.configuration.get('Länge')))
    const screen = p.configuration.get('Blende')
    widths.add(w)
    lengths.add(l)
    roofs.add(p.configuration.get('Dach'))
    screens.add(screen)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1 - l; z <= l; z++) {
      if (z === l && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    if (screen === 'Links') expect(at(-1, 1, l)).toBe(Block.SlateAshlar)
    if (screen === 'Rechts') expect(at(1, 1, l)).toBe(Block.SlateAshlar)
    if (screen === 'Offen') expect(at(1, 1, l)).not.toBe(Block.SlateAshlar)
    expect(at(w - 1, 1, l + 1)).toBe(Block.CopperLantern)
    expect(at(1 - w, 2, 0)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.SlopePlums }))
  }
  expect(widths).toEqual(new Set([2, 3]))
  expect(lengths).toEqual(new Set([2, 3]))
  expect(roofs.size).toBe(3)
  expect(screens.size).toBe(3)
  expect(seals.size).toBe(2)
})
