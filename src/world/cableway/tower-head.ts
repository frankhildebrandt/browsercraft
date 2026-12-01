import type { CablewayRoute } from './route'

/** Keep the crossbeam above the uphill end of a cabin as it passes the rope shoe. */
export function towerHead(route: CablewayRoute, i: number) {
  const [x, y, z] = route.nodes[i]
  let rise = 0
  for (const [px, py, pz] of [route.nodes[i - 1], route.nodes[i + 1]]) {
    rise = Math.max(rise, (py - y) / Math.hypot(px - x, pz - z))
  }
  return Math.ceil(y + 1 + rise * 2.8)
}
