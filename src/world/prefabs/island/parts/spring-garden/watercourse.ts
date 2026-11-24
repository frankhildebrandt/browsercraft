import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

interface Watercourse { rise: number; length: number; reservoirWidth: number }

/** Hold real water in the head basin and grade its outlet into a contained, lower pool. */
export function gardenWatercourse(p: PrefabBuilder, { rise, length, reservoirWidth }: Watercourse) {
  const gate = -length + 3, edge = reservoirWidth + 1
  p.box(-edge, rise - 1, -length, edge, rise, gate, Block.WindAshlar)
  p.box(-reservoirWidth, rise - 1, -length + 1, reservoirWidth, rise - 1, gate - 1, Block.BasinMosaic)
  p.box(-reservoirWidth, rise, -length + 1, reservoirWidth, rise, gate - 1, Block.Water)
  p.cell(0, rise, gate, Block.SpringValve)
  for (let z = gate + 1; z < 0; z++) {
    const y = Math.max(0, rise - (z - gate - 1))
    p.box(-1, y - 1, z, 1, rise, z, Block.WindAshlar)
    p.cell(0, y - 1, z, Block.BasinMosaic)
    p.box(0, y, z, 0, rise, z, Block.Air)
  }
  p.box(-2, -1, 0, 2, 0, 3, Block.WindAshlar)
  p.box(-1, -1, 0, 1, -1, 2, Block.BasinMosaic)
  p.box(-1, 0, 0, 1, 0, 2, Block.Air)
  for (const x of [-2, 2]) p.cell(x, 1, 2, Block.SaltLantern)
}
