import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Rake daylight across the side walls through recessed windows beneath projecting stone ledges. */
export function lightCourts(p: PrefabBuilder, tall: boolean) {
  const high = tall ? 10 : 6
  const hall = tall ? 6 : 8
  const wing = tall ? 10 : -12
  for (const sign of [-1, 1]) {
    const x = sign * hall, outside = x + sign
    p.box(x, 3, 5, x, 3, 11, B.CopperBasaltWindow + (p.rotation + 1) % 2)
    for (const z of [5, 8, 11]) {
      p.post(outside, 2, z, B.BathQuartzite)
      p.box(x, 3, z, x, 4, z, B.BathQuartzite)
    }
    p.box(x, 2, 4, outside, 2, 12, B.BathQuartzite)
    p.box(x, 4, 4, outside, 4, 12, B.SlateShingleHalf)
    p.box(x, high, 4, outside, high, 12, B.BathQuartzite)
    p.box(sign * 2, 3, 13, sign * (hall - 1), 3, 13, B.CopperWindow + p.rotation % 2)
  }
  p.box(wing, 3, -4, wing, 3, 1, B.ClearBasaltWindow + (p.rotation + 1) % 2)
  p.box(wing, 2, -5, wing + Math.sign(wing), 2, 2, B.BathQuartzite)
  p.box(wing, 4, -5, wing + Math.sign(wing), 4, 2, B.SlateShingleHalf)

  const crowns = tall ? [[-2, 5, 4], [2, 5, 2]] : [[-5, 6, 1], [3, 9, 1]]
  for (const [x, z, rise] of crowns) {
    const base = high + 2
    p.box(x - 1, base, z, x + 1, base, z + 2, B.BathQuartzite)
    p.box(x - 1, base + 1, z, x - 1, base + rise, z + 2, B.BathQuartzite)
    p.box(x + 1, base + 1, z, x + 1, base + rise, z + 2, B.BathQuartzite)
    p.box(x, high + 1, z + 1, x, base, z + 1, B.Air)
    p.cell(x, base + 1, z, B.CopperLantern)
    p.box(x - 1, base + rise + 1, z - 1, x + 1, base + rise + 1, z + 3, B.SlateShingleHalf)
  }
}
