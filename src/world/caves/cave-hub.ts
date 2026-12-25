import { Block } from '../block-ids'
import type { Vec3 } from '../grid'
import { hashAt } from '../noise'
import { WATERLINE } from '../ocean'
import type { Terrain } from '../terrain'
import { caveClimate } from './cave-biomes'
import type { CaveBounds, CaveLiquid } from './cave-carver'

/** Every district of this size grows one network near the surface and one deep below it. */
export const DISTRICT = 160
const HALF = DISTRICT / 2
/** Rock left between districts and between both depths, so their liquids cannot meet. */
const PARTITION = 3
const DEEP_CEILING = -118
const UPPER_FLOOR = -104
const DEEP_FLOOR = -286
/** Height of a cavern's centre above its floor. */
export const CENTER_RISE = 5

export type CaveDepth = 'upper' | 'deep'

/** The main cavern of a network. Its liquid level holds for every passage that belongs to it. */
export interface CaveHub {
  readonly center: Vec3
  readonly floor: number
  readonly depth: CaveDepth
  /** Filled by the open sea and entered by diving. */
  readonly drowned: boolean
  readonly liquid?: CaveLiquid
  readonly bounds: CaveBounds
}

export const districtOf = (at: number) => Math.floor((at + HALF) / DISTRICT)
/** Every district of an island, the middle ones first. */
export function districtsFromCenter({ minX, maxX, minZ, maxZ }: Terrain) {
  const districts: (readonly [number, number])[] = []
  for (let tz = districtOf(minZ); tz <= districtOf(maxZ); tz++) for (let tx = districtOf(minX); tx <= districtOf(maxX); tx++) {
    districts.push([tx, tz])
  }
  return districts.sort((a, b) => Math.hypot(...a) - Math.hypot(...b))
}

/** Lowest centre of a passage that stays clear of the liquid in a hub's district. */
export const dryAbove = ({ liquid }: CaveHub) => (liquid?.level ?? -Infinity) + CENTER_RISE

function bounds(tx: number, tz: number, depth: CaveDepth): CaveBounds {
  const inset = HALF - PARTITION
  const [minY, maxY] = depth === 'upper' ? [UPPER_FLOOR - PARTITION, Infinity] : [DEEP_FLOOR - PARTITION, DEEP_CEILING + PARTITION]
  return { minX: tx * DISTRICT - inset, maxX: tx * DISTRICT + inset - 1, minZ: tz * DISTRICT - inset, maxZ: tz * DISTRICT + inset - 1, minY, maxY }
}

export const lowestPassage = (depth: CaveDepth) => depth === 'upper' ? UPPER_FLOOR : DEEP_FLOOR
export const highestPassage = (depth: CaveDepth) => depth === 'upper' ? Infinity : DEEP_CEILING

/** Find the main cavern of a district from a few surface probes, before any passage is planned. */
export function surveyHub(terrain: Terrain, seed: number, tx: number, tz: number, depth: CaveDepth): CaveHub | undefined {
  const roll = (tag: number) => hashAt(tx, tag + (depth === 'deep' ? 60 : 0), tz, seed)
  if (roll(8400) < .08) return
  for (let i = 0; i < 6; i++) {
    const x = tx * DISTRICT + Math.round(56 * (roll(8401 + i * 2) - .5))
    const z = tz * DISTRICT + Math.round(56 * (roll(8402 + i * 2) - .5))
    if (terrain.edgeDistance(x, z) < 20) continue
    const surface = terrain.surface(x, z)
    const water = terrain.waterlineAt(x, z)
    const place = depth === 'deep' ? deepFloor(surface, roll(8420)) : upperFloor(surface, water, roll(8420))
    if (!place) continue
    const { floor, drowned } = place
    const liquid = drowned ? { block: Block.Water, level: WATERLINE } : hubLiquid(terrain, depth, floor, roll(8421), roll(8422))
    return { center: [x, floor + CENTER_RISE, z], floor, depth, drowned, liquid, bounds: bounds(tx, tz, depth) }
  }
}

function deepFloor(surface: number, roll: number) {
  if (surface > -60) return { floor: -150 - Math.floor(roll * 88), drowned: false }
}

function upperFloor(surface: number, water: number, roll: number) {
  if (surface > water + 3) return { floor: Math.min(surface - 32, -10 - Math.floor(roll * 32)), drowned: false }
  if (water === WATERLINE && surface < WATERLINE - 7 && surface > -58) return { floor: surface - 22 - Math.floor(roll * 18), drowned: true }
}

/** Some lakes only fill the lowest passages, others reach the shore of the main cavern. */
function hubLiquid(terrain: Terrain, depth: CaveDepth, floor: number, kind: number, height: number): CaveLiquid | undefined {
  const { water, lava } = caveClimate(terrain.biome)[depth]
  if (kind < lava) return { block: Block.Lava, level: floor - 1 }
  if (kind < lava + water) return { block: Block.Water, level: height < .65 ? floor - 1 : floor - 9 }
}
