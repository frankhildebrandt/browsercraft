import type { IslandShape } from './island-shape'

export type MountainPoint = [number, number]

/** Trace an inland route through the largest reachable stretch around the landmark. */
export function mountainSpine(outline: IslandShape, primary: MountainPoint, clearing: number): MountainPoint[] {
  const longest = Math.max(outline.width, outline.depth)
  const step = Math.max(8, Math.round(10 * Math.sqrt(outline.scale)), Math.ceil(longest / 156))
  const threshold = Math.max(12 + Math.min(12, Math.sqrt(outline.scale) * 4),
    Math.min(outline.width, outline.depth) * .024)
  const edgeX = Math.ceil(outline.width * .45 / step)
  const edgeZ = Math.ceil(outline.depth * .45 / step)
  const side = edgeX * 2 + 1
  const land = new Uint8Array(side * (edgeZ * 2 + 1))
  const points: MountainPoint[] = []
  const dry = (x: number, z: number) => Math.hypot(x, z) >= clearing && outline.inlandDistance(x, z) >= threshold
  let start = -1, nearest = Infinity
  for (let i = 0; i < land.length; i++) {
    const point: MountainPoint = [(i % side - edgeX) * step, (Math.floor(i / side) - edgeZ) * step]
    points.push(point)
    if (!dry(...point)) continue
    land[i] = 1
    const distance = Math.hypot(point[0] - primary[0], point[1] - primary[1])
    if (distance < nearest) {
      start = i
      nearest = distance
    }
  }
  if (start < 0) return [primary]

  const safe = (a: MountainPoint, b: MountainPoint) => {
    const segments = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (step * .45))
    for (let i = 1; i < segments; i++) {
      const t = i / segments
      if (!dry(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return false
    }
    return true
  }
  const queue = new Uint32Array(land.length)
  const parents = new Int32Array(land.length)
  const traverse = (origin: number) => {
    parents.fill(-1)
    parents[origin] = origin
    queue[0] = origin
    let tail = 1
    for (let head = 0; head < tail; head++) {
      const i = queue[head], column = i % side
      for (const next of [column ? i - 1 : -1, column + 1 < side ? i + 1 : -1, i - side, i + side]) {
        if (land[next] !== 1 || parents[next] >= 0 || !safe(points[i], points[next])) continue
        parents[next] = i
        queue[tail++] = next
      }
    }
    return queue[tail - 1]
  }
  const first = traverse(start)
  const last = traverse(first)
  const path = [points[last]]
  for (let i = last; i !== first;) {
    i = parents[i]
    path.push(points[i])
  }
  const route = [path[0]]
  for (let i = 0; i < path.length - 1;) {
    let next = Math.min(path.length - 1, i + 4)
    while (next > i + 1 && !safe(path[i], path[next])) next--
    route.push(path[next])
    i = next
  }
  return route
}
