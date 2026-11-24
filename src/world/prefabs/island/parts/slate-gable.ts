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
  flatCourse?: number
}

/** Build a two-sided roof with connected courses and supported gable walls. */
export function slateGable(p: PrefabBuilder, { width, length, eaves, breach = false,
  wall = Block.CrownAshlar, underlay = Block.SlateAshlar, tile = Block.SlateRoof, flatCourse }: SlateGable) {
  for (let x = -width; x <= width; x++) {
    const run = width - Math.abs(x)
    const flat = x === 0 || (flatCourse !== undefined && run % 2 === 1)
    const lowerRidge = flatCourse !== undefined && x === 0 && run % 2 === 0 && run > 0
    const y = eaves + Math.floor((run - Number(lowerRidge)) / 2)
    const course = flat ? flatCourse ?? underlay : tile + (p.rotation + (x < 0 ? 3 : 1)) % 4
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
