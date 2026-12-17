import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import arcade, { springStone, springZs } from '../src/world/prefabs/island/definitions/underwater/reef-arcade/quellarkade'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the spring arcade keeps a walk beside the basins and a glowfig cache', () => {
  const counts = new Set<number>()
  const stones = new Set<string>()
  const flows = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(arcade, [4, 70, 8], seedHash(`Quelle ${seed}`),
      prefabPalette('suedsee', arcade, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const count = Number(p.configuration.get('Quellen')) as 2 | 3 | 4
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Travertin' | 'Basalt'
    const flow = String(p.configuration.get('Fluss'))
    const stone = springStone(rock)
    const zs = springZs(count)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    counts.add(count)
    stones.add(rock)
    flows.add(flow)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const z of [-3, -2, -1, 0, 1, 2, 3, 4]) {
      expect(at(0, 1, z)).toBe(Block.Water)
      expect(at(0, 2, z)).toBe(Block.Water)
    }
    if (!sealed) expect(at(0, 1, -4)).toBe(Block.Water)
    expect(at(-2, 2, zs[0])).toBe(stone)
    expect(at(0, 4, zs[0])).toBe(Block.SlateRoof)
    if (flow === 'Nass') expect(at(2, 0, zs[0])).toBe(Block.Water)
    else expect(at(2, 0, zs[0])).toBe(Block.Sand)
    if (flow === 'Moosig') expect(at(2, 1, zs[0])).toBe(Block.GlowMoss)
    else expect(at(-2, 5, zs[0])).toBe(Block.GlowMoss)
    if (count === 2) expect(at(2, 0, 0)).toBe(Block.Sand)
    expect(at(3, 1, 0)).toBe(Block.Water)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Glowfigs }))
  }
  expect(counts.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(flows.size).toBe(3)
  expect(seals.size).toBe(2)
})
