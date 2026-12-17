import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { stoneApproach } from '../entrance-steps'
import { houseRoof } from '../toolkit'
import { windingStair } from '../griffin-roost/spiral'

/** Half-width of the lattice shaft and the platform, the platform's height and the pad round the foot. */
export const MAST = { shaft: 4, platform: 17, deck: 6, pad: { x0: -7, x1: 11, z0: -6, z1: 6 } } as const

/**
 * A lattice mooring mast: four corner legs and a ring beam every four blocks, the faces between them closed with
 * steel grating. A wooden stair winds two turns up the inside to a railed platform. On the platform a small cab
 * carries the mooring arm that holds the airship's nose.
 */
export function mooringMast(p: PrefabBuilder) {
  const { shaft: s, platform: top, pad } = MAST
  for (let x = pad.x0; x <= pad.x1; x++) for (let z = pad.z0; z <= pad.z1; z++) p.post(x, 0, z, B.CutStone)
  for (let y = 1; y < top; y++) {
    for (let a = -s; a <= s; a++) {
      for (const [x, z] of [[a, s], [a, -s], [s, a], [-s, a]]) {
        const leg = Math.abs(x) === s && Math.abs(z) === s
        p.cell(x, y, z, leg || y % 4 === 0 ? B.IronCasement : B.SteelGrating)
      }
    }
  }
  p.box(0, 1, s, 0, 2, s, B.Air)
  p.cell(0, 3, s, B.IronCasement)
  deck(p)
  cab(p)
  // The stair goes in last, so its top tread is not covered by the platform.
  windingStair(p, { top, landing: B.SteelGrating, newel: B.IronCasement })
}

function deck(p: PrefabBuilder) {
  const { deck: d, platform: y } = MAST
  p.box(-d, y, -d, d, y, d, B.SteelGrating)
  for (let a = -d; a <= d; a++) for (const [x, z] of [[a, d], [a, -d], [d, a], [-d, a]]) p.cell(x, y + 1, z, B.IronFence)
  for (const [x, z] of [[d, d], [-d, d], [d, -d], [-d, -d]]) p.cell(x, y + 2, z, B.CopperLantern)
  // The stair arrives along the west side and comes up in the north-west corner.
  p.box(-3, y, -3, -2, y, 1, B.Air)
  p.box(-1, y + 1, -1, -1, y + 1, 1, B.IronFence)
  p.box(-3, y + 1, 2, -2, y + 1, 2, B.IronFence)
  // Struts under the overhang, from the shaft's legs out to the deck's corners.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    p.cell(sx * 5, y - 1, sz * 5, B.IronCasement)
    p.cell(sx * 6, y - 1, sz * 6, B.IronFence)
  }
  p.workspot('watch', 2, 3, [0, 8], y + 1)
}

/** The mooring cab on the platform: an iron box with windows, a lamp on its roof and the arm to the airship's nose. */
function cab(p: PrefabBuilder) {
  const y = MAST.platform + 1
  p.box(-1, y, -1, 1, y + 2, 1, B.IronCasement)
  p.box(0, y, -1, 0, y + 1, 1, B.Air)
  for (const x of [-1, 1]) p.cell(x, y + 1, 0, B.IronWindow + (p.rotation + 1) % 2)
  p.cell(0, y + 3, 0, B.IronCasement)
  p.cell(0, y + 4, 0, B.CopperLantern)
  p.box(0, y + 2, 2, 0, y + 2, MAST.deck, B.IronCasement)
}

/** The winding house beside the mast, with the mooring winch, the shipping clerk's chest and spare rope. */
export function windingHouse(p: PrefabBuilder) {
  const [x0, x1, z0, z1] = [7, 11, -4, 0]
  p.box(x0, 1, z0, x1, 3, z1, B.Brick)
  p.box(x0 + 1, 1, z0 + 1, x1 - 1, 3, z1 - 1, B.Air)
  p.box(9, 1, z1, 9, 2, z1, B.Air)
  p.cell(x1, 2, -2, B.IronWindow + (p.rotation + 1) % 2)
  p.place(houseRoof, [9, 4, -2], { halfWidth: 2, halfLength: 2, covering: 'iron', form: 'gable', slope: .6 })
  p.cell(x0 + 1, 1, z0 + 1, B.FreightCrate)
  p.cell(x0 + 1, 2, z0 + 1, B.RopeCoil)
  p.cell(x0 + 2, 1, z0 + 1, B.IronCasement)
  p.cell(x1 - 1, 1, z0 + 1, B.FreightCrate)
  p.treasure(x1 - 1, 1, z0 + 2, [{ id: Item.IronIngot, count: 3 }, { id: Item.StormRivet, count: 4 }, { id: Item.Saltbeans, count: 3 }])
  p.box(x0, 4, -2, x1, 4, -2, B.IronCasement)
  p.cell(9, 3, -2, B.HangingLantern)
  p.workspot('stock', 9, -1, [8, -3], 1)
  stoneApproach(p, MAST.pad.z1 + 1, { footing: B.CutStone })
}
