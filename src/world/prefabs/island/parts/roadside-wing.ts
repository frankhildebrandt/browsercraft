import { Block } from '../../../block-ids'
import type { PrefabBuilder } from '../prefab-builder'
import { masonryWall } from './masonry-wall'
import { slateGable } from './slate-gable'

export const roadsideRoofs = ['Schiefer', 'Tonziegel'] as const
export type RoadsideRoof = typeof roadsideRoofs[number]
export const roadsideWear = ['Gedeckt', 'Geflickt', 'Eingebrochen'] as const
export type RoadsideWear = typeof roadsideWear[number]

interface Wing {
  w: number
  l: number
  roof: RoadsideRoof
  wear: RoadsideWear
  glass?: number
  opening?: number
}

/** Give a courtyard wing a stone footing, an opening and a weathered roof. */
export function roadsideWing(p: PrefabBuilder, { w, l, roof, wear, glass, opening = w - 1 }: Wing) {
  const { stone, wood, beam } = p.palette
  const back = { halfSpan: w, height: 4, stone, plinth: Block.CutStone, cornice: beam }
  const side = { ...back, halfSpan: l - 1 }
  p.box(-w, 0, -l, w, 0, l, wood)
  p.place(masonryWall, [0, 1, -l], back)
  for (const x of [-w, w]) {
    p.place(masonryWall, [x, 1, 0], side, 1)
    p.box(x, 1, l, x, 4, l, beam)
    if (glass !== undefined) p.cell(x, 2, 0, glass + (p.rotation + 1) % 2)
  }
  for (let x = opening + 1; x < w; x++) {
    for (const side of [-1, 1]) {
      p.cell(side * x, 1, l, Block.CutStone)
      p.cell(side * x, 2, l, glass === undefined ? wood : glass + p.rotation % 2)
    }
  }
  p.box(-w, 3, l, w, 4, l, beam)
  if (glass !== undefined) p.box(-1, 2, -l, 1, 2, -l, glass + p.rotation % 2)
  if (wear === 'Eingebrochen') {
    p.box(1, 3, -l, w, 4, -l, Block.Air)
    p.box(w, 3, 0, w, 4, l - 1, Block.Air)
    p.cell(w, 1, l, Block.MossedAshlar)
    p.box(-w, 5, l, 0, 5, l, beam)
    return
  }
  const tile = roof === 'Tonziegel' ? Block.ClayRoof : Block.SlateRoof
  const deck = roof === 'Tonziegel' ? Block.Brick : Block.SlateAshlar
  p.place(slateGable, [0, 0, 0], {
    width: w + 1, length: l, eaves: 5, wall: wood, underlay: deck, tile, flatCourse: deck,
  })
  if (wear === 'Geflickt') {
    p.cell(w + 1, 5, 0, (roof === 'Tonziegel' ? Block.SlateRoof : Block.ClayRoof) + (p.rotation + 1) % 4)
    p.cell(-w, 1, 0, Block.MossedAshlar)
  }
}
