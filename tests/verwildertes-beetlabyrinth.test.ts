import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import garden from '../src/world/prefabs/island/definitions/field/garden/verwildertes-beetlabyrinth'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

/** The passage sits inside the hedge, never on the wall. */
function gapX(pattern: string | number | undefined, level: number, half: number) {
  if (pattern === 'Links') return 1 - half
  if (pattern === 'Rechts') return half - 1
  if (pattern === 'Mitte') return 0
  return level % 2 === 0 ? half - 1 : 1 - half
}

test('the overgrown bed maze keeps a passage and varies the hedges, the find and the gate', () => {
  const forms = new Set<string | number | undefined>()
  const ways = new Set<string | number | undefined>()
  const ages = new Set<string | number | undefined>()
  const conditions = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  const cuts = new Set<string | number | undefined>()
  const rooms = new Set<number>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(garden, [12, 64, -20], seedHash(`Beetlabyrinth ${seed}`),
      prefabPalette('temperate', garden, seed), () => 60, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const half = Number(p.configuration.get('Halb'))
    const count = Number(p.configuration.get('Hecken'))
    const way = p.configuration.get('Gang')
    const doorX = Number(p.configuration.get('TürX'))
    const doorY = Number(p.configuration.get('TürY'))
    const doorZ = Number(p.configuration.get('TürZ'))
    const chestX = Number(p.configuration.get('KistenX'))
    const chestY = Number(p.configuration.get('KistenY'))
    const chestZ = Number(p.configuration.get('KistenZ'))
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    const form = p.configuration.get('Hof')
    forms.add(form)
    ways.add(way)
    ages.add(p.configuration.get('Baualter'))
    conditions.add(p.configuration.get('Erhaltung'))
    seals.add(p.configuration.get('Verschluss'))
    cuts.add(p.configuration.get('Zuschnitt'))
    rooms.add(count)
    expect(p.accessPoints.length).toBeGreaterThan(0)
    expect(at(0, 1, 5)).toBe(Block.Air)
    expect(at(0, 2, 5)).toBe(Block.Air)
    for (let level = 0; level < count; level++) {
      const z = 4 - 2 * level
      const gap = gapX(way, level, half)
      const floor = at(gap, 1, z)
      if (sealed && gap === doorX && z === doorZ) {
        expect(floor).toBeGreaterThanOrEqual(Block.OakGate)
        expect(floor).toBeLessThan(Block.OakGate + 4)
      } else expect(floor).toBe(Block.Air)
      expect(at(gap, 2, z)).toBe(Block.Air)
      expect(at(gap, 1, z + 1)).toBe(Block.Air)
    }
    const hedge = form === 'Dorn' ? Block.CinderThorn : Block.OliveLeaves
    if (form !== 'Bruch') expect(at(-1, 1, 4)).toBe(hedge)
    else expect(at(-1, 1, 2)).toBe(Block.Air)
    if (sealed) {
      const gate = at(doorX, doorY, doorZ)
      expect(gate).toBeGreaterThanOrEqual(Block.OakGate)
      expect(gate).toBeLessThan(Block.OakGate + 4)
    }
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Axe }))
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Block.CeramicJug }))
    expect(at(chestX, chestY, chestZ)).toBe(Block.Chest)
    expect(at(chestX, chestY + 1, chestZ) ?? Block.Air).toBe(Block.Air)
    expect(at(1, 1, 4)).toBe(Block.GlowMoss)
    if (p.configuration.get('Baualter') === 'Junger Putz' && p.configuration.get('Erhaltung') === 'Gepflegt') {
      expect(at(half, 2, 0)).toBe(Block.Limestone)
    }
    if (p.configuration.get('Erhaltung') !== 'Gepflegt') expect(at(half, 1, 2)).toBe(Block.MossCobble)
    expect(p.configuration.get('Räume')).toBe(count)
    expect([3, 4]).toContain(count)
  }
  expect(forms.size).toBe(3)
  expect(ways.size).toBe(4)
  expect(ages.size).toBe(2)
  expect(conditions.size).toBe(3)
  expect(seals.size).toBe(2)
  expect(cuts.size).toBe(2)
  expect(rooms).toEqual(new Set([3, 4]))
})
