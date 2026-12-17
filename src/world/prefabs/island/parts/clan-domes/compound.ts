import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'
import { shellDome, type Earth, type Shell } from './dome'

/** Radius of the ring wall's inner face and the height of its clay before the stakes. */
export const RING = { inner: 13, wall: 3 } as const

/** The chief's dome at the back, two dwellings, the kitchen and the byre either side of the gate lane, and the granary. */
export const SHELLS = {
  chief: { x: 0, z: -8, radius: 4, height: 12, door: [0, 1] },
  west: { x: -8, z: -2, radius: 3, height: 9, door: [1, 0] },
  east: { x: 8, z: -2, radius: 3, height: 9, door: [-1, 0] },
  kitchen: { x: -7, z: 7, radius: 2.6, height: 8, door: [1, 0], vent: true },
  byre: { x: 7, z: 7, radius: 2.6, height: 8, door: [-1, 0] },
  granary: { x: 0, z: 2, radius: 1.6, height: 6 },
} as const satisfies Record<string, Shell>

export interface Clan {
  readonly earth: Earth
  /** Hide hung as door curtains and as the war banners by the gate. */
  readonly hide: number
}

/**
 * A walled family compound of pointed clay shells, the way Musgum households were laid out: one gate in a round
 * clay wall that is shut at night, the head's house facing it, dwellings, a kitchen and a byre round the yard,
 * and the millet granary in the middle. Sharpened stakes along the wall crown and carved war poles by the
 * gate belong to the clan that holds it now.
 */
export function clanCompound(p: PrefabBuilder, { earth, hide }: Clan) {
  const outer = RING.inner + 1
  for (let x = -outer; x <= outer; x++) for (let z = -outer; z <= outer; z++) {
    const d = Math.hypot(x, z)
    if (d > outer + .5) continue
    p.post(x, 0, z, d > RING.inner + .5 ? earth.body : earth.yard)
    if (d > RING.inner + .5) {
      p.box(x, 1, z, x, RING.wall, z, (x + z) % 3 === 0 ? earth.rib : earth.body)
      if ((x + z) % 2 === 0) p.cell(x, RING.wall + 1, z, B.OakFence)
    }
  }
  gate(p, hide)
  for (const shell of Object.values(SHELLS)) shellDome(p, earth, shell)
  chiefHouse(p, hide)
  dwelling(p, SHELLS.west, 1)
  dwelling(p, SHELLS.east, 3)
  kitchen(p)
  byre(p)
  granary(p)
  stoneApproach(p, outer + 1, { footing: earth.body })
}

/** A three-wide gap in the wall between carved poles, with a hide lintel and a war pole either side inside. */
function gate(p: PrefabBuilder, hide: number) {
  const z = RING.inner + 1
  p.box(-1, 1, z - 1, 1, RING.wall + 1, z, B.Air)
  for (const x of [-2, 2]) {
    p.box(x, 1, z, x, RING.wall + 2, z, B.RootTotem)
    p.cell(x, RING.wall + 3, z, B.SkullKeystone)
  }
  p.box(-1, RING.wall + 1, z, 1, RING.wall + 1, z, B.HideFringe)
  for (const x of [-3, 3]) {
    const zz = z - 3
    p.box(x, 1, zz, x, 5, zz, B.RootTotem)
    p.cell(x, 6, zz, B.TotemEye)
    p.box(x + Math.sign(x), 3, zz, x + Math.sign(x), 5, zz, hide)
  }
  p.workspot('watch', 0, z - 2, [0, z + 4], 1)
}

function chiefHouse(p: PrefabBuilder, hide: number) {
  const { x, z } = SHELLS.chief
  p.box(x - 1, 1, z - 1, x + 1, 1, z + 1, B.RedCarpet)
  p.bed(x - 2, 1, z - 1, 2)
  p.treasure(x + 2, 1, z - 2, [{ id: Item.CopperIngot, count: 4 }, { id: Item.Saltbeans, count: 5 }, { id: Item.IronIngot, count: 1 }])
  p.cell(x + 2, 1, z - 1, B.FreightCrate)
  p.box(x, 1, z - 3, x, 3, z - 3, B.RootTotem)
  p.cell(x, 4, z - 3, B.TotemEye)
  for (const s of [-1, 1]) p.box(x + s * 2, 3, z - 2, x + s * 2, 4, z - 2, hide)
  p.box(x, 7, z, x, 11, z, B.HempBridgeHanger)
  p.cell(x, 6, z, B.HangingLantern)
}

function dwelling(p: PrefabBuilder, { x, z, door }: Shell, facing: number) {
  const [dx] = door!
  p.bed(x - dx * 2, 1, z - 1, facing)
  p.cell(x - dx * 2, 1, z + 1, B.CeramicJug)
  p.box(x, 5, z, x, 8, z, B.HempBridgeHanger)
  p.cell(x, 4, z, B.HangingLantern)
}

function kitchen(p: PrefabBuilder) {
  const { x, z } = SHELLS.kitchen
  p.cell(x, 0, z, B.CutStone)
  p.cell(x, 1, z, B.Campfire)
  p.cell(x - 1, 1, z - 1, B.CeramicJug)
  p.cell(x - 1, 1, z + 1, B.ClayPlanter)
  p.workspot('water', x + 1, z, [x - 1, z + 1], 1)
}

function byre(p: PrefabBuilder) {
  const { x, z } = SHELLS.byre
  p.box(x + 1, 1, z - 1, x + 1, 1, z + 1, B.HayBale)
  p.cell(x + 1, 2, z, B.HayBale)
}

/** The granary has no door. It is filled through a hatch near the tip and stays shut against rats and rain. */
function granary(p: PrefabBuilder) {
  const { x, z, height } = SHELLS.granary
  p.box(x, 1, z, x, height - 2, z, B.HayBale)
  p.cell(x, height - 1, z + 1, B.Air)
}
