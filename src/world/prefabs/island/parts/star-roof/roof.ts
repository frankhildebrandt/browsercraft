import { Block as B } from '../../../../block-ids'
import { mangrove, woodVariant } from '../../../../wood-species'
import type { PrefabBuilder } from '../../prefab-builder'
import { BATTEN, LOFT, ROOF, STAR_ROWS, endRow, roofCourse, roofY, type RoofEnd } from './plan'

const spar = woodVariant(B.OakStairs, mangrove)
export const pole = woodVariant(B.OakFence, mangrove)

/**
 * One thatched roof with 45-degree sides and hipped ends that nearly reaches the ground, crowned by a keel with raised
 * stems like an upturned hull. The courses are wedges without a solid shell, so daylight still reaches the hall.
 */
export function greatRoof(p: PrefabBuilder, { end }: { end: RoofEnd }) {
  const { half, back, front } = ROOF
  for (let x = -half; x <= half; x++) for (let z = back; z <= front; z++) {
    const course = roofCourse(x, z, end)
    const side = half - Math.abs(x)
    const uphill = course < side ? z > (back + front) / 2 ? 2 : 0 : x > 0 ? 1 : 3
    const thatch = x === 0 && course === half ? B.ThatchRidge + (p.rotation + 1) % 4 : B.ThatchPitch + (p.rotation + uphill) % 4
    p.cell(x, roofY(x, z, end), z, thatch)
  }
  if (end === 'Giebelluke') for (const s of [-1, 1]) gablet(p, s)
  keel(p, end)
  rafters(p, end)
}

/** The smoke opening over a hip: a bamboo lattice under a verge that leans out by one row. */
function gablet(p: PrefabBuilder, s: number) {
  const row = s > 0 ? ROOF.front - ROOF.hip : ROOF.back + ROOF.hip
  const sill = ROOF.eave + ROOF.hip
  for (let x = -ROOF.half + ROOF.hip + 1; x < ROOF.half - ROOF.hip; x++) {
    const top = ROOF.eave + ROOF.half - Math.abs(x)
    for (let y = sill; y < top; y++) p.cell(x, y, row, x % 2 === 0 ? B.BambooSlats : pole)
    p.cell(x, top, row + s, x === 0 ? B.ThatchRidge + (p.rotation + 1) % 4 : B.ThatchPitch + (p.rotation + (x > 0 ? 1 : 3)) % 4)
  }
}

/** The ends of the keel run out over the thatch and rise into stems, the mark of a navigators' house. */
function keel(p: PrefabBuilder, end: RoofEnd) {
  const inset = end === 'Vollwalm' ? ROOF.half : ROOF.hip - 1
  const y = ROOF.eave + ROOF.half
  for (const [z, s] of [[ROOF.back + inset, -1], [ROOF.front - inset, 1]]) {
    p.box(0, y, z, 0, y, z + s, p.palette.beam)
    p.cell(0, y + 1, z + s, p.palette.beam)
    p.cell(0, y + 2, z + s, pole)
  }
}

/** Every third row a pair of rafters steps up under the thatch, with a batten across them for the star shells. */
function rafters(p: PrefabBuilder, end: RoofEnd) {
  for (const z of STAR_ROWS) {
    for (let x = -ROOF.half + 2; x < ROOF.half - 1; x++) {
      if (!x || Math.abs(x) === LOFT.half || endRow(z) <= ROOF.half - Math.abs(x)) continue
      p.cell(x, roofY(x, z, end) - 1, z, spar + (p.rotation + (x > 0 ? 1 : 3)) % 4)
    }
    p.box(-3, BATTEN.crown, z, 3, BATTEN.crown, z, pole)
  }
  for (const x of [-BATTEN.eaveX, BATTEN.eaveX]) p.box(x, BATTEN.eave, STAR_ROWS[4], x, BATTEN.eave, STAR_ROWS[0], pole)
}
