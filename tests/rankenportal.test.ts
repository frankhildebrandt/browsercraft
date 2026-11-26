import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import portal, { portalPosts } from '../src/world/prefabs/island/definitions/forest/woodland-ruin/rankenportal'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the vine portal keeps the opening clear', () => {
  const lengths = new Set<number>()
  const frames = new Set<string | number | undefined>()
  const vines = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 96; seed++) {
    const p = new IslandPrefab(portal, [4, 70, 8], seedHash(`Rankenportal ${seed}`),
      prefabPalette('temperate', portal, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const l = Number(p.configuration.get('Hoflänge'))
    const frame = p.configuration.get('Rahmen')
    const vine = String(p.configuration.get('Ranken')) as 'Dicht' | 'Lückig' | 'Vorhang'
    const jamb = frame === 'Holz' ? Block.Log : frame === 'Wurzel' ? Block.RootWicker : Block.MossCobble
    lengths.add(l)
    frames.add(frame)
    vines.add(vine)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -l; z <= l; z++) {
      if (z === l && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    for (const x of portalPosts()) {
      expect(at(x, 1, 0)).toBe(jamb)
      expect(at(x, 3, 0)).toBe(jamb)
    }
    if (vine === 'Lückig') expect(at(-2, 4, 0)).not.toBe(Block.WallIvy + (seed % 4))
    if (vine === 'Dicht') expect(at(2, 4, 0)).not.toBe(Block.Air)
    if (vine === 'Vorhang') expect(at(0, 3, 0)).not.toBe(jamb)
    else expect(at(0, 3, 0)).toBe(jamb)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Glowfigs }))
    expect(at(4, 1, 1)).toBe(Block.GlowMoss)
  }
  expect(lengths).toEqual(new Set([2, 3, 4]))
  expect(frames.size).toBe(3)
  expect(vines.size).toBe(3)
  expect(seals.size).toBe(2)
})
