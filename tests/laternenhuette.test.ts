import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import hut, { lanternBlock, lanternHalf } from '../src/world/prefabs/island/definitions/mountain/refuge/laternenhuette'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the lantern hut leaves the door and the room open', () => {
  const widths = new Set<number>()
  const lengths = new Set<number>()
  const lights = new Set<string | number | undefined>()
  const counts = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(hut, [4, 70, 8], seedHash(`Laternenhütte ${seed}`),
      prefabPalette('klippen', hut, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const w = lanternHalf(Number(p.configuration.get('Breite')))
    const l = lanternHalf(Number(p.configuration.get('Länge')))
    const light = String(p.configuration.get('Licht')) as 'Kupfer' | 'Papier' | 'Quarz'
    const count = p.configuration.get('Laternen')
    const lamp = lanternBlock(light)
    const left = 1 - w
    const right = w - 1
    widths.add(w)
    lengths.add(l)
    lights.add(light)
    counts.add(count)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1 - l; z <= l; z++) {
      if (z === l && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 7, 0)).toBe(lamp)
    if (count === 'Eine') expect(at(1, 7, 0)).not.toBe(lamp)
    if (count !== 'Eine') expect(at(1, 7, 0)).toBe(lamp)
    if (count === 'Fünf') expect(at(0, 7, 1)).toBe(lamp)
    if (count === 'Drei') expect(at(0, 7, 1)).not.toBe(lamp)
    expect(at(right, 1, l + 1)).toBe(lamp)
    if (count === 'Eine') expect(at(left, 1, l + 1)).not.toBe(lamp)
    if (count !== 'Eine') {
      expect(at(left, 1, l + 1)).toBe(lamp)
      expect(at(left, 2, 0)).toBe(lamp)
    }
    if (count === 'Fünf') expect(at(left, 2, 1 - l)).toBe(lamp)
    if (count === 'Drei') expect(at(left, 2, 1 - l)).not.toBe(lamp)
    expect(at(right, 2, 1)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.CopperIngot }))
  }
  expect(widths).toEqual(new Set([2, 3]))
  expect(lengths).toEqual(new Set([2, 3]))
  expect(lights.size).toBe(3)
  expect(counts.size).toBe(3)
  expect(seals.size).toBe(2)
})
