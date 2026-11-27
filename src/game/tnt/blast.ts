import { Block } from '../../world/block-ids'
import type { BlockReader, Vec3 } from '../../world/grid'
import { hashAt } from '../../world/noise'
import { blastResistance } from './blast-resistance'

export const BLAST_RADIUS = 3.6
export const MAX_BLAST_CELLS = 180
/** Share by which the reach of single cells varies, so craters come out ragged instead of perfectly round. */
const RAGGEDNESS = .1
/** Resistance a blast overcomes at its centre; it falls off linearly towards the reach. */
const BLAST_POWER = 4

/** A removed cell and the block it held, which the client needs for debris of the right colour. */
export type BlastCell = [x: number, y: number, z: number, block: number]
export interface BlastSite {
  read: BlockReader
  /** Cells inside protected zones that no explosion may change. */
  sheltered(cell: Vec3): boolean
}
export interface BlastPlan {
  /** Blocks the blast breaks, nearest first. */
  removed: BlastCell[]
  /** Other charges in reach, which the blast sets off instead of breaking. */
  charges: Vec3[]
}

interface Candidate { cell: Vec3; block: number; distance: number }

/** Strength of the blast that reaches `cell` at `distance` from the centre, with seeded jitter per cell. */
function strengthAt([x, y, z]: Vec3, distance: number, seed: number) {
  const reach = BLAST_RADIUS * (1 + (hashAt(x, y, z, seed) - .5) * 2 * RAGGEDNESS)
  return Math.max(0, 1 - distance / reach) * BLAST_POWER
}

/** Every non-air cell around `center` that the blast reaches at all, nearest first in a fixed order. */
function candidates([cx, cy, cz]: Vec3, { read, sheltered }: BlastSite, seed: number): Candidate[] {
  const span = Math.ceil(BLAST_RADIUS * (1 + RAGGEDNESS))
  const found: Candidate[] = []
  for (let dy = -span; dy <= span; dy++) for (let dz = -span; dz <= span; dz++) for (let dx = -span; dx <= span; dx++) {
    const cell: Vec3 = [cx + dx, cy + dy, cz + dz]
    const distance = Math.hypot(dx, dy, dz)
    const block = read(...cell)
    if (block === Block.Air || strengthAt(cell, distance, seed) <= 0 || sheltered(cell)) continue
    found.push({ cell, block, distance })
  }
  return found.sort((a, b) => a.distance - b.distance)
}

/**
 * Decide what a charge exploding at the cell `center` breaks: blocks whose blast resistance the falling blast strength
 * overcomes, at most `limit` of them and nearest first, and the other charges it sets off. Pure and deterministic
 * for the same world, `seed` and limit.
 */
export function planBlast(center: Vec3, site: BlastSite, seed: number, limit = MAX_BLAST_CELLS): BlastPlan {
  const removed: BlastCell[] = []
  const charges: Vec3[] = []
  for (const { cell, block, distance } of candidates(center, site, seed)) {
    if (block === Block.Tnt) charges.push(cell)
    else if (removed.length < limit && strengthAt(cell, distance, seed) > blastResistance(block)) removed.push([...cell, block])
  }
  return { removed, charges }
}
