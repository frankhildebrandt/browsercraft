import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import orchard from '../src/world/prefabs/island/definitions/forest/grove/verwilderter-obsthof'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the orchard keeps the walk clear of trunks', () => {
  const spans = new Set<number>()
  const fruits = new Set<string | number | undefined>()
  const stands = new Set<string | number | undefined>()
  const crowns = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 200; seed++) {
    const p = new IslandPrefab(orchard, [12, 70, -20], seedHash(`Obsthof ${seed}`),
      prefabPalette('temperate', orchard, seed), () => 62, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const end = Number(p.configuration.get('Hoflänge'))
    spans.add(end * 2 + 1)
    fruits.add(p.configuration.get('Obst'))
    stands.add(p.configuration.get('Stand'))
    crowns.add(p.configuration.get('Krone'))
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -end; z <= end; z++) {
      expect(at(0, 0, z)).toBe(Block.SpringLoam)
      if (z === 0 && p.configuration.get('Verschluss') === 'Eichentor') {
        const oak = at(0, 1, 0) ?? Block.Air
        expect(oak).toBeGreaterThanOrEqual(Block.OakGate)
        expect(oak).toBeLessThan(Block.OakGate + 4)
      } else expect(at(0, 1, z)).toBe(Block.Air)
    }
    const stand = p.configuration.get('Stand')
    const trunkZ = stand === 'Lichtung' ? -end + 1 : 2
    expect(at(2, 2, trunkZ)).toBe(Block.Log)
    if (stand === 'Einseitig') expect(at(-2, 2, trunkZ) ?? Block.Air).toBe(Block.Air)
    if (stand === 'Lichtung') expect(at(2, 2, 0) ?? Block.Air).toBe(Block.Air)
    const crown = p.configuration.get('Krone')
    const leaves = crown === 'Herbst' ? Block.AutumnLeaves : Block.Leaves
    if (crown === 'Kahl') expect(at(2, 3, trunkZ) ?? Block.Air).toBe(Block.Air)
    else expect(at(2, 3, trunkZ)).toBe(leaves)
    const fruit = p.configuration.get('Obst')
    if (crown !== 'Kahl' && fruit === 'Pflaumen') expect(at(3, 1, trunkZ)).toBe(Block.SlopePlumBush)
    if (crown !== 'Kahl' && fruit === 'Dornbirnen') expect(at(3, 1, trunkZ)).toBe(Block.MistBerryBramble)
    if (fruit === 'Aprikosen') expect(at(3, 1, trunkZ) ?? Block.Air).toBe(Block.Air)
    const item = fruit === 'Pflaumen' ? Item.SlopePlums : fruit === 'Dornbirnen' ? Item.ThornPear : Item.AmberApricots
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: item }))
    expect(at(5, 1, 2)).toBe(Block.GlowMoss)
  }
  expect(spans).toEqual(new Set([7, 9, 11]))
  expect(fruits.size).toBe(3)
  expect(stands.size).toBe(3)
  expect(crowns.size).toBe(3)
  expect(seals.size).toBe(2)
})
