import { expect, test } from 'vitest'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import hut, { hutHalf, shingleHalf, shingleQuarter } from '../src/world/prefabs/island/definitions/shore/shore-pavilion/huette-am-fluestersteg'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the whispering dock hut keeps a walk from the porch to the pier and a barley cache beside the door', () => {
  const sizes = new Set<string | number | undefined>()
  const roofs = new Set<string | number | undefined>()
  const lights = new Set<string | number | undefined>()
  const seals = new Set<string | number | undefined>()
  for (let seed = 0; seed < 48; seed++) {
    const p = new IslandPrefab(hut, [4, 70, 8], seedHash(`Hütte am Flüstersteg ${seed}`),
      prefabPalette('suedsee', hut, seed), () => 70, undefined, seed % 4)
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    const size = String(p.configuration.get('Größe')) as 'Klein' | 'Gross'
    const roof = String(p.configuration.get('Dach')) as 'Holz' | 'Schiefer' | 'Kupfer'
    const light = String(p.configuration.get('Licht'))
    const w = hutHalf(size)
    sizes.add(size)
    roofs.add(roof)
    lights.add(light)
    seals.add(p.configuration.get('Verschluss'))
    expect(p.accessPoints.length).toBeGreaterThan(0)
    for (let z = -3; z <= 4; z++) {
      expect(at(0, 1, z)).toBe(Block.Air)
      expect(at(0, 2, z)).toBe(Block.Air)
    }
    expect(at(0, 0, -2)).toBe(Block.DockCourseHalf + 2)
    expect(at(3, 0, -2)).toBe(p.palette.wood)
    expect(at(w, 2, 2)).toBe(Block.AmberAbbeyWindow)
    expect(at(w, 1, 2)).toBe(Block.TimberCourseQuarter + 3)
    expect(at(0, 4, 2)).toBe(shingleHalf(roof) + 2)
    expect(at(0, 4 + w, 2)).toBe(shingleQuarter(roof))
    expect(at(w + 1, 4, 2)).toBe(shingleQuarter(roof))
    expect(at(-2, 3, -3)).toBe(Block.GlowMoss)
    expect(at(1, 1, 4)).toBe(Block.Air)
    if (light === 'Laterne') expect(at(-1, 2, 4)).toBe(Block.PaperLantern)
    if (light === 'Feuer') expect(at(-2, 1, 5)).toBe(Block.Campfire)
    if (light === 'Fenster') expect(at(w, 2, 1)).toBe(Block.AmberAbbeyWindow)
    if (p.configuration.get('Verschluss') === 'Eichentor') expect(at(0, 1, -4)).toBe(Block.OakGate + (seed % 4) % 2)
    else expect(at(0, 1, -4)).toBe(Block.Air)
    expect(p.chests[0].loot).toContainEqual(expect.objectContaining({ id: Item.GreyBarley }))
  }
  expect(sizes.size).toBe(2)
  expect(roofs.size).toBe(3)
  expect(lights.size).toBe(3)
  expect(seals.size).toBe(2)
})
