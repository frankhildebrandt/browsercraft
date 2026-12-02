import { Block as B } from '../../world/block-ids'
import type { BoxParts } from '../block-geometry'
import type { BlockType, CraftStation } from '../block-type'
import { DecorativeBlock } from './decorative-block'

/** The central bearing remains selectable and solid while the engine draws its turning parts. */
export class MillDrive extends DecorativeBlock {
  constructor(id: number, name: string, private readonly work?: CraftStation) {
    const bearing: BoxParts = work ? [[[.04, 0, .04], [.96, .54, .96]]]
      : [[[.18, .18, .18], [.82, .82, .82]]]
    super(id, name, work === 'mill' ? '#a79c86' : '#997950', {
      category: 'rural', pattern: work === 'mill' ? 'millFurrows' : 'boards',
      shape: bearing, build: false, drop: work === 'mill' ? B.Granite : B.LarchBoards,
    })
  }
  override get stateCount() { return this.work ? 4 : 8 }
  override stateAt(offset: number): BlockType {
    return offset ? this.secondaryState(offset, { use: offset >= 2 ? this.work : undefined }) : this
  }
}
