import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'
import { houseRoof } from '../toolkit/roofs'

/** Frame a lantern-lit tide hall on masonry piers, with a glazed gallery under the seaward eave. */
export function tideHall(p: PrefabBuilder, { span, depth }: { span: number; depth: number }) {
  p.box(-span - 1, 0, -depth - 1, span + 1, 0, depth + 2, B.TarredTimber)
  p.box(-span - 1, 1, -depth - 1, span + 1, 1, depth + 2, B.CedarBoards)
  p.box(-span + 1, 1, -depth + 1, span - 1, 1, depth - 1, B.CedarParquet)
  p.box(-1, 1, -depth, 1, 1, depth - 3, B.TideMosaic)
  for (const sign of [-1, 1]) {
    const z = sign * depth, x = sign * span
    p.box(-span, 2, z, span, 6, z, B.TideLimestone)
    for (let bay = -span; bay <= span; bay += 4) {
      p.box(bay, 2, z, bay, 6, z, B.TarredTimber)
      if (bay + 3 < span) p.box(bay + 1, 3, z, bay + 3, 5, z, B.TealAbbeyWindow + p.rotation % 2)
      p.post(bay, 0, z, B.SlateAshlar)
    }
    p.box(-span, 6, z, span, 6, z, B.CedarLog)
    p.box(-span, 7, z, span, 7, z, B.RootAmberGlass + p.rotation % 2)
    p.box(x, 2, -depth, x, 6, depth, B.TarredTimber)
    p.box(x, 3, -depth + 1, x, 5, depth - 1, B.RootAmberGlass + (p.rotation + 1) % 2)
    for (const pier of [-depth, 0, depth]) p.box(x, 2, pier, x, 6, pier, B.CedarLog)
    p.box(x, 0, -depth, x, 0, depth, B.SlateAshlar)
    p.post(x, 0, 0, B.SlateAshlar)
    p.box(sign * (span - 3) - 1, 2, depth, sign * (span - 3) + 1, 4, depth, B.Air)
  }
  p.box(-1, 2, -depth, 1, 5, -depth, B.Air)
  p.cell(0, 6, -depth - 1, B.CopperLantern)
  p.place(houseRoof, [0, 7, 0], { halfWidth: depth, halfLength: span, form: 'gable', covering: 'slate' }, 1)
  for (const side of [-1, 1]) {
    const portal = side * (span - 3)
    p.place(houseRoof, [portal, 5, depth + 2], { halfWidth: 2, halfLength: 1, form: 'gable', covering: 'patina', slope: .9 })
    for (const x of [portal - 2, portal + 2]) {
      p.box(x, 2, depth + 2, x, 4, depth + 2, B.LimestoneAshlar)
      p.cell(x, 3, depth + 3, B.LimestoneHalf + 1)
      p.cell(x, 4, depth + 3, B.CopperLantern)
    }
  }
  for (const x of [-span + 4, 0, span - 4]) {
    p.box(x, 6, -depth, x, 6, depth, B.CedarLog)
    p.cell(x, 5, -2, B.HangingLantern)
  }
}
