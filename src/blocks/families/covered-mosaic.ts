import { Block } from '../../world/block-ids'
import type { BlockType } from '../block-type'
import { DecorativeBlock } from './decorative-block'

export const mosaicPigments = [Block.IvoryTile, Block.BlueCeramic, Block.OchreTile, Block.GreenCeramic] as const

/** Keep the underlying color in the voxel state until the player brushes away the dust. */
export class CoveredMosaic extends DecorativeBlock {
  constructor() {
    super(Block.CoveredMosaic, 'Verstaubte Mosaikplatte', '#ab9169', { category: 'ceramic', pattern: 'mosaicDust',
      useReplacement: mosaicPigments[0], drop: mosaicPigments[0], ingredients: [[Block.IvoryTile, 1], [Block.Chalk, 1]] })
  }

  override get stateCount() { return mosaicPigments.length }

  override stateAt(offset: number): BlockType {
    if (offset === 0) return this
    const pigment = mosaicPigments[offset]
    return this.secondaryState(offset, { useReplacement: pigment, drop: pigment })
  }
}
