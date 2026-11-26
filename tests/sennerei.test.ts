import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import dairy, { dairyHalf } from '../src/world/prefabs/island/definitions/mountain/refuge/sennerei'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the dairy leaves the door and the room open', () => {
  const widths = new Set<number>()
  const lengths = new Set<number>()
  const roofs = new Set<string | number | undefined>()
  const kettles = new Set<string | number | undefined>()
  const shelves = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(dairy, [4, 70, 8], seedHash(`Sennerei ${seed}`),
      prefabPalette('klippen', dairy, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const w = dairyHalf(Number(p.configuration.get('Breite')))
    const l = dairyHalf(Number(p.configuration.get('Länge')))
    const kettle = p.configuration.get('Kessel')
    const shelf = p.configuration.get('Regale')
    const left = 1 - w
    const right = w - 1
    widths.add(w)
    lengths.add(l)
    roofs.add(p.configuration.get('Dach'))
    kettles.add(kettle)
    shelves.add(shelf)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1 - l; z <= l; z++) {
      if (z === l && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(left, 1, 0)).toBe(Block.CeramicJug)
    if (kettle === 'Keiner') expect(at(right, 1, 1 - l)).toBe(Block.Air)
    if (kettle === 'Einer') {
      expect(at(right, 1, 1 - l)).toBe(Block.Campfire)
      expect(at(left, 1, 1 - l)).toBe(Block.CeramicJug)
    }
    if (kettle === 'Zwei') {
      expect(at(right, 1, 1 - l)).toBe(Block.Campfire)
      expect(at(left, 1, 1 - l)).toBe(Block.Campfire)
    }
    if (shelf === 'Fünf') expect(at(left, 2, 0)).toBe(Block.CeramicJug)
    if (shelf === 'Drei') expect(at(left, 2, 0)).not.toBe(Block.CeramicJug)
    expect(at(right, 2, 1)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.GreyBarley }))
  }
  expect(widths).toEqual(new Set([2, 3]))
  expect(lengths).toEqual(new Set([2, 3]))
  expect(roofs.size).toBe(3)
  expect(kettles.size).toBe(3)
  expect(shelves.size).toBe(2)
  expect(seals.size).toBe(2)
})
