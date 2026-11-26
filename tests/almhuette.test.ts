import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import hut, { hutHalf } from '../src/world/prefabs/island/definitions/mountain/refuge/kleine-almhuette'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the alpine hut leaves the door and the room open', () => {
  const widths = new Set<number>()
  const lengths = new Set<number>()
  const roofs = new Set<string | number | undefined>()
  const hearths = new Set<string | number | undefined>()
  const porches = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(hut, [4, 70, 8], seedHash(`Kleine Almhütte ${seed}`),
      prefabPalette('klippen', hut, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const w = hutHalf(Number(p.configuration.get('Breite')))
    const l = hutHalf(Number(p.configuration.get('Länge')))
    const hearth = p.configuration.get('Herd')
    const porch = p.configuration.get('Vordach')
    widths.add(w)
    lengths.add(l)
    roofs.add(p.configuration.get('Dach'))
    hearths.add(hearth)
    porches.add(porch)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1 - l; z <= l; z++) {
      if (z === l && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    if (hearth === 'Ecke') expect(at(1 - w, 1, 1 - l)).toBe(Block.Campfire)
    if (hearth === 'Ohne') expect(at(1 - w, 1, 1 - l)).toBe(Block.WoodenSeat)
    if (porch === 'Balken') expect(at(w, 2, l + 1)).toBe(Block.Boards)
    if (porch === 'Ohne') expect(at(w, 2, l + 1)).not.toBe(Block.Boards)
    expect(at(w - 1, 1, 1)).toBe(Block.HayBale)
    expect(at(w - 1, 2, 1)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.AmberApricots }))
  }
  expect(widths).toEqual(new Set([2, 3]))
  expect(lengths).toEqual(new Set([2, 3]))
  expect(roofs.size).toBe(3)
  expect(hearths.size).toBe(2)
  expect(porches.size).toBe(2)
  expect(seals.size).toBe(2)
})
