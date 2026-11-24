import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'

interface SlateGable {
  width: number
  length: number
  eaves: number
  breach?: boolean
  wall?: number
  underlay?: number
  tile?: number
}

/** Build a two-sided roof with connected courses and supported gable walls. */
export function slateGable(p: PrefabBuilder, { width, length, eaves, breach = false,
  wall = Block.CrownAshlar, underlay = Block.SlateAshlar, tile = Block.SlateRoof }: SlateGable) {
  for (let x = -width; x <= width; x++) {
    const y = eaves + Math.floor((width - Math.abs(x)) / 2)
    const course = x === 0 ? underlay : tile + (p.rotation + (x < 0 ? 3 : 1)) % 4
    if (breach && x > 1 && x < width) {
      p.box(x, y - 1, -length, x, y - 1, -1, underlay)
      p.box(x, y, -length, x, y, -1, course)
      p.cell(x, y - 1, length, underlay)
    } else {
      p.box(x, y - 1, -length, x, y - 1, length, underlay)
      p.box(x, y, -length, x, y, length, course)
    }
    for (const z of [-length, length]) p.box(x, eaves - 1, z, x, y - 1, z, wall)
  }
}
