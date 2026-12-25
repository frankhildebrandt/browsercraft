import { columnVoxel } from '../../src/world/column-voxels'
import { chunkOf, columnKey, localOf, type Vec3 } from '../../src/world/grid'
import type { Terrain } from '../../src/world/terrain'

const neighbors: readonly Vec3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]

/** Read generated voxels anywhere on an island, creating each chunk once. */
export function terrainReader(terrain: Terrain) {
  const loaded = new Map<string, ReturnType<Terrain['generateColumn']>>()
  return (x: number, y: number, z: number) => {
    const cx = chunkOf(x), cz = chunkOf(z), key = columnKey(cx, cz)
    let column = loaded.get(key)
    if (!column) loaded.set(key, column = terrain.generateColumn(cx, cz))
    return columnVoxel({ ...column, oceanFloor: column.oceanFloor ?? undefined }, localOf(x), y, localOf(z))
  }
}

/** Follow connected cells that `open` accepts until `found` is met or the search has seen `limit` cells. */
export function flood(start: Vec3, open: (at: Vec3) => boolean, found: (at: Vec3) => boolean, limit = 400_000) {
  const pending = [start], seen = new Set([start.join()])
  for (let i = 0; i < pending.length && i < limit; i++) {
    const at = pending[i]
    if (found(at)) return true
    for (const [dx, dy, dz] of neighbors) {
      const next: Vec3 = [at[0] + dx, at[1] + dy, at[2] + dz], key = next.join()
      if (seen.has(key) || !open(next)) continue
      seen.add(key)
      pending.push(next)
    }
  }
  return false
}
