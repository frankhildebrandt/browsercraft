import { Block as B } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

const coverings = {
  Ziegel: [B.ClayRoofTile, B.ClayRoof, B.TileRidge],
  Holzschindeln: [B.WeatheredShingles, B.ShinglePitch, B.ShingleRidge],
} as const

export type FarmCovering = keyof typeof coverings

/** Run a straight ridge along Z. The Heidenhaus has one rise per two courses, the Kreuzfirst gable one per course. */
export function farmGable(p: PrefabBuilder, { halfWidth, halfLength, steep, cover, front, back }: {
  halfWidth: number; halfLength: number; steep: boolean; cover: FarmCovering; front: number; back: number
}) {
  const [tile, pitch, ridge] = coverings[cover]
  const eave = halfWidth + 1, end = halfLength + 1
  for (let x = -eave; x <= eave; x++) {
    const run = eave - Math.abs(x)
    const y = steep ? run : Math.floor(run / 2)
    const sloping = steep || run % 2 === 1
    const facing = (p.rotation + (x < 0 ? 3 : 1)) % 4
    const layer = x === 0 ? ridge + (p.rotation + 1) % 4 : pitch + facing
    p.box(x, y - 1, -end, x, y - 1, end, sloping || x === 0 ? B.LarchBoards : tile)
    if (sloping || x === 0) p.box(x, y, -end, x, y, end, layer)
    if (sloping) {
      for (const z of [-end, end]) p.cell(x, y - 1, z, B.TimberCourseQuarter + 3)
    }
    if (y < 1) continue
    p.box(x, 0, halfLength, x, y - 1, halfLength, front)
    p.box(x, 0, -halfLength, x, y - 1, -halfLength, back)
  }
}

/** Project a small gabled loading hatch through the barn's path-facing roof plane. */
export function hayDormer(p: PrefabBuilder, x: number, y: number, z: number, cover: FarmCovering) {
  p.box(x - 1, y - 1, z - 1, x + 1, y, z + 1, B.WeatheredBarnBoards)
  p.cell(x, y, z + 1, B.AlpineShutterWindow + p.rotation % 2)
  p.place(farmGable, [x, y + 1, z], { halfWidth: 1, halfLength: 1, steep: true, cover,
    front: B.WeatheredBarnBoards, back: B.WeatheredBarnBoards })
}
