import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import columns, { columnHalf, columnHeight, columnStone, columnXs } from '../src/world/prefabs/island/definitions/shore/shore-arch/saeulen-am-ufer'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the shore columns keep a path beside shafts of uneven height and a copper cache', () => {
  const counts = new Set<number>()
  const stones = new Set<string>()
  const capitals = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(columns, [4, 70, 8], seedHash(`Säulen ${seed}`),
      prefabPalette('suedsee', columns, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const count = Number(p.configuration.get('Säulen')) as 3 | 4 | 5
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Marmor' | 'Basalt'
    const capital = String(p.configuration.get('Kapitell'))
    const stone = columnStone(rock)
    const half = columnHalf(count)
    const xs = columnXs(count)
    const crown = capital === 'Fahne' ? xs.length - 1 : Math.floor(xs.length / 2)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    counts.add(count)
    stones.add(rock)
    capitals.add(capital)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let x = -half; x <= half; x++) {
      if (x === -half && sealed) continue
      expect(at(x, 1, 1)).toBe(Block.Air)
      expect(at(x, 2, 1)).toBe(Block.Air)
    }
    expect(at(xs[0], 2, 0)).toBe(stone)
    expect(at(xs[1], 2, 0)).toBe(stone)
    expect(at(xs[0], columnHeight(0), 0)).toBe(Block.SlateRoof)
    expect(at(xs[1], columnHeight(0), 0)).toBe(stone)
    expect(at(xs[0], columnHeight(0) + 1, 0)).toBe(Block.GlowMoss)
    if (capital === 'Laterne') expect(at(xs[crown], columnHeight(crown), 0)).toBe(Block.QuartzLantern)
    else expect(at(xs[crown], columnHeight(crown), 0)).toBe(Block.SlateRoof)
    if (capital === 'Fahne') expect(at(xs[crown], columnHeight(crown) + 1, 0)).toBe(Block.CobaltVane)
    expect(at(0, 0, -1)).toBe(Block.Water)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.CopperIngot }))
  }
  expect(counts.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(capitals.size).toBe(3)
  expect(seals.size).toBe(2)
})
