import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import screen, { screenTop, wallHalf, windowStone, windowXs } from '../src/world/prefabs/island/definitions/shore/shore-arch/wellenfenster'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the wave screen keeps a walk beside the windows and a glass cache', () => {
  const counts = new Set<number>()
  const stones = new Set<string>()
  const waves = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(screen, [4, 70, 8], seedHash(`Wellenfenster ${seed}`),
      prefabPalette('suedsee', screen, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const count = Number(p.configuration.get('Fenster')) as 3 | 4 | 5
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Granit' | 'Schiefer'
    const wave = String(p.configuration.get('Welle')) as 'Niedrig' | 'Hoch' | 'Doppelt'
    const stone = windowStone(rock)
    const half = wallHalf(count)
    const top = screenTop(wave)
    const pane = windowXs(count)[1]
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    counts.add(count)
    stones.add(rock)
    waves.add(wave)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let x = -half; x <= half; x++) {
      if (x === -half && sealed) continue
      expect(at(x, 1, 2)).toBe(Block.Air)
      expect(at(x, 2, 2)).toBe(Block.Air)
    }
    expect(at(half, 2, 0)).toBe(stone)
    expect(at(pane, 2, 0)).toBe(wave === 'Hoch' ? stone : Block.Air)
    expect(at(pane, 4, 0)).toBe(wave === 'Niedrig' ? stone : Block.Air)
    if (wave === 'Doppelt') expect(at(pane, 3, 0)).toBe(stone)
    expect(at(half, top + 1, 0)).toBe(Block.SlateRoof)
    expect(at(0, 0, -1)).toBe(Block.Water)
    expect(at(-half, top + 2, 0)).toBe(Block.GlowMoss)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Glass }))
  }
  expect(counts.size).toBe(3)
  expect(stones.size).toBe(3)
  expect(waves.size).toBe(3)
  expect(seals.size).toBe(2)
})
