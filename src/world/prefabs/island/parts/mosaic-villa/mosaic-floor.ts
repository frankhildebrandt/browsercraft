import { mosaicPigments } from '../../../../../blocks/families/covered-mosaic'
import { Block } from '../../../../block-ids'
import type { PrefabBuilder } from '../../prefab-builder'

const motifs = {
  Reiher: [
    '.........',
    '.....bbb.',
    '.....bbo.',
    '.....b...',
    '..bbbb...',
    '.bbbbb...',
    '..bbb....',
    '...oo....',
    '..g.ogg..',
  ],
  Fisch: [
    '.........',
    '...ggg...',
    '...bbb..b',
    '..bobb.bb',
    '.bbbbbbbb',
    '..bbbb.bb',
    '...bbb..b',
    '...ggg...',
    '.........',
  ],
  Sonnenrad: [
    '....g....',
    '.b..o..b.',
    '..b.o.b..',
    '...ooo...',
    'gooobooog',
    '...ooo...',
    '..b.o.b..',
    '.b..o..b.',
    '....g....',
  ],
} as const

export type MosaicMotif = keyof typeof motifs

/** Lay a tile picture whose partially concealed colors remain part of the prefab shape. */
export function mosaicFloor(p: PrefabBuilder, { motif, covered }: { motif: MosaicMotif; covered: (x: number, z: number) => boolean }) {
  for (const [row, pattern] of motifs[motif].entries()) for (const [column, symbol] of Array.from(pattern).entries()) {
    const x = column - 4, z = row - 4, pigment = '.bog'.indexOf(symbol)
    p.cell(x, 0, z, covered(x, z) ? Block.CoveredMosaic + pigment : mosaicPigments[pigment])
  }
}
