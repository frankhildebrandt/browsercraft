import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { houseRoof } from '../toolkit/roofs'

/** Cross the staddle stones with floor beams and leave open air between all six feet. */
export function staddleFrame(p: PrefabBuilder, half: number, length: number) {
  for (let x = 1 - half; x < half; x++) for (let z = 1 - length; z < length; z++) {
    if (Math.abs(x) === half - 1 || Math.abs(z) === length - 1) p.post(x, -1, z, B.GraniteAshlar)
    p.cell(x, 0, z, B.LarchBoards)
  }
  for (const side of [-1, 1]) for (const z of [2 - length, length - 2]) {
    const x = side * (half - 1)
    if (p.ground(x, z) > -4) continue
    p.cell(x, -2, z, B.IronWindow + (p.rotation + 1) % 2)
    p.cell(x - side, -2, z, B.CopperLantern)
    p.cell(x, -1, z, B.CarvedKeystone)
  }
  for (const x of [2 - half, half - 2]) {
    for (const z of [-length + 1, 0, length - 1]) {
      p.post(x, 0, z, B.GraniteAshlar)
      p.box(x, 1, z, x, 2, z, B.EbonyLog)
      const [cx, , cz] = p.world(x, 3, z)
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        const [wx, , wz] = p.world(x + dx, 3, z + dz)
        p.cell(x + dx, 3, z + dz, B.StaddleStone + (wz - cz + 1) * 3 + wx - cx + 1)
      }
      p.box(x - 1, 4, z, x + 1, 4, z, B.LarchLog)
    }
    p.box(x, 4, -length - 1, x, 4, length + 2, B.LarchBoards)
  }
  p.box(-half, 5, -length, half, 5, length + 2, B.LarchBoards)
  p.box(-1, 5, -length + 1, 1, 5, length, B.BirchParquet)
}

/** Alternating log ends lock the corners, with slit vents above the storage bins. */
export function timberHall(p: PrefabBuilder, half: number, length: number, tall: boolean) {
  const eaves = tall ? 14 : 11
  for (let y = 6; y < eaves; y++) {
    const end = y % 2, material = end ? B.LarchBoards : B.RedwoodBoards
    for (const side of [-1, 1]) {
      p.box(-half - end, y, side * length, half + end, y, side * length, material)
      p.box(side * half, y, -length - (1 - end), side * half, y, length + (1 - end), material)
    }
  }
  p.box(-1, 6, length, 1, 9, length, B.Air)
  for (const side of [-1, 1]) {
    for (const z of [-length + 2, 0, length - 2]) {
      p.box(side * half, 8, z, side * half, 8, z + 1, B.LarchHalf)
      p.cell(side * half, 9, z, B.BirchWindow + (p.rotation + 1) % 2)
    }
    p.box(side * half, 6, length + 2, side * 2, 6, length + 2, B.LarchFence)
    p.box(side * half, 6, length + 1, side * half, 10, length + 1, B.LarchLog)
    p.cell(side * 2, 8, length + 1, B.CopperLantern)
  }
  if (tall) {
    for (const z of [-length, length]) {
      p.box(-3, 11, z, 3, 12, z, B.Air)
      for (const x of [-3, -1, 1, 3]) p.box(x, 11, z, x, 12, z, B.LarchFence)
    }
    for (const x of [-half + 1, half - 1]) p.box(x, 10, -length + 1, x, 10, length - 1, B.LarchHalf)
  }
  for (const z of [-length, 0, length]) p.box(-half - 1, eaves, z, half + 1, eaves, z, B.LarchLog)
  p.place(houseRoof, [0, eaves, 0], { halfWidth: half + 1, halfLength: length + 2,
    covering: 'fieldstone', form: 'gable', slope: tall ? .95 : .60 })
  p.box(-1, eaves + 1, length + 2, 1, eaves + 1, length + 2, B.LarchHalf)
  p.cell(0, eaves, length + 2, B.BronzeMedallion)
  if (!tall) dryingGallery(p, half, length)
  for (const z of [-length, 0, length]) p.box(-half, 10, z, half, 10, z, B.EbonyLog)
  porchStair(p, length + 3)
}

/** The independent wooden stair stands on pairs of legs every third tread. */
function porchStair(p: PrefabBuilder, front: number) {
  for (let step = 0; step <= 13; step++) {
    const z = front + step, y = 5 - step
    if (p.ground(0, z) >= y) {
      p.access(0, z)
      return
    }
    p.box(-1, y - 1, z, 1, y - 1, z, B.LarchHalf + 1)
    p.box(-1, y, z, 1, y, z, B.OakStairs + (p.rotation + 2) % 4)
    for (const side of [-1, 1]) {
      if (step % 3 === 0) p.post(side, y - 1, z, B.LarchLog)
    }
  }
}

/** Overhang the downhill gable's side with a covered rack for the last damp ears. */
function dryingGallery(p: PrefabBuilder, half: number, length: number) {
  const edge = -half - 2
  p.box(edge, 5, 1 - length, -half, 5, length, B.LarchBoards)
  for (const z of [1 - length, 0, length]) {
    p.box(edge, 6, z, edge, 9, z, B.LarchLog)
    p.box(edge, 4, z, 2 - half, 4, z, B.LarchLog)
    p.cell(edge, 7, z + 1, B.RopeCoil)
  }
  p.box(edge, 6, 2 - length, edge, 6, length - 1, B.LarchFence)
  p.box(edge - 1, 9, -length, edge, 9, length + 1, B.LarchRoof + (p.rotation + 3) % 4)
  p.box(edge + 1, 10, -length, -half, 10, length + 1, B.LarchRoof + (p.rotation + 3) % 4)
  p.box(-half, 6, length - 3, -half, 8, length - 2, B.Air)
}
