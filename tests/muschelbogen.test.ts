import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import arch, { shellHalf, shellStone } from '../src/world/prefabs/island/definitions/underwater/reef-arcade/muschelbogen'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the shell arch keeps a walk under the lintel and a pearl cache', () => {
  const widths = new Set<string>()
  const stones = new Set<string>()
  const shells = new Set<string>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(arch, [4, 70, 8], seedHash(`Muschel ${seed}`),
      prefabPalette('suedsee', arch, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const width = String(p.configuration.get('Breite')) as 'Eng' | 'Weit'
    const rock = String(p.configuration.get('Stein')) as 'Kalk' | 'Travertin' | 'Basalt'
    const shell = String(p.configuration.get('Schale'))
    const stone = shellStone(rock)
    const half = shellHalf(width)
    const sealed = p.configuration.get('Verschluss') === 'Eichentor'
    widths.add(width)
    stones.add(rock)
    shells.add(shell)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (const z of [-1, 0, 1, 2, 3]) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    if (!sealed) expect(at(0, 1, -2)).toBe(Block.Air)
    expect(at(half, 2, 0)).toBe(stone)
    expect(at(1, 2, 0)).toBe(width === 'Weit' ? Block.Air : stone)
    if (shell === 'Schluss') {
      expect(at(0, 4, 0)).toBe(stone)
      expect(at(0, 5, 0)).toBe(Block.PearlShell)
    } else expect(at(0, 4, 0)).toBe(Block.PearlShell)
    if (shell === 'Rahmen') expect(at(half, 3, 0)).toBe(Block.PearlShell)
    else expect(at(half, 3, 0)).toBe(stone)
    expect(at(-half, 5, 1)).toBe(Block.GlowMoss)
    expect(at(half + 1, 1, 0)).toBe(Block.Water)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.BrinePearl }))
  }
  expect(widths.size).toBe(2)
  expect(stones.size).toBe(3)
  expect(shells.size).toBe(3)
  expect(seals.size).toBe(2)
})
