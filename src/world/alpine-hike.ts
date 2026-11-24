import { architectureDirections } from '../blocks/geometry'
import { Block } from './block-ids'
import { trailKey, type TrailCell, type TrailGround } from './graded-trail'
import type { Vec3 } from './grid'
import { trailDistance } from './trail-engineering'
import { TrailFrontier } from './trail-frontier'

interface Stop {
  readonly at: Vec3
  readonly cost: number
  readonly priority: number
  readonly previous?: Stop
}

const keyAt = ([x, , z]: Vec3) => trailKey(x, z)
const MAX_LADDER = 6

/** Trace a narrow route along actual ledges, using short ladders where a step would be too high. */
export function findAlpineHike(start: Vec3, end: Vec3, ground: TrailGround, attempts = 6500, maxRise = MAX_LADDER) {
  const distance = trailDistance(start, end)
  if (distance < 1 || distance > 1450) return
  const uphill = Math.sign(end[1] - start[1])
  const estimate = (at: Vec3) => trailDistance(at, end) + Math.abs(at[1] - end[1]) * .55
  const best = new Map<number, number>([[keyAt(start), 0]])
  const open = new TrailFrontier<Stop>()
  open.push({ at: start, cost: 0, priority: estimate(start) })
  for (let i = 0; i < attempts; i++) {
    const stop = open.pop()
    if (!stop) return
    const [x, y, z] = stop.at
    if (best.get(keyAt(stop.at)) !== stop.cost) continue
    if (x === end[0] && z === end[2]) {
      const path: Vec3[] = []
      for (let cursor: Stop | undefined = stop; cursor; cursor = cursor.previous) path.push(cursor.at)
      return path.reverse()
    }
    for (const [dx, dz] of architectureDirections) {
      const next = x + dx === end[0] && z + dz === end[2] ? end : ground(x + dx, z + dz)
      if (!next || trailDistance(start, next) + trailDistance(next, end) > distance * 2 + 48) continue
      const rise = next[1] - y
      const previousRise = y - (stop.previous?.at[1] ?? y)
      const climbing = Math.abs(rise) > 2
      if (Math.abs(rise) > maxRise || (climbing && !stop.previous)) continue
      if (climbing && Math.abs(previousRise) > 2 && (maxRise <= MAX_LADDER || rise * previousRise < 0)) continue
      if (keyAt(next) === keyAt(end) && rise < -2) continue
      const backtrack = maxRise > MAX_LADDER ? Math.max(-uphill * rise, 0) : 0
      const cost = stop.cost + 1 + Math.abs(rise) * .35 + backtrack * .85 + (climbing ? 5 + Math.abs(rise) * 1.25 : 0)
      const key = keyAt(next)
      if (cost >= (best.get(key) ?? Infinity)) continue
      best.set(key, cost)
      open.push({ at: next, cost, priority: cost + estimate(next) * 1.65, previous: stop })
    }
  }
}

/** Keep native rock between deliberately laid treads, cairns and resting platforms. */
export function alpineHikeCells(path: readonly Vec3[], surface: (at: Vec3) => number): TrailCell[] {
  return path.map((at, index) => {
    const [x, y, z] = at
    const adjacent = [path[index - 1], path[index + 1]].filter((neighbor): neighbor is Vec3 => !!neighbor)
    const higher = adjacent.filter(neighbor => neighbor[1] > y)
    const high = higher.sort((a, b) => b[1] - a[1])[0]
    const rise = high && high[1] - y
    const direction = high ? architectureDirections.findIndex(([dx, dz]) => x + dx === high[0] && z + dz === high[2]) : -1
    const turn = adjacent.length === 2 && adjacent[0][0] !== adjacent[1][0] && adjacent[0][2] !== adjacent[1][2]
    const landing = adjacent.some(neighbor => y - neighbor[1] >= 2)
    const stair = rise === 1 && direction >= 0 && higher.length === 1 && !turn && !landing ? Block.StoneStairs + direction : undefined
    const ladder = rise >= 3 && direction >= 0 ? { id: Block.LarchLadder + direction, top: high[1] } : undefined
    const platform = index === path.length - 1 || (index > 0 && index % 29 === 0 && !high)
    return { at, nativeY: y, stair, ladder,
      surface: platform ? Block.LarchBoards : stair === undefined && !ladder && index % 8 ? surface(at) : Block.GraniteAshlar }
  })
}
