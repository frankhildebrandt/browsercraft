import { Block } from '../../../block-ids'
import type { IslandPrefab } from '../island-prefab'
import type { PrefabBuilder } from '../prefab-builder'
import { masonryWall } from './masonry-wall'
import { approach } from './regional/fittings'
import { slateGable } from './slate-gable'

/** Set the refuge on a stone footing with a covered landing and three sheltered sides. */
export function refugeShell(p: IslandPrefab, { halfWidth: w, halfLength: l, tile, flatCourse, timber, repaired }: {
  halfWidth: number; halfLength: number; tile: number; flatCourse: number; timber: boolean; repaired: boolean
}) {
  const { stone, wood, beam } = p.palette
  const wall = timber ? wood : stone
  const courses = { height: 3, stone: wall, plinth: stone, cornice: beam }
  p.foundation(w, l + 1, stone, -1)
  p.box(-w, 0, -l, w, 0, l, wood)
  p.box(-w, 0, l + 1, w, 0, l + 1, stone)
  p.box(-w, 1, -l, w, 3, l + 1, Block.Air)
  p.place(masonryWall, [0, 1, -l], { ...courses, halfSpan: w })
  for (const x of [-w, w]) {
    p.place(masonryWall, [x, 1, 0], { ...courses, halfSpan: l - 1 }, 1)
    for (const z of [-l, l]) p.box(x, 1, z, x, 3, z, beam)
  }
  p.box(-w, 3, l, w, 3, l, beam)
  p.place(slateGable, [0, 0, 0], { width: w + 1, length: l + 1, eaves: 4, wall: wood, underlay: wall, tile, flatCourse })
  if (repaired) p.cell(-w, 2, 1, timber ? Block.Boards : Block.SlateAshlar)
  p.cell(w - 1, 1, l + 1, Block.CopperLantern)
  p.post(-1, 0, l + 2, stone)
  p.workspot('watch', -1, l + 2, [-1, l + 5], 1)
  approach(p, l + 2)
}

/** Line the hearth with stone and anchor its chimney to the rear wall. */
export function refugeHearth(p: PrefabBuilder, x: number, z: number) {
  const { stone } = p.palette
  p.box(x - 1, 0, z - 1, x + 1, 0, z + 1, stone)
  p.cell(x, 1, z, Block.Campfire)
  p.box(x, 1, z - 1, x, 6, z - 1, stone)
  p.box(x, 3, z, x, 7, z, stone)
}
