import { Block as B } from '../../../../block-ids'
import { regionalBlockIds } from '../../../../regional-block-ids'
import { cedar, woodVariant } from '../../../../wood-species'
import type { PrefabBuilder } from '../../prefab-builder'
import { saddleRoof, tile, type Covering } from './covering'
import { TOWER } from './shaft'

const casement = woodVariant(B.OakWindow, cedar)

export interface CrownStyle {
  readonly covering: Covering
  /** Filling between the posts of the gallery's parapet. */
  readonly parapet: number
}

/** Run `draw` on the column at distance `r` and offset `a` of each of the four sides. `axis` is 1 on the X sides. */
function onSides(r: number, a: number, draw: (x: number, z: number, axis: 0 | 1) => void) {
  for (const s of [-1, 1]) {
    draw(a, s * r, 0)
    draw(s * r, a, 1)
  }
}

/**
 * The hammerhead of the tower: a panelled room with doors onto a gallery that juts out on two tiers of beams, under
 * a roof whose lower slopes run round all four sides and whose upper part is a saddle along local X.
 */
export function crown(p: PrefabBuilder, { covering, parapet }: CrownStyle) {
  room(p)
  gallery(p, parapet)
  roof(p, covering)
}

function room(p: PrefabBuilder) {
  const { wall, crown, eave } = TOWER
  const panel = regionalBlockIds.zedernhochland
  for (let a = -wall; a <= wall; a++) onSides(wall, a, (x, z, axis) => {
    const corner = Math.abs(a) === wall
    p.box(x, crown, z, x, crown, z, B.CedarLog)
    p.box(x, crown + 1, z, x, eave - 1, z, corner ? B.CedarLog : panel)
    p.box(x, eave, z, x, eave + 1, z, B.CedarBoards)
    if (Math.abs(a) === 2) p.cell(x, crown + 2, z, casement + (p.rotation + axis) % 2)
  })
  // The last flight arrives along the front wall, so that side gets a window instead of the fourth door.
  for (const [x, z] of [[0, -wall], [-wall, 0], [wall, 0]]) p.box(x, crown + 1, z, x, crown + 2, z, B.Air)
  p.cell(0, crown + 2, wall, casement + p.rotation % 2)
}

function gallery(p: PrefabBuilder, parapet: number) {
  const { wall, deck, crown, eave } = TOWER
  for (let r = wall + 1; r <= deck; r++) for (let a = -r; a <= r; a++) onSides(r, a, (x, z) => p.cell(x, crown, z, B.CedarBoards))
  for (let a = -wall; a <= wall; a += 2) onSides(wall, a, (x, z, axis) => {
    const [dx, dz] = axis ? [Math.sign(x), 0] : [0, Math.sign(z)]
    p.box(x + dx, crown - 1, z + dz, x + 2 * dx, crown - 1, z + 2 * dz, B.CedarLog)
    p.cell(x + dx, crown - 2, z + dz, B.CedarLog)
  })
  for (let a = -deck; a <= deck; a++) onSides(deck, a, (x, z) => {
    if (Math.abs(a) === deck || Math.abs(a) === 2) p.box(x, crown + 1, z, x, eave - 1, z, B.CedarLog)
    else p.cell(x, crown + 1, z, parapet)
  })
}

/** Bearing of a hip piece that rises from the corner at (`x`, `z`) towards the axis, in clockwise quarter turns. */
const hipBearing = (x: number, z: number) => x < 0 ? z < 0 ? 0 : 3 : z < 0 ? 1 : 2

/** The lower slopes on all four sides first, then the saddle over them, one block longer than its gable walls. */
function roof(p: PrefabBuilder, covering: Covering) {
  const { eaves, eave, wall } = TOWER
  for (let x = -eaves; x <= eaves; x++) for (let z = -eaves; z <= eaves; z++) {
    const dx = eaves - Math.abs(x), dz = eaves - Math.abs(z)
    if (Math.abs(x) < wall) continue
    if (dx < dz) tile(p, covering, x, eave, z, dx, x > 0 ? 1 : 3)
    else tile(p, covering, x, eave, z, dz, z > 0 ? 2 : 0)
    if (dx === dz) p.cell(x, eave + dx, z, covering.hip + (p.rotation + hipBearing(x, z)) % 4)
  }
  saddleRoof(p, covering, { x0: -wall - 1, x1: wall + 1, half: eaves, y: eave })
  for (const x of [-wall, wall]) {
    for (let z = -wall + 1; z < wall; z++) p.box(x, eave + 2, z, x, eave + eaves - Math.abs(z) - 2, z, B.CedarBoards)
    p.box(x, eave + 3, 0, x, eave + 4, 0, casement + (p.rotation + 1) % 2)
  }
}
