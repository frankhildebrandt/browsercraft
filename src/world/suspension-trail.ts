import { architectureDirections } from '../blocks/geometry'
import { Block } from './block-ids'
import { trailKey, type TrailCell, type TrailGround } from './graded-trail'
import { HEIGHT, type Vec3 } from './grid'
import { trailDistance, type TrailMaterials } from './trail-engineering'

type Survey = (x: number, z: number) => { readonly native: number; readonly water: number; readonly fixed?: number } | undefined
type Point = readonly [number, number]
const MAX_BRIDGE_HEIGHT = HEIGHT - 14

function* crossingRanges(path: readonly TrailCell[], kind: 'suspension' | 'deck') {
  for (let start = 0; start < path.length;) {
    if (path[start].work !== kind) {
      start++
      continue
    }
    let end = start + 1
    while (path[end]?.work === kind) end++
    yield [start, end] as const
    start = end
  }
}

export const suspendedRanges = (path: readonly TrailCell[]) => crossingRanges(path, 'suspension')

/** Masonry suits short crossings where piers can reach the bed of the channel. */
export function masonryCrossings(path: readonly TrailCell[], style: TrailMaterials, kind: 'suspension' | 'deck') {
  if (!style.bridge.masonry) return path
  const cells = [...path]
  for (const [start, end] of crossingRanges(path, kind)) {
    if (end - start > 28 || path.slice(start, end).some(cell => cell.at[1] - (cell.nativeY ?? cell.at[1]) > 23)) continue
    for (let i = start; i < end; i++) {
      const cell = path[i]
      cells[i] = { ...cell, work: 'deck', surface: style.stone, columnSupport: (i - start) % 7 === 0,
        stair: cell.stair === undefined ? undefined : style.stairs + cell.stair - Block.OakStairs }
    }
  }
  return cells
}

function align(start: Vec3, end: Vec3, bends: readonly Point[]) {
  const path: Point[] = [[start[0], start[2]]]
  const seen = new Set([trailKey(start[0], start[2])])
  for (const [x, z] of [...bends, [end[0], end[2]] as const]) {
    const [px, pz] = path.at(-1)!
    if (x !== px && z !== pz) return
    const dx = Math.sign(x - px), dz = Math.sign(z - pz)
    for (let i = 1; i <= Math.abs(x - px) + Math.abs(z - pz); i++) {
      const at = [px + dx * i, pz + dz * i] as const
      const key = trailKey(...at)
      if (seen.has(key)) return
      seen.add(key)
      path.push(at)
    }
  }
  return path
}

function grade(path: readonly Point[], start: Vec3, end: Vec3, sample: Survey) {
  const last = path.length - 1
  const lower = new Int16Array(path.length), upper = new Int16Array(path.length)
  const limit = new Uint8Array(path.length).fill(1)
  const native = new Int16Array(path.length), water = new Int16Array(path.length)
  for (const [i, at] of path.entries()) {
    const column = sample(...at)
    if (!column) return
    native[i] = column.native
    water[i] = column.water
    lower[i] = Math.max(column.water + 1, column.native - 28)
    upper[i] = MAX_BRIDGE_HEIGHT
    if (column.fixed !== undefined) {
      lower[i] = upper[i] = column.fixed
      limit[i] = limit[i + 1] = 0
    }
    const previous = path[i - 1], next = path[i + 1]
    if (previous && next && previous[0] !== next[0] && previous[1] !== next[1]) limit[i] = limit[i + 1] = 0
  }
  lower[0] = upper[0] = start[1]
  lower[last] = upper[last] = end[1]
  for (let i = last - 1; i >= 0; i--) {
    lower[i] = Math.max(lower[i], lower[i + 1] - limit[i + 1])
    upper[i] = Math.min(upper[i], upper[i + 1] + limit[i + 1])
    if (lower[i] > upper[i]) return
  }
  const heights = new Int16Array(path.length)
  const banks = new Int16Array(path.length)
  for (let i = 0; i < path.length;) {
    if (native[i] > water[i]) {
      i++
      continue
    }
    const start = i
    while (i < path.length && native[i] <= water[i]) i++
    const height = Math.min(native[start - 1] ?? water[start] + 2, native[i] ?? water[start] + 2)
    banks.fill(height, start, i)
  }
  heights[0] = start[1]
  for (let i = 1; i <= last; i++) {
    const low = Math.max(lower[i], heights[i - 1] - limit[i])
    const high = Math.min(upper[i], heights[i - 1] + limit[i])
    if (low > high) return
    const top = native[i] <= water[i] ? Math.max(water[i] + 2, banks[i])
      : Math.max(native[i], Math.min(native[Math.max(0, i - 12)], native[Math.min(last, i + 12)]) - 3)
    heights[i] = Math.max(low, Math.min(high, top))
  }
  for (let i = 1; i < last; i++) {
    if (limit[i] && limit[i + 1] && heights[i - 1] === heights[i] + 1 && heights[i + 1] === heights[i] + 1) heights[i]++
  }
  return { native, water, heights }
}

