import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { HOUSE, closingRow, inOctagon, insideOctagon, profiles, side, type Profile } from './plan'

export interface DomeStyle {
  /** Leaded glass, first of its two orientations. */
  readonly glass: number
  readonly rib: number
  /** Openwork between the ribs on the four slanting sides. */
  readonly lattice: number
  readonly profile: Profile
}

const tallest = profiles.Zwiebel.length

/**
 * A pointed dome of glass over the octagonal drum. Leaded panes stand in the four straight sides and roof glass
 * lies on every step between two rows. Eight metal ribs run along the edges up to the tip, and a diamond lattice
 * fills the slanting sides, where the grid has no pane to offer.
 */
export function glassDome(p: PrefabBuilder, style: DomeStyle) {
  const rows: readonly number[] = profiles[style.profile]
  for (const [row, half] of rows.entries()) {
    const y = HOUSE.dome + row, above = rows[row + 1] ?? -1, below = rows[row - 1] ?? half
    for (let x = -half; x <= half; x++) for (let z = -half; z <= half; z++) {
      if (!inOctagon(half, x, z)) continue
      const wall = !insideOctagon(half, x, z)
      // A row wider than the one below needs a floor for its overhang, a row wider than the one above a roof.
      const overhang = half > below && !insideOctagon(below, x, z)
      if (wall) p.cell(x, y, z, face(p, style, half, x, z))
      else if (overhang) p.cell(x, y, z, style.rib)
      else if (!insideOctagon(above, x, z)) p.cell(x, y, z, step(style, half, above, x, z))
    }
  }
  p.cell(0, HOUSE.dome + rows.length, 0, B.Amethyst)
  p.cell(0, HOUSE.dome + rows.length + 1, 0, B.QuartzLantern)
}

/** The upright part of one row: panes along the straight sides, a rib at each edge and lattice on the slant. */
function face(p: PrefabBuilder, { glass, rib, lattice }: DomeStyle, half: number, x: number, z: number) {
  const near = Math.min(Math.abs(x), Math.abs(z))
  if (near < side(half)) return glass + (p.rotation + Number(Math.abs(x) > Math.abs(z))) % 2
  return near === side(half) ? rib : lattice
}

/** The flat part where the next row stands further in. The ribs keep their line across it. */
function step({ rib, lattice }: DomeStyle, half: number, above: number, x: number, z: number) {
  const near = Math.min(Math.abs(x), Math.abs(z))
  if (above < 0 || (near >= side(above) && near <= side(half))) return rib
  return near < side(above) ? B.RoofSkylight : lattice
}

/** A quarter of the threads: column, length in blocks and the stone at the end. */
const finds = [
  [2, 4, 3, B.Amethyst], [4, 2, 3, B.Sunlens], [1, 2, 3, B.Quartz],
] as const

/**
 * Twelve finds hang on woollen threads from the ribs. One of them is no crystal but a tin button.
 */
export function hangingFinds(p: PrefabBuilder, { profile }: DomeStyle) {
  for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) for (const [i, [u, v, length, stone]] of finds.entries()) {
    const x = sx * u, z = sz * v
    const top = HOUSE.dome + closingRow(profiles[profile], x, z) - 1
    const end = top - length - Number(sx === sz) * (i % 2 + 1)
    p.box(x, end + 1, z, x, top, z, B.HempBridgeHanger)
    p.cell(x, end, z, sx < 0 && sz > 0 && i === 2 ? B.TinPlate : stone)
  }
}

/** Two crowns of lamps on a long chain under the tip. At night they make the whole dome a lantern. */
export function chandelier(p: PrefabBuilder, { profile }: DomeStyle) {
  const y = HOUSE.dome + 3
  p.box(0, y, 0, 0, HOUSE.dome + profiles[profile].length - 2, 0, B.CopperBridgeHanger)
  for (const [tier, arm] of [[y, 2], [y + 3, 1]]) {
    p.box(-arm, tier, 0, arm, tier, 0, B.CopperFence)
    p.box(0, tier, -arm, 0, tier, arm, B.CopperFence)
    for (const [x, z] of [[arm, 0], [-arm, 0], [0, arm], [0, -arm]]) p.cell(x, tier - 1, z, B.HangingLantern)
  }
}

/** Highest local block any profile reaches, for the building's published height. */
export const DOME_TOP = HOUSE.dome + tallest + 1
