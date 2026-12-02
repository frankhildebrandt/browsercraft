import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Leave strips of open sky between independently supported stone roof plates. */
export function bathShell(p: PrefabBuilder, tall: boolean) {
  const high = tall ? 10 : 6
  const side = tall ? 1 : -1
  const wing = tall ? 10 : 12
  for (let z = -13; z <= 13; z++) {
    const half = z >= 4 ? (tall ? 6 : 8) : z >= -6 ? 7 : 5
    const left = z >= -6 && z < 4 && side < 0 ? -wing : -half
    const right = z >= -6 && z < 4 && side > 0 ? wing : half
    const height = z >= 4 ? high : z >= -6 ? 5 : 4
    p.box(left, -3, z, right, 0, z, B.BathQuartzite)
    p.box(left, 1, z, right, height, z, B.Air)
    for (const x of [left, right]) {
      p.post(x, 0, z, B.Granite)
      p.box(x, 1, z, x, height, z, B.BathQuartzite)
      if (z >= 4 && (z === 5 || z === 11)) p.box(x - Math.sign(x), 1, z, x - Math.sign(x), height, z, B.BathQuartzite)
    }
    if (z === -6) {
      p.box(left, 1, z, -5, height, z, B.BathQuartzite)
      p.box(5, 1, z, right, height, z, B.BathQuartzite)
    }
    if (z === 4) p.box(left, 6, z, right, high, z, B.BathQuartzite)
    if (z === -13 || z === 13 || z === -7 || z === 3) p.box(left, 1, z, right, height, z, B.BathQuartzite)
    for (let x = left; x <= right; x++) {
      const slit = z > -12 && z < 13 && (z === 4 || x === left + 2 || x === right - 2)
      if (slit) continue
      p.cell(x, height + 1, z, B.BathQuartzite)
      const edge = x === left || x === right || [-13, -7, -6, 3, 4, 13].includes(z)
      p.cell(x, height + 2, z, edge ? B.SlateShingleHalf : B.AlpineTurf)
    }
  }
  for (const z of [-13, 3, 13]) {
    const span = z < 0 ? 5 : z === 13 ? (tall ? 6 : 8) : 7
    for (let x = -span; x <= span; x++) p.post(x, -3, z, B.Granite)
  }
  for (const z of [-7, 3, 13]) p.box(-1, 1, z, 1, z === -7 ? 2 : 4, z, z === -7 ? B.WindAshlar : B.Air)
  for (const x of [-4, 4]) p.box(x, 2, 13, x, high - 1, 13, B.CopperWindow + p.rotation % 2)
  p.box(-4, 5, 13, 4, 5, 15, B.BathQuartzite)
  for (const x of [-3, 3]) {
    p.box(x, 1, 15, x, 4, 15, B.BathQuartzite)
    p.cell(x, 4, 14, B.CopperLantern)
  }
  for (let z = 13; z <= 16; z++) for (let x = -4; x <= 4; x++) p.post(x, 0, z, B.BathQuartzite)
  for (const z of [-10, -5, 1, 7, 11]) {
    const x = z < -6 ? 4 : z < 4 ? (tall ? 6 : 11) : tall ? 5 : 7
    p.cell(-x, 1, z, B.BathQuartzite)
    p.cell(-x, 2, z, B.SaltLantern)
  }
}
