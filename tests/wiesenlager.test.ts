import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import camp, { campCloth } from '../src/world/prefabs/island/definitions/field/court/wiesenlager'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the meadow camp keeps a path between the tent, the wagon and a grain cache', () => {
  const cloths = new Set<string>()
  const covers = new Set<string>()
  const hearths = new Set<string>()
  const seals = new Set<string>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(camp, [4, 70, 8], seedHash(`Wiesenlager ${seed}`),
      prefabPalette('steppe', camp, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const cloth = campCloth(String(p.configuration.get('Plane')) as 'Leinen' | 'Ocker')
    cloths.add(String(p.configuration.get('Plane')))
    covers.add(String(p.configuration.get('Wagen')))
    hearths.add(String(p.configuration.get('Feuerstelle')))
    seals.add(String(p.configuration.get('Verschluss')))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -2; z <= 4; z++) expect(at(0, 1, z)).toBe(Block.Air)
    expect(at(-4, 3, 0)).toBe(cloth)
    expect(at(4, 2, 0)).toBe(p.configuration.get('Wagen') === 'Planwagen' ? cloth : undefined)
    expect(at(2, 1, -2)).toBe(p.configuration.get('Feuerstelle') === 'Feuer' ? Block.Campfire : Block.PaperLantern)
    expect(at(-6, 2, 0)).toBe(Block.GlowMoss)
    if (p.configuration.get('Verschluss') === 'Eichentor') expect(at(0, 1, -3)).toBe(Block.OakGate + (seed % 4) % 2)
    else expect(at(0, 1, -3)).toBe(Block.Air)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Windgrain }))
  }
  expect(cloths.size).toBe(2)
  expect(covers.size).toBe(2)
  expect(hearths.size).toBe(2)
  expect(seals.size).toBe(2)
})
