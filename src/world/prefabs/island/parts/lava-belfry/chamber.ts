import { Block as B, Item } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { NAVE, STREAM, rising, type Ruin } from './plan'

/** The dug-out room, counted from its stair wall at 5 to the working face, and the first tread of the stair down. */
const ROOM = { face: -3, wall: NAVE.half - 1, back: NAVE.back + 1, front: -4, stair: 1 } as const

/**
 * A stair cut into the stream against the nave wall leads down to the old floor. Below the crust, the miner has freed
 * the corner with the locked door and hangs the locks she finds on a board.
 */
export function lockChamber(p: PrefabBuilder, { side, plaster }: Ruin) {
  const { face, wall, back, front, stair } = ROOM
  const at = (u: number) => -side * u
  p.box(at(face), 1, back, at(wall), 3, front, B.Air)
  p.box(at(face), 0, back, at(wall), 0, front, B.TravertineTile)
  for (let step = 0; step < STREAM; step++) {
    const z = stair - step, y = STREAM - step
    p.box(at(wall - 1), y, z, at(wall), y, z, B.BasaltStairs + rising(p, 0, 1))
    // The last tread already runs under the crust.
    p.box(at(wall - 1), y + 1, z, at(wall), step === STREAM - 1 ? STREAM - 1 : STREAM + 3, z, B.Air)
  }
  for (let z = front + 2; z <= stair; z++) p.cell(at(wall - 2), STREAM + 1, z, B.IronFence)
  p.box(at(wall - 2), STREAM + 1, front + 1, at(wall), STREAM + 1, front + 1, B.IronFence)
  // The old back wall, its locked door and the board of locks beside it.
  p.box(at(face), 1, NAVE.back, at(wall), 3, NAVE.back, plaster)
  p.box(at(wall - 2), 1, NAVE.back, at(wall - 2), 3, NAVE.back, B.BasaltBricks)
  p.box(at(wall - 1), 1, NAVE.back, at(wall), 3, NAVE.back, B.TarredTimber)
  p.cell(at(wall - 1), 2, NAVE.back, B.BronzeMedallion)
  for (let u = -2; u <= 2; u++) for (const y of [2, 3]) {
    p.cell(at(u), y, NAVE.back, (u + y) % 2 ? B.WoodPaneling : B.BronzeMedallion)
  }
  // An old pillar stands half freed in the working face; embers glow in the cut beside it.
  p.box(at(face - 1), 1, -6, at(face - 1), 3, -6, plaster)
  p.cell(at(face - 1), 1, -7, B.Emberstone)
  for (const u of [-2, 2]) p.cell(at(u), 2, front + 1, B.Emberstone)
  p.box(at(1), 1, -6, at(1), 3, -6, B.BasaltBricks)
  for (const u of [-1, 3]) p.cell(at(u), 3, -6, B.HangingLantern)
  p.treasure(at(face), 1, back, [{ id: Item.IronIngot, count: 3 }, { id: Item.CopperIngot, count: 2 },
    { id: Item.Firestarter, count: 1 }, { id: p.palette.food.item, count: 4 }])
  p.cell(at(face), 1, front, B.FreightCrate)
  p.cell(at(face + 1), 1, front, B.FreightCrate)
  p.workspot('mine', at(face), -6, [at(face - 1), -6], 1)
  p.workspot('stock', at(face + 1), front - 1, [at(face + 1), front], 1)
}
