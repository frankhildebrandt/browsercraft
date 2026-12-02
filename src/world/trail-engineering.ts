import { architectureDirections } from '../blocks/geometry'
import type { IslandBiome } from './biomes'
import { Block } from './block-ids'
import type { TrailCell, TrailGround } from './graded-trail'
import type { Vec3 } from './grid'
import { hashAt } from './noise'
import { bridgeStyle } from './bridge-style'
import { prefabPalette } from './prefabs/island/palette'
import type { PrefabDesign } from './prefabs/island/prefab-design'

const passage = { trimOffset: 0, family: 'trail' } satisfies Pick<PrefabDesign, 'trimOffset' | 'family'>

export function trailMaterials(biome: IslandBiome, seed: number, [x, y, z]: Vec3) {
  const hue = Math.floor(hashAt(x, y + 385, z, seed) * 24)
  const { stone, trim, wood, beam, light } = prefabPalette(biome, passage, hue)
  const timber = hue % 2 === 0
  const stairs = biome === 'urban' ? Block.FlemishStairs : biome === 'kronenfall' ? Block.CrownStairs
    : biome === 'nebelkrone' ? Block.CryptStairs : stone === Block.Sandstone ? Block.SandstoneStairs
      : stone === Block.BasaltBricks || stone === Block.SlagBrick ? Block.BasaltStairs : Block.StoneStairs
  const paving = biome === 'urban' ? Block.GardenPaving : hue % 3 === 0 ? trim : stone
  return { stone, trim, wood, beam, light, timber, stairs, paving, bridge: bridgeStyle(biome, hue) }
}

export type TrailMaterials = ReturnType<typeof trailMaterials>

export const sameTrailColumn = (a: Vec3, b: Vec3) => a[0] === b[0] && a[2] === b[2]
export const trailDistance = (a: Vec3, b: Vec3) => Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2])

/** Measure the total ascent and descent, including unavoidable changes at the landings. */
export function elevationTravel(cells: readonly TrailCell[]) {
  let travel = 0
  for (let i = 1; i < cells.length; i++) travel += Math.abs(cells[i].at[1] - cells[i - 1].at[1])
  return travel
}

/** Favor fewer stairs and detours while charging for earthworks and structures. */
export function walkingGradeCost(cells: readonly TrailCell[]) {
  let cost = cells.length - 1 + 3 * elevationTravel(cells)
  for (let i = 1; i < cells.length; i++) {
    const { at: [, y], nativeY = y, work } = cells[i]
    cost += work ? 1.5 + .08 * Math.abs(y - nativeY) : .35 * Math.abs(y - nativeY)
  }
  return cost
}

function corridor(start: Vec3, bends: readonly Vec3[], end: Vec3) {
  const path: Vec3[] = [start]
  for (const [x, , z] of [...bends, end]) {
    const [px, , pz] = path.at(-1)!
    if (px !== x && pz !== z) return []
    for (let step = 1; step <= Math.abs(px - x) + Math.abs(pz - z); step++) {
      path.push([px + step * Math.sign(x - px), 0, pz + step * Math.sign(z - pz)])
    }
  }
  return path
}

function gradeCorridor(path: readonly Vec3[], start: Vec3, end: Vec3, ground: TrailGround, style: TrailMaterials,
  valid: (x: number, y: number, z: number) => boolean, runPerStep: number, shortDecks: boolean) {
  const rise = Math.abs(end[1] - start[1])
  const straight = path.flatMap((at, i) => {
    if (i < 2 || i >= path.length - 2) return []
    const [x, , z] = at, [px, , pz] = path[i - 1], [nx, , nz] = path[i + 1]
    return nx - x === x - px && nz - z === z - pz ? [i] : []
  })
  if (rise * runPerStep > straight.length || path.length > 220) return
  const ascending = end[1] >= start[1]
  const stepAt = new Set(Array.from({ length: rise }, (_, i) => straight[Math.floor((i + .5) * straight.length / rise)]))
  const cells: TrailCell[] = []
  let y = start[1], span = 0, cover = 0, cost = 0
  for (const [i, [x, , z]] of path.entries()) {
    const native = ground(x, z)
    const step = stepAt.has(i)
    if (step && !ascending) y--
    if (!native || !valid(x, y, z)) return
    const depth = native[1] - y
    if (depth < (shortDecks ? -14 : -30) || depth > 45) return
    span = depth < -3 ? span + 1 : 0
    cover = depth >= 5 ? cover + 1 : 0
    if (span > (shortDecks ? 18 : 42) || cover > 64) return
    const neighbor = path[i + (ascending ? 1 : -1)]
    const facing = step ? architectureDirections.findIndex(([dx, dz]) => x + dx === neighbor[0] && z + dz === neighbor[2]) : -1
    const work = span ? 'deck' : cover ? 'tunnel' : undefined
    cells.push({ at: [x, y, z], nativeY: native[1], work,
      surface: span ? style.wood : cover ? style.stone : style.paving,
      stair: facing < 0 ? undefined : (span ? Block.OakStairs : style.stairs) + facing,
      columnSupport: span > 0 && (span - 1) % 6 === 0 })
    cost += 1 + Math.abs(depth) * (work ? .5 : 1)
    if (step && ascending) y++
  }
  return { cells, cost }
}

/** Grade a short bypass through rock or across a narrow gap when a trail cannot follow the relief. */
export function engineerTrail(start: Vec3, end: Vec3, ground: TrailGround, style: TrailMaterials,
  valid = (_x: number, _y: number, _z: number) => true, runPerStep = 1, shortDecks = false) {
  if (trailDistance(start, end) > 219) return
  const [sx, , sz] = start, [ex, , ez] = end
  const mx = Math.round((sx + ex) / 2), mz = Math.round((sz + ez) / 2)
  const bends: Vec3[][] = [
    [[ex, 0, sz]], [[sx, 0, ez]],
    [[mx, 0, sz], [mx, 0, ez]], [[sx, 0, mz], [ex, 0, mz]],
  ]
  const candidates = sx === ex || sz === ez ? [[]] : bends
  return candidates.map(points => corridor(start, points, end))
    .filter(path => path.length >= 2)
    .map(path => gradeCorridor(path, start, end, ground, style, valid, runPerStep, shortDecks))
    .filter(result => result !== undefined)
    .sort((a, b) => shortDecks ? walkingGradeCost(a.cells) - walkingGradeCost(b.cells) : a.cost - b.cost)[0]?.cells
}
