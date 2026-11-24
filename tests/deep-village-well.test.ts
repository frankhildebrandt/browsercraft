import { expect, test } from 'vitest'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import well from '../src/world/prefabs/island/definitions/field/well/tiefer-dorfbrunnen'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the deep village well keeps its water below the dry maintenance landings', () => {
  const depths = new Set<number>()
  const widths = new Set<number>()
  const roofs = new Set<string | number | undefined>()
  const sides = new Set<string | number | undefined>()
  for (let seed = 0; seed < 36; seed++) {
    const p = new IslandPrefab(well, [45, 61, -106], seedHash(`Dorfbrunnen ${seed}`),
      prefabPalette('temperate', well, seed), () => 57, undefined, seed % 4)
    const depth = Number(p.configuration.get('Schachttiefe'))
    const width = Number(p.configuration.get('Schachtweite'))
    const side = p.configuration.get('Wartungsseite') === 'Links' ? -1 : 1
    const outer = (width + 1) / 2, row = 1 - outer
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    depths.add(depth)
    widths.add(width)
    roofs.add(p.configuration.get('Brunnenhaube'))
    sides.add(p.configuration.get('Wartungsseite'))
    expect(p.accessPoints).toHaveLength(1)
    expect(at(0, -depth, 0)).toBe(Block.Water)
    expect(at(0, 0, 0)).toBe(Block.Air)
    for (const height of [1 - depth, 0, 1]) {
      expect(at(0, height, row)).toBe(Block.OakLadder + (p.rotation + 2) % 4)
    }
    expect(at(side, 1 - depth, row)).toBe(p.palette.stone)
    expect(at(side * outer, 2 - depth, row)).toBe(Block.Air)
    expect(at(side * outer, -depth, row)).toBe(p.palette.stone)
    expect(at(side * outer, 1, row)).toBe(Block.Air)
    expect(p.chests).toHaveLength(1)
    expect(p.chests[0].at).toEqual(p.world(side * (outer + 2), 2 - depth, row))
    expect(p.chests[0].loot).toContainEqual({ id: Block.CeramicJug, count: 1 })
  }
  expect(depths).toEqual(new Set([6, 8, 10]))
  expect(widths).toEqual(new Set([3, 5]))
  expect(roofs.size).toBe(3)
  expect(sides.size).toBe(2)
})
