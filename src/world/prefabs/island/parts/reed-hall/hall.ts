import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'

/** Half-width and crown of the parabolic vault, the gable ends and the raised platform it stands on. */
export const VAULT = { half: 5, crown: 8, back: -9, front: 9, platform: { x: 8, z0: -11, z1: 12 } } as const

export interface ReedStyle {
  /** Woven mats laid between the arches. */
  readonly mat: number
  /** Carpets laid on the floor in front of the cushions. */
  readonly carpet: number
}

/** Top of the shell over column `x`: a parabola from the floor at the walls to the crown. */
export const archTop = (x: number) => Math.floor(VAULT.crown * (1 - (Math.abs(x) / (VAULT.half + .5)) ** 2))
/** The lowest shell cell over column `x`, level with the top of the next column out, so neighbours share a face. */
const archFoot = (x: number) => Math.abs(x) >= VAULT.half ? 1 : Math.max(1, archTop(Math.abs(x) + 1))

/**
 * A reed guest hall of the marsh: a parabolic barrel vault of bundled reed arches, one on every other row,
 * covered with woven mats between them. The gable ends are latticed. Two fat reed towers flank the doorway.
 * Inside, cushions line both walls with carpets before them, and coffee is kept warm on a hearth by the door.
 */
export function reedHall(p: PrefabBuilder, style: ReedStyle) {
  const { half, back, front, platform } = VAULT
  for (let x = -platform.x; x <= platform.x; x++) for (let z = platform.z0; z <= platform.z1; z++) {
    const inside = Math.abs(x) < half && z > back && z < front
    const edge = Math.abs(x) === platform.x || z === platform.z0 || z === platform.z1
    p.post(x, 0, z, B.RootLoam)
    p.cell(x, 0, z, inside ? B.WickerBlock : edge ? B.HayBale : B.RootLoam)
  }
  for (let z = back; z <= front; z++) {
    const rib = z % 2 === 0 || z === back || z === front
    for (let x = -half; x <= half; x++) {
      p.box(x, archFoot(x), z, x, archTop(x), z, rib ? B.HayBale : style.mat)
      // Each arch is a fat bundle that stands proud of the mats.
      if (rib && z !== back && z !== front) p.cell(x, archTop(x) + 1, z, B.HayBale)
    }
    if (rib) for (const x of [-half - 1, half + 1]) p.cell(x, 1, z, B.HayBale)
  }
  for (const z of [back, front]) gable(p, style, z)
  p.box(-1, 1, front, 1, 3, front, B.Air)
  for (const s of [-1, 1]) tower(p, s * (half + 2), front)
  furnish(p, style)
  stoneApproach(p, platform.z1 + 1, { tread: B.OakStairs, footing: p.palette.wood })
}

/** Close a gable end under the arch with a reed lattice over a solid lower course. */
function gable(p: PrefabBuilder, style: ReedStyle, z: number) {
  for (let x = -VAULT.half + 1; x < VAULT.half; x++) {
    for (let y = 1; y < archFoot(x); y++) {
      const lattice = y >= 3 && Math.abs(x) % 2 === 1 && y % 2 === 0
      p.cell(x, y, z, lattice ? B.Air : y <= 2 ? style.mat : B.HayBale)
    }
  }
}

/** A tower of reed bundles, two blocks square and taller than the crown, with a fanned tip. */
function tower(p: PrefabBuilder, x: number, z: number) {
  const dx = Math.sign(x)
  const top = VAULT.crown + 2
  p.box(x, 1, z, x + dx, top, z + 1, B.HayBale)
  p.box(x, top + 1, z, x, top + 1, z + 1, B.HayBale)
  p.cell(x, top + 2, z, B.ThatchRidge + (p.rotation + 1) % 4)
}

function furnish(p: PrefabBuilder, style: ReedStyle) {
  const { half, back, front } = VAULT
  const wall = half - 2
  for (const s of [-1, 1]) {
    p.box(s * wall, 1, back + 2, s * wall, 1, front - 3, B.UpholsteredBench)
    p.box(s * (wall - 1), 1, back + 2, s * (wall - 1), 1, front - 3, style.carpet)
  }
  const hearth = front - 3
  p.cell(0, 0, hearth, B.CutStone)
  p.cell(0, 1, hearth, B.Campfire)
  for (const x of [-1, 1]) p.cell(x, 1, hearth, B.CeramicJug)
  for (const z of [back + 3, 0, front - 5]) p.cell(0, archTop(0) - 1, z, B.HangingLantern)
  p.treasure(0, 1, back + 1, [{ id: Item.Saltbeans, count: 4 }, { id: Item.BrinePearl, count: 2 }, { id: Item.CopperIngot, count: 2 }])
  for (const x of [-1, 1]) p.cell(x, 1, back + 1, B.FreightCrate)
  p.workspot('stock', 0, back + 2, [0, back + 1], 1)
  p.cell(1, 1, back + 3, B.Bench)
  p.workspot('hammer', 0, back + 3, [1, back + 3], 1)
}