function build(path: readonly Point[], start: Vec3, end: Vec3, sample: Survey, style: TrailMaterials) {
  const gradeData = grade(path, start, end, sample)
  if (!gradeData) return
  const { heights, native, water } = gradeData
  const cells: TrailCell[] = []
  let suspended = 0, cost = 0
  for (const [i, [x, z]] of path.entries()) {
    const y = heights[i]
    const depth = native[i] - y
    const gap = native[i] < water[i] || depth <= -5
    suspended = gap ? suspended + 1 : 0
    const work = gap ? 'suspension' : depth >= 5 ? 'tunnel' : undefined
    const high = heights[i + 1] > y ? path[i + 1] : heights[i - 1] > y ? path[i - 1] : undefined
    const facing = high ? architectureDirections.findIndex(([dx, dz]) => x + dx === high[0] && z + dz === high[1]) : -1
    const pier = gap && (suspended === 1 || suspended % 23 === 0) && native[i] > y - 34
    cells.push({
      at: [x, y, z], nativeY: native[i], work, columnSupport: pier,
      surface: gap ? style.wood : work ? style.stone : style.paving,
      stair: facing < 0 ? undefined : (gap ? Block.OakStairs : style.stairs) + facing,
    })
    cost += 1 + (gap ? 5 + Math.min(16, -depth * .15) : Math.abs(depth) * .35)
  }
  return { cells: masonryCrossings(cells, style, 'suspension'), cost }
}

/** Survey continuous grades across dry ground, ravines and open water, leaving the channel clear below the deck. */
export function suspensionTrail(start: Vec3, end: Vec3, ground: TrailGround, water: (x: number, z: number) => number,
  style: TrailMaterials, fixed?: (x: number, z: number) => number | undefined, quickSurvey = false) {
  const distance = trailDistance(start, end)
  if (distance < 2) return
  const [ax, , az] = start, [bx, , bz] = end
  const paths: Point[][] = [[[ax, bz]], [[bx, az]]]
  for (const split of [.3, .5, .7]) {
    const x = Math.round(ax + (bx - ax) * split), z = Math.round(az + (bz - az) * split)
    paths.push([[x, az], [x, bz]], [[ax, z], [bx, z]])
  }
  for (const offset of [5, -5, 13, -13]) {
    paths.push([[ax + offset, az], [ax + offset, bz]], [[ax, az + offset], [bx, az + offset]])
  }
  const heights = new Map<number, ReturnType<Survey>>()
  const sample: Survey = (x, z) => {
    const key = trailKey(x, z)
    if (!heights.has(key)) {
      const at = ground(x, z)
      heights.set(key, at ? { native: at[1], water: water(x, z), fixed: fixed?.(x, z) } : undefined)
    }
    return heights.get(key)
  }
  let best: ReturnType<typeof build>
  for (const [index, bends] of paths.entries()) {
    const path = align(start, end, bends)
    const candidate = path && build(path, start, end, sample, style)
    if (candidate && (!best || candidate.cost < best.cost)) best = candidate
    if (quickSurvey && distance > 384 && index >= 3 && best) break
  }
  return best?.cells
}
