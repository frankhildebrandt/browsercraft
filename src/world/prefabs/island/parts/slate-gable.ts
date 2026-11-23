import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'

interface SlateGable {
  width: number
  length: number
  eaves: number
  breach?: boolean
}

/** Build a two-sided roof with connected courses and supported gable walls. */
export function slateGable(p: PrefabBuilder, { width, length, eaves, breach = false }: SlateGable) {
  for (let x = -width; x <= width; x++) {
    const y = eaves + Math.floor((width - Math.abs(x)) / 2)
    const tile = x === 0 ? Block.SlateAshlar : Block.SlateRoof + (p.rotation + (x < 0 ? 3 : 1)) % 4
    if (breach && x > 1 && x < width) {
      p.box(x, y - 1, -length, x, y - 1, -1, Block.SlateAshlar)
      p.box(x, y, -length, x, y, -1, tile)
      p.cell(x, y - 1, length, Block.SlateAshlar)
    } else {
      p.box(x, y - 1, -length, x, y - 1, length, Block.SlateAshlar)
      p.box(x, y, -length, x, y, length, tile)
    }
    for (const z of [-length, length]) p.box(x, eaves - 1, z, x, y - 1, z, Block.CrownAshlar)
  }
}
