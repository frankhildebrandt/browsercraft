import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { sandstoneApproach } from '../entrance-steps'
import { houseRoof } from '../toolkit/roofs'

/** Layer a broken rock face around the spring. Each projecting timber carries both trough and walkway. */
export function cliffFlume(p: PrefabBuilder, high: boolean) {
  for (let x = -17; x <= 2; x++) {
    const crest = Math.round((high ? 17 : 12) - Math.abs(x + (high ? 12 : 5)) * .45 + 1.8 * Math.cos(x * .74))
    const toe = -5 + Math.round(1.7 * Math.cos(x * .55))
    for (let z = -11; z <= toe; z++) {
      const shoulder = Math.max(0, -12 - x, x + 3)
      const top = crest - Math.max(0, z + 7) * 2 - Math.max(0, -8 - z) * 2 - shoulder * 1.4
      p.box(x, Math.min(-3, p.ground(x, z)), z, x, Math.round(top), z, B.Granite)
      const seam = Math.round(5 + .31 * (x + 12) + .4 * (z + 6))
      if (seam < top) p.cell(x, seam, z, B.Shale)
      p.cell(x, Math.round(top), z, top >= 14 ? B.SnowyGranite : B.AlpineTurf)
    }
  }
  for (let x = -17; x <= 1; x++) {
    const foot = 1 + Math.round(1.7 * Math.sin(.72 * x))
    for (let z = -6; z <= foot; z++) {
      const ground = p.ground(x, z)
      const shelf = Math.max(ground, Math.round(2 - .8 * (z + 3) + 1.5 * Math.sin(x * 1.1 + z * .5)))
      if (shelf <= ground) continue
      p.box(x, ground, z, x, shelf - 1, z, B.Granite)
      p.cell(x, shelf, z, (x + z) % 4 === 0 ? B.Shale : B.AlpineTurf)
    }
  }
  p.box(-16, 5, -4, 1, 10, 2, B.Air)
  p.box(-16, 5, -4, 2, 5, -2, B.TarredTimber)
  p.box(-16, 6, -4, 2, 6, -2, B.LarchBoards)
  p.box(-15, 6, -3, 2, 6, -3, B.Water)
  p.box(-16, 6, -1, 2, 6, 1, B.LarchBoards)
  p.box(-16, 7, 1, -2, 7, 1, B.RidgeRope)
  p.box(-16, 7, -1, -16, 7, 1, B.RidgeHandrail)
  for (const x of [-16, -12, -8, -4, 0]) {
    p.box(x, 5, -7, x, 5, 1, B.LarchLog)
    p.box(x, 2, -7, x, 2, -3, B.LarchLog)
    for (let i = 0; i < 4; i++) p.box(x, 2 + i, -3 + i, x, 3 + i, -3 + i, B.TarredTimber)
    p.cell(x, 6, 1, B.DockCopper)
    if (x < -1) p.cell(x, 7, 1, B.RidgeHandrail)
  }
  p.cell(-16, 6, -3, B.WaveCarving)
  p.cell(-16, 7, -3, B.QuartzLantern)
  if (high) {
    for (const x of [-16, -12]) for (const z of [-2, 1]) p.box(x, 7, z, x, 11, z, B.LarchLog)
    p.place(houseRoof, [-14, 12, 0], { halfWidth: 2, halfLength: 2, covering: 'patina', form: 'gable' })
    p.cell(-14, 16, 0, B.QuartzLantern)
  } else {
    for (const x of [-15, -11, -7, -3]) p.box(x, 7, 1, x, 9, 1, B.LarchLog)
    for (let z = -4; z <= 2; z++) {
      const y = 10 + Math.floor((2 - z) / 2)
      p.box(-16, y, z, -2, y, z, B.CedarBoards)
      if (z % 2 === 0) p.box(-16, y - 1, z, -2, y - 1, z, B.LarchLog)
      if (z % 2 === 0) p.box(-16, y + 1, z, -2, y + 1, z, B.CedarRoof + (p.rotation + 2) % 4)
    }
  }
}

/** Climb from the signed trail to the maintenance deck on a continuous stair. */
export function hillsideStairs(p: PrefabBuilder) {
  for (let z = 2; z <= 13; z++) {
    const y = Math.min(6, 13 - z)
    p.box(-1, y - 1, z, 1, y - 1, z, B.TarredTimber)
    p.box(-1, y, z, 1, y, z, z < 7 ? B.LarchBoards : B.StoneStairs + (p.rotation + 2) % 4)
    p.box(-1, y + 1, z, 1, y + 4, z, B.Air)
    for (const x of [-2, 2]) {
      if (z % 4 === 1 || z === 2) {
        p.post(x, y - 2, z, B.GraniteAshlar)
        p.cell(x, y - 1, z, B.LarchLog)
      }
      p.cell(x, y, z, B.LarchBoards)
      p.cell(x, y + 1, z, z % 4 === 1 ? B.RidgeHandrail : B.RidgeRope)
    }
  }
  sandstoneApproach(p, 14)
}
