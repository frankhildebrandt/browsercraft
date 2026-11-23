import { Inventory } from '../game/inventory'
import { DEFAULT_BAR } from '../game/session'
import { DockLayout } from '../world/dock'
import { dockArrival } from '../world/island-admin'
import { upgradedLayout } from '../world/island-layout-upgrade'
import { Terrain } from '../world/terrain'
import type { SaveRecord } from './save-record'

/** Start a fresh island at its dock while keeping the save slot and the island chart. */
export function regenerateIsland(record: SaveRecord): SaveRecord {
  const layout = upgradedLayout(record)
  const terrain = new Terrain(layout.seed, layout.generator, layout.width, layout.shape, layout.biome)
  const dock = new DockLayout(layout.seed, (x, z) => terrain.surface(x, z), layout.width)
  return {
    ...record, ...layout, revision: record.revision + 1, pose: dockArrival(dock.position),
    inventory: new Inventory().slots, bar: [...DEFAULT_BAR], selected: 0, offshore: undefined,
    deltas: new Uint32Array(), fires: [], chests: [],
  }
}
