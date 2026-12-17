import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'
import { gableTop, saddleAlongZ, skirtRoof, type Shingles } from './roofs'

/** The nave's walls, the ambulatory round it, the heights of the walls and of the eaves, and the turret. */
export const HALL = {
  nave: { x: 4, z0: -7, z1: 6 }, ambulatory: { x: 7, z0: -9, z1: 8 }, wall: 8, eave: 9, turret: 2,
} as const

export interface StaveStyle {
  readonly shingles: Shingles
  /** Vertical planking of the walls, between the corner staves. */
  readonly planks: number
  /** Carved boards round the portal and the dragon heads on the gables. */
  readonly carving: number
}

/**
 * A stave hall: a tall nave of upright planks on a stone sill, ringed by a low covered ambulatory with an open
 * arcade. Over the ambulatory's lean-to rises the steep nave roof, and from its ridge a belfry turret with its own
 * roof. Every gable end carries a carved dragon head.
 */
export function staveHall(p: PrefabBuilder, style: StaveStyle) {
  const { nave, ambulatory: amb, wall } = HALL
  for (let x = -amb.x; x <= amb.x; x++) for (let z = amb.z0; z <= amb.z1; z++) {
    p.post(x, 0, z, Math.abs(x) <= nave.x && z >= nave.z0 && z <= nave.z1 ? p.palette.wood : B.CutStone)
  }
  ambulatory(p, style)
  p.box(-nave.x, 1, nave.z0, nave.x, wall, nave.z1, style.planks)
  for (const x of [-nave.x, nave.x]) for (const z of [nave.z0, nave.z1]) p.box(x, 1, z, x, wall, z, B.TarredTimber)
  p.box(-nave.x + 1, 1, nave.z0 + 1, nave.x - 1, wall, nave.z1 - 1, B.Air)
  for (const z of [-4, 0, 3]) for (const x of [-nave.x, nave.x]) p.cell(x, wall - 1, z, B.OakWindow + (p.rotation + 1) % 2)
  const ridge = saddleAlongZ(p, style.shingles, { xMin: -nave.x - 1, xMax: nave.x + 1, z0: nave.z0 - 1, z1: nave.z1 + 1, y: HALL.eave })
  for (const z of [nave.z0, nave.z1]) {
    for (let x = -nave.x + 1; x < nave.x; x++) p.box(x, wall + 1, z, x, gableTop(x, -nave.x - 1, nave.x + 1, HALL.eave), z, style.planks)
    p.cell(0, wall + 2, z, B.OakWindow + p.rotation % 2)
  }
  for (const s of [-1, 1]) dragon(p, style.carving, ridge, s > 0 ? nave.z1 + 1 : nave.z0 - 1, s)
  portal(p, style)
  turret(p, style, ridge)
  interior(p)
}

function ambulatory(p: PrefabBuilder, style: StaveStyle) {
  const { nave, ambulatory: amb } = HALL
  for (let x = -amb.x; x <= amb.x; x++) for (let z = amb.z0; z <= amb.z1; z++) {
    if (Math.abs(x) !== amb.x && z !== amb.z0 && z !== amb.z1) continue
    p.cell(x, 1, z, style.planks)
    // An open arcade above the parapet: a post on every third cell and at the corners, which carry lamps.
    const corner = Math.abs(x) === amb.x && (z === amb.z0 || z === amb.z1)
    p.cell(x, 2, z, corner ? B.CopperLantern : (x + z) % 3 === 0 ? B.TarredTimber : B.Air)
  }
  p.box(-1, 1, amb.z1, 1, 2, amb.z1, B.Air)
  for (const x of [-amb.x, amb.x]) p.cell(x, 2, 0, B.CopperLantern)
  skirtRoof(p, style.shingles, { outer: amb, core: nave, y: 3 })
  stoneApproach(p, amb.z1 + 1, { footing: B.CutStone })
}

/** A dragon's neck rising off the end of the ridge and a carved head looking out over the gable. */
function dragon(p: PrefabBuilder, carving: number, ridge: number, z: number, s: number) {
  p.cell(0, ridge, z + s, B.TarredTimber)
  p.cell(0, ridge + 1, z + s, B.TarredTimber)
  p.cell(0, ridge + 1, z + 2 * s, carving)
}

