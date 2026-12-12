import { Block as B } from '../../../../block-ids'
import { HOUSE, TOWER, type CountingStyle, type HouseFrame } from './plan'
import { PIER } from './walls'

/**
 * A square wind tower on the rear corner. Two slits a side catch the breeze, a crosswise partition behind them turns
 * it down the shaft, and at the foot the shaft stands open to the sorting room.
 */
export function windTower(f: HouseFrame, { infill }: CountingStyle) {
  const { x, z, half: h, slit, top } = TOWER
  f.box(x - h, 1, z - h, x + h, top, z + h, PIER)
  f.box(x - h + 1, 1, z - h + 1, x + h - 1, top - 1, z + h - 1, B.Air)
  f.box(x - 1, 1, z + h, x + 1, 3, z + h, B.Air)
  f.box(x, slit - 1, z - 1, x, top - 1, z + 1, B.CedarBoards)
  f.box(x - 1, slit - 1, z, x + 1, top - 1, z, B.CedarBoards)
  f.cell(x, slit - 2, z, B.HangingLantern)
  for (const s of [-1, 1]) for (const at of [-1, 1]) {
    f.box(x + at, HOUSE.roof + 2, z + s * h, x + at, slit - 2, z + s * h, infill)
    f.box(x + s * h, HOUSE.roof + 2, z + at, x + s * h, slit - 2, z + at, infill)
    f.box(x + at, slit, z + s * h, x + at, top - 2, z + s * h, B.Air)
    f.box(x + s * h, slit, z + at, x + s * h, top - 2, z + at, B.Air)
  }
  for (const y of [slit - 1, top]) band(f, y)
  for (const dx of [-h - 1, h + 1]) for (const dz of [-h - 1, h + 1]) f.cell(x + dx, top + 1, z + dz, PIER)
}

/** A moulding that runs round the outside of the shaft, one block proud of it. */
function band(f: HouseFrame, y: number) {
  const { x, z, half } = TOWER, r = half + 1
  for (const s of [-r, r]) {
    f.box(x - r, y, z + s, x + r, y, z + s, B.ShellRelief)
    f.box(x + s, y, z - r, x + s, y, z + r, B.ShellRelief)
  }
}
