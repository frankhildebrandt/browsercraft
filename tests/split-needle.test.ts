import { expect, test } from 'vitest'
import { blocks } from '../src/blocks/catalog'
import { recipes } from '../src/game/crafting'
import { Block, Item } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import needle from '../src/world/prefabs/island/definitions/rift/split-needle'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

test('the volcanic needle keeps the seeded pass open and varies the accessible overlook', () => {
  const forms = new Set<string | number | undefined>()
  const elevations = new Set<number>()
  const sides = new Set<string | number | undefined>()
  for (let seed = 0; seed < 36; seed++) {
    const p = new IslandPrefab(needle, [43, 76, -33], seedHash(`Spalte ${seed}`),
      prefabPalette('rotbruch', needle, seed), () => 73, undefined, seed % 4)
    const form = p.configuration.get('Spaltform')
    const rise = Number(p.configuration.get('Absatzhöhe'))
    const side = p.configuration.get('Aussichtsseite') === 'Links' ? -1 : 1
    const { width: w, length: l } = p
    const at = (x: number, y: number, z: number) => p.writtenBlock(p.world(x, y, z))
    forms.add(form)
    elevations.add(rise)
    sides.add(p.configuration.get('Aussichtsseite'))
    expect(p.accessPoints).toHaveLength(2)
    for (let z = -l; z <= l; z++) {
      const lane = form === 'Versetzte Flanke' ? side * Math.min(2, Math.max(0, -z)) : 0
      expect(at(lane, 0, z)).toBe(Block.GlassScree)
      expect(at(lane, 1, z)).toBe(Block.Air)
      expect(at(lane, 2, z)).toBe(Block.Air)
    }
    const crest = l - rise - 2
    expect(at(0, 4, 0)).toBe(form === 'Klemmblock' ? Block.ScarRock : Block.Air)
    expect(at(side * (w - 1), rise, crest + 1)).toBe(Block.BasaltStairs + (p.rotation + 2) % 4)
    expect(at(side * (w - 1), rise, crest)).toBe(Block.SlagBrick)
    expect(p.chests[0]?.at).toEqual(p.world(side * w, rise + 1, crest - 1))
    expect(p.chests[0].loot).toContainEqual({ id: Item.Crystal, count: 1 })
  }
  expect(forms.size).toBe(3)
  expect(elevations).toEqual(new Set([2, 3, 4]))
  expect(sides.size).toBe(2)
  expect(blocks[Block.SulfurVent].light?.particles?.motion).toBe('mist')
  expect(recipes.find(recipe => recipe.result.id === Block.SulfurVent)?.station).toBe('bench')
})