/** The west portal: carved boards on both jambs and over the lintel round a two-high doorway. */
function portal(p: PrefabBuilder, style: StaveStyle) {
  const z = HALL.nave.z1
  p.box(0, 1, z, 0, 2, z, B.Air)
  for (const x of [-1, 1]) p.box(x, 1, z, x, 3, z, style.carving)
  p.cell(0, 3, z, style.carving)
}

/** A square belfry turret on the ridge with louvred openings and its own saddle roof and dragons. */
function turret(p: PrefabBuilder, style: StaveStyle, ridge: number) {
  const t = HALL.turret, base = ridge - 3, top = ridge + 2
  p.box(-t, base, -t, t, top, t, style.planks)
  p.box(-t + 1, base, -t + 1, t - 1, top, t - 1, B.Air)
  for (const [x, z] of [[0, t], [0, -t], [t, 0], [-t, 0]]) p.cell(x, top, z, B.Air)
  p.box(-t, top + 1, 0, t, top + 1, 0, p.palette.beam)
  p.cell(0, top, 0, B.HangingLantern)
  const crest = saddleAlongZ(p, style.shingles, { xMin: -t - 1, xMax: t + 1, z0: -t - 1, z1: t + 1, y: top + 1 })
  for (const z of [-t, t]) for (let x = -t + 1; x < t; x++) p.box(x, top + 1, z, x, gableTop(x, -t - 1, t + 1, top + 1), z, style.planks)
  for (const s of [-1, 1]) dragon(p, style.carving, crest, s * (t + 1), s)
  p.box(0, crest + 1, 0, 0, crest + 2, 0, B.OakFence)
}

/** Inside: a ring of masts carrying the walls, benches either side of the aisle and a table at the east end. */
function interior(p: PrefabBuilder) {
  const { nave, wall } = HALL
  for (const x of [-3, 3]) for (const z of [-5, -2, 1, 4]) p.box(x, 1, z, x, wall, z, p.palette.beam)
  for (const z of [0, 2]) for (const x of [-2, -1, 1, 2]) p.cell(x, 1, z, B.WoodenSeat)
  const end = nave.z0 + 1
  p.box(-1, 1, end, 1, 1, end, B.DiningTable)
  for (const x of [-1, 1]) p.cell(x, 2, end, B.CopperLantern)
  p.treasure(2, 1, end, [{ id: Item.SilverIngot, count: 2 }, { id: Item.FrostSloes, count: 5 }, { id: Item.BrinePearl, count: 1 }])
  for (const z of [-4, 0, 3]) {
    p.box(-3, wall + 1, z, 3, wall + 1, z, p.palette.beam)
    p.cell(0, wall, z, B.HangingLantern)
  }
  p.workspot('sweep', 0, -2, [0, -4], 1)
}

/** A free-standing bell frame west of the hall, as the stave churches had, and two rune stones by the path. */
export function churchyard(p: PrefabBuilder, style: StaveStyle) {
  const [cx, cz] = [-11, -3]
  for (let x = cx - 1; x <= cx + 1; x++) for (let z = cz - 1; z <= cz + 1; z++) p.post(x, 0, z, B.CutStone)
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) p.box(cx + dx, 1, cz + dz, cx + dx, 5, cz + dz, B.TarredTimber)
  for (const dz of [-1, 1]) p.box(cx - 1, 4, cz + dz, cx + 1, 4, cz + dz, B.TarredTimber)
  p.cell(cx, 4, cz, B.CopperLantern)
  saddleAlongZ(p, style.shingles, { xMin: cx - 2, xMax: cx + 2, z0: cz - 2, z1: cz + 2, y: 6 })
  for (const x of [-9, 9]) {
    p.post(x, 0, 6, B.CutStone)
    p.box(x, 1, 6, x, 2, 6, B.BlueSlate)
    p.cell(x, 3, 6, style.carving)
  }
}
