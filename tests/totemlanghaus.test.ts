import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import hall, { hallHalf, hallShingle } from '../src/world/prefabs/island/definitions/field/court/totemlanghaus'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the totem longhouse keeps a hall walk, painted poles and a hearth cache', () => {
  const sizes = new Set<string>()
  const paints = new Set<string>()
  const roofs = new Set<string>()
  const seals = new Set<string>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(hall, [4, 70, 8], seedHash(`Totemlanghaus ${seed}`),
      prefabPalette('steppe', hall, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const size = String(p.configuration.get('Größe')) as 'Klein' | 'Gross'
    const roof = String(p.configuration.get('Dach')) as 'Holz' | 'Schiefer'
    const w = hallHalf(size)
    sizes.add(size)
    paints.add(String(p.configuration.get('Pfähle')))
    roofs.add(roof)
    seals.add(String(p.configuration.get('Verschluss')))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 1; z <= 5; z++) expect(at(0, 1, z)).toBe(Block.Air)
    expect(at(0, 4, 2)).toBe(hallShingle(roof, false) + 2)
    expect(at(0, 4 + w, 2)).toBe(hallShingle(roof, true))
    expect(at(w + 2, 7, 5)).toBe(Block.RootTotem)
    expect(at(w + 2, 2, 5)).toBe(p.configuration.get('Pfähle') === 'Bemalt' ? Block.FlemishBrick : Block.Log)
    expect(at(w + 2, 3, 5)).toBe(Block.Log)
    expect(at(w + 1, 7, 5)).toBe(Block.GlowMoss)
    expect(at(-1, 1, 2)).toBe(Block.Campfire)
    if (p.configuration.get('Verschluss') === 'Eichentor') expect(at(0, 1, 0)).toBe(Block.OakGate + (seed % 4) % 2)
    else expect(at(0, 1, 0)).toBe(Block.Air)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.CinderPods }))
  }
  expect(sizes.size).toBe(2)
  expect(paints.size).toBe(2)
  expect(roofs.size).toBe(2)
  expect(seals.size).toBe(2)
})
