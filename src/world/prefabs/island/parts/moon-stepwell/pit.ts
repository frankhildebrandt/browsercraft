import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

export interface WellStone {
  readonly body: number
  readonly stair: number
  /** Pillars, parapet copings and the kiosk domes. */
  readonly trim: number
  /** Carved panels in the niches of the back wall. */
  readonly relief: number
}

/** Number of tiers below ground, the rise between them and the half-width of the pool at the bottom. */
export const PIT = { tiers: 4, rise: 2, pool: 2 } as const
/**
 * Tier `k` is a ledge two rings wide whose outer ring has half-width `tierHalf(k)` and whose floor blocks lie at
 * `tierFloor(k)`. Tier −1 is the paved ground round the opening, and the last tier is the walkway round the pool.
 */
export const tierFloor = (k: number) => -PIT.rise * (k + 1)
export const tierHalf = (k: number) => 10 - 2 * k
/** Distance from a side's middle to the lower tread of each flight from tier `k` down to `k + 1`. */
export const flightOffset = (k: number) => Math.abs(k) % 2 === 1 ? tierHalf(k + 1) - 2 : 1

/**
 * An inverted stepped pyramid sunk into the ground. Each tier is a ledge two blocks below the one above.
 * On the front and both flanks a pair of two-step flights leads from every tier down to the next. The flights
 * stand on the outer ring of the lower ledge, so its inner ring stays free to walk along. Each pair is mirrored
 * about the side's middle and climbs away from it. From tier to tier the pairs move between the middle and the
 * corners, so the flights draw zigzags down the walls. The back wall has no stairs and a lit niche on every tier.
 */
export function steppedPit(p: PrefabBuilder, stone: WellStone) {
  const { tiers } = PIT
  const ground = tierHalf(0) + 1, bottom = tierFloor(tiers - 1)
  p.box(-ground, bottom - 1, -ground, ground, 0, ground, stone.body)
  for (let k = 0; k < tiers; k++) {
    const h = tierHalf(k), y = tierFloor(k)
    p.box(-h, y + 1, -h, h, y + PIT.rise, h, B.Air)
  }
  for (let k = -1; k + 1 < tiers; k++) for (const side of [0, 1, 3] as const) flights(p, stone, k, side)
  for (let k = 1; k < tiers; k++) niche(p, stone, k)
  pool(p, stone)
}

/** Local X/Z of a cell on ring `ring` at `along` from the middle of side 0 (front, +Z), 1 (west, −X) or 3 (east, +X). */
const lay = (side: 0 | 1 | 3, ring: number, along: number): [number, number] =>
  side === 0 ? [along, ring] : side === 1 ? [-ring, along] : [ring, along]

/** Two flights from tier `k` down to tier `k + 1`, mirrored about the middle of `side`. */
function flights(p: PrefabBuilder, stone: WellStone, k: number, side: 0 | 1 | 3) {
  const ring = tierHalf(k + 1), low = tierFloor(k + 1) + 1, off = flightOffset(k)
  for (const s of [-1, 1]) {
    // The treads climb towards +along for s = 1 and towards −along for s = −1 (directions: 0 +Z, 1 −X, 2 −Z, 3 +X).
    const dir = side === 0 ? (s > 0 ? 3 : 1) : (s > 0 ? 0 : 2)
    const tread = stone.stair + (p.rotation + dir) % 4
    const [ax, az] = lay(side, ring, s * off), [bx, bz] = lay(side, ring, s * (off + 1))
    p.cell(ax, low, az, tread)
    p.cell(bx, low, bz, stone.body)
    p.cell(bx, low + 1, bz, tread)
  }
}

/**
 * A low niche in the back wall above tier `k`, with a carved panel between two lamps and two pillars. It is one
 * block high, because the course above it is the floor of the tier behind.
 */
function niche(p: PrefabBuilder, stone: WellStone, k: number) {
  const z = -tierHalf(k) - 1, y = tierFloor(k) + 1
  p.box(-1, y, z, 1, y, z, B.Air)
  p.cell(0, y, z - 1, stone.relief)
  for (const x of [-1, 1]) p.cell(x, y, z, B.QuartzLantern)
  for (const x of [-2, 2]) p.cell(x, y, z, stone.trim)
}

/** The moon pool at the bottom: still water round a pale pillar crowned with a lamp, with star lilies in it. */
function pool(p: PrefabBuilder, stone: WellStone) {
  const y = tierFloor(PIT.tiers - 1), r = PIT.pool
  p.box(-r, y - 1, -r, r, y - 1, r, stone.body)
  p.box(-r, y, -r, r, y, r, B.Water)
  p.box(0, y, 0, 0, y + 2, 0, B.MoonIvory)
  p.cell(0, y + 3, 0, B.QuartzLantern)
  for (const [x, z] of [[-2, -1], [1, 2], [2, -2], [-1, 1]]) p.cell(x, y, z, B.Starwort)
  for (const [x, z] of [[-4, -4], [4, -4]]) p.cell(x, y + 1, z, B.QuartzLantern)
  p.workspot('water', 0, r + 1, [0, 0], y + 1)
}
