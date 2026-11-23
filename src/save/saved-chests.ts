import { isChest } from '../blocks/catalog'
import { validChests } from '../game/chest-storage'
import type { IslandBiome } from '../world/biomes'
import { DockLayout } from '../world/dock'
import { cellCoordinates, chunkOf, columnIndex, columnKey, localOf, playableGenerator } from '../world/grid'
import type { Vec3 } from '../world/grid'
import type { IslandOutline } from '../world/island-outlines'
import type { IslandDimensions } from '../world/island-size'
import { PrefabColumn } from '../world/prefabs/prefab-column'
import { Terrain } from '../world/terrain'

interface SavedChests {
  seed: string
  generator: number
  shape?: IslandOutline
  biome?: IslandBiome
  chests?: unknown
  deltas: Iterable<number>
}

export function validSavedChests(saved: SavedChests, size: IslandDimensions) {
  return saved.chests === undefined || validChests(saved.chests, saved.deltas, size.width, size.depth,
    indices => playableGenerator(saved.generator) && validGeneratedChests(saved, size, indices))
}

/** Generate only columns containing chest inventories that have no block edit. */
function validGeneratedChests({ seed, generator, shape, biome }: SavedChests, { width, depth }: IslandDimensions,
  indices: ReadonlySet<number>) {
  const columns = new Map<string, { cx: number; cz: number; cells: Vec3[] }>()
  for (const index of indices) {
    const cell = cellCoordinates(index)
    const cx = chunkOf(cell[0]), cz = chunkOf(cell[2])
    const key = columnKey(cx, cz)
    const column = columns.get(key)
    if (column) column.cells.push(cell)
    else columns.set(key, { cx, cz, cells: [cell] })
  }

  const terrain = new Terrain(seed, generator, width, shape, biome, depth)
  const dock = new DockLayout(seed, (x, z) => terrain.surface(x, z), depth)
  for (const { cx, cz, cells } of columns.values()) {
    const data = terrain.generate(cx, cz)
    new PrefabColumn(data, cx, cz).place(dock)
    if (!cells.every(([x, y, z]) => isChest(data[columnIndex(localOf(x), y, localOf(z))]))) return false
  }
  return true
}
