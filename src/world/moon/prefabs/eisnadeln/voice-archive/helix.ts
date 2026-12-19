import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../../../prefabs/island/prefab-builder'
import { eachColumn } from '../../drawing/sculpt'
import { NEEDLE } from './plan'

const TURN = Math.PI * 2
/** Rise of one full turn. Neighbouring treads then differ by half a block at most. */
const PITCH = 10
/** Bearing of the lowest tread, clockwise from the entrance. */
const START = .9
const WELL = 2.6
const MIDDLE = 4.2
const HEADROOM = 4

/** Feet height of the tread over a column on a given turn, in half blocks. */
function tread(x: number, z: number, turn: number) {
  const bearing = (Math.atan2(x, z) - START + TURN * 2) % TURN
  return Math.round((turn + bearing / TURN) * PITCH * 2) / 2
}

/** Whether the gallery floor stays open over a column, for the well and for heads on the last treads. */
export function stairwell(x: number, z: number) {
  const radius = Math.hypot(x, z), below = NEEDLE.gallery - tread(x, z, Math.floor(NEEDLE.gallery / PITCH))
  return radius <= NEEDLE.room && (radius < WELL || (below > 0 && below < HEADROOM))
}

/** A winding stair of half steps along the wall, open to the well in the middle. */
export function helix(p: PrefabBuilder) {
  eachColumn(Math.floor(NEEDLE.room), (x, z) => {
    const radius = Math.hypot(x, z)
    if (radius > NEEDLE.room || radius < WELL) return
    for (let turn = 0; turn * PITCH < NEEDLE.gallery; turn++) {
      const rise = tread(x, z, turn), whole = Math.floor(rise)
      if (rise <= 0 || rise > NEEDLE.gallery) continue
      p.cell(x, whole, z, radius < WELL + .9 ? B.RimeveinPillar : B.Rimeglass)
      if (rise > whole) p.cell(x, whole + 1, z, B.SlateAshlarHalf)
    }
  })
}

/** Local stopping points along the middle of the stair as [x, feet, z], an eighth of a turn apart. */
export function helixWalk() {
  const steps = Math.floor(NEEDLE.gallery / PITCH * 8)
  return Array.from({ length: steps }, (_, step) => {
    const bearing = START + (step + .5) / 8 * TURN
    const x = Math.round(Math.sin(bearing) * MIDDLE), z = Math.round(Math.cos(bearing) * MIDDLE)
    return { x, z, feet: 1 + tread(x, z, Math.floor((step + .5) / 8)) }
  })
}
