import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import watch, { watchGlass, watchHalf } from '../src/world/prefabs/island/definitions/mountain/observatory/sternwacht'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the star watch keeps the door, the sky slit and the instrument clear', () => {
  const spans = new Set<number>()
  const roofs = new Set<string | number | undefined>()
  const glasses = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(watch, [4, 70, 8], seedHash(`Sternwacht ${seed}`),
      prefabPalette('klippen', watch, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const w = watchHalf(Number(p.configuration.get('Breite')))
    const roof = String(p.configuration.get('Dach')) as 'Offen' | 'Schlitz' | 'Kuppel'
    const glassName = String(p.configuration.get('Gerät')) as 'Kristall' | 'Linse' | 'Fahne'
    const door = Number(p.configuration.get('TürZ'))
    spans.add(w)
    roofs.add(roof)
    glasses.add(glassName)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = 0; z <= door; z++) {
      if (z === door && p.configuration.get('Verschluss') === 'Eichentor') continue
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 3, -2)).toBe(p.palette.stone)
    expect(at(0, 2, -1)).toBe(p.palette.stone)
    expect(at(0, 3, -1)).toBe(watchGlass(glassName))
    if (roof === 'Offen') expect(at(0, 5, 0)).not.toBe(Block.SlateRoof)
    else {
      expect(at(w, 5, 0)).toBe(Block.SlateRoof)
      expect(at(0, 5, 0)).toBe(Block.Air)
    }
    if (roof === 'Kuppel') expect(at(1, 6, 1)).toBe(Block.SlateAshlar)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.Crystal }))
  }
  expect(spans.size).toBe(2)
  expect(roofs.size).toBe(3)
  expect(glasses.size).toBe(3)
  expect(seals.size).toBe(2)
})
