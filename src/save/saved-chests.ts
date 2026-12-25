import { isChest } from '../blocks/catalog'
import { validChests } from '../game/chest-storage'
import type { WorldBiome } from '../world/biomes'
import { columnVoxel } from '../world/column-voxels'
import { cellCoordinates, cellIndex, chunkOf, columnKey, localOf, playableGenerator } from '../world/grid'
import type { Vec3 } from '../world/grid'
import type { IslandOutline } from '../world/island-outlines'
import type { IslandDimensions } from '../world/island-size'
import { PrefabColumn } from '../world/prefabs/prefab-column'
import { Terrain } from '../world/terrain'

interface SavedChests {
  seed: string
  generator: number
  shape?: IslandOutline
  biome?: WorldBiome
  chests?: unknown
  deltas: Iterable<number>
}

export function validSavedChests(saved: SavedChests, size: IslandDimensions, checks?: GeneratedChestChecks) {
  return saved.chests === undefined || validChests(saved.chests, saved.deltas, size.width, size.depth,
    indices => playableGenerator(saved.generator) && (checks?.verify(saved, size, indices) ??
      everyChestExists(saved, size, indices)))
}

function everyChestExists(saved: SavedChests, size: IslandDimensions, indices: Iterable<number>) {
  for (const [, present] of generatedChestPresence(saved, size, indices)) if (!present) return false
  return true
}

/** Check all unknown positions together so a repair can reuse the same terrain for the remaining chests. */
export class GeneratedChestChecks {
  private readonly worlds = new Map<string, Map<number, boolean>>()

  verify(saved: SavedChests, size: IslandDimensions, indices: ReadonlySet<number>) {
    const key = JSON.stringify([saved.seed, saved.generator, saved.shape, saved.biome, size.width, size.depth])
    const checked = this.worlds.get(key) ?? new Map<number, boolean>()
    this.worlds.delete(key)
    this.worlds.set(key, checked)
    if (this.worlds.size > 8) this.worlds.delete(this.worlds.keys().next().value!)
    const unknown = [...indices].filter(index => !checked.has(index))
    if (unknown.length) {
      for (const [index, present] of generatedChestPresence(saved, size, unknown)) {
        checked.set(index, present)
      }
    }
    if (checked.size > 2048) this.worlds.delete(key)
    return [...indices].every(index => checked.get(index))
  }
}

/** Generate only columns containing chest inventories that have no block edit. */
function* generatedChestPresence({ seed, generator, shape, biome }: SavedChests, { width, depth }: IslandDimensions,
  indices: Iterable<number>): IterableIterator<[number, boolean]> {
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
  const dock = terrain.dock
  for (const { cx, cz, cells } of columns.values()) {
    const column = terrain.generateColumn(cx, cz)
    new PrefabColumn(column.data, cx, cz).place(dock)
    for (const [x, y, z] of cells) {
      yield [cellIndex(x, y, z), isChest(columnVoxel({ ...column, oceanFloor: column.oceanFloor ?? undefined }, localOf(x), y, localOf(z)))]
    }
  }
}
