import { PREFAB_LOOT_GENERATOR_VERSION, cellIndex } from '../world/grid'
import type { Vec3 } from '../world/grid'
import type { Terrain } from '../world/terrain'
import { chestInventory } from './chest-storage'
import type { ChestRecord } from './chest-storage'
import { validSlot } from './inventory'

/** Seed untouched prefab chests once, before their first saved inventory snapshot. */
export function initialPrefabChests(terrain: Terrain, present: (cell: Vec3) => boolean = () => true): ChestRecord[] {
  if (terrain.version < PREFAB_LOOT_GENERATOR_VERSION || terrain.discoveryDensity === 'wild') return []
  const records = new Map<number, ChestRecord>()
  for (const prefab of terrain.prefabs) {
    for (const { at, loot } of prefab.chests) {
      if (!present(at)) continue
      const inventory = chestInventory()
      for (const stack of loot) if (validSlot(stack)) inventory.add(stack.id, stack.count)
      const index = cellIndex(...at)
      if (inventory.slots.some(Boolean)) records.set(index, [index, inventory.slots])
    }
  }
  return [...records.values()]
}
