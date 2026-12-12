import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/**
 * Half-widths of the plinth, the shaft wall, the gallery deck and the eaves. Every storey is four blocks high;
 * `crown` is the floor of the topmost room and `eave` the height of the roof's lowest course.
 */
export const TOWER = { plinth: 5, wall: 4, deck: 6, eaves: 7, storey: 4, crown: 16, eave: 20 } as const

/** Floor heights from the chip store up to the crown room. */
export const FLOORS = [0, 4, 8, 12, TOWER.crown] as const

/** Two stone courses to one of timber near the ground, then turn about: the wall gets lighter as it rises. */
export const timberCourse = (y: number) => y <= 6 ? y % 3 === 0 : y % 2 === 0

const CORNERS = [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const

/**
 * The mortarless shaft: pale stone courses bound by cedar beams whose heads run past the corners, on a slate plinth
 * that follows the slope down to the ground. A single cedar trunk stands through all floors.
 */
export function bandedShaft(p: PrefabBuilder) {
  const { plinth, wall, crown } = TOWER
  for (let x = -plinth; x <= plinth; x++) for (let z = -plinth; z <= plinth; z++) {
    const quoin = Math.abs(x) === plinth && Math.abs(z) === plinth
    p.post(x, 0, z, quoin ? B.SlateAshlar : B.BlueSlate)
  }
  for (let y = 1; y < crown; y++) {
    p.box(-wall, y, -wall, wall, y, wall, timberCourse(y) ? B.CedarBoards : B.LimestoneAshlar)
    for (const [sx, sz] of CORNERS) beamEnds(p, sx * wall, y, sz * wall)
  }
  p.box(-wall + 1, 1, -wall + 1, wall - 1, crown, wall - 1, B.Air)
  for (const floor of FLOORS) p.box(-wall + 1, floor, -wall + 1, wall - 1, floor, wall - 1, B.CedarParquet)
  p.box(0, 1, 0, 0, TOWER.eave, 0, B.CedarLog)
  openings(p)
}

/** The two beams of a timber course cross at the corner and stick out one block past it. */
function beamEnds(p: PrefabBuilder, x: number, y: number, z: number) {
  if (!timberCourse(y)) return
  p.box(x, y, z, x + Math.sign(x), y, z, B.CedarLog)
  p.cell(x, y, z + Math.sign(z), B.CedarLog)
}

function openings(p: PrefabBuilder) {
  const { wall } = TOWER
  for (const floor of FLOORS.slice(1, -1)) for (const s of [-1, 1]) {
    p.cell(0, floor + 2, s * wall, B.StoneWindow + p.rotation % 2)
    p.cell(s * wall, floor + 2, 0, B.StoneWindow + (p.rotation + 1) % 2)
  }
  p.box(0, 1, wall, 0, 2, wall, B.Air)
  for (const x of [-1, 1]) p.box(x, 1, wall, x, 2, wall, B.CedarLog)
  p.box(-1, 3, wall, 1, 3, wall, B.CedarLog)
  p.cell(0, 3, wall, B.CarvedKeystone)
}
