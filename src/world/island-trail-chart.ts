import { Block } from './block-ids'
import { SHARED_TRAILS_GENERATOR_VERSION, cellIndex, type Vec3 } from './grid'
import type { ChartPoint } from './sea-chart'
import type { Terrain } from './terrain'
import { trailChartLines } from './trail-chart-lines'
import type { TrailDirection } from './trail-signs'

export interface ChartTrailSign {
  readonly point: ChartPoint
  readonly directions: readonly TrailDirection[]
}

const point = ([x, , z]: Vec3): ChartPoint => [x + .5, z + .5]

function chartLine(cells: readonly Vec3[]) {
  const line: ChartPoint[] = []
  for (const cell of cells) {
    const c = point(cell)
    const a = line.at(-2), b = line.at(-1)
    if (a && b) {
      const dx = b[0] - a[0], dz = b[1] - a[1]
      const nx = c[0] - b[0], nz = c[1] - b[1]
      if (dx * nz === dz * nx && dx * nx + dz * nz >= 0) line.pop()
    }
    line.push(c)
  }
  return line
}

/** Project routes independently of the terrain raster so even narrow trails stay visible. */
export function islandTrailChart(terrain: Terrain, edits: Iterable<[number, number]>) {
  const routes: (readonly Vec3[])[] = []
  const [x, y, z] = terrain.dock.position
  const dock: Vec3 = [Math.floor(x), y, Math.floor(z)]
  for (const trail of terrain.hikingTrails) {
    const approach = trail.dockApproach
    if (approach?.length) routes.push([dock, ...approach])
    const fork = trail.hutApproach[0]
    const center = trail.grade?.centers.find(at => trail.grade!.axis === 0 ? at[0] === fork[0] : at[2] === fork[2])
    routes.push(trail.ascent, center ? [center, ...trail.hutApproach] : trail.hutApproach)
  }
  for (const route of terrain.accessRoutes) {
    routes.push(route.kind !== 'ridge' ? [dock, ...route.path] : route.path)
  }
  const paths = (terrain.version >= SHARED_TRAILS_GENERATOR_VERSION ? trailChartLines(routes) : routes).map(chartLine)
  const signs: ChartTrailSign[] = []
  if (paths.length) {
    const overrides = new Map(edits)
    for (const [cell, block] of terrain.trailSignBlocks()) {
      if (block !== Block.TrailSign || (overrides.get(cellIndex(...cell)) ?? block) !== block) continue
      const directions = terrain.trailDirections(cell)
      if (directions?.length) signs.push({ point: point(cell), directions })
    }
  }
  return { paths, signs }
}
