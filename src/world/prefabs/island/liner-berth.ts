import { WATERLINE } from '../../ocean'
import { berthGround } from './parts/titanic/berth'

interface Coast {
  readonly minX: number
  readonly minZ: number
  readonly maxX: number
  readonly maxZ: number
  surface(x: number, z: number): number
}

type Built = (x: number, z: number) => boolean

export interface LinerBerth { readonly x: number; readonly z: number; readonly rotation: 0 | 1 | 2 | 3; readonly cost: number }

/** Half the length of quay and basin along the coast. */
const HALF = 150
/** Reach of the quay on the land side of the ship's centreline, and of the basin on the sea side. */
const LAND = 48
const SEA = 26
/** Ground higher than this above the water would leave the quay in a quarried gorge. */
const CLIFF = 18
const CUT_INTO_SHORE = 11

/** World position of a point `inward` of the seaward island boundary and `along` the coast a rotation faces. */
function coastPoint({ minX, minZ, maxX, maxZ }: Coast, rotation: number, inward: number, along: number): [number, number] {
  switch (rotation) {
    case 0: return [maxX - inward, along]
    case 1: return [along, maxZ - inward]
    case 2: return [minX + inward, along]
    default: return [along, minZ + inward]
  }
}

export interface Footprint { readonly minX: number; readonly maxX: number; readonly minZ: number; readonly maxZ: number }

/** World footprint of the ground a liner at `berth` is certain to cover, known without building her. */
export function berthFootprint({ x, z, rotation }: LinerBerth): Footprint {
  const { minX, maxX, minZ, maxZ } = berthGround
  const [x0, x1, z0, z1] = [
    [minX, maxX, minZ, maxZ], [-maxZ, -minZ, minX, maxX], [-maxX, -minX, -maxZ, -minZ], [minZ, maxZ, -maxX, -minX],
  ][rotation]
  return { minX: x + x0, maxX: x + x1, minZ: z + z0, maxZ: z + z1 }
}

/** Shores farther inside the island boundary than this are only surveyed for a liner port. */
const NEAR_SHORE = 260

/** Distance from the island boundary at which the first land shows along a stretch of coast. */
function shoreline(coast: Coast, rotation: number, along: number, limit: number) {
  for (let inward = 8; inward < limit; inward += inward < NEAR_SHORE ? 4 : 8) {
    for (let offset = -120; offset <= 120; offset += 40) {
      const [x, z] = coastPoint(coast, rotation, inward, along + offset)
      if (coast.surface(x, z) > WATERLINE) return inward
    }
  }
}

/** Earth to move for basin and quay, with penalties for cliffs and for a quay that no land reaches. */
function earthworks(coast: Coast, rotation: number, centre: number, along: number, built: Built, anywhere: boolean) {
  let cost = 0, backed = 0, samples = 0
  for (let offset = -HALF + 6; offset <= HALF - 6; offset += 12) {
    for (let across = -LAND; across <= SEA - 2; across += 8) {
      const [x, z] = coastPoint(coast, rotation, centre - across, along + offset)
      if (built(x, z)) return
      const height = coast.surface(x, z) - WATERLINE
      if (height > CLIFF) {
        if (!anywhere) return
        cost += 400
      }
      cost += across > -17 ? Math.max(0, height + 12) : Math.abs(height - 2)
    }
    const [x, z] = coastPoint(coast, rotation, centre + LAND + 4, along + offset)
    backed += Number(coast.surface(x, z) > WATERLINE)
    samples++
  }
  return cost + (1 - backed / samples) * 2400
}

/**
 * Survey all four coasts for a berth: the ship parallel to the shore with her port side to the land and open
 * sea to starboard. Berths come cheapest first and never touch `built` ground; `anywhere` keeps even those that
 * need a cut through high ground.
 */
export function linerBerths(coast: Coast, built: Built, anywhere: boolean): LinerBerth[] {
  const berths: LinerBerth[] = []
  for (const rotation of [0, 1, 2, 3] as const) {
    const [low, high] = rotation % 2 ? [coast.minX, coast.maxX] : [coast.minZ, coast.maxZ]
    const depth = rotation % 2 ? coast.maxZ - coast.minZ : coast.maxX - coast.minX
    const from = low + HALF + 8, to = high - HALF - 8
    const step = Math.max(24, Math.ceil((to - from) / 20))
    for (let along = from; along <= to; along += step) {
      const shore = shoreline(coast, rotation, along, anywhere ? depth / 2 : Math.min(NEAR_SHORE, depth / 2))
      if (shore === undefined) continue
      const centre = Math.max(SEA, shore - CUT_INTO_SHORE)
      const cost = earthworks(coast, rotation, centre, along, built, anywhere)
      if (cost === undefined) continue
      const [x, z] = coastPoint(coast, rotation, centre, along)
      berths.push({ x, z, rotation, cost })
    }
  }
  return berths.sort((a, b) => a.cost - b.cost)
}
