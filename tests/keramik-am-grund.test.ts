import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import yard, { jarClay, jarHalf, jarStands, jarZs } from '../src/world/prefabs/island/definitions/reef/submerged-ruin/keramik-am-grund'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the pottery yard keeps an aisle between the jars and a garnet cache', () => {
  const counts = new Set<number>()
  const clays = new Set<string>()
  const breaks = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(yard, [4, 70, 8], seedHash(`Keramik ${seed}`),
      prefabPalette('suedsee', yard, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const count = Number(p.configuration.get('Reihen')) as 3 | 4 | 5
    const clayName = String(p.configuration.get('Ton')) as 'Rot' | 'Honig' | 'Graphit'
    const broken = String(p.configuration.get('Bruch')) as 'Ganz' | 'Gesprungen' | 'Scherben'
    const clay = jarClay(clayName)
    const half = jarHalf(count)
    const zs = jarZs(count)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    counts.add(count)
    clays.add(clayName)
    breaks.add(broken)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -half; z <= half; z++) {
      if (z === -half && sealed) continue
      expect(at(0, 1, z)).toBe(Block.Water)
      expect(at(0, 2, z)).toBe(Block.Water)
    }
    expect(at(2, 1, zs[0])).toBe(clay)
    expect(at(2, 2, zs[0])).toBe(jarStands(broken, 0) ? Block.CeramicJug : undefined)
    expect(at(2, 2, zs[1])).toBe(jarStands(broken, 1) ? Block.CeramicJug : undefined)
    if (broken === 'Scherben') expect(at(3, 1, 0)).toBe(Block.RedClay)
    else expect(at(3, 1, 0)).toBeUndefined()
    expect(at(-2, jarStands(broken, 0) ? 3 : 2, zs[0])).toBe(Block.GlowMoss)
    expect(at(4, 1, 0)).toBe(Block.Water)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Garnet }))
  }
  expect(counts.size).toBe(3)
  expect(clays.size).toBe(3)
  expect(breaks.size).toBe(3)
  expect(seals.size).toBe(2)
})
