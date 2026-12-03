import { Block } from '../block-ids'
import type { VoxelBrush } from '../prefabs/voxel-brush'
import type { MetroCrossing, MetroStop, RailPoint } from './network'

const directions: RailPoint[] = [[1, 0], [0, 1], [-1, 0], [0, -1]]

/** Reserve the concourse, both stair towers and the furthest detour around either tower. */
export function transferAreas(stops: readonly MetroStop[]) {
  const groups = new Map<number, MetroCrossing>()
  for (const stop of stops) if (stop.transfer) {
    const [x, , z] = stop.shaft, key = stop.interchange ?? -1
    const reach = stop.sharedPlatform ? 55 : 36
    const area = groups.get(key) ?? [Infinity, Infinity, -Infinity, -Infinity]
    groups.set(key, [Math.min(area[0], x - reach), Math.min(area[1], z - reach),
      Math.max(area[2], x + reach), Math.max(area[3], z + reach)])
  }
  return [...groups.values()]
}

/** Route a pedestrian passage between stair landings without opening other flights. */
export function transferPaths(ports: readonly RailPoint[], stairCells: readonly RailPoint[], blockedCell?: (x: number, z: number) => boolean) {
  if (ports.length < 2) return []
  const origin = ports[0], routes = new Map<string, RailPoint>()
  if (blockedCell?.(...origin)) return []
  const left = Math.min(...ports.map(([x]) => x)) - 20, right = Math.max(...ports.map(([x]) => x)) + 20
  const top = Math.min(...ports.map(([, z]) => z)) - 20, bottom = Math.max(...ports.map(([, z]) => z)) + 20
  const width = right - left + 1
  const key = ([x, z]: RailPoint) => (z - top) * width + x - left
  const blocked = new Set<number>()
  for (const [x, z] of stairCells) for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
    if (x + dx >= left && x + dx <= right && z + dz >= top && z + dz <= bottom) blocked.add(key([x + dx, z + dz]))
  }
  for (const target of ports.slice(1)) {
    const queue = [origin]
    const cameFrom = new Map<number, RailPoint>([[key(origin), origin]])
    for (let head = 0; head < queue.length && !cameFrom.has(key(target)); head++) {
      const [x, z] = queue[head]
      for (const [dx, dz] of directions) {
        const next: RailPoint = [x + dx, z + dz]
        const [nx, nz] = next
        if (nx < left || nx > right || nz < top || nz > bottom || cameFrom.has(key(next))) continue
        if (blocked.has(key(next)) || blockedCell?.(nx, nz)) continue
        cameFrom.set(key(next), queue[head])
        queue.push(next)
      }
    }
    if (!cameFrom.has(key(target))) continue
    let point = target
    while (key(point) !== key(origin)) {
      routes.set(point.join(','), point)
      point = cameFrom.get(key(point))!
    }
    routes.set(origin.join(','), origin)
  }
  return [...routes.values()]
}

export function stampInterchange(brush: VoxelBrush, cells: readonly RailPoint[], y: number, mounted = false) {
  for (const [x, z] of cells) brush.fill([x - 2, y - 1, z - 2], [x + 2, y + 3, z + 2], Block.SlateAshlar)
  for (const [x, z] of cells) {
    brush.fill([x - 1, y, z - 1], [x + 1, y + 2, z + 1], Block.Air)
    brush.fill([x - 1, y - 1, z - 1], [x + 1, y - 1, z + 1], Block.SlateMosaic)
    if ((x + z) % 6 === 0) brush.write(x, y + 3, z, mounted ? Block.MetroCeilingLight : Block.QuartzLantern)
  }
}
