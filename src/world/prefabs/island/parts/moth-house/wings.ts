import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

const pigments = {
  outline: [B.BasaltBricks, B.BasaltRoof],
  violet: [B.MageRoofTile, B.ArcanePitch],
  copper: [B.RussetHide, B.RussetHideRoof],
  cream: [B.Rawhide, B.RawhideRoof],
  blue: [B.TealHide, B.TealHideRoof],
} as const

/** Trace the ringed eyes and veins in the surface of each wing. */
function scales(t: number, z: number, back: number, front: number, forewing: boolean) {
  const u = (z - back) / Math.max(1, front - back)
  const eye = ((t - .61) / .235) ** 2 + ((z - (forewing ? 7 : -7.5)) / (forewing ? 3.8 : 2.6)) ** 2
  if (eye < .07) return pigments.cream
  if (eye < .40) return pigments.outline
  if (eye < .72) return pigments.copper
  if (eye < 1) return pigments.cream
  if (z === back || z === front || t > .96) return pigments.outline
  if (u < .21 || u > .84) return pigments.copper
  if (t > .8 && u > .38 && u < .7) return pigments.cream
  return forewing ? pigments.blue : pigments.violet
}

/** Lift two swept forewings and two shorter hindwings from the cabin's longitudinal ribs. */
export function wingPair(p: PrefabBuilder, reach: number, rise: number) {
  for (const forewing of [false, true]) {
    const run = reach - (forewing ? 3 : 6)
    const height = (t: number) => 6 + Math.round((forewing ? rise : rise * .57) * t)
    for (let rib = 0; rib <= run; rib++) {
      const t = rib / run, bow = Math.sin(Math.PI * t)
      const back = Math.round(forewing ? -2 + 16 * t - 6 * bow : -7 - t - 5 * bow)
      const front = Math.round(forewing ? 5 + 10 * t + 3 * bow : -2 - 5 * t + bow)
      const y = height(t)
      for (let z = back; z <= front; z++) {
        const [skin, pitch] = scales(t, z, back, front, forewing)
        for (const side of [-1, 1]) {
          const x = side * (3 + rib)
          if (rib >= 2 && rib <= 5 && z === (forewing ? 4 : -6)) {
            p.box(x - side, y - (6 - rib), z, x, y - 1, z, B.CedarLog)
          }
          p.cell(x, y, z, skin)
          if (rib < run && height((rib + 1) / run) > y) {
            p.cell(x, y + 1, z, pitch + (p.rotation + (side < 0 ? 1 : 3)) % 4)
          }
          if (z === front || z === back) p.cell(x, y - 1, z, B.CedarBoards)
        }
      }
    }
  }
}

/** Comb both antennae with short brass branches and a single luminous tip. */
export function antennae(p: PrefabBuilder, front: number, teeth: number) {
  for (const side of [-1, 1]) {
    for (let joint = 0; joint <= teeth * 2; joint++) {
      const x = side * (1 + joint), y = 8 + joint, z = front + Math.floor(joint / 2)
      p.box(x - side, y, z, x, y, z, B.TarredTimber)
      if (joint > 0 && joint % 2 === 0) {
        p.cell(x - side, y, z - 1, B.TarredTimber)
        p.box(x, y, z + 1, x, y + 1, z + 1, B.BrassPanel)
        p.cell(x, y + 2, z + 1, B.CopperFence)
      }
    }
    p.cell(side * (1 + teeth * 2), 9 + teeth * 2, front + teeth, B.SporeLantern)
  }
}
