import { Block as B } from '../../../../block-ids'
import { regionalBlockIds } from '../../../../regional-block-ids'
import type { LaneFrame } from './frame'
import { Bearing } from './frame'
import type { Terrace } from './plan'

/** Chalk strokes, red chalk for a painted leaf and ochre for the light in a painted window. */
const STROKES = regionalBlockIds.kreidebruch, LEAF = B.OxbloodPanel, GLOW = B.OchrePanel

/** Draw a door flush into the wall that fills row `z`, with its threshold below `y`. */
export function paintedDoor(f: LaneFrame, x: number, y: number, z: number) {
  f.box(x - 1, y, z, x + 1, y + 2, z, STROKES)
  f.box(x, y, z, x, y + 1, z, LEAF)
}

export function paintedWindow(f: LaneFrame, x: number, y: number, z: number) { f.cell(x, y, z, GLOW) }

/**
 * The show side of one lane: doors and windows in the rock face under a continuous cedar awning. Real doors sit in
 * a frame and a reveal. The painted ones lie flush in the chalk, as red as the cedar from far away.
 */
export function lanefront(f: LaneFrame, terrace: Terrace, frame: number) {
  const { floor, face, doors, light, sham, awning: [from, to], lamps } = terrace
  for (const { x, leaf } of doors) {
    if (leaf) {
      f.box(x - 1, floor + 1, face, x + 1, floor + 3, face, frame)
      f.cell(x, floor, face, B.LimestoneAshlar)
      f.door(x, floor + 1, face, leaf === 'ajar')
    } else {
      paintedDoor(f, x, floor + 1, face)
    }
  }
  for (const x of light) f.cell(x, floor + 2, face, f.pane(B.StoneWindow))
  for (const x of sham) paintedWindow(f, x, floor + 2, face)
  f.box(from, floor + 4, face - 1, to, floor + 4, face - 1, f.rising(B.CedarRoof, Bearing.uphill))
  for (const x of lamps) f.cell(x, floor + 3, face - 1, B.HangingLantern)
}
