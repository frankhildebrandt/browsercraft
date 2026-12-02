import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

/** Offset of the track at the uphill edge of each course. */
export function bend(z: number) {
  const phase = Math.max(0, Math.min(1, (12 - z) / 24))
  return Math.round(4 * (1 - Math.cos(Math.PI * phase)))
}

export function curvedRail(p: PrefabBuilder, x: number, y: number, z: number) {
  p.cell(x, y, z, B.SlewedTrack + p.rotation)
  p.cell(x + 1, y, z, B.SlewedTrack + 4 + p.rotation)
}

/** Spring the vaults from tapered cutwaters and carry the curved maintenance walk above them. */
export function arcade(p: PrefabBuilder, span: number) {
  for (let z = -12; z <= 12; z++) {
    const x = bend(z), edge = bend(z + 1)
    const phase = (12 - z) % span
    const pier = phase === 0 || phase === 1
    const radius = (span - 2) / 2
    const intrados = 3 + Math.round(3.2 * Math.sqrt(Math.max(0, 1 - ((phase - 1.5 - radius) / radius) ** 2)))
    if (pier) {
      for (let dx = -2; dx <= 2; dx++) p.post(x + dx, 6, z, B.GraniteAshlar)
      for (const dx of [-3, 3]) p.post(x + dx, 1, z, B.MossedAshlar)
      p.box(x - 2, 3, z, x + 2, 3, z, B.LimestoneAshlar)
    } else {
      p.box(x - 2, intrados, z, x + 2, 7, z, B.GraniteAshlar)
      for (const dx of [-2, 2]) p.cell(x + dx, intrados, z, B.LimestoneAshlar)
    }
    p.box(x - 2, 7, z, x + 2, 7, z, B.GraniteAshlar)
    p.box(x - 2, 8, z, x + 2, 8, z, B.SlateAshlar)
    for (const dx of [-2, 2]) {
      p.cell(x + dx, 9, z, B.IronFence)
      if (phase === 0) {
        p.cell(x + dx, 9, z, B.LimestoneAshlar)
        p.cell(x + dx, 10, z, B.CopperLantern)
      }
    }
    if (x === edge) p.cell(x, 9, z, B.MineTrack + p.rotation % 2)
    else curvedRail(p, edge, 9, z)
  }
  for (let z = 13; z <= 14; z++) for (let x = -2; x <= 2; x++) p.post(x, 8, z, B.GraniteAshlar)
  approach(p)
}

/** Rest the stair stringers on transverse trestles until the first natural landing. */
function approach(p: PrefabBuilder) {
  for (let step = 0; step <= 24; step++) {
    const z = 15 + step, y = 8 - step
    if (p.ground(0, z) >= y) {
      p.access(0, z)
      return
    }
    p.box(-1, y - 1, z, 1, y - 1, z, B.GraniteAshlar)
    p.box(-1, y, z, 1, y, z, B.StoneStairs + (p.rotation + 2) % 4)
    if (step % 4 === 0) {
      for (const x of [-1, 1]) p.post(x, y - 2, z, B.GraniteColumn)
    }
  }
}
