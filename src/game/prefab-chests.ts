import { PREFAB_LOOT_GENERATOR_VERSION, cellIndex } from '../world/grid'
import type { Vec3 } from '../world/grid'
import type { Terrain } from '../world/terrain'
import { hashAt } from '../world/noise'
import { islandDish } from './food/provisions'
import { chestInventory } from './chest-storage'
import type { ChestRecord } from './chest-storage'
import { validSlot } from './inventory'

/**
 * Seed untouched prefab chests once, before their first saved inventory snapshot. Wild islands hold none; lunar finds
 * stand on every moon, whatever the density of discoveries.
 */
export function initialPrefabChests(terrain: Terrain, present: (cell: Vec3) => boolean = () => true): ChestRecord[] {
  const barren = terrain.discoveryDensity === 'wild' && !terrain.moon
  if (barren || terrain.version < PREFAB_LOOT_GENERATOR_VERSION) return []
  const dish = islandDish(terrain.biome)
  const records = new Map<number, ChestRecord>()
  for (const prefab of terrain.prefabs) {
    for (const { at, loot } of prefab.chests) {
      if (!present(at)) continue
      const inventory = chestInventory()
      for (const stack of loot) if (validSlot(stack)) inventory.add(stack.id, stack.count)
      // Keep authored stacks in their original slots. Only stocked chests can contain travel provisions.
      if (!inventory.slots.some(Boolean)) continue
      const roll = hashAt(...at, prefab.seed ^ 0x52d9)
      if (roll < .2) inventory.add(dish.item, 1)
      else if (roll < .35 && !inventory.count(dish.ingredient)) inventory.add(dish.ingredient, dish.count)
      const index = cellIndex(...at)
      records.set(index, [index, inventory.slots])
    }
  }
  return [...records.values()]
}
