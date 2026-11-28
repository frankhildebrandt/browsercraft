import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'
import { roof } from './roof'

interface WorkShelter {
  width: number
  length: number
  roofTile: number
  gabled: boolean
  side: number
  walls: 'open' | 'screened' | 'enclosed'
}

/** Shelter a workbench and dry storage on a floor supported by the terrain. */
export function woodlandWorkShelter(p: PrefabBuilder, { width: w, length: l, roofTile, gabled, side, walls }: WorkShelter) {
  const { beam, wood, stone } = p.palette
  for (let z = -l; z <= l + 1; z++) for (let x = -w; x <= w; x++) p.post(x, -1, z, stone)
  p.box(-w, 0, -l, w, 0, l + 1, wood)
  p.box(-w, 1, -l, w, 4, l + 1, Block.Air)
  p.box(-w, 1, -l, w, 3, -l, wood)
  if (walls === 'screened') p.box(side * w, 1, -l, side * w, 2, l - 1, wood)
  if (walls === 'enclosed') {
    for (const end of [-w, w]) p.box(end, 1, -l, end, 3, l, wood)
    p.box(-w, 1, l, w, 3, l, wood)
    p.box(-1, 1, l, 1, 2, l, Block.Air)
  }
  for (const x of [-w, w]) for (const z of [-l, l]) p.box(x, 1, z, x, gabled || z < 0 ? 4 : 5, z, beam)
  p.workspot('chop', 0, 0, [0, -l], 1)
  if (gabled) {
    p.place(roof, [0, 4, 0], { halfWidth: w, halfLength: l, slope: .52, surface: roofTile, gable: wood })
  } else {
    const riseAt = (z: number) => Number(z >= -1) + Number(z >= l)
    for (let z = -l - 1; z <= l + 1; z++) p.box(-w - 1, 4 + riseAt(z - 1), z, w + 1, 4 + riseAt(z), z, roofTile)
  }
}
