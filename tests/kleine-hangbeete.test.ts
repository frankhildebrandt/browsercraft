import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import garden from '../src/world/prefabs/island/definitions/field/garden/kleine-hangbeete'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

/** Mirror the terrace stair so the test walks the same cells the builder clears. */
function stairSide(climb: string | number | undefined, level: number) {
  if (climb === 'Links') return -1
  if (climb === 'Rechts') return 1
  return level % 2 === 0 ? 1 : -1
}

test('the hillside beds keep a stair and vary terraces, age and wear', () => {
  const levels = new Set<number>()
  const climbs = new Set<string | number | undefined>()
  const keeps = new Set<string | number | undefined>()
  const ages = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  const cuts = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(garden, [12, 64, -20], seedHash(`Kleine Hangbeete ${seed}`),
      prefabPalette('temperate', garden, seed), () => 60, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const count = Number(p.configuration.get('Ebenen'))
    const w = Number(p.configuration.get('Halb'))
    const doorX = Number(p.configuration.get('TürX'))
    const doorY = Number(p.configuration.get('TürY'))
    const doorZ = Number(p.configuration.get('TürZ'))
    const chestX = Number(p.configuration.get('KistenX'))
    const chestY = Number(p.configuration.get('KistenY'))
    const chestZ = Number(p.configuration.get('KistenZ'))
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    levels.add(count)
    climbs.add(p.configuration.get('Treppe'))
    keeps.add(p.configuration.get('Fund'))
    ages.add(p.configuration.get('Baualter'))
    conditions.add(p.configuration.get('Erhaltung'))
    seals.add(p.configuration.get('Verschluss'))
    cuts.add(p.configuration.get('Zuschnitt'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let level = 0; level < count; level++) {
      const edge = 2 - 3 * level
      const path = stairSide(p.configuration.get('Treppe'), level) * (w - 1)
      for (let x = 1 - w; x < w; x++) expect(at(x, level + 1, edge)).toBe(Block.Air)
      for (let z = edge - 1; z <= edge; z++) {
        const floor = at(path, level + 1, z)
        if (sealed && path === doorX && level + 1 === doorY && z === doorZ) {
          expect(floor).toBeGreaterThanOrEqual(Block.OakGate)
          expect(floor).toBeLessThan(Block.OakGate + 4)
        } else expect(floor).toBe(Block.Air)
        expect(at(path, level + 2, z)).toBe(Block.Air)
      }
      if (level > 0) {
        const stair = at(path, level, edge + 1)
        expect(stair).toBeGreaterThanOrEqual(Block.StoneStairs)
        expect(stair).toBeLessThan(Block.StoneStairs + 4)
      }
    }
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Hoe }))
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Block.CeramicJug }))
    expect(at(chestX, chestY, chestZ)).toBe(Block.Chest)
    expect(at(chestX, chestY + 1, chestZ) ?? Block.Air).toBe(Block.Air)
    expect(at(0, 1, 1)).toBe(Block.GlowMoss)
    if (p.configuration.get('Baualter') === 'Junger Putz' && p.configuration.get('Erhaltung') !== 'Verwildert') {
      expect(at(w, 1, 0)).toBe(Block.Limestone)
    }
    if (p.configuration.get('Erhaltung') !== 'Gepflegt') expect(at(w, 1, 2)).toBe(Block.MossCobble)
    expect(p.configuration.get('Räume')).toBe(count)
  }
  expect(levels).toEqual(new Set([3, 4]))
  expect(climbs.size).toBe(3)
  expect(keeps.size).toBe(3)
  expect(ages.size).toBe(2)
  expect(conditions.size).toBe(3)
  expect(seals.size).toBe(2)
  expect(cuts.size).toBe(2)
})
