import { expect, test } from 'vitest'
import { craftRecipe, recipes } from '../src/game/crafting'
import { Inventory } from '../src/game/inventory'
import { Block } from '../src/world/block-ids'
import { seedHash } from '../src/world/noise'
import brickworks from '../src/world/prefabs/island/definitions/field/kiln/doppelter-ziegelofen'
import pottery from '../src/world/prefabs/island/definitions/field/kiln/toepferstaette'
import { IslandPrefab } from '../src/world/prefabs/island/island-prefab'
import { prefabPalette } from '../src/world/prefabs/island/palette'

function variants(design: typeof pottery) {
  return Array.from({ length: 32 }, (_, i) => new IslandPrefab(design, [12, 45, -18], seedHash(`Brennhof ${i}`),
    prefabPalette(i % 2 ? 'mediterran' : 'hafermark', design, i), () => 42, undefined, i % 4))
}

test.each([[pottery, 1, 'Töpferhof'], [brickworks, 2, 'Brennkammern']] as const)(
  '$name has usable ovens, a dry workbench and an accessible supplies chest', (design, count, layout) => {
    const yards = variants(design)
    expect(new Set(yards.map(yard => yard.configuration.get(layout))).size).toBe(3)
    for (const yard of yards) {
      const cells = [...yard.overview()]
      const ovens = cells.filter(([, id]) => id === Block.Furnace)
      const benches = cells.filter(([, id]) => id === Block.Bench)
      expect(ovens).toHaveLength(count)
      expect(benches).toHaveLength(1)
      expect(yard.accessPoints.length).toBeGreaterThan(0)
      expect(yard.chests).toHaveLength(1)
      expect(yard.chests[0].loot.map(({ id }) => id)).toEqual(expect.arrayContaining([Block.RedClay, Block.Coal]))
      const [ox, , oz] = yard.world(0, 0, 0)
      const [fx, , fz] = yard.world(0, 0, 1)
      for (const [[x, y, z]] of ovens) {
        expect(yard.writtenBlock([x + fx - ox, y, z + fz - oz])).toBe(Block.Air)
        expect(yard.writtenBlock([x + fx - ox, y + 1, z + fz - oz])).toBe(Block.Air)
        expect(yard.writtenBlock([x + fx - ox, y - 1, z + fz - oz])).not.toBe(Block.Air)
      }
      const [[[x, y, z]]] = benches
      expect(cells.some(([[rx, ry, rz], id]) => rx === x && rz === z && ry > y + 1 && id !== Block.Air)).toBe(true)
    }
  },
)

test.each([Block.Brick, Block.Terracotta])('turns raw clay into fired material %i at a furnace', id => {
  const firing = recipes.find(recipe => recipe.result.id === id && recipe.station === 'furnace')
  expect(firing).toBeDefined()
  const inventory = new Inventory()
  inventory.add(Block.RedClay, 8)
  inventory.add(Block.Coal, 2)
  expect(craftRecipe(inventory, firing!, 1)).not.toBe('')
  expect(craftRecipe(inventory, firing!, 1, 'furnace')).toBe('')
  expect(inventory.count(id)).toBe(firing!.result.count)
})
