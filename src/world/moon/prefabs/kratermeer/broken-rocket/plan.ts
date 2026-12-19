import type { Vec3 } from '../../../../grid'

/** Outer radius of the hull. */
export const HULL = 4.6
/** Deck planks below the axis, which leaves a floor seven blocks wide. */
const DECK = 2

/** One half of the rocket, measured from the torn end along its own axis. */
export interface Section {
  readonly torn: Vec3
  readonly far: Vec3
  /** Length of the cylinder; beyond it the hull tapers to a point at the far end. */
  readonly barrel: number
}

/** The stern leans back on its fins, the bow lies skewed with its nose in the ground. */
export const stern: Section = { torn: [-3, 4, 0], far: [-16, 8.5, -2.5], barrel: 14 }
export const bow: Section = { torn: [4, 4, 1], far: [22, 1.5, 6], barrel: 11 }

export const lengthOf = ({ torn, far }: Section) => Math.hypot(far[0] - torn[0], far[1] - torn[1], far[2] - torn[2])

/** Unit vector from the torn end to the far end. */
export function heading(section: Section): Vec3 {
  const length = lengthOf(section)
  return section.far.map((v, i) => (v - section.torn[i]) / length) as Vec3
}

/** Position of a cell relative to the axis: distance along it and the offset away from it. */
export function locate(section: Section, cell: Vec3) {
  const axis = heading(section), from = cell.map((v, i) => v - section.torn[i])
  const along = from.reduce((sum, v, i) => sum + v * axis[i], 0)
  const offset = from.map((v, i) => v - along * axis[i]) as Vec3
  return { along, offset, distance: Math.hypot(...offset) }
}

/** Height and lateral position of the axis above a row. */
export function axisAt({ torn, far }: Section, x: number) {
  const share = (x - torn[0]) / (far[0] - torn[0])
  return { y: torn[1] + share * (far[1] - torn[1]), z: torn[2] + share * (far[2] - torn[2]) }
}

export const deckAt = (section: Section, x: number) => Math.round(axisAt(section, x).y) - DECK
export const middleAt = (section: Section, x: number) => Math.round(axisAt(section, x).z)

/** Every cell of a box that encloses a section with a margin. */
export function* cellsAround({ torn, far }: Section, margin: number): Iterable<Vec3> {
  const low = torn.map((v, i) => Math.floor(Math.min(v, far[i]) - margin))
  const high = torn.map((v, i) => Math.ceil(Math.max(v, far[i]) + margin))
  for (let x = low[0]; x <= high[0]; x++) for (let y = low[1]; y <= high[1]; y++) for (let z = low[2]; z <= high[2]; z++) yield [x, y, z]
}
