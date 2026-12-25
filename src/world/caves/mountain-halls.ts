import type { Vec3 } from '../grid'
import { hashAt } from '../noise'
import type { Terrain } from '../terrain'
import { CENTER_RISE, DISTRICT, districtBounds, type CaveHub } from './cave-hub'
import { zoneOf } from './zones/cave-zone'

const LOWEST_FLOOR = 32
const STOREY = 84
const JITTER = 16
/** Rock that has to rise above the floor of a hall, and around the passages between halls. */
const HALL_COVER = 36
const PASSAGE_COVER = 16
const TRIES = 10

type Surface = Pick<Terrain, 'surface'>

/** Lowest ground on a ring around a point and at the point itself. */
function lowestGround(terrain: Surface, x: number, z: number, radius: number) {
  const ring = Array.from({ length: 8 }, (_, i) => {
    const angle = i / 4 * Math.PI
    return terrain.surface(Math.round(x + Math.cos(angle) * radius), Math.round(z + Math.sin(angle) * radius))
  })
  return Math.min(terrain.surface(x, z), ...ring)
}

/** Whether a passage can wind from one point to another without breaking out of the slope. */
export function buried(terrain: Surface, from: Vec3, to: Vec3, radius: number) {
  const count = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / 14)
  for (let i = 0; i <= count; i++) {
    const [x, y, z] = from.map((value, axis) => Math.round(value + (to[axis] - value) * i / count))
    if (lowestGround(terrain, x, z, radius) < y + PASSAGE_COVER) return false
  }
  return true
}

/** Stack great halls inside a mountain, each reached from the one below. A hill too low for one yields none. */
export function surveyMountainHalls(terrain: Terrain, seed: number, tx: number, tz: number, foot: CaveHub): CaveHub[] {
  const halls: CaveHub[] = []
  if (foot.drowned) return halls
  for (let storey = 0; ; storey++) {
    const hall = surveyHall(terrain, seed, tx, tz, storey, halls.at(-1) ?? foot)
    if (!hall) return halls
    halls.push(hall)
  }
}

function surveyHall(terrain: Terrain, seed: number, tx: number, tz: number, storey: number, below: CaveHub): CaveHub | undefined {
  const roll = (tag: number) => hashAt(tx, tag + storey * 40, tz, seed + 8900)
  const lowest = LOWEST_FLOOR + storey * STOREY
  for (let i = 0; i < TRIES; i++) {
    const x = tx * DISTRICT + Math.round(72 * (roll(1 + i * 2) - .5)), z = tz * DISTRICT + Math.round(72 * (roll(2 + i * 2) - .5))
    const room = lowestGround(terrain, x, z, 22) - HALL_COVER - lowest
    if (room < 0) continue
    const floor = lowest + Math.floor(Math.min(room, roll(0) * JITTER))
    const center: Vec3 = [x, floor + CENTER_RISE, z]
    if (!buried(terrain, center, below.center, 15)) continue
    return { center, floor, depth: 'mountain', drowned: false, zone: zoneOf(terrain.biome, false, roll(30)), bounds: districtBounds(tx, tz, 'mountain') }
  }
}
