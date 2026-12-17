import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import court, { courtHalf, courtStone } from '../src/world/prefabs/island/definitions/reef/submerged-ruin/ueberfluteter-innenhof'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the drowned court keeps a south gallery and a ruby cache', () => {
  const sizes = new Set<string>()
  const stones = new Set<string>()
  const floors = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(court, [4, 70, 8], seedHash(`Innenhof ${seed}`),
      prefabPalette('suedsee', court, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const size = String(p.configuration.get('Hof')) as 'Klein' | 'Mittel' | 'Gross'
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Travertin' | 'Basalt'
    const floor = String(p.configuration.get('Becken'))
    const stone = courtStone(rock)
    const half = courtHalf(size)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    sizes.add(size)
    stones.add(rock)
    floors.add(floor)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let x = -half; x <= half; x++) {
      if (x === -half && sealed) continue
      expect(at(x, 1, half)).toBe(Block.Water)
      expect(at(x, 2, half)).toBe(Block.Water)
    }
    expect(at(-half, 2, 0)).toBe(stone)
    expect(at(0, 4, half)).toBe(Block.SlateRoof)
    if (floor === 'Nass') expect(at(0, 0, 0)).toBe(Block.Water)
    else expect(at(0, 0, 0)).toBe(Block.Sand)
    if (floor === 'Moosig') expect(at(0, 1, 0)).toBe(Block.GlowMoss)
    else expect(at(-half, 4, -half)).toBe(Block.GlowMoss)
    if (size === 'Gross') expect(at(-5, 2, 0)).toBe(stone)
    else expect(at(-5, 2, 0)).toBeUndefined()
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Ruby }))
  }
  expect(sizes.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(floors.size).toBe(3)
  expect(seals.size).toBe(2)
})
