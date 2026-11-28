import { Block } from '../../../block-ids'
import type { IslandPrefab } from '../island-prefab'
import { masonryWall } from './masonry-wall'

/** Lay the public floor and four masonry walls with a central entrance facing local +z. */
export function civicHall(p: IslandPrefab, height: number, stone: number, cornice: number, floor: number) {
  const { width: w, length: l } = p
  p.foundation(w, l, stone, -1)
  p.box(-w, 0, -l, w, 0, l, floor)
  const wall = { height, stone, plinth: stone, cornice }
  for (const side of [-1, 1]) {
    p.place(masonryWall, [0, 1, side * l], { ...wall, halfSpan: w })
    p.place(masonryWall, [side * w, 1, 0], { ...wall, halfSpan: l }, 1)
  }
  p.box(-1, 1, l, 1, 4, l, Block.Air)
}
