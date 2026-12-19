import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { pane } from '../../drawing/bearings'

/** Half widths of the glass rows from the kerb to the crown. */
const domeRows = [8, 8, 8, 8, 7, 7, 6, 5, 4, 2] as const
export const DOME_HALF = domeRows[0]
/** Height of the closed crown above the lawn. */
export const CROWN = domeRows.length
/** How many blocks of a straight side each bevelled corner takes away. */
const bevel = (half: number) => Math.round(half * 3 / 8)

/** Whether a column lies in a square of the given half width with bevelled corners. */
export const inPlan = (half: number, x: number, z: number) =>
  Math.max(Math.abs(x), Math.abs(z)) <= half && Math.abs(x) + Math.abs(z) <= half * 2 - bevel(half)

/** Whether a column lies behind the wall of such a square; the wall is joined face to face even round its corners. */
const insidePlan = (half: number, x: number, z: number) =>
  [-1, 0, 1].every(dx => [-1, 0, 1].every(dz => inPlan(half, x + dx, z + dz)))

/** Whether a cell lies in the air under the glass. */
export const underGlass = (x: number, y: number, z: number) => insidePlan(domeRows[y - 1] ?? -1, x, z)

/**
 * An airtight dome on a low kerb: four broad ribs run up the bevelled corners, where upright panes could never meet,
 * and the glass between them ends cleanly on their flanks.
 */
export function gardenDome(p: PrefabBuilder, rib: number) {
  for (const [row, half] of domeRows.entries()) {
    const y = row + 1, above = domeRows[y] ?? -1
    for (let x = -half; x <= half; x++) for (let z = -half; z <= half; z++) {
      if (!inPlan(half, x, z)) continue
      if (insidePlan(half, x, z)) {
        if (!insidePlan(above, x, z)) p.cell(x, y, z, B.RoofSkylight)
        continue
      }
      const corner = Math.min(Math.abs(x), Math.abs(z)) >= half - bevel(half)
      p.cell(x, y, z, corner || !row ? rib : pane(p, B.PromenadeWindow, Math.abs(x) > Math.abs(z)))
    }
  }
  p.box(0, CROWN, 0, 0, CROWN + 2, 0, rib)
  p.cell(0, CROWN + 3, 0, B.QuartzLantern)
}
