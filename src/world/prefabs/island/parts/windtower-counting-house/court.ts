import { Block as B } from '../../../../block-ids'
import { COURT, type HouseFrame } from './plan'

const PALM = { x: -2, z: -2, height: 11 } as const
const WELL = { x: 2, z: 2 } as const

/** A palm grows out of the first hole dug for the well, and the well stands beside it. */
export function court(f: HouseFrame) {
  for (const x of [-COURT.x, COURT.x]) f.box(x, 0, -COURT.z, x, 0, COURT.z, B.ShellRelief)
  for (const z of [-COURT.z, COURT.z]) f.box(-COURT.x, 0, z, COURT.x, 0, z, B.ShellRelief)
  palm(f)
  const { x, z } = WELL
  f.box(x - 1, 1, z - 1, x + 1, 1, z + 1, B.Travertine)
  f.cell(x, 1, z, B.Air)
  f.cell(x, 0, z, B.Water)
  f.cell(x + 1, 2, z - 1, B.CeramicJug)
  f.workspot('water', x, z + 2, [x, z], 1)
  f.workspot('sweep', 0, 0, [PALM.x, PALM.z], 1)
}

/** The crown opens above the roofs, so its fronds leave the gallery walks clear. */
function palm(f: HouseFrame) {
  const { x, z, height } = PALM
  f.cell(x, 0, z, B.CoralSand)
  f.box(x, 1, z, x, height, z, B.AcaciaLog)
  const y = height + 1
  f.cell(x, y, z, B.PalmLeaves)
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    f.box(x + dx, y, z + dz, x + 2 * dx, y, z + 2 * dz, B.PalmLeaves)
    f.box(x + 3 * dx, y - 1, z + 3 * dz, x + 3 * dx, y, z + 3 * dz, B.PalmLeaves)
    f.cell(x + 4 * dx, y - 1, z + 4 * dz, B.PalmLeaves)
  }
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) {
    f.cell(x + dx, y, z + dz, B.PalmLeaves)
    f.cell(x + 2 * dx, y, z + dz, B.PalmLeaves)
    f.box(x + 2 * dx, y - 1, z + 2 * dz, x + 2 * dx, y, z + 2 * dz, B.PalmLeaves)
  }
}
